import { useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import html2pdf from 'html2pdf.js';
import { 
  getTurmas, getCourses, getDisciplinas, getStudents, getAllStudentUsers, upsertTurma, deleteTurma,
  getEnrollmentsByTurma, getEnrollmentStatuses, updateStudentDisciplinasForTurma,
  type TurmaItem, type CourseItem, type DisciplinaItem, type StudentUserItem, type StudentItem,
  type StudentEnrollment, type EnrollmentStatus
} from '../lib/supabaseService';
import {
  getSchoolSettings,
  buildDiarioClasseData,
  resolveEnrollmentAttendanceTypes,
  resolveEnrollmentProgramTypes,
  enrollmentProgramDisplayForId,
} from '../features/documentos/services/documentService';
import type { EnrollmentProgramTypeConfig } from '../features/documentos/types';
import { DiarioClasseTemplate } from '../features/documentos/templates';
import { currentUserHasPermission, logGestaoAuditoria } from '../lib/storage';
import ConfirmActionModal from '../components/ConfirmActionModal';
import EnrollmentStatusBadge from '../components/EnrollmentStatusBadge';
import ChangeEnrollmentStatusModal from '../components/ChangeEnrollmentStatusModal';
import EnrollmentStatusSettings from '../components/EnrollmentStatusSettings';
import {
  buildEnrollmentStatusNameMap,
  isEnrollmentStatusCanceled,
} from '../lib/enrollmentLaunchFilter';

type EnrollableStudent = { 
  id: string; 
  name: string; 
  source: 'user' | 'student';
  enrollmentId?: string;
  statusId?: string | null;
};

/** PK da tabela `students` para sincronizar matrícula em disciplinas. */
function resolveStudentRecordId(es: EnrollableStudent, students: StudentItem[]): string | null {
  const byUser = students.find((s) => s.user_id === es.id);
  if (byUser) return byUser.id;
  const byId = students.find((s) => s.id === es.id);
  if (byId) return byId.id;
  return null;
}

function canonicalStudentKey(id: string, students: StudentItem[]): string {
  const byUser = students.find((s) => s.user_id === id);
  if (byUser) return byUser.id;
  const byId = students.find((s) => s.id === id);
  if (byId) return byId.id;
  return id;
}

type TurmaEnrollmentScope = {
  mode: 'complete' | 'by_disciplina';
  disciplinaIds: string[];
};

function uniqueDisciplinaIds(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))];
}

function normalizeSelectToken(value: string): string {
  const base = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  if (base === 'final' || base === 'fim_de_semana' || base === 'final_semana') return 'final_de_semana';
  return base;
}

export default function Turmas() {
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [studentUsers, setStudentUsers] = useState<StudentUserItem[]>([]);
  const [studentsFromTable, setStudentsFromTable] = useState<StudentItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTurma, setEditingTurma] = useState<TurmaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrollmentsByTurma, setEnrollmentsByTurma] = useState<Record<string, StudentEnrollment[]>>({});
  const [showAlunosModal, setShowAlunosModal] = useState(false);
  const [selectedTurmaForAlunos, setSelectedTurmaForAlunos] = useState<TurmaItem | null>(null);
  const [periodLabel, setPeriodLabel] = useState('Semestre');
  const [periodCount, setPeriodCount] = useState(2);
  const [turmaShifts, setTurmaShifts] = useState<Array<{ value: string; label: string }>>([
    { value: 'manha', label: 'Manhã' },
    { value: 'tarde', label: 'Tarde' },
    { value: 'noite', label: 'Noite' },
  ]);
  const [turmaStatuses, setTurmaStatuses] = useState<Array<{ value: string; label: string }>>([
    { value: 'ativa', label: 'Ativa' },
    { value: 'inativa', label: 'Inativa' },
    { value: 'concluida', label: 'Concluída' },
  ]);
  const [enrollmentProgramTypes, setEnrollmentProgramTypes] = useState<EnrollmentProgramTypeConfig[]>(() =>
    resolveEnrollmentProgramTypes(null)
  );
  const [enrollmentAttendanceTypes, setEnrollmentAttendanceTypes] = useState<EnrollmentProgramTypeConfig[]>(() =>
    resolveEnrollmentAttendanceTypes(null)
  );

  const [filterText, setFilterText] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ turmaId: string; turmaName: string; enrolled: number } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  
  // Status de matrícula
  const [enrollmentStatuses, setEnrollmentStatuses] = useState<EnrollmentStatus[]>([]);
  const [statusFilterId, setStatusFilterId] = useState<string>('');
  const [showStatusSettings, setShowStatusSettings] = useState(false);
  const [changeStatusModal, setChangeStatusModal] = useState<{
    enrollmentId: string;
    studentName: string;
    currentStatusId: string | null;
    turmaId: string;
  } | null>(null);
  const [generatingDiarioId, setGeneratingDiarioId] = useState<string | null>(null);
  const [disciplinasModalTurma, setDisciplinasModalTurma] = useState<TurmaItem | null>(null);
  const [disciplinasDraft, setDisciplinasDraft] = useState<Record<string, string[]>>({});
  const [disciplinasSaving, setDisciplinasSaving] = useState(false);
  const enrollmentStatusIdToName = useMemo(
    () => buildEnrollmentStatusNameMap(enrollmentStatuses),
    [enrollmentStatuses]
  );
  const [formData, setFormData] = useState({
    name: '',
    courseId: '',
    disciplinaIds: [] as string[],
    year: new Date().getFullYear().toString(),
    semester: '1',
    shift: 'manha',
    maxStudents: '40',
    status: 'ativa',
    startDate: '',
    endDate: '',
    portalInscricaoAtiva: false,
    portalInscricaoTurmaOrigemIds: [] as string[],
  });

  useEffect(() => {
    loadData();
  }, []);


  const loadData = async () => {
    setLoading(true);
    const [turmasData, coursesData, disciplinasData, usersData, studentsData, schoolSettings, statusesData] = await Promise.all([
      getTurmas(),
      getCourses(),
      getDisciplinas(),
      getAllStudentUsers(),
      getStudents(),
      getSchoolSettings(),
      getEnrollmentStatuses()
    ]);
    setTurmas(turmasData);
    setCourses(coursesData);
    setDisciplinas(disciplinasData);
    setStudentUsers(usersData);
    setStudentsFromTable(studentsData);
    setEnrollmentStatuses(statusesData);
    if (schoolSettings) {
      setPeriodLabel(schoolSettings.period_label ?? 'Semestre');
      setPeriodCount(Math.max(2, schoolSettings.period_count ?? 2));
      if (Array.isArray(schoolSettings.turma_shifts) && schoolSettings.turma_shifts.length > 0) {
        setTurmaShifts(
          schoolSettings.turma_shifts.map((s) => ({
            ...s,
            value: normalizeSelectToken(s.value),
          }))
        );
      }
      if (Array.isArray(schoolSettings.turma_statuses) && schoolSettings.turma_statuses.length > 0) {
        setTurmaStatuses(
          schoolSettings.turma_statuses.map((s) => ({
            ...s,
            value: normalizeSelectToken(s.value),
          }))
        );
      }
      setEnrollmentProgramTypes(resolveEnrollmentProgramTypes(schoolSettings));
      setEnrollmentAttendanceTypes(resolveEnrollmentAttendanceTypes(schoolSettings));
    } else {
      setEnrollmentProgramTypes(resolveEnrollmentProgramTypes(null));
      setEnrollmentAttendanceTypes(resolveEnrollmentAttendanceTypes(null));
    }
    const byTurma: Record<string, StudentEnrollment[]> = {};
    await Promise.all(
      turmasData.map(async (t) => {
        const list = await getEnrollmentsByTurma(t.id);
        byTurma[t.id] = list;
      })
    );
    setEnrollmentsByTurma(byTurma);
    setLoading(false);
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.courseId) {
      alert('Nome e curso são obrigatórios!');
      return;
    }
    if (formData.portalInscricaoAtiva && formData.portalInscricaoTurmaOrigemIds.length === 0) {
      alert('Para disponibilizar inscrição no portal, selecione ao menos uma turma de origem (ou desmarque a opção).');
      return;
    }

    const turma: Partial<TurmaItem> = {
      id: editingTurma?.id,
      name: formData.name.trim(),
      course_id: formData.courseId || undefined,
      disciplina_id: formData.disciplinaIds.length > 0 ? formData.disciplinaIds[0] : undefined, // Primeira para compatibilidade
      disciplina_ids: formData.disciplinaIds.length > 0 ? formData.disciplinaIds : undefined,
      year: parseInt(formData.year),
      semester: parseInt(formData.semester),
      shift: normalizeSelectToken(formData.shift),
      max_students: parseInt(formData.maxStudents),
      student_ids: editingTurma?.student_ids || [],
      status: normalizeSelectToken(formData.status),
      start_date: formData.startDate || null,
      end_date: formData.endDate || null,
      portal_inscricao_ativa: formData.portalInscricaoAtiva,
      portal_inscricao_turma_origem_ids: formData.portalInscricaoAtiva
        ? [...new Set(formData.portalInscricaoTurmaOrigemIds.filter(Boolean))]
        : [],
    };

    const savedTurma = await upsertTurma(turma);
    if (!savedTurma) {
      alert('Não foi possível salvar a turma. Verifique o turno e as datas informadas e tente novamente.');
      return;
    }
    const courseName = courses.find((c) => c.id === formData.courseId)?.name || formData.courseId;
    if (editingTurma) {
      logGestaoAuditoria(
        'Edição',
        'Turmas',
        `Salvou turma "${formData.name.trim()}" · curso: ${courseName} · turno: ${formData.shift} · status: ${formData.status}`
      );
    } else {
      logGestaoAuditoria(
        'Criação',
        'Turmas',
        `Criou turma "${formData.name.trim()}" · curso: ${courseName} · turno: ${formData.shift}`
      );
    }
    await loadData();
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      courseId: '',
      disciplinaIds: [],
      year: new Date().getFullYear().toString(),
      semester: '1',
      shift: 'manha',
      maxStudents: '40',
      status: 'ativa',
      startDate: '',
      endDate: '',
      portalInscricaoAtiva: false,
      portalInscricaoTurmaOrigemIds: [],
    });
    setEditingTurma(null);
    setShowForm(false);
  };

  const handleEdit = (turma: TurmaItem) => {
    setFormData({
      name: turma.name,
      courseId: turma.course_id || '',
      disciplinaIds: turma.disciplina_ids && turma.disciplina_ids.length > 0 
        ? turma.disciplina_ids 
        : (turma.disciplina_id ? [turma.disciplina_id] : []),
      year: turma.year?.toString() || new Date().getFullYear().toString(),
      semester: turma.semester?.toString() || '1',
      shift: normalizeSelectToken(turma.shift || 'manha'),
      maxStudents: turma.max_students?.toString() || '40',
      status: normalizeSelectToken(turma.status),
      startDate: turma.start_date ? turma.start_date.slice(0, 10) : '',
      endDate: turma.end_date ? turma.end_date.slice(0, 10) : '',
      portalInscricaoAtiva: Boolean(turma.portal_inscricao_ativa),
      portalInscricaoTurmaOrigemIds: Array.isArray(turma.portal_inscricao_turma_origem_ids)
        ? [...turma.portal_inscricao_turma_origem_ids]
        : [],
    });
    setEditingTurma(turma);
    setShowForm(true);
  };

  const canDeleteClasses = currentUserHasPermission('delete_classes');

  const handleDeleteClick = (turma: TurmaItem) => {
    const enrolled = getEnrolledStudents(turma).length;
    setDeleteConfirm({ turmaId: turma.id, turmaName: turma.name, enrolled });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;
    setDeleteLoading(true);
    try {
      const ok = await deleteTurma(deleteConfirm.turmaId);
      if (ok) {
        logGestaoAuditoria('Exclusão', 'Turmas', `Excluiu turma "${deleteConfirm.turmaName}"`);
        await loadData();
        setDeleteConfirm(null);
      } else {
        alert('Erro ao excluir a turma. Tente novamente.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro ao excluir a turma. Tente novamente.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleGenerateDiarioClassePdf = async (turmaId: string, turmaName: string, includeStudentList: boolean = true) => {
    setGeneratingDiarioId(turmaId);
    try {
      const data = await buildDiarioClasseData(turmaId);
      if (!data) {
        alert('Erro ao carregar dados do diário de classe.');
        return;
      }

      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      document.body.appendChild(container);

      const root = createRoot(container);
      root.render(<DiarioClasseTemplate data={data} includeStudentList={includeStudentList} />);

      await new Promise(resolve => setTimeout(resolve, 500));

      const element = container.querySelector('[id="diario-classe-template"]');
      if (element) {
        const options = {
          margin: 0,
          filename: `diario_classe_${turmaName.replace(/\s+/g, '_')}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        };

        await html2pdf().set(options).from(element).save();
      } else {
        alert('Erro ao renderizar o template do diário de classe.');
      }

      root.unmount();
      document.body.removeChild(container);
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      alert('Erro ao gerar o PDF do diário de classe.');
    } finally {
      setGeneratingDiarioId(null);
    }
  };

  const getCourseNameById = (courseId?: string) => {
    if (!courseId) return '-';
    return courses.find(c => c.id === courseId)?.name || '-';
  };

  const getDisciplinaNameById = (disciplinaId?: string) => {
    if (!disciplinaId) return '-';
    return disciplinas.find(d => d.id === disciplinaId)?.name || '-';
  };

  /** Nomes das disciplinas da turma (uma ou várias), para exibição e busca */
  const getDisciplinaNamesForTurma = (turma: TurmaItem): string => {
    const ids = (turma.disciplina_ids && turma.disciplina_ids.length > 0)
      ? turma.disciplina_ids
      : (turma.disciplina_id ? [turma.disciplina_id] : []);
    if (ids.length === 0) return '-';
    return ids.map(id => getDisciplinaNameById(id)).filter(n => n !== '-').join(', ') || '-';
  };

  const getTurmaDisciplinaIds = (turma: TurmaItem): string[] => {
    if (turma.disciplina_ids && turma.disciplina_ids.length > 0) return [...turma.disciplina_ids];
    return turma.disciplina_id ? [turma.disciplina_id] : [];
  };

  /** Mesmo conjunto de disciplinas da turma na matrícula = exibir como curso completo. */
  const enrollmentCoversAllTurmaDisciplinas = (studentDiscIds: string[], turma: TurmaItem): boolean => {
    const turmaIds = uniqueDisciplinaIds(getTurmaDisciplinaIds(turma));
    if (turmaIds.length === 0) return false;
    const studIds = uniqueDisciplinaIds(studentDiscIds);
    if (studIds.length !== turmaIds.length) return false;
    const set = new Set(studIds);
    return turmaIds.every((id) => set.has(id));
  };

  const openDisciplinasModal = (turma: TurmaItem) => {
    if (!turma.course_id) {
      alert('Esta turma precisa ter um curso vinculado.');
      return;
    }
    const discIds = getTurmaDisciplinaIds(turma);
    if (discIds.length === 0) {
      alert('Cadastre ao menos uma disciplina na turma antes de ajustar matrículas.');
      return;
    }
    const draft: Record<string, string[]> = {};
    const enrolled = getEnrolledStudents(turma);
    for (const es of enrolled) {
      const sid = resolveStudentRecordId(es, studentsFromTable);
      if (!sid) continue;
      let cur: string[] = [];
      const enrList = enrollmentsByTurma[turma.id] || [];
      const enr = enrList.find((e) => e.student_id === sid || e.user_id === es.id);
      if (enr?.disciplina_ids && enr.disciplina_ids.length > 0) {
        cur = [...enr.disciplina_ids];
      } else {
        const st = studentsFromTable.find((s) => s.id === sid);
        if (st) {
          const tids = Array.isArray(st.turma_ids) && st.turma_ids.length > 0
            ? st.turma_ids
            : st.turma_id
              ? [st.turma_id]
              : [];
          const i = tids.indexOf(turma.id);
          const extra = st.enrollments_extra;
          if (i >= 0 && extra && extra[i]?.disciplina_ids?.length) {
            cur = [...(extra[i].disciplina_ids as string[])];
          }
        }
      }
      draft[sid] = cur;
    }
    setDisciplinasDraft(draft);
    setDisciplinasModalTurma(turma);
  };

  const toggleDisciplinaForStudent = (studentRowId: string, disciplinaId: string, locked = false) => {
    if (locked) return;
    setDisciplinasDraft((prev) => {
      const cur = new Set(prev[studentRowId] || []);
      if (cur.has(disciplinaId)) cur.delete(disciplinaId);
      else cur.add(disciplinaId);
      return { ...prev, [studentRowId]: Array.from(cur) };
    });
  };

  const setAllDisciplinasForStudent = (studentRowId: string, allIds: string[], checked: boolean, locked = false) => {
    if (locked) return;
    setDisciplinasDraft((prev) => ({
      ...prev,
      [studentRowId]: checked ? [...allIds] : [],
    }));
  };

  const handleSaveDisciplinasModal = async () => {
    const turma = disciplinasModalTurma;
    if (!turma?.course_id) return;
    const courseId = turma.course_id;
    setDisciplinasSaving(true);
    try {
      const enrolled = getEnrolledStudents(turma);
      for (const es of enrolled) {
        const sid = resolveStudentRecordId(es, studentsFromTable);
        if (!sid) continue;
        if (isEnrollmentStatusCanceled(es.statusId, enrollmentStatusIdToName)) continue;
        const ids = disciplinasDraft[sid] ?? [];
        const res = await updateStudentDisciplinasForTurma(sid, turma.id, courseId, ids);
        if (!res.ok) {
          alert(`Não foi possível salvar para ${es.name}: ${res.message || 'erro desconhecido'}`);
          setDisciplinasSaving(false);
          return;
        }
      }
      logGestaoAuditoria(
        'Edição',
        'Turmas',
        `Ajustou disciplinas da matrícula na turma "${turma.name}" (${enrolled.length} aluno(s))`
      );
      alert('Matrículas em disciplinas atualizadas. Os dados foram sincronizados com Usuários e com o portal do aluno.');
      setDisciplinasModalTurma(null);
      await loadData();
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar. Tente novamente.');
    } finally {
      setDisciplinasSaving(false);
    }
  };

  // Alunos matriculados: matrículas formais + legado (turma_id / turma_ids / student_ids), sem duplicar o mesmo aluno.
  const getEnrolledStudents = (turma: TurmaItem): EnrollableStudent[] => {
    const byStudent = new Map<string, EnrollableStudent>();
    const enrollments = enrollmentsByTurma[turma.id] || [];

    const upsert = (
      id: string,
      name: string,
      source: 'user' | 'student',
      enrollmentId?: string,
      statusId?: string | null
    ) => {
      const key = canonicalStudentKey(id, studentsFromTable);
      const existing = byStudent.get(key);
      if (!existing) {
        byStudent.set(key, { id, name, source, enrollmentId, statusId });
        return;
      }
      const preferNew =
        (enrollmentId && !existing.enrollmentId) ||
        (enrollmentId && statusId != null && statusId !== '' && !existing.statusId);
      if (preferNew) {
        byStudent.set(key, {
          id: existing.id,
          name: existing.name || name,
          source: existing.source,
          enrollmentId: enrollmentId || existing.enrollmentId,
          statusId: statusId ?? existing.statusId,
        });
      }
    };

    enrollments.forEach((e) => {
      const u = e.user_id ? studentUsers.find((x) => x.id === e.user_id) : undefined;
      const s = e.student_id ? studentsFromTable.find((x) => x.id === e.student_id) : undefined;
      const id = u?.id || s?.id || e.user_id || e.student_id;
      const name = u?.name || s?.name;
      if (!id || !name) return;
      upsert(id, name, u ? 'user' : 'student', e.id, e.status_id);
    });

    // Legado: só inclui quem ainda não tem matrícula formal nesta turma
    studentUsers
      .filter((u) => u.turma_id === turma.id)
      .forEach((u) => {
        const key = canonicalStudentKey(u.id, studentsFromTable);
        if (byStudent.has(key)) return;
        upsert(u.id, u.name, 'user');
      });

    studentsFromTable
      .filter(
        (s) =>
          s.turma_id === turma.id ||
          (Array.isArray(s.turma_ids) && s.turma_ids.includes(turma.id)) ||
          turma.student_ids?.includes(s.id) ||
          (s.user_id && turma.student_ids?.includes(s.user_id))
      )
      .forEach((s) => {
        const key = canonicalStudentKey(s.id, studentsFromTable);
        if (byStudent.has(key)) return;
        upsert(s.id, s.name, 'student');
      });

    return Array.from(byStudent.values()).sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' })
    );
  };

  const getEnrollmentForStudentInTurma = (turmaId: string, es: EnrollableStudent): StudentEnrollment | undefined => {
    const enrollments = enrollmentsByTurma[turmaId] || [];
    if (es.enrollmentId) {
      return enrollments.find((e) => e.id === es.enrollmentId);
    }
    return enrollments.find((e) =>
      e.user_id === es.id ||
      e.student_id === es.id ||
      (resolveStudentRecordId(es, studentsFromTable) != null &&
        e.student_id === resolveStudentRecordId(es, studentsFromTable))
    );
  };

  /** Tipo de matrícula salvo em `students.enrollments_extra` (completa vs por disciplina), quando existir. */
  const extraEnrollmentTypeForTurma = (turma: TurmaItem, es: EnrollableStudent): 'complete' | 'by_disciplina' | undefined => {
    const stu =
      studentsFromTable.find((s) => s.user_id === es.id) ?? studentsFromTable.find((s) => s.id === es.id);
    if (!stu || !Array.isArray(stu.turma_ids) || !Array.isArray(stu.enrollments_extra)) return undefined;
    const idx = stu.turma_ids.indexOf(turma.id);
    if (idx < 0) return undefined;
    const t = stu.enrollments_extra[idx]?.enrollment_type;
    if (t === 'complete' || t === 'by_disciplina') return t;
    return undefined;
  };

  /** Modalidade da matrícula (config. da escola: nome + cor). */
  const enrollmentProgramDisplayForStudent = (turma: TurmaItem, es: EnrollableStudent): { label: string; color: string } => {
    const e = getEnrollmentForStudentInTurma(turma.id, es);
    let raw: unknown = e?.enrollment_program_type;
    if (raw == null || raw === '') {
      const stu = studentsFromTable.find((s) => s.user_id === es.id || s.id === es.id);
      const tids = stu?.turma_ids;
      const extra = stu?.enrollments_extra;
      if (Array.isArray(tids) && Array.isArray(extra)) {
        const ix = tids.indexOf(turma.id);
        if (ix >= 0) raw = (extra[ix] as { enrollment_program_type?: unknown })?.enrollment_program_type;
      }
    }
    return enrollmentProgramDisplayForId(raw as string | null | undefined, enrollmentProgramTypes);
  };

  /** Formato de realização (Presencial/Online/Híbrido etc.). */
  const enrollmentAttendanceDisplayForStudent = (turma: TurmaItem, es: EnrollableStudent): { label: string; color: string } => {
    const e = getEnrollmentForStudentInTurma(turma.id, es);
    let raw: unknown = (e as { enrollment_attendance_type?: unknown } | undefined)?.enrollment_attendance_type;
    if (raw == null || raw === '') {
      const stu = studentsFromTable.find((s) => s.user_id === es.id || s.id === es.id);
      const tids = stu?.turma_ids;
      const extra = stu?.enrollments_extra;
      if (Array.isArray(tids) && Array.isArray(extra)) {
        const ix = tids.indexOf(turma.id);
        if (ix >= 0) raw = (extra[ix] as { enrollment_attendance_type?: unknown })?.enrollment_attendance_type;
      }
    }
    return enrollmentProgramDisplayForId(raw as string | null | undefined, enrollmentAttendanceTypes);
  };

  const getStudentScopeInTurma = (turma: TurmaItem, es: EnrollableStudent): TurmaEnrollmentScope => {
    const enrollment = getEnrollmentForStudentInTurma(turma.id, es);
    const disciplinaIds = Array.isArray(enrollment?.disciplina_ids)
      ? (enrollment?.disciplina_ids || []).filter(Boolean)
      : [];

    const fromExtra = extraEnrollmentTypeForTurma(turma, es);
    // Matrícula "completa" no cadastro pode ter disciplinas marcadas (liberação progressiva) — ainda é curso completo na UI.
    if (fromExtra === 'complete') {
      return { mode: 'complete', disciplinaIds: [] };
    }
    if (fromExtra === 'by_disciplina') {
      return { mode: 'by_disciplina', disciplinaIds };
    }

    if (disciplinaIds.length === 0) {
      return { mode: 'complete', disciplinaIds: [] };
    }
    if (enrollmentCoversAllTurmaDisciplinas(disciplinaIds, turma)) {
      return { mode: 'complete', disciplinaIds: [] };
    }
    return { mode: 'by_disciplina', disciplinaIds };
  };

  const getTurmaEnrollmentBreakdown = (turma: TurmaItem) => {
    const students = getEnrolledStudents(turma);
    const completeStudents: string[] = [];
    const byDisciplinaStudents: string[] = [];
    const disciplinaToStudents = new Map<string, string[]>();
    for (const s of students) {
      const scope = getStudentScopeInTurma(turma, s);
      if (scope.mode === 'complete') {
        completeStudents.push(s.name);
      } else {
        byDisciplinaStudents.push(s.name);
        for (const did of scope.disciplinaIds) {
          const cur = disciplinaToStudents.get(did) || [];
          cur.push(s.name);
          disciplinaToStudents.set(did, cur);
        }
      }
    }
    return {
      completeCount: completeStudents.length,
      byDisciplinaCount: byDisciplinaStudents.length,
      disciplinaToStudents,
    };
  };

  const filteredByText = filterText.trim()
    ? turmas.filter((t) => {
        const k = filterText.toLowerCase().trim();
        const name = (t.name || '').toLowerCase();
        const course = getCourseNameById(t.course_id).toLowerCase();
        const disciplinasStr = getDisciplinaNamesForTurma(t).toLowerCase();
        const status = (t.status || '').toLowerCase();
        const enrolled = `${getEnrolledStudents(t).length}/${t.max_students || 40}`;
        return name.includes(k) || course.includes(k) || disciplinasStr.includes(k) || status.includes(k) || enrolled.includes(k);
      })
    : turmas;

  /** Ordem na tabela: ativas no topo; depois concluídas; demais por último. */
  const turmaStatusSortRank = (status: string | undefined): number => {
    const s = (status || '').toLowerCase();
    if (s === 'ativa') return 0;
    if (s === 'concluida' || s === 'concluída') return 1;
    if (s === 'inativa') return 2;
    return 3;
  };

  const filteredTurmas = filteredByText
    .filter((t) => {
      if (filterStartDate && t.start_date && t.start_date < filterStartDate) return false;
      if (filterEndDate && t.end_date && t.end_date > filterEndDate) return false;
      return true;
    })
    .sort((a, b) => {
      const ra = turmaStatusSortRank(a.status);
      const rb = turmaStatusSortRank(b.status);
      if (ra !== rb) return ra - rb;
      const da = a.start_date || '';
      const db = b.start_date || '';
      if (da !== db) return db.localeCompare(da);
      return (a.name || '').localeCompare(b.name || '', 'pt-BR');
    });

  const exportTurmasCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Turma', 'Data início', 'Data término', 'Curso', 'Disciplinas', 'Nome do aluno'];
    const rows: string[] = [];
    filteredTurmas.forEach((t) => {
      const alunos = getEnrolledStudents(t);
      const dataInicio = t.start_date ? new Date(t.start_date + 'T12:00:00').toLocaleDateString('pt-BR') : '';
      const dataTermino = t.end_date ? new Date(t.end_date + 'T12:00:00').toLocaleDateString('pt-BR') : '';
      const curso = getCourseNameById(t.course_id);
      const disciplinasStr = getDisciplinaNamesForTurma(t);
      if (alunos.length === 0) {
        rows.push([t.name, dataInicio, dataTermino, curso, disciplinasStr, '(nenhum aluno matriculado)'].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'));
      } else {
        alunos.forEach((aluno) => {
          rows.push([t.name, dataInicio, dataTermino, curso, disciplinasStr, aluno.name].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'));
        });
      }
    });
    const csv = BOM + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `relatorio_turmas_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Gestão de Turmas</h1>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600 transition-all"
        >
          + Nova Turma
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-green-600">{turmas.filter(t => t.status === 'ativa').length}</div>
          <div className="text-sm text-gray-500">Ativas</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-blue-600">{turmas.filter(t => t.status === 'concluida').length}</div>
          <div className="text-sm text-gray-500">Concluídas</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-purple-600">{turmas.reduce((acc, t) => acc + getEnrolledStudents(t).length, 0)}</div>
          <div className="text-sm text-gray-500">Alunos Matriculados</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-orange-600">{turmas.length}</div>
          <div className="text-sm text-gray-500">Total</div>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-gray-800">
              {editingTurma ? 'Editar Turma' : 'Nova Turma'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Curso *</label>
                <select
                  value={formData.courseId}
                  onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  required
                >
                  <option value="">Selecione um curso</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disciplinas {formData.courseId && (
                    <span className="text-xs text-gray-500 font-normal">
                      (do curso – pode selecionar mais de uma)
                    </span>
                  )}
                </label>
                {!formData.courseId ? (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      ⚠️ Selecione um curso primeiro para ver as disciplinas disponíveis
                    </p>
                  </div>
                ) : (
                  <div className="border border-gray-300 rounded-lg p-3 bg-gray-50 max-h-48 overflow-y-auto">
                    {disciplinas.filter(d => !formData.courseId || d.course_id === formData.courseId).length === 0 ? (
                      <p className="text-sm text-gray-500">Nenhuma disciplina encontrada para este curso</p>
                    ) : (
                      <div className="space-y-2">
                        {disciplinas.filter(d => !formData.courseId || d.course_id === formData.courseId).map(d => (
                          <label key={d.id} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-100 p-2 rounded">
                            <input
                              type="checkbox"
                              checked={formData.disciplinaIds.includes(d.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setFormData({ ...formData, disciplinaIds: [...formData.disciplinaIds, d.id] });
                                } else {
                                  setFormData({ ...formData, disciplinaIds: formData.disciplinaIds.filter(id => id !== d.id) });
                                }
                              }}
                              className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                            />
                            <span className="text-sm text-gray-700">{d.name}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ano</label>
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{periodLabel}</label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    {Array.from({ length: periodCount }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={String(n)}>{n}º {periodLabel}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Turno</label>
                  <select
                    value={formData.shift}
                    onChange={(e) => setFormData({ ...formData, shift: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    {turmaShifts.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Máx. Alunos</label>
                  <input
                    type="number"
                    value={formData.maxStudents}
                    onChange={(e) => setFormData({ ...formData, maxStudents: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data de início</label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data de término</label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="border border-teal-200 rounded-lg p-4 bg-teal-50/50 space-y-3">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.portalInscricaoAtiva}
                    onChange={(e) => {
                      const on = e.target.checked;
                      setFormData({
                        ...formData,
                        portalInscricaoAtiva: on,
                        portalInscricaoTurmaOrigemIds: on ? formData.portalInscricaoTurmaOrigemIds : [],
                      });
                    }}
                    className="mt-1 w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-800">Disponibilizar para inscrição no portal do aluno</span>
                    <span className="block text-xs text-gray-600 mt-0.5">
                      Marque de quais turmas o aluno precisa estar para poder se inscrever nesta turma. A matrícula fica como modalidade portal, sem gerar cobrança automática no financeiro.
                    </span>
                  </span>
                </label>
                {formData.portalInscricaoAtiva && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">Turmas de origem (alunos matriculados nelas podem solicitar esta turma)</p>
                    <div className="border border-gray-300 rounded-lg p-3 bg-white max-h-40 overflow-y-auto space-y-2">
                      {turmas.filter((t) => t.id !== editingTurma?.id).length === 0 ? (
                        <p className="text-sm text-gray-500">Cadastre outras turmas para poder selecionar origens.</p>
                      ) : (
                        turmas
                          .filter((t) => t.id !== editingTurma?.id)
                          .map((t) => (
                            <label key={t.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                              <input
                                type="checkbox"
                                checked={formData.portalInscricaoTurmaOrigemIds.includes(t.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormData({
                                      ...formData,
                                      portalInscricaoTurmaOrigemIds: [...formData.portalInscricaoTurmaOrigemIds, t.id],
                                    });
                                  } else {
                                    setFormData({
                                      ...formData,
                                      portalInscricaoTurmaOrigemIds: formData.portalInscricaoTurmaOrigemIds.filter((id) => id !== t.id),
                                    });
                                  }
                                }}
                                className="w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                              />
                              <span className="text-sm text-gray-800">
                                {t.name}{' '}
                                <span className="text-gray-500">
                                  ({courses.find((c) => c.id === t.course_id)?.name || '—'})
                                </span>
                              </span>
                            </label>
                          ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                >
                  {turmaStatuses.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="submit" className="flex-1 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600">
                  {editingTurma ? 'Atualizar' : 'Criar'}
                </button>
                <button type="button" onClick={resetForm} className="flex-1 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filtro */}
      {turmas.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Filtrar por qualquer coluna</label>
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Digite turma, curso, disciplina, alunos ou status..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 mb-3"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Data de início (a partir de)</label>
              <input
                type="date"
                value={filterStartDate}
                onChange={(e) => setFilterStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Data de término (até)</label>
              <input
                type="date"
                value={filterEndDate}
                onChange={(e) => setFilterEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportTurmasCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar relatório (CSV)
              </button>
              {(filterText.trim() || filterStartDate || filterEndDate) && (
                <span className="text-xs text-gray-500 whitespace-nowrap">{filteredTurmas.length} de {turmas.length} resultado(s)</span>
              )}
            </div>
          </div>
          {(filterText.trim() || filterStartDate || filterEndDate) && (
            <p className="text-xs text-gray-500 mt-2">O exportador usa os dados filtrados acima. Sem filtros, exporta todas as turmas.</p>
          )}
        </div>
      )}

      {/* List */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {turmas.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <div className="text-4xl mb-4">📚</div>
            <p>Nenhuma turma cadastrada ainda.</p>
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-orange-500 to-amber-500 text-white sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium">Turma</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Curso</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Disciplinas</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Alunos</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredTurmas.map((turma) => (
                  <tr key={turma.id} className="hover:bg-orange-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{turma.name}</div>
                      <div className="text-sm text-gray-500">{turma.year} - {turma.semester}º {periodLabel} - {turma.shift}</div>
                      {(turma.start_date || turma.end_date) && (
                        <div className="text-xs text-gray-400 mt-0.5">
                          {turma.start_date && <>Início: {new Date(turma.start_date + 'T12:00:00').toLocaleDateString('pt-BR')}</>}
                          {turma.start_date && turma.end_date && ' • '}
                          {turma.end_date && <>Término: {new Date(turma.end_date + 'T12:00:00').toLocaleDateString('pt-BR')}</>}
                        </div>
                      )}
                      {turma.portal_inscricao_ativa && (
                        <div className="text-xs text-teal-700 mt-1">
                          Inscrição no portal:{' '}
                          {(Array.isArray(turma.portal_inscricao_turma_origem_ids)
                            ? turma.portal_inscricao_turma_origem_ids.length
                            : 0)}{' '}
                          turma(s) de origem
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">{getCourseNameById(turma.course_id)}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 max-w-[200px]" title={getDisciplinaNamesForTurma(turma)}>{getDisciplinaNamesForTurma(turma)}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {(() => {
                        const breakdown = getTurmaEnrollmentBreakdown(turma);
                        return (
                          <div>
                            <div>{getEnrolledStudents(turma).length}/{turma.max_students || 40}</div>
                            <div className="text-xs text-gray-500 mt-1">
                              Completo: {breakdown.completeCount} · Por disciplina: {breakdown.byDisciplinaCount}
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        turma.status === 'ativa' ? 'bg-green-100 text-green-800' :
                        turma.status === 'concluida' ? 'bg-blue-100 text-blue-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {turma.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2 flex-wrap">
                        <button
                          onClick={() => { setSelectedTurmaForAlunos(turma); setShowAlunosModal(true); }}
                          className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
                        >
                          Ver alunos
                        </button>
                        <button
                          type="button"
                          onClick={() => openDisciplinasModal(turma)}
                          className="px-3 py-1 text-sm bg-amber-100 text-amber-900 rounded hover:bg-amber-200"
                          title="Ajustar em quais disciplinas da turma cada aluno está matriculado"
                        >
                          Matrícula em disciplinas
                        </button>
                        <button
                          onClick={() => handleGenerateDiarioClassePdf(turma.id, turma.name)}
                          disabled={generatingDiarioId === turma.id}
                          className="px-3 py-1 text-sm bg-purple-100 text-purple-700 rounded hover:bg-purple-200 disabled:opacity-50"
                        >
                          {generatingDiarioId === turma.id ? 'Gerando...' : '📓 Diário'}
                        </button>
                        <button
                          onClick={() => handleEdit(turma)}
                          className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        >
                          Editar
                        </button>
                        {canDeleteClasses && (
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(turma)}
                            className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                          >
                            Excluir
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: listagem de alunos da turma */}
      {showAlunosModal && selectedTurmaForAlunos && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                  Alunos da turma: {selectedTurmaForAlunos.name}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {getEnrolledStudents(selectedTurmaForAlunos).length} aluno(s) matriculado(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowStatusSettings(true)}
                  className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                  title="Configurar status"
                >
                  ⚙️ Status
                </button>
                <button
                  type="button"
                  onClick={() => { setShowAlunosModal(false); setSelectedTurmaForAlunos(null); setStatusFilterId(''); }}
                  className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400"
                  aria-label="Fechar"
                >
                  ✕
                </button>
              </div>
            </div>
            
            {/* Filtro por status */}
            <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm text-gray-600 dark:text-gray-400">Filtrar:</span>
                <button
                  type="button"
                  onClick={() => setStatusFilterId('')}
                  className={`px-3 py-1 text-sm rounded-full transition-all ${
                    statusFilterId === '' 
                      ? 'bg-gray-800 text-white dark:bg-white dark:text-gray-800' 
                      : 'bg-white dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-500 border border-gray-300 dark:border-gray-500'
                  }`}
                >
                  Todos
                </button>
                {enrollmentStatuses.map(status => (
                  <button
                    key={status.id}
                    type="button"
                    onClick={() => setStatusFilterId(status.id)}
                    className={`px-3 py-1 text-sm rounded-full transition-all border-2 ${
                      statusFilterId === status.id 
                        ? 'ring-2 ring-offset-1 ring-blue-500' 
                        : ''
                    }`}
                    style={{
                      backgroundColor: statusFilterId === status.id ? status.color : status.color + '30',
                      borderColor: status.color,
                      color: statusFilterId === status.id ? '#fff' : status.color
                    }}
                  >
                    {status.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {(() => {
                const allStudents = getEnrolledStudents(selectedTurmaForAlunos);
                const filteredStudents = statusFilterId 
                  ? allStudents.filter(s => s.statusId === statusFilterId)
                  : allStudents;
                const breakdown = getTurmaEnrollmentBreakdown(selectedTurmaForAlunos);
                
                if (allStudents.length === 0) {
                  return <p className="text-gray-500 text-center py-6">Nenhum aluno matriculado nesta turma.</p>;
                }
                
                if (filteredStudents.length === 0) {
                  return <p className="text-gray-500 text-center py-6">Nenhum aluno com este status.</p>;
                }

                return (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 bg-white dark:bg-gray-900">
                      <div className="text-sm text-gray-700 dark:text-gray-200">
                        <strong>Curso completo:</strong> {breakdown.completeCount} aluno(s) ·{' '}
                        <strong>Por disciplina:</strong> {breakdown.byDisciplinaCount} aluno(s)
                      </div>
                      {breakdown.disciplinaToStudents.size > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {Array.from(breakdown.disciplinaToStudents.entries()).map(([did, names]) => (
                            <span
                              key={did}
                              className="inline-flex px-2 py-1 text-xs rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                              title={names.join(', ')}
                            >
                              {getDisciplinaNameById(did)}: {names.length}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  <ul className="space-y-2">
                    {filteredStudents.map((s) => (
                      <li
                        key={s.enrollmentId || canonicalStudentKey(s.id, studentsFromTable)}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2 px-3 rounded-lg bg-gray-50 dark:bg-gray-700"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-8 h-8 shrink-0 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-sm font-medium">
                            {s.name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <span className="font-medium text-gray-800 dark:text-white">{s.name}</span>
                            {(() => {
                              const scope = getStudentScopeInTurma(selectedTurmaForAlunos, s);
                              if (scope.mode === 'complete') {
                                return (
                                  <div className="text-xs mt-0.5">
                                    <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200">
                                      Curso completo
                                    </span>
                                  </div>
                                );
                              }
                              return (
                                <div className="text-xs mt-0.5 text-amber-700 dark:text-amber-200">
                                  Por disciplina: {scope.disciplinaIds.map((id) => getDisciplinaNameById(id)).join(', ')}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                        <div className="flex items-center gap-3.5 shrink-0 ml-auto sm:ml-0">
                          {(() => {
                            const mod = enrollmentProgramDisplayForStudent(selectedTurmaForAlunos, s);
                            const attendance = enrollmentAttendanceDisplayForStudent(selectedTurmaForAlunos, s);
                            return (
                              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                <span
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border"
                                  style={{
                                    backgroundColor: `${mod.color}26`,
                                    color: mod.color,
                                    borderColor: `${mod.color}55`,
                                  }}
                                  title="Tipo de curso contratado"
                                >
                                  {mod.label}
                                </span>
                                <span
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border"
                                  style={{
                                    backgroundColor: `${attendance.color}26`,
                                    color: attendance.color,
                                    borderColor: `${attendance.color}55`,
                                  }}
                                  title="Formato de realização"
                                >
                                  {attendance.label}
                                </span>
                              </div>
                            );
                          })()}
                          <EnrollmentStatusBadge statusId={s.statusId} size="sm" />
                          {s.enrollmentId && (
                            <button
                              type="button"
                              onClick={() => setChangeStatusModal({
                                enrollmentId: s.enrollmentId!,
                                studentName: s.name,
                                currentStatusId: s.statusId || null,
                                turmaId: selectedTurmaForAlunos.id
                              })}
                              className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 whitespace-nowrap"
                            >
                              Alterar Status
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Modal: matrícula por disciplina (sincroniza students, student_enrollments e usuário quando aplicável) */}
      {disciplinasModalTurma && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                  Matrícula em disciplinas — {disciplinasModalTurma.name}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  O mesmo ajuste feito em Usuários: altera <code className="text-xs bg-gray-100 dark:bg-gray-700 px-1 rounded">students</code>,{' '}
                  <code className="text-xs bg-gray-100 dark:bg-gray-700 px-1 rounded">student_enrollments</code> e o portal do aluno.
                </p>
                <p className="text-sm text-amber-800 dark:text-amber-200 mt-2 bg-amber-50 dark:bg-amber-900/30 px-2 py-1.5 rounded">
                  Nenhuma disciplina marcada = acesso a <strong>todas</strong> as disciplinas desta turma (regra da agenda e materiais).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDisciplinasModalTurma(null)}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 shrink-0"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 space-y-4">
              {getEnrolledStudents(disciplinasModalTurma).length === 0 ? (
                <p className="text-gray-500 text-center py-8">Nenhum aluno matriculado nesta turma.</p>
              ) : (
                getEnrolledStudents(disciplinasModalTurma).map((es) => {
                  const sid = resolveStudentRecordId(es, studentsFromTable);
                  const turmaDiscIds = getTurmaDisciplinaIds(disciplinasModalTurma);
                  if (!sid) {
                    return (
                      <div
                        key={es.id}
                        className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-900/20 px-3 py-2 text-sm text-amber-900 dark:text-amber-100"
                      >
                        <span className="font-medium">{es.name}</span>
                        {' — '}
                        não há linha correspondente em alunos (<code className="text-xs">students</code>) para sincronizar. Verifique o cadastro em Usuários.
                      </div>
                    );
                  }
                  const selected = new Set(disciplinasDraft[sid] || []);
                  const enrollmentScope = getStudentScopeInTurma(disciplinasModalTurma, es);
                  const isCanceled = isEnrollmentStatusCanceled(es.statusId, enrollmentStatusIdToName);
                  return (
                    <div
                      key={sid}
                      className={`rounded-lg border p-3 ${
                        isCanceled
                          ? 'border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-900/20 opacity-90'
                          : 'border-gray-200 dark:border-gray-600 bg-gray-50/80 dark:bg-gray-700/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 flex-1">
                          <span className="font-medium text-gray-900 dark:text-white">{es.name}</span>
                          <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                            <span className="text-gray-500 dark:text-gray-400">Status da matrícula:</span>
                            <EnrollmentStatusBadge statusId={es.statusId} size="sm" />
                          </span>
                          <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                            <span className="text-gray-500 dark:text-gray-400">Tipo de matrícula:</span>
                            {enrollmentScope.mode === 'complete' ? (
                              <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200 font-medium">
                                Completa
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 font-medium">
                                Por disciplina
                              </span>
                            )}
                          </span>
                        </div>
                        {!isCanceled && (
                          <div className="flex flex-wrap gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setAllDisciplinasForStudent(sid, turmaDiscIds, true)}
                              className="px-2 py-0.5 text-xs bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded hover:bg-gray-100 dark:hover:bg-gray-500"
                            >
                              Marcar todas
                            </button>
                            <button
                              type="button"
                              onClick={() => setAllDisciplinasForStudent(sid, turmaDiscIds, false)}
                              className="px-2 py-0.5 text-xs bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded hover:bg-gray-100 dark:hover:bg-gray-500"
                              title="Lista vazia = acesso a todas as disciplinas da turma"
                            >
                              Limpar (todas)
                            </button>
                          </div>
                        )}
                      </div>
                      {isCanceled && (
                        <p className="text-xs text-red-700 dark:text-red-300 mb-2">
                          Matrícula cancelada — não é possível alterar as disciplinas deste aluno.
                        </p>
                      )}
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {turmaDiscIds.map((did) => (
                          <label
                            key={did}
                            className={`inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 ${
                              isCanceled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="rounded border-gray-300 text-orange-600 focus:ring-orange-500 disabled:opacity-50"
                              checked={selected.has(did)}
                              disabled={isCanceled}
                              onChange={() => toggleDisciplinaForStudent(sid, did, isCanceled)}
                            />
                            {getDisciplinaNameById(did)}
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisciplinasModalTurma(null)}
                disabled={disciplinasSaving}
                className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveDisciplinasModal}
                disabled={disciplinasSaving || getEnrolledStudents(disciplinasModalTurma).length === 0}
                className="px-4 py-2 text-sm bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600 disabled:opacity-50"
              >
                {disciplinasSaving ? 'Salvando…' : 'Salvar alterações'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Alterar Status */}
      <ChangeEnrollmentStatusModal
        isOpen={!!changeStatusModal}
        onClose={() => setChangeStatusModal(null)}
        onSuccess={() => loadData()}
        enrollmentId={changeStatusModal?.enrollmentId || ''}
        studentName={changeStatusModal?.studentName || ''}
        currentStatusId={changeStatusModal?.currentStatusId}
        currentTurmaId={changeStatusModal?.turmaId || ''}
      />

      {/* Modal: Configurar Status */}
      <EnrollmentStatusSettings
        isOpen={showStatusSettings}
        onClose={() => { setShowStatusSettings(false); loadData(); }}
      />

      {turmas.length > 0 && filteredTurmas.length === 0 && (
        <p className="text-center text-gray-500 py-4">Nenhum resultado com os filtros aplicados.</p>
      )}

      <ConfirmActionModal
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Excluir turma"
        message={
          deleteConfirm ? (
            <p>
              {deleteConfirm.enrolled > 0 ? (
                <>A turma &quot;{deleteConfirm.turmaName}&quot; possui {deleteConfirm.enrolled} aluno(s) matriculado(s). Tem certeza que deseja excluir?</>
              ) : (
                <>Tem certeza que deseja excluir a turma &quot;{deleteConfirm.turmaName}&quot;?</>
              )}
            </p>
          ) : null
        }
        confirmLabel="Excluir"
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
      />
    </div>
  );
}
