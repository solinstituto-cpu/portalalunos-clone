import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  AcademicCapIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  CalculatorIcon,
  ArrowDownTrayIcon,
  DocumentArrowDownIcon,
  PencilSquareIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { getDisciplinas, getTurmas, getStudents, getGrades, getAllEnrollments, getEnrollmentStatuses, getCourses, getEvents, eventMatchesStudentEnrollments } from '../lib/supabaseService';
import type { DisciplinaItem, TurmaItem, StudentItem, StudentEnrollment, CourseItem, EventItem } from '../lib/supabaseService';
import { resolveLaunchAllowedStatusIds, studentAllowedForNotasLaunch } from '../lib/enrollmentLaunchFilter';
import {
  getPracticalGrades,
  upsertPracticalGrade,
  deletePracticalGrade,
  calculateStudentGrade,
  filterManualProvaGradesForDisciplina,
  pickManualProvaScoreFromLoadedGrades,
  mergeStudentGradeSummaryWithManualProva,
  type PracticalGrade,
  type StudentGradeSummary
} from '../features/exercicios';
import {
  parseNotasCSV,
  previewNotasImport,
  runNotasImport,
  type NotaImportPreview,
  type NotaImportOptions,
} from '../features/frequencia/importNotasService';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import jsPDF from 'jspdf';

const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function turmaHasDisciplina(t: TurmaItem, disciplinaId: string): boolean {
  if (!disciplinaId) return false;
  if (t.disciplina_id === disciplinaId) return true;
  const ids = t.disciplina_ids;
  if (ids && ids.length > 0) return ids.includes(disciplinaId);
  return false;
}

/**
 * Matrícula compatível com o filtro de notas práticas (igual à ideia de agenda/eventos):
 * `disciplina_ids` vazio = todas as disciplinas daquela matrícula; senão tem de incluir a disciplina.
 */
function enrollmentMatchesDisciplinaFilter(
  e: StudentEnrollment,
  disciplinaId: string,
  cursoId: string,
  turmaFilterId: string
): boolean {
  if (turmaFilterId && e.turma_id !== turmaFilterId) return false;
  if (cursoId && e.course_id !== cursoId) return false;
  const discs = Array.isArray(e.disciplina_ids) ? e.disciplina_ids : [];
  if (discs.length > 0 && !discs.includes(disciplinaId)) return false;
  return true;
}

function enrollmentBelongsToStudent(e: StudentEnrollment, student: StudentItem): boolean {
  if (e.student_id === student.id) return true;
  if (student.user_id && e.student_id === student.user_id) return true;
  if (student.user_id && e.user_id === student.user_id) return true;
  return false;
}

function gradeRowMatchesCursoTurma(
  g: { turma_id?: string | null },
  selectedCurso: string,
  selectedTurma: string,
  turmas: TurmaItem[]
): boolean {
  if (selectedTurma) {
    if (!g.turma_id || g.turma_id !== selectedTurma) return false;
  }
  if (!selectedCurso) return true;
  if (!g.turma_id) return true;
  const t = turmas.find((x) => x.id === g.turma_id);
  if (!t?.course_id) return true;
  return t.course_id === selectedCurso;
}

function practicalGradeMatchesStudent(g: { student_id: string }, student: StudentItem): boolean {
  if (g.student_id === student.id) return true;
  if (student.user_id && g.student_id === student.user_id) return true;
  return false;
}

function resolveStudentContextTurmaId(
  student: StudentItem,
  allEnrollments: StudentEnrollment[],
  selectedDisciplina: string,
  selectedCurso: string,
  selectedTurma: string
): string | null {
  const mine = allEnrollments.filter((e) => enrollmentBelongsToStudent(e, student));
  const inScope = mine.filter((e) =>
    enrollmentMatchesDisciplinaFilter(e, selectedDisciplina, selectedCurso, selectedTurma)
  );
  if (inScope.length > 0) return inScope[0].turma_id || null;
  if (selectedTurma) return selectedTurma;
  return student.turma_id || (student.turma_ids && student.turma_ids[0]) || null;
}

type NotasPraticasStudentFilterCtx = {
  selectedDisciplina: string;
  selectedCurso: string;
  selectedTurma: string;
  allEnrollments: StudentEnrollment[];
  turmas: TurmaItem[];
  launchAllowedStatusIds: Set<string>;
  filterText: string;
};

/** Lista de alunos para a tela de notas práticas (matrícula, turma ou nota migrada em `practicalGradesIn`). */
function filterNotasPraticasStudentsList(
  students: StudentItem[],
  practicalGradesIn: PracticalGrade[],
  ctx: NotasPraticasStudentFilterCtx
): StudentItem[] {
  const {
    selectedDisciplina,
    selectedCurso,
    selectedTurma,
    allEnrollments,
    turmas,
    launchAllowedStatusIds,
    filterText,
  } = ctx;

  if (!selectedDisciplina) return [];

  let filtered = students.filter((student) => {
    const byEnrollment = allEnrollments.some(
      (e) =>
        enrollmentBelongsToStudent(e, student) &&
        enrollmentMatchesDisciplinaFilter(e, selectedDisciplina, selectedCurso, selectedTurma)
    );
    if (byEnrollment) return true;

    const turmaMetaIds = new Set<string>();
    for (const t of turmas) {
      if (!turmaHasDisciplina(t, selectedDisciplina)) continue;
      if (selectedCurso && t.course_id && t.course_id !== selectedCurso) continue;
      turmaMetaIds.add(t.id);
    }
    const sturmas = [student.turma_id, ...(student.turma_ids || [])].filter(Boolean) as string[];
    if (selectedTurma) {
      if (turmaMetaIds.has(selectedTurma) && sturmas.includes(selectedTurma)) return true;
    } else if (sturmas.some((tid) => turmaMetaIds.has(tid))) {
      return true;
    }

    const byMigratedGrade = practicalGradesIn.some(
      (g) =>
        practicalGradeMatchesStudent(g, student) &&
        g.disciplina_id === selectedDisciplina &&
        gradeRowMatchesCursoTurma(g, selectedCurso, selectedTurma, turmas)
    );
    return byMigratedGrade;
  });

  if (launchAllowedStatusIds.size > 0) {
    filtered = filtered.filter((s) => {
      if (studentAllowedForNotasLaunch(s, allEnrollments, selectedTurma, launchAllowedStatusIds)) {
        return true;
      }
      return practicalGradesIn.some(
        (g) =>
          practicalGradeMatchesStudent(g, s) &&
          g.disciplina_id === selectedDisciplina &&
          gradeRowMatchesCursoTurma(g, selectedCurso, selectedTurma, turmas)
      );
    });
  }

  if (filterText.trim()) {
    const search = filterText.toLowerCase();
    filtered = filtered.filter(
      (s) =>
        s.name?.toLowerCase().includes(search) ||
        s.cpf?.includes(search) ||
        s.email?.toLowerCase().includes(search)
    );
  }

  return filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export default function NotasPraticas() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  // Data
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [practicalGrades, setPracticalGrades] = useState<PracticalGrade[]>([]);
  const [calculatedGrades, setCalculatedGrades] = useState<Map<string, StudentGradeSummary>>(new Map());
  const [events, setEvents] = useState<EventItem[]>([]);
  const [minAvg, setMinAvg] = useState(7);
  const [minFreq, setMinFreq] = useState(75);

  // Filters (cascata: curso → disciplina → turma)
  const [selectedCurso, setSelectedCurso] = useState('');
  const [selectedDisciplina, setSelectedDisciplina] = useState('');
  const [selectedTurma, setSelectedTurma] = useState('');
  const didApplyDefaultFilters = useRef(false);
  const [filterText, setFilterText] = useState('');
  const [statsFilter, setStatsFilter] = useState<'approved' | 'recovery' | 'reproved' | 'in_progress' | 'pending' | null>(null);

  // Edit state
  const [editingStudent, setEditingStudent] = useState<string | null>(null);
  const [editGrade, setEditGrade] = useState('');
  const [editObservations, setEditObservations] = useState('');

  // Import
  const [importSectionOpen, setImportSectionOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<NotaImportPreview[] | null>(null);
  const [importOptions, setImportOptions] = useState<NotaImportOptions>({
    createMissingCourse: true,
    createMissingTurma: true,
    createMissingDisciplina: true,
  });
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: string[]; created?: { courses: number; turmas: number; disciplinas: number }; enrollments?: number } | null>(null);
  const [refreshGradesTrigger, setRefreshGradesTrigger] = useState(0);
  const [allEnrollments, setAllEnrollments] = useState<StudentEnrollment[]>([]);
  const [launchAllowedStatusIds, setLaunchAllowedStatusIds] = useState<Set<string>>(new Set());

  // ============= LOAD DATA =============
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [disciplinasData, turmasData, studentsData, enrollmentsData, enrollmentStatuses, coursesData, eventsData, settings] = await Promise.all([
        getDisciplinas(),
        getTurmas(),
        getStudents(),
        getAllEnrollments(),
        getEnrollmentStatuses(),
        getCourses(),
        getEvents(),
        getSchoolSettings(),
      ]);

      const { ids: allowedIds } = resolveLaunchAllowedStatusIds(enrollmentStatuses);
      setLaunchAllowedStatusIds(allowedIds);
      setAllEnrollments(enrollmentsData);
      
      // Disciplinas em que a nota prática faz sentido (prática ou mista; não só prova)
      const withPractical = disciplinasData.filter(
        (d: DisciplinaItem) =>
          d.has_practical_grade && d.grade_composition !== 'prova_only'
      );
      setDisciplinas(withPractical);
      setTurmas(turmasData);
      setStudents(studentsData);
      setCourses(coursesData);
      setEvents(eventsData);
      setMinAvg(settings?.min_average_approval ?? 7);
      setMinFreq(settings?.min_frequency_approval ?? 75);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const cursosComPratica = useMemo(() => {
    const ids = new Set(
      disciplinas.map((d) => d.course_id).filter((id): id is string => Boolean(id))
    );
    return courses
      .filter((c) => c.status !== 'inactive' && ids.has(c.id))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [courses, disciplinas]);

  const disciplinasOptions = useMemo(() => {
    if (!selectedCurso) return disciplinas;
    return disciplinas.filter((d) => d.course_id === selectedCurso);
  }, [disciplinas, selectedCurso]);

  const turmasOptions = useMemo(() => {
    if (!selectedDisciplina) return [];
    const byMeta = turmas.filter((t) => {
      if (!turmaHasDisciplina(t, selectedDisciplina)) return false;
      if (selectedCurso && t.course_id && t.course_id !== selectedCurso) return false;
      return true;
    });
    if (byMeta.length > 0) {
      return byMeta.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
    }
    const turmaIdsFromEnrollments = new Set<string>();
    for (const e of allEnrollments) {
      if (!enrollmentMatchesDisciplinaFilter(e, selectedDisciplina, selectedCurso, '')) continue;
      if (e.turma_id) turmaIdsFromEnrollments.add(e.turma_id);
    }
    for (const g of practicalGrades) {
      if (g.disciplina_id !== selectedDisciplina || !g.turma_id) continue;
      if (!gradeRowMatchesCursoTurma(g, selectedCurso, '', turmas)) continue;
      turmaIdsFromEnrollments.add(g.turma_id);
    }
    return turmas
      .filter((t) => turmaIdsFromEnrollments.has(t.id))
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
  }, [turmas, selectedDisciplina, selectedCurso, allEnrollments, practicalGrades]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /** Primeira carga: como antes — todos os cursos + primeira disciplina com nota prática. */
  useEffect(() => {
    if (didApplyDefaultFilters.current || disciplinas.length === 0) return;
    didApplyDefaultFilters.current = true;
    setSelectedCurso('');
    setSelectedDisciplina(disciplinas[0].id);
  }, [disciplinas]);

  const handleCursoChange = (cursoId: string) => {
    setSelectedCurso(cursoId);
    const opts = cursoId ? disciplinas.filter((d) => d.course_id === cursoId) : disciplinas;
    setSelectedDisciplina((prev) =>
      prev && opts.some((d) => d.id === prev) ? prev : opts[0]?.id || disciplinas[0]?.id || ''
    );
    setSelectedTurma('');
  };

  /** Turma selecionada deve existir nas turmas que oferecem a disciplina (e o curso, se filtrado). */
  useEffect(() => {
    setSelectedTurma((prev) => {
      if (turmasOptions.some((t) => t.id === prev)) return prev;
      return '';
    });
  }, [turmasOptions]);

  useEffect(() => {
    setStatsFilter(null);
  }, [selectedDisciplina, selectedTurma, selectedCurso]);

  // ============= HELPERS =============
  const getTurmaName = (id?: string) => turmas.find(t => t.id === id)?.name || '-';

  const studentFilterCtx: NotasPraticasStudentFilterCtx = useMemo(
    () => ({
      selectedDisciplina,
      selectedCurso,
      selectedTurma,
      allEnrollments,
      turmas,
      launchAllowedStatusIds,
      filterText,
    }),
    [
      selectedDisciplina,
      selectedCurso,
      selectedTurma,
      allEnrollments,
      turmas,
      launchAllowedStatusIds,
      filterText,
    ]
  );

  const getFilteredStudents = useCallback(
    () => filterNotasPraticasStudentsList(students, practicalGrades, studentFilterCtx),
    [students, practicalGrades, studentFilterCtx]
  );

  // Load practical grades when filters change (depois de getFilteredStudents — usa a mesma base de alunos)
  useEffect(() => {
    const loadGrades = async () => {
      if (!selectedDisciplina) {
        setPracticalGrades([]);
        return;
      }

      const grades = await getPracticalGrades({
        disciplina_id: selectedDisciplina,
        turma_id: selectedTurma || undefined,
      });
      setPracticalGrades(grades);
      const allGrades = await getGrades();
      const turmaCourseId = turmas.find((t) => t.id === selectedTurma)?.course_id;
      const manualGradesForDisc = filterManualProvaGradesForDisciplina(allGrades, selectedDisciplina);

      const filteredStudents = filterNotasPraticasStudentsList(students, grades, studentFilterCtx);
      const gradesMap = new Map<string, StudentGradeSummary>();

      for (const student of filteredStudents) {
        try {
          const calculated = await calculateStudentGrade(student.id, selectedDisciplina);
          if (calculated) {
            const manualProva = pickManualProvaScoreFromLoadedGrades(manualGradesForDisc, student, {
              turmaCourseId: turmaCourseId || null,
            });
            gradesMap.set(student.id, mergeStudentGradeSummaryWithManualProva(calculated, manualProva));
          }
        } catch (e) {
          console.error(`Error calculating grade for student ${student.id}:`, e);
        }
      }
      setCalculatedGrades(gradesMap);
    };

    loadGrades();
  }, [students, refreshGradesTrigger, studentFilterCtx]);

  const baseFilteredStudents = getFilteredStudents();

  const getStudentPracticalGrade = (student: StudentItem): PracticalGrade | undefined => {
    const rows = practicalGrades.filter(
      (g) => practicalGradeMatchesStudent(g, student) && g.disciplina_id === selectedDisciplina
    );
    if (rows.length === 0) return undefined;

    const contextTurmaId = resolveStudentContextTurmaId(
      student,
      allEnrollments,
      selectedDisciplina,
      selectedCurso,
      selectedTurma
    );

    if (contextTurmaId) {
      const byContext = rows.find((g) => g.turma_id === contextTurmaId);
      if (byContext) return byContext;
    }
    if (selectedTurma) {
      const bySelectedTurma = rows.find((g) => g.turma_id === selectedTurma);
      if (bySelectedTurma) return bySelectedTurma;
    }
    if (selectedCurso) {
      const byCurso = rows.find((g) => {
        if (!g.turma_id) return false;
        const t = turmas.find((x) => x.id === g.turma_id);
        return !!t && t.course_id === selectedCurso;
      });
      if (byCurso) return byCurso;
    }
    return rows[0];
  };

  const getNotaForStats = (studentId: string): number | null => {
    const calc = calculatedGrades.get(studentId);
    if (calc?.media_final != null && !Number.isNaN(calc.media_final)) return calc.media_final;
    const student = baseFilteredStudents.find((s) => s.id === studentId);
    const prac = student ? getStudentPracticalGrade(student) : undefined;
    if (prac?.grade != null && !Number.isNaN(prac.grade)) return prac.grade;
    return null;
  };

  type PracticalStudentStatus = 'aprovado' | 'recuperacao' | 'reprovado' | 'em_andamento' | 'pendente';

  const practicalStatusByStudent = useMemo(() => {
    const out = new Map<string, PracticalStudentStatus>();
    if (!selectedDisciplina) return out;

    for (const student of baseFilteredStudents) {
      const calc = calculatedGrades.get(student.id);
      const notaFinal = calc?.media_final ?? null;
      const hasEvidence = calc != null;

      const mine = allEnrollments.filter((e) => enrollmentBelongsToStudent(e, student));
      const enrolledCourseIds =
        mine.length > 0
          ? [...new Set(mine.map((e) => e.course_id).filter(Boolean))]
          : [selectedCurso].filter(Boolean);
      const enrolledTurmaIds =
        mine.length > 0
          ? new Set(mine.map((e) => e.turma_id).filter(Boolean))
          : new Set([student.turma_id, ...(student.turma_ids || [])].filter(Boolean) as string[]);

      const inScope = (ev: EventItem) => {
        if (mine.length > 0) return eventMatchesStudentEnrollments(ev, mine);
        if (enrolledTurmaIds.size > 0) return enrolledTurmaIds.has(ev.turma_id || '');
        return enrolledCourseIds.includes(ev.course_id || '');
      };
      const disciplinaEvents = events.filter(
        (e) => e.disciplina_id === selectedDisciplina && e.status === 'concluido' && inScope(e)
      );
      const hasConcludedClass = disciplinaEvents.length > 0;

      let present = 0;
      let absent = 0;
      for (const ev of disciplinaEvents) {
        const att = (ev.attendance_list || []).find(
          (a: { studentId?: string }) => a.studentId === student.id || (student.user_id && a.studentId === student.user_id)
        );
        if (att?.present) present++;
        else if (att?.present === false) absent++;
      }
      const totalCalls = present + absent;
      const freqPct = totalCalls > 0 ? Math.round((present / totalCalls) * 100) : 100;

      let status: PracticalStudentStatus = hasConcludedClass ? 'em_andamento' : 'pendente';
      if (hasEvidence && notaFinal != null) {
        if (notaFinal >= minAvg && freqPct >= minFreq) status = 'aprovado';
        else if (notaFinal >= 5 && notaFinal < minAvg && freqPct >= minFreq) status = 'recuperacao';
        else status = 'reprovado';
      }
      out.set(student.id, status);
    }
    return out;
  }, [
    selectedDisciplina,
    baseFilteredStudents,
    calculatedGrades,
    allEnrollments,
    selectedCurso,
    events,
    minAvg,
    minFreq,
  ]);

  const statsData = useMemo(() => {
    let total = 0;
    let aprovados = 0;
    let recuperacao = 0;
    let reprovados = 0;
    let emAndamento = 0;
    let pendentes = 0;
    for (const s of baseFilteredStudents) {
      const st = practicalStatusByStudent.get(s.id) || 'pendente';
      total++;
      if (st === 'aprovado') aprovados++;
      else if (st === 'recuperacao') recuperacao++;
      else if (st === 'reprovado') reprovados++;
      else if (st === 'em_andamento') emAndamento++;
      else pendentes++;
    }
    return { total, aprovados, recuperacao, reprovados, emAndamento, pendentes };
  }, [baseFilteredStudents, practicalStatusByStudent]);

  const displayedStudents = useMemo(() => {
    if (!statsFilter) return baseFilteredStudents;
    return baseFilteredStudents.filter(s => {
      const st = practicalStatusByStudent.get(s.id) || 'pendente';
      switch (statsFilter) {
        case 'approved': return st === 'aprovado';
        case 'recovery': return st === 'recuperacao';
        case 'reproved': return st === 'reprovado';
        case 'in_progress': return st === 'em_andamento';
        case 'pending': return st === 'pendente';
        default: return true;
      }
    });
  }, [baseFilteredStudents, practicalStatusByStudent, statsFilter]);

  const handleStartEdit = (studentId: string) => {
    const student = students.find((s) => s.id === studentId);
    const existing = student ? getStudentPracticalGrade(student) : undefined;
    setEditGrade(existing?.grade?.toString() || '');
    setEditObservations(existing?.observations || '');
    setEditingStudent(studentId);
  };

  const handleSaveGrade = async (studentId: string) => {
    if (!selectedDisciplina) return;

    setSaving(studentId);
    try {
      const trimmed = editGrade.trim();
      let ok = false;
      if (!trimmed) {
        // Permite "salvar em branco": remove a nota prática existente.
        const student = students.find((s) => s.id === studentId);
        const existing = student ? getStudentPracticalGrade(student) : undefined;
        ok = existing ? await deletePracticalGrade(existing.id) : true;
      } else {
        const gradeValue = parseFloat(trimmed);
        if (Number.isNaN(gradeValue) || gradeValue < 0 || gradeValue > 10) {
          alert('Digite uma nota válida entre 0 e 10, ou deixe em branco para remover.');
          return;
        }
        const student = students.find((s) => s.id === studentId);
        const contextTurmaId = student
          ? resolveStudentContextTurmaId(student, allEnrollments, selectedDisciplina, selectedCurso, selectedTurma)
          : null;
        const result = await upsertPracticalGrade({
          student_id: studentId,
          disciplina_id: selectedDisciplina,
          turma_id: contextTurmaId || selectedTurma || undefined,
          grade: gradeValue,
          observations: editObservations || undefined
        });
        ok = !!result;
      }

      if (ok) {
        // Reload grades
        const grades = await getPracticalGrades({
          disciplina_id: selectedDisciplina,
          turma_id: selectedTurma || undefined
        });
        setPracticalGrades(grades);
        setRefreshGradesTrigger((t) => t + 1);

        setEditingStudent(null);
      } else {
        alert('Erro ao salvar nota');
      }
    } finally {
      setSaving(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingStudent(null);
    setEditGrade('');
    setEditObservations('');
  };

  const handleRemoveGrade = async (studentId: string) => {
    if (!selectedDisciplina) return;
    const student = students.find((s) => s.id === studentId);
    const existing = student ? getStudentPracticalGrade(student) : undefined;
    if (!existing?.id) {
      setEditGrade('');
      setEditingStudent(null);
      return;
    }

    setSaving(studentId);
    try {
      const ok = await deletePracticalGrade(existing.id);
      if (!ok) {
        alert('Erro ao remover nota');
        return;
      }

      const grades = await getPracticalGrades({
        disciplina_id: selectedDisciplina,
        turma_id: selectedTurma || undefined
      });
      setPracticalGrades(grades);
      setRefreshGradesTrigger((t) => t + 1);
      setEditGrade('');
      setEditObservations('');
      setEditingStudent(null);
    } finally {
      setSaving(null);
    }
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportResult(null);
    try {
      const text = await file.text();
      const rows = parseNotasCSV(text);
      if (rows.length === 0) {
        setImportPreview(null);
        alert('Nenhuma linha válida. Formato: aluno;disciplina;turma;curso;nota;tipo (curso opcional, tipo: pratica ou prova)');
        return;
      }
      const preview = await previewNotasImport(rows);
      setImportPreview(preview);
    } catch (err) {
      console.error(err);
      setImportPreview(null);
      alert('Erro ao ler o arquivo.');
    }
  };

  const handleRunNotasImport = async () => {
    if (!importPreview || importPreview.filter((p) => !p.error).length === 0) {
      alert('Nenhuma linha válida para importar.');
      return;
    }
    setImporting(true);
    setImportResult(null);
    try {
      const result = await runNotasImport(
        importPreview.filter((p) => !p.error).map((p) => p.row),
        importOptions
      );
      setImportResult(result);
      await loadData();
      setRefreshGradesTrigger((t) => t + 1);
      if (result.imported > 0) alert(`Importação concluída! ${result.imported} notas importadas.`);
    } catch (err) {
      console.error(err);
      alert('Erro ao importar.');
    }
    setImporting(false);
  };

  const getGradeColor = (grade: number | null | undefined): string => {
    if (grade == null) return 'text-gray-400';
    if (grade >= 7) return 'text-green-600';
    if (grade >= 5) return 'text-yellow-600';
    return 'text-red-600';
  };

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Aluno', 'Email', 'Turma', 'Nota Prática', 'Nota Prova', 'Bônus', 'Nota Final', 'Status', 'Observações'];
    const dataRows = displayedStudents.map((student) => {
      const practicalGrade = getStudentPracticalGrade(student);
      const calculated = calculatedGrades.get(student.id);
      const st = practicalStatusByStudent.get(student.id) || 'pendente';
      const statusLabel =
        st === 'aprovado'
          ? 'Aprovado'
          : st === 'recuperacao'
            ? 'Recuperação'
            : st === 'reprovado'
              ? 'Reprovado'
              : st === 'em_andamento'
                ? 'Em andamento'
                : 'Pendente';
      return [
        student.name || '',
        student.email || '',
        getTurmaName(student.turma_id),
        practicalGrade?.grade != null ? fmt.format(practicalGrade.grade) : '-',
        calculated?.nota_prova != null ? fmt.format(calculated.nota_prova) : '-',
        (calculated?.total_bonus ?? 0) > 0 ? `+${fmt.format(calculated!.total_bonus)}` : '-',
        calculated?.media_final != null ? fmt.format(calculated.media_final) : '-',
        statusLabel,
        practicalGrade?.observations || '',
      ];
    });
    const csv =
      BOM +
      [headers.join(';'), ...dataRows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `notas_praticas_${currentDisciplina?.name?.replace(/\s+/g, '_') || 'relatorio'}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportPDF = async () => {
    const settings = await getSchoolSettings();
    const institutionName = settings?.name || 'Instituição de Ensino';
    const logoData = settings?.logo_url && (settings.logo_url.startsWith('data:image') || settings.logo_url.startsWith('data:application')) ? settings.logo_url : null;

    const doc = new jsPDF();
    const pageW = doc.internal.pageSize.width;
    const pageH = doc.internal.pageSize.height;
    const margin = 16;
    let y = 0;

    // Cabeçalho institucional: faixa laranja/âmbar + logo + nome
    doc.setFillColor(194, 65, 12);
    doc.rect(0, 0, pageW, 40, 'F');
    doc.setFillColor(234, 88, 12);
    doc.rect(0, 40, pageW, 4, 'F');

    if (logoData) {
      try {
        const format = logoData.includes('png') ? 'PNG' : 'JPEG';
        doc.addImage(logoData, format, margin, 6, 28, 28);
      } catch (_) {}
    }

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(institutionName, logoData ? margin + 32 : margin, 16);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('Relatório de Notas Práticas', logoData ? margin + 32 : margin, 24);
    doc.setFontSize(10);
    doc.text(currentDisciplina?.name || 'Relatório', logoData ? margin + 32 : margin, 32);

    y = 52;
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(8);
    doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, margin, y);
    y += 6;
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const filtrosLinha = [
      selectedCurso ? `Curso: ${courses.find((c) => c.id === selectedCurso)?.name || selectedCurso}` : 'Curso: Todos',
      `Disciplina: ${currentDisciplina?.name || '—'}`,
      selectedTurma ? `Turma: ${turmas.find((t) => t.id === selectedTurma)?.name || selectedTurma}` : 'Turma: Todas',
      `Alunos: ${displayedStudents.length}`,
    ].join('  ·  ');
    doc.text(filtrosLinha, margin, y);
    y += 8;
    if (displayedStudents.length > 0) {
      const mediaGeral =
        displayedStudents.reduce((s, st) => s + (calculatedGrades.get(st.id)?.media_final ?? 0), 0) /
        displayedStudents.length;
      doc.setFillColor(240, 253, 244); // green-50
      doc.rect(margin, y - 3, pageW - 2 * margin, 8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(`Total: ${displayedStudents.length} aluno(s)  ·  Média das notas finais: ${fmt.format(mediaGeral)}`, margin + 4, y + 2);
      doc.setFont('helvetica', 'normal');
      y += 12;
    } else {
      y += 4;
    }

    if (displayedStudents.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 100, 100);
      doc.text('Nenhum aluno encontrado com os filtros aplicados.', margin, y);
      doc.save(`notas_praticas_${new Date().toISOString().slice(0, 10)}.pdf`);
      return;
    }

    const colWidths = [42, 28, 18, 18, 14, 20, 42];
    const headers = ['Aluno', 'Turma', 'Prát.', 'Prova', 'Bônus', 'Final', 'Observações'];
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setFillColor(255, 237, 213); // orange-100
    doc.rect(margin, y - 4, pageW - 2 * margin, 8, 'F');
    doc.setDrawColor(253, 186, 116); // orange-300
    doc.setLineWidth(0.2);
    doc.rect(margin, y - 4, pageW - 2 * margin, 8, 'S');
    let x = margin;
    headers.forEach((h, i) => {
      doc.setTextColor(0, 0, 0);
      doc.text(h, x + 2, y + 2);
      x += colWidths[i];
    });
    y += 10;
    doc.setFont('helvetica', 'normal');

    displayedStudents.forEach((student, idx) => {
      if (y > pageH - 28) {
        doc.addPage();
        y = 20;
        doc.setFontSize(8);
        doc.setFillColor(255, 237, 213);
        doc.rect(margin, y - 4, pageW - 2 * margin, 8, 'F');
        doc.rect(margin, y - 4, pageW - 2 * margin, 8, 'S');
        x = margin;
        headers.forEach((h, i) => {
          doc.text(h, x + 2, y + 2);
          x += colWidths[i];
        });
        y += 10;
      }
      const practicalGrade = getStudentPracticalGrade(student);
      const calculated = calculatedGrades.get(student.id);
      if (idx % 2 === 1) {
        doc.setFillColor(249, 250, 251);
        doc.rect(margin, y - 3, pageW - 2 * margin, 7, 'F');
      }
      doc.setTextColor(0, 0, 0);
      const cells = [
        (student.name || '').slice(0, 28),
        (getTurmaName(student.turma_id) || '').slice(0, 16),
        practicalGrade?.grade != null ? fmt.format(practicalGrade.grade) : '-',
        calculated?.nota_prova != null ? fmt.format(calculated.nota_prova) : '-',
        (calculated?.total_bonus ?? 0) > 0 ? `+${fmt.format(calculated!.total_bonus)}` : '-',
        calculated?.media_final != null ? fmt.format(calculated.media_final) : '-',
        (practicalGrade?.observations || '').slice(0, 28),
      ];
      x = margin;
      cells.forEach((cell, i) => {
        doc.text(cell, x + 2, y + 2);
        x += colWidths[i];
      });
      y += 7;
    });

    // Rodapé institucional
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, pageH - 18, pageW - margin, pageH - 18);
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text(
      `Documento gerado em ${new Date().toLocaleString('pt-BR')} · ${institutionName}`,
      pageW / 2,
      pageH - 12,
      { align: 'center' }
    );
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text(
      'Relatório de acompanhamento das notas práticas. Para fins de registro interno da instituição.',
      pageW / 2,
      pageH - 6,
      { align: 'center' }
    );
    doc.save(`notas_praticas_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const currentDisciplina = disciplinas.find(d => d.id === selectedDisciplina);
  const chartData = [
    { label: 'Aprovados', value: statsData.aprovados, key: 'approved' as const, color: 'from-green-500 to-emerald-500' },
    { label: 'Recuperação', value: statsData.recuperacao, key: 'recovery' as const, color: 'from-yellow-500 to-amber-500' },
    { label: 'Reprovados', value: statsData.reprovados, key: 'reproved' as const, color: 'from-red-500 to-rose-500' },
    { label: 'Em andamento', value: statsData.emAndamento, key: 'in_progress' as const, color: 'from-amber-500 to-orange-500' },
    { label: 'Pendentes', value: statsData.pendentes, key: 'pending' as const, color: 'from-gray-400 to-gray-500' },
  ].filter(d => d.value > 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <CalculatorIcon className="w-7 h-7 text-orange-500" />
            Notas Práticas
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Lançamento de notas práticas por disciplina
          </p>
        </div>
        {disciplinas.length > 0 && selectedDisciplina && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCSV}
              disabled={displayedStudents.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium border border-green-200"
            >
              <ArrowDownTrayIcon className="w-5 h-5" />
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={exportPDF}
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-800 rounded-lg hover:bg-amber-200 text-sm font-medium border border-amber-200"
            >
              <DocumentArrowDownIcon className="w-5 h-5" />
              Exportar PDF
            </button>
          </div>
        )}
      </div>

      {/* Importação CSV */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setImportSectionOpen((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <span className="font-semibold text-gray-800">📥 Importar Notas por CSV</span>
          <span className="text-gray-500">{importSectionOpen ? '▼' : '▶'}</span>
        </button>
        {importSectionOpen && (
          <div className="px-6 pb-6 pt-0 border-t border-gray-100 space-y-4">
            <p className="text-sm text-gray-600">
              Formato: <code className="bg-gray-100 px-1 rounded">aluno;disciplina;turma;curso;nota;tipo</code> — curso opcional. Tipo: pratica ou prova. Nota 0-10.
            </p>
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Arquivo CSV</label>
                <input type="file" accept=".csv,.txt" onChange={handleImportFileChange} className="block w-full text-sm" />
              </div>
              {importPreview && (
                <>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={importOptions.createMissingCourse}
                      onChange={(e) => setImportOptions((o) => ({ ...o, createMissingCourse: e.target.checked }))}
                    />
                    <span className="text-sm">Criar curso/turma/disciplina se não existir</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleRunNotasImport}
                    disabled={importing || importPreview.filter((p) => !p.error).length === 0}
                    className="px-5 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-xl font-semibold"
                  >
                    {importing ? 'Importando...' : 'Importar'}
                  </button>
                </>
              )}
            </div>
            {importResult && (
              <div className="p-4 bg-gray-50 rounded-lg text-sm">
                <strong>Resultado:</strong> {importResult.imported} importadas, {importResult.skipped} ignoradas.
                {importResult.created && (Object.values(importResult.created).some((v) => v > 0) || (importResult.enrollments ?? 0) > 0) && (
                  <span className="ml-2">
                    Criados: {importResult.created.courses} curso(s), {importResult.created.turmas} turma(s), {importResult.created.disciplinas} disciplina(s).
                    {(importResult.enrollments ?? 0) > 0 && ` ${importResult.enrollments} vínculo(s) aluno-turma.`}
                  </span>
                )}
                {importResult.errors.length > 0 && (
                  <div className="mt-2 text-red-600 max-h-24 overflow-y-auto">
                    {importResult.errors.slice(0, 5).map((e, i) => (
                      <div key={i}>{e}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {importPreview && importPreview.length > 0 && (
              <div className="border rounded-lg overflow-auto max-h-32 text-xs">
                <table className="min-w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-2 py-1 text-left">Aluno</th>
                      <th className="px-2 py-1 text-left">Match</th>
                      <th className="px-2 py-1 text-left">Nota</th>
                      <th className="px-2 py-1 text-left">Tipo</th>
                      <th className="px-2 py-1 text-left">Erro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importPreview.slice(0, 15).map((p, i) => (
                      <tr key={i} className={p.error ? 'bg-red-50' : ''}>
                        <td className="px-2 py-1">{p.row.aluno}</td>
                        <td className="px-2 py-1">
                          {p.studentMatch ? (
                            <span className={p.studentMatchType === 'normalized' ? 'text-amber-600' : 'text-green-600'}>
                              ✓ {p.studentMatch.name}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-2 py-1">{p.row.nota}</td>
                        <td className="px-2 py-1">{p.row.tipo}</td>
                        <td className="px-2 py-1 text-red-600">{p.error || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {disciplinas.length === 0 ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 text-center">
          <ExclamationCircleIcon className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-yellow-800">Nenhuma disciplina com nota prática</h3>
          <p className="text-yellow-700 text-sm mt-1">
            Configure disciplinas com "Nota Prática" habilitada na página de Disciplinas.
          </p>
        </div>
          ) : (
        <>
          {/* Cards de estatísticas interativos */}
          {selectedDisciplina && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                <button
                  type="button"
                  onClick={() => setStatsFilter(null)}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${!statsFilter ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
                >
                  <div className="text-2xl font-bold text-gray-900">{statsData.total}</div>
                  <div className="text-xs text-gray-500">Total de alunos</div>
                </button>
                <button
                  type="button"
                  onClick={() => setStatsFilter('approved')}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${statsFilter === 'approved' ? 'ring-2 ring-green-500 border-green-300 bg-green-50' : 'border-green-200 bg-white hover:border-green-100'}`}
                >
                  <div className="text-2xl font-bold text-green-600">{statsData.aprovados}</div>
                  <div className="text-xs text-gray-500">Aprovados (≥7)</div>
                </button>
                <button
                  type="button"
                  onClick={() => setStatsFilter('in_progress')}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${statsFilter === 'in_progress' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-amber-200 bg-white hover:border-amber-100'}`}
                >
                  <div className="text-2xl font-bold text-amber-600">{statsData.emAndamento}</div>
                  <div className="text-xs text-gray-500">Em andamento</div>
                </button>
                <button
                  type="button"
                  onClick={() => setStatsFilter('recovery')}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${statsFilter === 'recovery' ? 'ring-2 ring-yellow-500 border-yellow-300 bg-yellow-50' : 'border-yellow-200 bg-white hover:border-yellow-100'}`}
                >
                  <div className="text-2xl font-bold text-yellow-600">{statsData.recuperacao}</div>
                  <div className="text-xs text-gray-500">Recuperação</div>
                </button>
                <button
                  type="button"
                  onClick={() => setStatsFilter('reproved')}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${statsFilter === 'reproved' ? 'ring-2 ring-red-500 border-red-300 bg-red-50' : 'border-red-200 bg-white hover:border-red-100'}`}
                >
                  <div className="text-2xl font-bold text-red-600">{statsData.reprovados}</div>
                  <div className="text-xs text-gray-500">Reprovados</div>
                </button>
                <button
                  type="button"
                  onClick={() => setStatsFilter('pending')}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${statsFilter === 'pending' ? 'ring-2 ring-gray-500 border-gray-300 bg-gray-50' : 'border-gray-200 bg-white hover:border-gray-100'}`}
                >
                  <div className="text-2xl font-bold text-gray-600">{statsData.pendentes}</div>
                  <div className="text-xs text-gray-500">Pendentes</div>
                </button>
              </div>

              {/* Gráfico de distribuição */}
              {chartData.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="font-semibold text-gray-700 mb-3">Distribuição das notas</h3>
                  <div className="space-y-2">
                    {chartData.map((d) => {
                      const pct = statsData.total > 0 ? (d.value / statsData.total) * 100 : 0;
                      return (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => setStatsFilter(statsFilter === d.key ? null : d.key)}
                          className="w-full flex items-center gap-3 text-left hover:bg-gray-50 rounded-lg p-1 -m-1 transition-colors"
                        >
                          <span className="w-36 shrink-0 text-sm text-gray-700">{d.label}</span>
                          <div className="flex-1 h-6 min-w-0 rounded bg-gray-100 overflow-hidden">
                            <div className={`h-full rounded bg-gradient-to-r ${d.color} transition-all`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="w-10 text-right text-sm font-medium">{d.value}</span>
                        </button>
                      );
                    })}
                  </div>
                  {statsFilter && (
                    <button
                      type="button"
                      onClick={() => setStatsFilter(null)}
                      className="mt-3 text-sm text-orange-600 hover:text-orange-700 font-medium"
                    >
                      Limpar filtro rápido
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Filters (cascata: curso → disciplina → turma) */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-3">
              Filtro em cascata: o curso limita as disciplinas; a disciplina limita as turmas que a ministram.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Curso</label>
                <select
                  value={selectedCurso}
                  onChange={(e) => handleCursoChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Todos os cursos</option>
                  {cursosComPratica.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
                <select
                  value={selectedDisciplina}
                  onChange={(e) => setSelectedDisciplina(e.target.value)}
                  disabled={disciplinasOptions.length === 0}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  {disciplinasOptions.length === 0 ? (
                    <option value="">Nenhuma disciplina neste curso</option>
                  ) : (
                    disciplinasOptions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Turma</label>
                <select
                  value={selectedTurma}
                  onChange={(e) => setSelectedTurma(e.target.value)}
                  disabled={!selectedDisciplina}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="">Todas as turmas (desta disciplina)</option>
                  {turmasOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Buscar aluno</label>
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Nome, CPF ou email..."
                    value={filterText}
                    onChange={e => setFilterText(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Grade composition info */}
          {currentDisciplina && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-800 flex items-center gap-2">
              <AcademicCapIcon className="w-5 h-5" />
              <span>
                <strong>{currentDisciplina.name}</strong> - Composição:
                {currentDisciplina.grade_composition === 'prova_only' && ' Apenas Prova'}
                {currentDisciplina.grade_composition === 'pratica_only' && ' Apenas Prática'}
                {currentDisciplina.grade_composition === 'mixed' && ' Prova (50%) + Prática (50%) — média entre as duas'}
              </span>
            </div>
          )}

          {/* Students Table */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Aluno</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Turma</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Nota Prática</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Nota Prova</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Bônus</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Nota Final</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Status</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Observações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {displayedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      Nenhum aluno encontrado
                    </td>
                  </tr>
                ) : (
                  displayedStudents.map(student => {
                    const practicalGrade = getStudentPracticalGrade(student);
                    const calculated = calculatedGrades.get(student.id);
                    const isEditing = editingStudent === student.id;
                    const st = practicalStatusByStudent.get(student.id) || 'pendente';

                    return (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-800">{student.name}</div>
                          <div className="text-xs text-gray-500">{student.email}</div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {getTurmaName(student.turma_id)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {isEditing ? (
                            <input
                              type="number"
                              min="0"
                              max="10"
                              step="0.1"
                              value={editGrade}
                              onChange={e => setEditGrade(e.target.value)}
                              className="w-20 px-2 py-1 border border-orange-300 rounded text-center focus:ring-2 focus:ring-orange-500"
                              autoFocus
                            />
                          ) : (
                            (() => {
                              const hasGrade = practicalGrade?.grade != null;
                              return (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEdit(student.id)}
                                    title={hasGrade ? 'Clique para editar' : 'Clique para lançar a nota prática'}
                                    className={`inline-flex items-center justify-center gap-1.5 min-w-[5rem] px-3 py-2 rounded-lg border-2 border-dashed font-semibold transition-colors cursor-pointer ${
                                      hasGrade
                                        ? `${getGradeColor(practicalGrade?.grade)} border-orange-300 bg-orange-50/80 hover:bg-orange-100 hover:border-orange-400`
                                        : 'text-orange-700 border-orange-400 bg-orange-100 hover:bg-orange-200 hover:border-orange-500'
                                    }`}
                                  >
                                    <PencilSquareIcon className="w-4 h-4 opacity-70" />
                                    {hasGrade ? practicalGrade.grade!.toFixed(1) : 'Lançar'}
                                  </button>
                                  {practicalGrade?.id && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveGrade(student.id)}
                                      disabled={saving === student.id}
                                      title="Excluir lançamento desta nota prática"
                                      className="inline-flex items-center justify-center p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50"
                                    >
                                      <TrashIcon className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              );
                            })()
                          )}
                        </td>
                        <td className={`px-4 py-3 text-center font-semibold ${getGradeColor(calculated?.nota_prova)}`}>
                          {calculated?.nota_prova?.toFixed(1) || '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {(calculated?.total_bonus ?? 0) > 0 ? (
                            <span className="text-green-600 font-medium">+{calculated!.total_bonus.toFixed(1)}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className={`px-4 py-3 text-center font-bold text-lg ${getGradeColor(calculated?.media_final)}`}>
                          {calculated?.media_final?.toFixed(1) || '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${
                              st === 'aprovado'
                                ? 'bg-green-100 text-green-800 border-green-200'
                                : st === 'recuperacao'
                                  ? 'bg-yellow-100 text-yellow-800 border-yellow-200'
                                  : st === 'reprovado'
                                    ? 'bg-red-100 text-red-800 border-red-200'
                                    : st === 'em_andamento'
                                      ? 'bg-amber-100 text-amber-900 border-amber-200'
                                      : 'bg-gray-100 text-gray-700 border-gray-200'
                            }`}
                          >
                            {st === 'aprovado'
                              ? 'Aprovado'
                              : st === 'recuperacao'
                                ? 'Recuperação'
                                : st === 'reprovado'
                                  ? 'Reprovado'
                                  : st === 'em_andamento'
                                    ? 'Em andamento'
                                    : 'Pendente'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editObservations}
                                onChange={e => setEditObservations(e.target.value)}
                                placeholder="Observações..."
                                className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                              />
                              <button
                                onClick={() => handleSaveGrade(student.id)}
                                disabled={saving === student.id}
                                className="p-1.5 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
                              >
                                {saving === student.id ? (
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <CheckCircleIcon className="w-4 h-4" />
                                )}
                              </button>
                              {practicalGrade?.id && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveGrade(student.id)}
                                  disabled={saving === student.id}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50 text-xs font-medium"
                                >
                                  <TrashIcon className="w-3.5 h-3.5" />
                                  Remover nota
                                </button>
                              )}
                              <button
                                onClick={handleCancelEdit}
                                className="p-1.5 bg-gray-400 text-white rounded hover:bg-gray-500"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartEdit(student.id)}
                              title="Clique para editar nota e observações"
                              className="text-left w-full px-3 py-2 rounded-lg border-2 border-dashed border-gray-200 bg-gray-50/80 text-sm text-gray-600 hover:bg-gray-100 hover:border-gray-300 transition-colors cursor-pointer min-h-[2.25rem]"
                            >
                              {practicalGrade?.observations || <span className="text-gray-400 italic">Clique para editar</span>}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
