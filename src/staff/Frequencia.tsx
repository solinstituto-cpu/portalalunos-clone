import { useState, useEffect, useMemo } from 'react';
import {
  getAttendance, upsertAttendanceBatch, deleteAttendanceByEventId, deleteAttendanceByEventIds, deleteEventsByIds, getEvents, getStudents, getTurmas,
  getDisciplinas, getCourses, getTeachers, getAllStudentUsers,
  getEnrollmentStatuses, getEnrollmentsByTurma,
  type AttendanceItem, type EventItem, type StudentItem, type TurmaItem,
  type DisciplinaItem, type CourseItem, type TeacherItem
} from '../lib/supabaseService';
import {
  resolveLaunchAllowedStatusIds,
  buildEnrollmentStatusNameMap,
  filterStudentsForTurmaFrequency,
  resolveEnrollmentAttendanceDisplayLabel,
} from '../lib/enrollmentLaunchFilter';
import { getSchoolSettings, resolveEnrollmentAttendanceTypes } from '../features/documentos/services/documentService';
import { isLessonCancelled } from '../lib/lessonCancelled';
import Modal from '../components/Modal';
import {
  parseFrequenciaCSV,
  previewFrequenciaImport,
  runFrequenciaImport,
  type FrequenciaImportPreview,
  type FrequenciaImportOptions,
  type FrequenciaImportResult,
} from '../features/frequencia/importFrequenciaService';
import { formatAttendanceLaunchMeta } from '../lib/attendanceLaunchMeta';
import { getCurrentUser } from '../lib/storage';

type AttendanceStatus = 'presente' | 'ausente' | 'justificado' | 'atrasado';

interface StudentAttendance {
  id?: string;
  studentId: string;
  studentName: string;
  /** Formato da matrícula (Presencial / Online / Híbrido). */
  enrollmentFormatLabel?: string;
  status: AttendanceStatus;
  justification?: string;
}

export default function Frequencia() {
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState<AttendanceItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [studentUsers, setStudentUsers] = useState<{ id: string; name: string; turma_id?: string | null }[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);

  // Filtros (cascata: curso → turma → disciplina → professor)
  const [filterTurma, setFilterTurma] = useState('');
  const [filterDisciplina, setFilterDisciplina] = useState('');
  const [filterCourse, setFilterCourse] = useState('');
  const [filterProfessor, setFilterProfessor] = useState('');
  const [filterAluno, setFilterAluno] = useState('');
  const [filterDateStart, setFilterDateStart] = useState('');
  const [filterDateEnd, setFilterDateEnd] = useState('');

  // Modal de lançamento
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [studentAttendances, setStudentAttendances] = useState<StudentAttendance[]>([]);
  const [saving, setSaving] = useState(false);

  // Modal de novo registro manual
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualTurma, setManualTurma] = useState('');
  const [manualDisciplina, setManualDisciplina] = useState('');

  // Importação CSV
  const [importSectionOpen, setImportSectionOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<FrequenciaImportPreview[] | null>(null);
  const [importOptions, setImportOptions] = useState<FrequenciaImportOptions>({
    createMissingCourse: true,
    createMissingTurma: true,
    createMissingDisciplina: true,
    createMissingTeacher: true,
    createEvents: true,
  });
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<FrequenciaImportResult | null>(null);
  const [launchAllowedStatusIds, setLaunchAllowedStatusIds] = useState<Set<string>>(new Set());
  const [enrollmentStatusesList, setEnrollmentStatusesList] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setEventsPage(0);
    setListaPage(0);
  }, [filterCourse, filterTurma, filterDisciplina, filterProfessor, filterAluno, filterDateStart, filterDateEnd]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        attendanceData, eventsData, studentsData, usersData, turmasData,
        disciplinasData, coursesData, teachersData, enrollmentStatuses
      ] = await Promise.all([
        getAttendance(),
        getEvents(),
        getStudents(),
        getAllStudentUsers(),
        getTurmas(),
        getDisciplinas(),
        getCourses(),
        getTeachers(),
        getEnrollmentStatuses(),
      ]);

      const { ids: allowedIds } = resolveLaunchAllowedStatusIds(enrollmentStatuses);
      setLaunchAllowedStatusIds(allowedIds);
      setEnrollmentStatusesList(enrollmentStatuses);

      setAttendance(attendanceData);
      setEvents(eventsData);
      setStudents(studentsData);
      setStudentUsers(usersData.map(u => ({ id: u.id, name: u.name, turma_id: u.turma_id })));
      setTurmas(turmasData);
      setDisciplinas(disciplinasData);
      setCourses(coursesData);
      setTeachers(teachersData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
    setLoading(false);
  };

  const eventById = useMemo(() => new Map(events.map(e => [e.id, e])), [events]);

  const attendanceModalFrozen = !!selectedEvent && isLessonCancelled(selectedEvent);

  const frequenciaModalLaunchDisplay = useMemo(
    () =>
      formatAttendanceLaunchMeta(selectedEvent?.id, attendance, teachers, {
        currentUserId: getCurrentUser()?.id ?? null,
        currentUserName: getCurrentUser()?.name ?? null,
      }),
    [selectedEvent?.id, attendance, teachers]
  );

  const filteredAlunoIds = useMemo(() => {
    const q = filterAluno.trim().toLowerCase();
    if (!q) return new Set<string>();
    const ids = new Set<string>();
    students.forEach((s) => {
      if (String(s.name || '').toLowerCase().includes(q)) {
        ids.add(s.id);
        if (s.user_id) ids.add(s.user_id);
      }
    });
    studentUsers.forEach((u) => {
      if (String(u.name || '').toLowerCase().includes(q)) ids.add(u.id);
    });
    return ids;
  }, [filterAluno, students, studentUsers]);

  const filteredEventIdsByAluno = useMemo(() => {
    if (!filterAluno.trim()) return new Set<string>();
    const evIds = new Set<string>();
    attendance.forEach((a) => {
      const sid = a.student_id || a.user_id || '';
      if (sid && filteredAlunoIds.has(sid) && a.event_id) evIds.add(a.event_id);
    });
    return evIds;
  }, [filterAluno, filteredAlunoIds, attendance]);

  const matchesFilter = (a: AttendanceItem) => {
    const ev = a.event_id ? eventById.get(a.event_id) : null;
    const tid = a.turma_id || ev?.turma_id;
    const turma = tid ? turmas.find((t) => t.id === tid) : undefined;
    const cid = a.course_id || ev?.course_id || turma?.course_id;
    const did = a.disciplina_id || ev?.disciplina_id;
    const teacherId = ev?.teacher_id;
    if (filterCourse && cid !== filterCourse) return false;
    if (filterTurma && tid !== filterTurma) return false;
    if (filterDisciplina && did !== filterDisciplina) return false;
    if (filterProfessor && (!teacherId || teacherId !== filterProfessor)) return false;
    if (filterAluno.trim()) {
      const sid = a.student_id || a.user_id || '';
      if (!sid || !filteredAlunoIds.has(sid)) return false;
    }
    if (filterDateStart && a.date < filterDateStart) return false;
    if (filterDateEnd && a.date > filterDateEnd) return false;
    return true;
  };

  const filteredAttendance = useMemo(
    () => attendance.filter(matchesFilter),
    [attendance, filterCourse, filterTurma, filterDisciplina, filterProfessor, filterAluno, filterDateStart, filterDateEnd, eventById, turmas, filteredAlunoIds]
  );

  /** Turmas do curso (ou todas ativas/concluídas) — cascata */
  const filterTurmasOptions = useMemo(() => {
    const list = turmas.filter((t) => t.status === 'ativa' || t.status === 'concluida');
    if (!filterCourse) return list;
    return list.filter((t) => t.course_id === filterCourse);
  }, [turmas, filterCourse]);

  /** Disciplinas da turma ou do curso */
  const filterDisciplinasOptions = useMemo(() => {
    if (filterTurma) {
      const t = turmas.find((x) => x.id === filterTurma);
      if (!t) return disciplinas;
      const ids = new Set<string>();
      if (Array.isArray(t.disciplina_ids) && t.disciplina_ids.length > 0) {
        t.disciplina_ids.forEach((id) => ids.add(id));
      }
      if (t.disciplina_id) ids.add(t.disciplina_id);
      let list =
        ids.size > 0
          ? disciplinas.filter((d) => ids.has(d.id))
          : disciplinas.filter(
              (d) => !filterCourse || !d.course_id || d.course_id === filterCourse
            );
      if (filterCourse) {
        list = list.filter((d) => !d.course_id || d.course_id === filterCourse);
      }
      return list;
    }
    if (filterCourse) {
      return disciplinas.filter((d) => !d.course_id || d.course_id === filterCourse);
    }
    return disciplinas;
  }, [disciplinas, turmas, filterTurma, filterCourse]);

  /** Professores com aula na disciplina (e turma/curso) na agenda; senão todos ativos */
  const filterProfessorsOptions = useMemo(() => {
    const base = teachers.filter((t) => t.status === 'ativo');
    if (!filterDisciplina) return base;
    const ids = new Set<string>();
    for (const ev of events) {
      if (ev.status === 'cancelado') continue;
      if (ev.type === 'feriado' || ev.type === 'recesso') continue;
      if (ev.disciplina_id !== filterDisciplina) continue;
      if (filterTurma && ev.turma_id !== filterTurma) continue;
      if (filterCourse) {
        const tm = turmas.find((x) => x.id === ev.turma_id);
        const courseOk = tm?.course_id === filterCourse || ev.course_id === filterCourse;
        if (!courseOk) continue;
      }
      if (ev.teacher_id) ids.add(ev.teacher_id);
    }
    if (ids.size === 0) return base;
    return base.filter((t) => ids.has(t.id));
  }, [teachers, events, filterDisciplina, filterTurma, filterCourse, turmas]);

  const filteredEventsAll = useMemo(() => {
    return events.filter((e) => {
      if (e.type === 'feriado' || e.type === 'recesso') return false;
      if (filterTurma && e.turma_id !== filterTurma) return false;
      if (filterDisciplina && e.disciplina_id !== filterDisciplina) return false;
      if (filterProfessor && e.teacher_id !== filterProfessor) return false;
      if (filterAluno.trim() && !filteredEventIdsByAluno.has(e.id)) return false;
      if (filterCourse) {
        const turma = turmas.find((t) => t.id === e.turma_id);
        const courseOk = turma?.course_id === filterCourse || e.course_id === filterCourse;
        if (!courseOk) return false;
      }
      const eventDate = new Date(e.start_time).toISOString().split('T')[0];
      if (filterDateStart && eventDate < filterDateStart) return false;
      if (filterDateEnd && eventDate > filterDateEnd) return false;
      return true;
    });
  }, [events, filterTurma, filterDisciplina, filterProfessor, filterAluno, filterCourse, filterDateStart, filterDateEnd, turmas, filteredEventIdsByAluno]);

  const filteredEventIds = useMemo(() => new Set(filteredEventsAll.map(e => e.id)), [filteredEventsAll]);

  const [eventsPage, setEventsPage] = useState(0);
  const [listaPage, setListaPage] = useState(0);
  const [viewTab, setViewTab] = useState<'aulas' | 'lista'>('aulas');
  const EVENTS_PER_PAGE = 20;
  const LISTA_PAGE_SIZE = 50;
  const eventsByDate = useMemo(() => {
    const grouped: Record<string, EventItem[]> = {};
    for (const event of filteredEventsAll) {
      const date = new Date(event.start_time).toISOString().split('T')[0];
      if (!grouped[date]) grouped[date] = [];
      grouped[date].push(event);
    }
    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a));
  }, [filteredEventsAll]);

  const eventsByDatePaged = useMemo(
    () => eventsByDate.slice(eventsPage * EVENTS_PER_PAGE, (eventsPage + 1) * EVENTS_PER_PAGE),
    [eventsByDate, eventsPage]
  );
  const totalEventsPages = Math.ceil(eventsByDate.length / EVENTS_PER_PAGE) || 1;

  const stats = useMemo(() => {
    const total = filteredAttendance.length;
    const presentes = filteredAttendance.filter(a => a.status === 'presente').length;
    const ausentes = filteredAttendance.filter(a => a.status === 'ausente').length;
    const justificados = filteredAttendance.filter(a => a.status === 'justificado').length;
    const atrasados = filteredAttendance.filter(a => a.status === 'atrasado').length;
    return { total, presentes, ausentes, justificados, atrasados };
  }, [filteredAttendance]);

  const chartData = useMemo(() => [
    { label: 'Presentes', value: stats.presentes, color: 'from-green-500 to-emerald-500' },
    { label: 'Ausências', value: stats.ausentes, color: 'from-red-500 to-rose-500' },
    { label: 'Justificados', value: stats.justificados, color: 'from-yellow-500 to-amber-500' },
    { label: 'Atrasados', value: stats.atrasados, color: 'from-blue-500 to-indigo-500' },
  ].filter(d => d.value > 0), [stats]);

  const attendanceByDate = useMemo(() => {
    const byDate: Record<string, { presentes: number; ausentes: number; total: number }> = {};
    for (const a of filteredAttendance) {
      if (!byDate[a.date]) byDate[a.date] = { presentes: 0, ausentes: 0, total: 0 };
      byDate[a.date].total++;
      if (a.status === 'presente' || a.status === 'justificado' || a.status === 'atrasado') byDate[a.date].presentes++;
      else byDate[a.date].ausentes++;
    }
    return Object.entries(byDate)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 14)
      .map(([date, v]) => ({ date, ...v }));
  }, [filteredAttendance]);

  // Funções auxiliares
  const getTurmaName = (id?: string) => turmas.find(t => t.id === id)?.name || '—';
  const getDisciplinaName = (id?: string) => disciplinas.find(d => d.id === id)?.name || '—';
  const getTeacherName = (id?: string) => teachers.find(t => t.id === id)?.name || '—';
  const getCourseName = (id?: string) => courses.find(c => c.id === id)?.name || '—';

  // Alunos da turma via vínculo legado em students/turmas.
  const getStudentsForTurma = (turmaId: string): { id: string; name: string }[] => {
    const turma = turmas.find(t => t.id === turmaId);
    const turmaStudents = students.filter(
      s => s.turma_id === turmaId || (turma?.student_ids?.length && turma.student_ids?.includes(s.id))
    );
    return turmaStudents.map(s => ({ id: s.id, name: s.name }));
  };

  // Alunos da turma via matrículas formais (student_enrollments), incluindo migrações recentes.
  const getStudentsForTurmaFromEnrollments = (
    turmaId: string,
    enrollments: { student_id?: string; user_id?: string }[]
  ): { id: string; name: string }[] => {
    const out = new Map<string, { id: string; name: string }>();
    for (const e of enrollments) {
      const sid = e.student_id || '';
      if (sid) {
        const stu = students.find((s) => s.id === sid);
        if (stu?.name) {
          out.set(stu.id, { id: stu.id, name: stu.name });
          continue;
        }
      }
      const uid = e.user_id || '';
      if (uid) {
        const byUserId = students.find((s) => s.user_id === uid);
        if (byUserId?.name) {
          out.set(byUserId.id, { id: byUserId.id, name: byUserId.name });
          continue;
        }
        const user = studentUsers.find((u) => u.id === uid);
        if (user?.name) out.set(uid, { id: uid, name: user.name });
      }
    }
    return Array.from(out.values());
  };

  // Contar frequência de um evento
  const getEventAttendanceCount = (eventId: string) => {
    const eventAttendance = attendance.filter(a => a.event_id === eventId);
    return {
      total: eventAttendance.length,
      presentes: eventAttendance.filter(a => a.status === 'presente').length,
      ausentes: eventAttendance.filter(a => a.status === 'ausente').length
    };
  };

  const getLinkedSequenceEvents = (seed: EventItem): EventItem[] => {
    if (seed.recurrence_series_id) {
      return events
        .filter((e) => e.recurrence_series_id && e.recurrence_series_id === seed.recurrence_series_id)
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
    }
    const seedStart = new Date(seed.start_time);
    const seedEnd = new Date(seed.end_time);
    const seedStartKey = `${seedStart.getHours()}:${seedStart.getMinutes()}`;
    const seedEndKey = `${seedEnd.getHours()}:${seedEnd.getMinutes()}`;
    return events
      .filter((e) => {
        if (e.title !== seed.title) return false;
        if (e.teacher_id !== seed.teacher_id) return false;
        if (e.turma_id !== seed.turma_id) return false;
        if (e.disciplina_id !== seed.disciplina_id) return false;
        const st = new Date(e.start_time);
        const en = new Date(e.end_time);
        return `${st.getHours()}:${st.getMinutes()}` === seedStartKey && `${en.getHours()}:${en.getMinutes()}` === seedEndKey;
      })
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  };

  const deleteFrequencySequence = async (seed: EventItem) => {
    const sequence = getLinkedSequenceEvents(seed);
    const targetEvents = sequence.length > 0 ? sequence : [seed];
    const targetEventIds = Array.from(new Set(targetEvents.map((e) => e.id).filter(Boolean)));
    const targetAttendance = attendance.filter((a) => a.event_id && targetEventIds.includes(a.event_id));

    const previewLines = targetEvents
      .slice(0, 10)
      .map((e) => `- ${new Date(e.start_time).toLocaleDateString('pt-BR')} ${new Date(e.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · ${e.title}`);
    const previewSuffix = targetEvents.length > 10 ? `\n- ... e mais ${targetEvents.length - 10} evento(s)` : '';

    const ok = window.confirm(
      `Confirma a exclusão desta sequência?\n\n` +
      `Eventos da Agenda: ${targetEvents.length}\n` +
      `Registros de frequência vinculados: ${targetAttendance.length}\n\n` +
      `Itens que serão excluídos:\n${previewLines.join('\n')}${previewSuffix}\n\n` +
      `Essa ação é irreversível.`
    );
    if (!ok) return;

    setSaving(true);
    try {
      const attendanceDeleted = await deleteAttendanceByEventIds(targetEventIds);
      if (!attendanceDeleted) {
        alert('Não foi possível remover as frequências vinculadas.');
        return;
      }
      const eventsDeleted = await deleteEventsByIds(targetEventIds);
      if (!eventsDeleted) {
        alert('As frequências foram removidas, mas houve erro ao excluir eventos da agenda.');
        return;
      }
      await loadData();
      setModalOpen(false);
      setSelectedEvent(null);
      alert(`Exclusão concluída: ${targetEvents.length} evento(s) e ${targetAttendance.length} frequência(s) removidos.`);
    } catch (error) {
      console.error('Erro ao excluir sequência de frequência/eventos:', error);
      alert('Erro ao excluir sequência.');
    } finally {
      setSaving(false);
    }
  };

  /** Apenas este horário: remove frequência + evento da agenda; demais aulas da sequência permanecem. */
  const deleteFrequencySingleOccurrence = async (seed: EventItem) => {
    const eventId = seed.id;
    if (!eventId) return;
    const targetAttendance = attendance.filter((a) => a.event_id === eventId);
    const when = `${new Date(seed.start_time).toLocaleDateString('pt-BR')} ${new Date(seed.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;

    const ok = window.confirm(
      `Excluir somente esta aula?\n\n` +
        `Data/horário: ${when}\n` +
        `"${seed.title}"\n\n` +
        `Será removido 1 evento na agenda e ${targetAttendance.length} registro(s) de frequência vinculado(s).\n` +
        `As outras aulas da mesma sequência/recorrência não serão alteradas.\n\n` +
        `Essa ação é irreversível.`
    );
    if (!ok) return;

    setSaving(true);
    try {
      const attendanceDeleted = await deleteAttendanceByEventIds([eventId]);
      if (!attendanceDeleted) {
        alert('Não foi possível remover as frequências desta aula.');
        return;
      }
      const eventsDeleted = await deleteEventsByIds([eventId]);
      if (!eventsDeleted) {
        alert('As frequências foram removidas, mas houve erro ao excluir o evento da agenda.');
        return;
      }
      await loadData();
      setModalOpen(false);
      setSelectedEvent(null);
      alert('Esta aula foi removida da agenda e a frequência vinculada foi apagada. O restante da sequência foi mantido.');
    } catch (error) {
      console.error('Erro ao excluir aula única (frequência/evento):', error);
      alert('Erro ao excluir esta aula.');
    } finally {
      setSaving(false);
    }
  };

  // Registros de frequência que respeitam os filtros (para CSV)
  const exportAttendanceRows = useMemo(() => {
    const list = filteredAttendance;
    const getCourse = (id?: string) => courses.find(c => c.id === id)?.name || '—';
    const getTurma = (id?: string) => turmas.find(t => t.id === id)?.name || '—';
    const getDisc = (id?: string) => disciplinas.find(d => d.id === id)?.name || '—';
    const getTeach = (id?: string) => teachers.find(t => t.id === id)?.name || '—';
    const getStud = (id?: string) => students.find(s => s.id === id)?.name ?? studentUsers.find(u => u.id === id)?.name ?? (id || '—');
    return list
      .map(a => {
        const ev = a.event_id ? eventById.get(a.event_id) : null;
        const dateStr = a.date ? new Date(a.date + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
        const timeStr = ev?.start_time ? new Date(ev.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—';
        const statusLabel = a.status === 'presente' ? 'Presente' : a.status === 'ausente' ? 'Ausente' : a.status === 'justificado' ? 'Justificado' : 'Atrasado';
        const aluno = getStud(a.student_id || a.user_id);
        return {
          data: dateStr,
          horario: timeStr,
          curso: getCourse(a.course_id || ev?.course_id),
          turma: getTurma(a.turma_id || ev?.turma_id),
          disciplina: getDisc(a.disciplina_id || ev?.disciplina_id),
          professor: getTeach(ev?.teacher_id),
          aluno,
          status: statusLabel,
          justificativa: a.justification || '',
          sortKey: `${a.date}_${ev?.start_time || ''}_${aluno}`
        };
      })
      .sort((x, y) => y.sortKey.localeCompare(x.sortKey));
  }, [filteredAttendance, eventById, courses, turmas, disciplinas, teachers, students, studentUsers]);

  const exportFrequenciaCSV = () => {
    const BOM = '\uFEFF';
    const generatedAt = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', hour12: false });
    const filterParts: string[] = [];
    if (filterCourse) filterParts.push(`Curso: ${getCourseName(filterCourse)}`);
    if (filterTurma) filterParts.push(`Turma: ${getTurmaName(filterTurma)}`);
    if (filterDisciplina) filterParts.push(`Disciplina: ${getDisciplinaName(filterDisciplina)}`);
    if (filterProfessor) filterParts.push(`Professor: ${getTeacherName(filterProfessor)}`);
    if (filterAluno.trim()) filterParts.push(`Aluno: ${filterAluno.trim()}`);
    if (filterDateStart) filterParts.push(`Data de: ${new Date(filterDateStart + 'T12:00:00').toLocaleDateString('pt-BR')}`);
    if (filterDateEnd) filterParts.push(`Data até: ${new Date(filterDateEnd + 'T12:00:00').toLocaleDateString('pt-BR')}`);
    const filterLine = filterParts.length > 0 ? filterParts.join(' | ') : 'Todos os filtros';
    const summary = [
      `"Relatório de Frequência - Gerado em ${generatedAt}"`,
      `"Filtros aplicados: ${filterLine}"`,
      `"Total de registros: ${exportAttendanceRows.length}"`,
      ''
    ].join('\r\n');
    const headers = ['Data', 'Horário', 'Curso', 'Turma', 'Disciplina', 'Professor', 'Aluno', 'Status', 'Justificativa'];
    const dataRows = exportAttendanceRows.map(r =>
      [r.data, r.horario, r.curso, r.turma, r.disciplina, r.professor, r.aluno, r.status, r.justificativa]
        .map(c => `"${String(c).replace(/"/g, '""')}"`)
        .join(';')
    );
    const csv = BOM + summary + [headers.join(';'), ...dataRows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_frequencia_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // Abrir modal para lançar frequência de um evento
  const openAttendanceModal = async (event: EventItem) => {
    setSelectedEvent(event);
    
    // Matrícula + status + disciplina + data da aula (Concluído nunca; Transferido/Cancelado só antes de status_changed_at)
    let turmaStudents: { id: string; name: string }[] = [];
    let enrollmentsForModal: Awaited<ReturnType<typeof getEnrollmentsByTurma>> = [];
    let attendanceTypeConfigForModal = resolveEnrollmentAttendanceTypes(null);
    if (event.turma_id) {
      const [enrollments, schoolSettings] = await Promise.all([
        getEnrollmentsByTurma(event.turma_id),
        getSchoolSettings(),
      ]);
      enrollmentsForModal = enrollments;
      attendanceTypeConfigForModal = resolveEnrollmentAttendanceTypes(schoolSettings);
      const fromEnrollments = getStudentsForTurmaFromEnrollments(event.turma_id, enrollments);
      const fromLegacy = getStudentsForTurma(event.turma_id);
      const merged = new Map<string, { id: string; name: string }>();
      for (const s of [...fromEnrollments, ...fromLegacy]) merged.set(s.id, s);
      turmaStudents = Array.from(merged.values());
      const eventDate = new Date(event.start_time).toISOString().split('T')[0];
      const statusIdToName = buildEnrollmentStatusNameMap(enrollmentStatusesList);
      turmaStudents = filterStudentsForTurmaFrequency(
        turmaStudents,
        enrollments,
        event.turma_id,
        event.course_id,
        {
          eventDate,
          eventDisciplinaId: event.disciplina_id,
          statusIdToName,
          allowedStatusIds: launchAllowedStatusIds,
        }
      );
    }
    
    // Verificar frequências já registradas
    const existingAttendance = attendance.filter(a => a.event_id === event.id);
    
    // Criar lista de alunos com status
    const studentList: StudentAttendance[] = turmaStudents.map(student => {
      const existing = existingAttendance.find(a => 
        a.student_id === student.id || a.user_id === student.id
      );
      
      return {
        id: existing?.id,
        studentId: student.id,
        studentName: student.name,
        enrollmentFormatLabel:
          event.turma_id
            ? resolveEnrollmentAttendanceDisplayLabel(
                student.id,
                enrollmentsForModal,
                event.turma_id,
                event.course_id,
                attendanceTypeConfigForModal
              )
            : undefined,
        status: existing?.status || 'presente',
        justification: existing?.justification
      };
    });
    
    setStudentAttendances(studentList);
    setModalOpen(true);
  };

  // Salvar frequência
  const saveAttendance = async () => {
    if (!selectedEvent) return;
    if (isLessonCancelled(selectedEvent)) {
      alert('Esta aula está cancelada. Não é possível salvar frequência.');
      return;
    }

    setSaving(true);
    
    try {
      const actor = getCurrentUser();
      const registeredAt = new Date().toISOString();
      const attendanceRecords: Partial<AttendanceItem>[] = studentAttendances.map(sa => ({
        id: sa.id,
        event_id: selectedEvent.id,
        student_id: sa.studentId,
        turma_id: selectedEvent.turma_id,
        disciplina_id: selectedEvent.disciplina_id,
        course_id: selectedEvent.course_id,
        date: new Date(selectedEvent.start_time).toISOString().split('T')[0],
        status: sa.status,
        justification: sa.justification,
        registered_by: actor?.id || undefined,
        registered_at: registeredAt,
      }));
      
      const success = await upsertAttendanceBatch(attendanceRecords);
      
      if (success) {
        await loadData();
        setModalOpen(false);
        alert('Frequência salva com sucesso!');
      } else {
        alert('Erro ao salvar algumas frequências.');
      }
    } catch (error) {
      console.error('Erro ao salvar frequência:', error);
      alert('Erro ao salvar frequência.');
    }
    
    setSaving(false);
  };

  /** Apaga no banco todas as frequências desta aula (desfaz o lançamento). */
  const removeAttendanceForThisEvent = async () => {
    if (!selectedEvent) return;
    if (isLessonCancelled(selectedEvent)) {
      alert('Esta aula está cancelada. Não é possível alterar o lançamento de frequência.');
      return;
    }
    if (
      !window.confirm(
        'Remover todo o lançamento de frequência desta aula?\n\n' +
          'A lista volta ao estado “sem registro”. Depois você pode abrir de novo e lançar corretamente, se quiser.'
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      const ok = await deleteAttendanceByEventId(selectedEvent.id);
      if (ok) {
        await loadData();
        setModalOpen(false);
        alert('Lançamento removido. A frequência desta aula foi apagada.');
      } else {
        alert('Não foi possível remover. Verifique sua conexão ou permissões no Supabase.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro ao remover frequência.');
    } finally {
      setSaving(false);
    }
  };

  // Atualizar status de um aluno
  const updateStudentStatus = (studentId: string, status: AttendanceStatus) => {
    if (selectedEvent && isLessonCancelled(selectedEvent)) return;
    setStudentAttendances(prev => 
      prev.map(sa => sa.studentId === studentId ? { ...sa, status } : sa)
    );
  };

  // Atualizar justificativa de um aluno
  const updateStudentJustification = (studentId: string, justification: string) => {
    if (selectedEvent && isLessonCancelled(selectedEvent)) return;
    setStudentAttendances(prev => 
      prev.map(sa => sa.studentId === studentId ? { ...sa, justification } : sa)
    );
  };

  // Marcar todos como presente
  const markAllPresent = () => {
    if (selectedEvent && isLessonCancelled(selectedEvent)) return;
    setStudentAttendances(prev => prev.map(sa => ({ ...sa, status: 'presente' })));
  };

  // Marcar todos como ausente
  const markAllAbsent = () => {
    if (selectedEvent && isLessonCancelled(selectedEvent)) return;
    setStudentAttendances(prev => prev.map(sa => ({ ...sa, status: 'ausente' })));
  };

  // Abrir modal de registro manual
  const openManualModal = () => {
    setManualDate(new Date().toISOString().split('T')[0]);
    setManualTurma('');
    setManualDisciplina('');
    setManualModalOpen(true);
  };

  // Iniciar registro manual
  const startManualAttendance = () => {
    if (!manualTurma) {
      alert('Selecione uma turma');
      return;
    }
    
    // Criar um evento virtual para o registro manual
    const virtualEvent: EventItem = {
      id: `manual-${Date.now()}`,
      title: `Frequência Manual - ${manualDate}`,
      start_time: `${manualDate}T08:00:00`,
      end_time: `${manualDate}T09:00:00`,
      turma_id: manualTurma,
      disciplina_id: manualDisciplina || undefined,
      course_id: turmas.find(t => t.id === manualTurma)?.course_id,
      status: 'concluido'
    };
    
    setManualModalOpen(false);
    void openAttendanceModal(virtualEvent);
  };

  // Importação: carregar arquivo e gerar preview
  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    setImportResult(null);
    try {
      const text = await file.text();
      const rows = parseFrequenciaCSV(text);
      if (rows.length === 0) {
        setImportPreview(null);
        alert('Nenhuma linha válida encontrada no CSV. Verifique o formato: aluno;status;data_aula;horario;professor;disciplina;turma;curso');
        return;
      }
      const preview = await previewFrequenciaImport(rows);
      setImportPreview(preview);
    } catch (err) {
      console.error(err);
      setImportPreview(null);
      alert('Erro ao ler o arquivo.');
    }
  };

  const handleRunImport = async () => {
    if (!importPreview || importPreview.length === 0) return;
    const validRows = importPreview.filter((p) => !p.error).map((p) => p.row);
    if (validRows.length === 0) {
      alert('Nenhuma linha válida para importar. Corrija os erros no preview.');
      return;
    }
    setImporting(true);
    setImportResult(null);
    try {
      const result = await runFrequenciaImport(validRows, importOptions);
      setImportResult(result);
      await loadData();
      if (result.imported > 0 || result.skippedRows.length > 0) {
        const partes = [`Importação concluída! ${result.imported} registro(s) importado(s).`];
        if (result.skippedRows.length > 0) {
          partes.push(`${result.skippedRows.length} linha(s) ignorada(s) — confira a lista abaixo na tela.`);
        }
        if (result.errors.length > 0) {
          partes.push(`${result.errors.length} erro(s) ao salvar.`);
        }
        alert(partes.join('\n'));
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao importar.');
    }
    setImporting(false);
  };

  // Disciplinas para modal manual
  const manualDisciplinas = useMemo(() => {
    if (!manualTurma) return [];
    const turma = turmas.find(t => t.id === manualTurma);
    if (!turma?.course_id) return disciplinas;
    return disciplinas.filter(d => d.course_id === turma.course_id);
  }, [manualTurma, turmas, disciplinas]);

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
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
            Frequência
          </h2>
          <p className="text-sm text-gray-500 mt-1">Gerencie a frequência e presença dos alunos</p>
        </div>
        <div className="flex items-center gap-3">
          {exportAttendanceRows.length > 0 && (
            <button
              type="button"
              onClick={exportFrequenciaCSV}
              className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2"
            >
              📥 Exportar CSV
            </button>
          )}
          <button
            onClick={openManualModal}
            className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all duration-200"
          >
            + Lançar Frequência Manual
          </button>
        </div>
      </div>

      {/* Importação CSV */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setImportSectionOpen((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <span className="font-semibold text-gray-800">📥 Importar Frequência por CSV</span>
          <span className="text-gray-500">{importSectionOpen ? '▼' : '▶'}</span>
        </button>
        {importSectionOpen && (
          <div className="px-6 pb-6 pt-0 border-t border-gray-100 space-y-4">
            <p className="text-sm text-gray-600">
              Formato: <code className="bg-gray-100 px-1 rounded">aluno;status;data_aula;horario;professor;disciplina;turma;curso</code> — Status: presente, ausente, justificado, atrasado. Curso opcional (se ausente, usa a primeira parte da turma). Alunos são encontrados por nome (exato ou normalizado para caracteres como ë, ®).
            </p>
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Arquivo CSV</label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleImportFileChange}
                  className="block w-full text-sm"
                />
              </div>
              {importPreview && (
                <>
                  <div className="flex flex-wrap gap-4 items-center">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={importOptions.createMissingCourse}
                        onChange={(e) => setImportOptions((o) => ({ ...o, createMissingCourse: e.target.checked }))}
                      />
                      <span className="text-sm">Criar curso se não existir</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={importOptions.createMissingTurma}
                        onChange={(e) => setImportOptions((o) => ({ ...o, createMissingTurma: e.target.checked }))}
                      />
                      <span className="text-sm">Criar turma</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={importOptions.createMissingDisciplina}
                        onChange={(e) => setImportOptions((o) => ({ ...o, createMissingDisciplina: e.target.checked }))}
                      />
                      <span className="text-sm">Criar disciplina</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={importOptions.createMissingTeacher}
                        onChange={(e) => setImportOptions((o) => ({ ...o, createMissingTeacher: e.target.checked }))}
                      />
                      <span className="text-sm">Criar professor</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={importOptions.createEvents}
                        onChange={(e) => setImportOptions((o) => ({ ...o, createEvents: e.target.checked }))}
                      />
                      <span className="text-sm">Criar aulas na agenda</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={handleRunImport}
                    disabled={importing || importPreview.filter((p) => !p.error).length === 0}
                    className="px-5 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-xl font-semibold"
                  >
                    {importing ? 'Importando...' : 'Importar'}
                  </button>
                </>
              )}
            </div>
            {importResult && (
              <div className="p-4 bg-gray-50 rounded-lg text-sm space-y-3">
                <div>
                  <strong>Resultado:</strong> {importResult.imported} importados, {importResult.skipped} ignorados.
                  {(Object.values(importResult.created).some((v) => v > 0) || (importResult.enrollments ?? 0) > 0) && (
                    <span className="ml-2">
                      Criados: {importResult.created.courses} curso(s), {importResult.created.turmas} turma(s), {importResult.created.disciplinas} disciplina(s), {importResult.created.teachers} professor(es), {importResult.created.events} aula(s).
                      {(importResult.enrollments ?? 0) > 0 && ` ${importResult.enrollments} vínculo(s) aluno-turma.`}
                    </span>
                  )}
                </div>
                {importResult.skippedRows.length > 0 && (
                  <div>
                    <div className="font-medium text-gray-800 mb-1">
                      Linhas ignoradas ({importResult.skippedRows.length})
                    </div>
                    <p className="text-xs text-gray-600 mb-2">
                      Corrija o CSV ou o cadastro conforme o motivo de cada linha e importe de novo se precisar.
                    </p>
                    <div className="border border-amber-200 rounded-lg overflow-hidden max-h-56 overflow-y-auto bg-white">
                      <table className="min-w-full text-xs">
                        <thead className="bg-amber-50 sticky top-0">
                          <tr>
                            <th className="px-2 py-1.5 text-left font-semibold text-gray-800">Aluno</th>
                            <th className="px-2 py-1.5 text-left font-semibold text-gray-800">Data</th>
                            <th className="px-2 py-1.5 text-left font-semibold text-gray-800">Horário</th>
                            <th className="px-2 py-1.5 text-left font-semibold text-gray-800">Turma</th>
                            <th className="px-2 py-1.5 text-left font-semibold text-gray-800">Disciplina</th>
                            <th className="px-2 py-1.5 text-left font-semibold text-gray-800">Motivo</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {importResult.skippedRows.map((s, i) => (
                            <tr key={i} className="align-top">
                              <td className="px-2 py-1.5 text-gray-900">{s.aluno || '—'}</td>
                              <td className="px-2 py-1.5 text-gray-700 whitespace-nowrap">{s.data_aula || '—'}</td>
                              <td className="px-2 py-1.5 text-gray-700 whitespace-nowrap">{s.horario || '—'}</td>
                              <td className="px-2 py-1.5 text-gray-700 max-w-[140px] truncate" title={s.turma}>{s.turma || '—'}</td>
                              <td className="px-2 py-1.5 text-gray-700 max-w-[140px] truncate" title={s.disciplina}>{s.disciplina || '—'}</td>
                              <td className="px-2 py-1.5 text-amber-900">{s.motivo}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                {importResult.errors.length > 0 && (
                  <div className="text-red-600 max-h-24 overflow-y-auto">
                    <div className="font-medium mb-1">Erros</div>
                    {importResult.errors.map((e, i) => (
                      <div key={i}>{e}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {importPreview && importPreview.length > 0 && (
              <div className="border rounded-lg overflow-auto max-h-48">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-100 sticky top-0">
                    <tr>
                      <th className="px-2 py-1.5 text-left">Aluno</th>
                      <th className="px-2 py-1.5 text-left">Match</th>
                      <th className="px-2 py-1.5 text-left">Data</th>
                      <th className="px-2 py-1.5 text-left">Status</th>
                      <th className="px-2 py-1.5 text-left">Erro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importPreview.slice(0, 20).map((p, i) => (
                      <tr key={i} className={p.error ? 'bg-red-50' : ''}>
                        <td className="px-2 py-1">{p.row.aluno}</td>
                        <td className="px-2 py-1">
                          {p.studentMatch ? (
                            <span className={p.studentMatchType === 'normalized' ? 'text-amber-600' : 'text-green-600'}>
                              ✓ {p.studentMatch.name} {p.studentMatchType === 'normalized' && '(normalizado)'}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-2 py-1">{p.row.data_aula}</td>
                        <td className="px-2 py-1">{p.row.status}</td>
                        <td className="px-2 py-1 text-red-600">{p.error || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {importPreview.length > 20 && (
                  <div className="px-2 py-1 bg-gray-50 text-gray-500 text-xs">
                    ... e mais {importPreview.length - 20} linhas
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
          <div className="text-sm text-gray-500">Total de Registros</div>
        </div>
        <div className="bg-white rounded-xl border border-green-200 p-4">
          <div className="text-3xl font-bold text-green-600">{stats.presentes}</div>
          <div className="text-sm text-gray-500">Presenças</div>
        </div>
        <div className="bg-white rounded-xl border border-red-200 p-4">
          <div className="text-3xl font-bold text-red-600">{stats.ausentes}</div>
          <div className="text-sm text-gray-500">Ausências</div>
        </div>
        <div className="bg-white rounded-xl border border-yellow-200 p-4">
          <div className="text-3xl font-bold text-yellow-600">{stats.justificados}</div>
          <div className="text-sm text-gray-500">Justificados</div>
        </div>
        <div className="bg-white rounded-xl border border-blue-200 p-4">
          <div className="text-3xl font-bold text-blue-600">{stats.atrasados}</div>
          <div className="text-sm text-gray-500">Atrasados</div>
        </div>
      </div>

      {/* Gráficos */}
      {(chartData.length > 0 || attendanceByDate.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {chartData.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="font-semibold text-gray-700 mb-3">Distribuição por status</h3>
              <div className="space-y-2">
                {chartData.map((d, i) => {
                  const pct = stats.total > 0 ? (d.value / stats.total) * 100 : 0;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 text-sm text-gray-700">{d.label}</span>
                      <div className="flex-1 h-6 min-w-0 rounded bg-gray-100 overflow-hidden">
                        <div className={`h-full rounded bg-gradient-to-r ${d.color}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-12 text-right text-sm font-medium">{d.value}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {attendanceByDate.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="font-semibold text-gray-700 mb-3">Últimas 14 datas (presenças x ausências)</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {attendanceByDate.map((d, i) => {
                  const max = Math.max(1, ...attendanceByDate.map(x => x.total));
                  const pct = (d.total / max) * 100;
                  const presPct = d.total > 0 ? (d.presentes / d.total) * 100 : 0;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 text-xs text-gray-600">
                        {new Date(d.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                      </span>
                      <div className="flex-1 h-5 min-w-0 rounded bg-gray-100 overflow-hidden flex">
                        <div className="bg-green-500" style={{ width: `${presPct}%` }} />
                        <div className="bg-red-500" style={{ width: `${100 - presPct}%` }} />
                      </div>
                      <span className="w-16 text-right text-xs">{d.presentes}/{d.total}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Abas: Aulas | Lista de Frequências */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => { setViewTab('aulas'); setEventsPage(0); }}
          className={`px-4 py-2 font-medium ${viewTab === 'aulas' ? 'border-b-2 border-orange-500 text-orange-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Aulas e Eventos ({filteredEventsAll.length})
        </button>
        <button
          onClick={() => { setViewTab('lista'); setListaPage(0); }}
          className={`px-4 py-2 font-medium ${viewTab === 'lista' ? 'border-b-2 border-orange-500 text-orange-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Lista de Frequências ({filteredAttendance.length})
        </button>
      </div>

      {/* Filtros em cascata: curso → turma → disciplina → professor */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-700 mb-1">Filtros</h3>
        <p className="text-xs text-gray-500 mb-3">
          Selecione na ordem: curso restringe turmas; turma restringe disciplinas; com disciplina, professor lista quem já tem aula nessa disciplina na agenda.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
          <div>
            <label className="text-xs text-gray-500">Curso</label>
            <select
              value={filterCourse}
              onChange={(e) => {
                setFilterCourse(e.target.value);
                setFilterTurma('');
                setFilterDisciplina('');
                setFilterProfessor('');
              }}
              className="w-full border rounded-lg p-2 text-sm"
            >
              <option value="">Todos os cursos</option>
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Turma</label>
            <select
              value={filterTurma}
              onChange={(e) => {
                setFilterTurma(e.target.value);
                setFilterDisciplina('');
                setFilterProfessor('');
              }}
              className="w-full border rounded-lg p-2 text-sm"
            >
              <option value="">Todas as turmas</option>
              {filterTurmasOptions.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Disciplina</label>
            <select
              value={filterDisciplina}
              onChange={(e) => {
                setFilterDisciplina(e.target.value);
                setFilterProfessor('');
              }}
              className="w-full border rounded-lg p-2 text-sm"
            >
              <option value="">Todas as disciplinas</option>
              {filterDisciplinasOptions.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Professor</label>
            <select
              value={filterProfessor}
              onChange={(e) => setFilterProfessor(e.target.value)}
              className="w-full border rounded-lg p-2 text-sm"
            >
              <option value="">Todos os professores</option>
              {filterProfessorsOptions.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Aluno</label>
            <input
              type="text"
              value={filterAluno}
              onChange={(e) => setFilterAluno(e.target.value)}
              placeholder="Nome do aluno"
              className="w-full border rounded-lg p-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">Data Início</label>
            <input
              type="date"
              value={filterDateStart}
              onChange={(e) => setFilterDateStart(e.target.value)}
              className="w-full border rounded-lg p-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">Data Fim</label>
            <input
              type="date"
              value={filterDateEnd}
              onChange={(e) => setFilterDateEnd(e.target.value)}
              className="w-full border rounded-lg p-2 text-sm"
            />
          </div>
          <div className="flex items-end sm:col-span-2 xl:col-span-2">
            <button
              type="button"
              onClick={() => {
                setFilterCourse('');
                setFilterTurma('');
                setFilterDisciplina('');
                setFilterProfessor('');
                setFilterAluno('');
                setFilterDateStart('');
                setFilterDateEnd('');
              }}
              className="w-full border border-gray-300 rounded-lg p-2 text-sm hover:bg-gray-50"
            >
              Limpar Filtros
            </button>
          </div>
        </div>
      </div>

      {viewTab === 'aulas' && (
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50 flex justify-between items-center">
          <div>
            <h3 className="font-semibold text-orange-800">Aulas e Eventos</h3>
            <p className="text-sm text-orange-600">Clique em uma aula para lançar ou editar a frequência</p>
          </div>
          {totalEventsPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setEventsPage(p => Math.max(0, p - 1))}
                disabled={eventsPage === 0}
                className="px-3 py-1 border rounded disabled:opacity-50"
              >
                Anterior
              </button>
              <span className="text-sm text-gray-600">
                {eventsPage + 1} / {totalEventsPages}
              </span>
              <button
                onClick={() => setEventsPage(p => Math.min(totalEventsPages - 1, p + 1))}
                disabled={eventsPage >= totalEventsPages - 1}
                className="px-3 py-1 border rounded disabled:opacity-50"
              >
                Próxima
              </button>
            </div>
          )}
        </div>

        <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
          {eventsByDatePaged.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-5xl mb-3">📅</div>
              <p>Nenhuma aula encontrada com os filtros selecionados.</p>
              <p className="text-sm mt-1">Cadastre aulas na Agenda ou ajuste os filtros.</p>
            </div>
          ) : (
            eventsByDatePaged.map(([date, dayEvents]) => (
              <div key={date} className="p-4">
                {/* Data */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 text-sm font-bold">
                    {new Date(date + 'T12:00:00').getDate()}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800">
                      {new Date(date + 'T12:00:00').toLocaleDateString('pt-BR', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </div>
                    <div className="text-xs text-gray-500">{dayEvents.length} aula(s)</div>
                  </div>
                </div>

                {/* Eventos do dia */}
                <div className="space-y-2 ml-10">
                  {dayEvents.map(event => {
                    const counts = getEventAttendanceCount(event.id);
                    const hasAttendance = counts.total > 0;
                    
                    return (
                      <div
                        key={event.id}
                        onClick={() => void openAttendanceModal(event)}
                        className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                          hasAttendance 
                            ? 'border-green-200 bg-green-50 hover:bg-green-100' 
                            : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
                        }`}
                      >
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{event.title}</div>
                          <div className="text-sm text-gray-500 flex flex-wrap gap-2 mt-1">
                            <span>🎓 {getTurmaName(event.turma_id)}</span>
                            <span>📚 {getDisciplinaName(event.disciplina_id)}</span>
                            <span>👨‍🏫 {getTeacherName(event.teacher_id)}</span>
                            <span>⏰ {new Date(event.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          {hasAttendance ? (
                            <div className="text-sm">
                              <span className="text-green-600 font-medium">{counts.presentes}✓</span>
                              <span className="mx-1 text-gray-400">/</span>
                              <span className="text-red-600 font-medium">{counts.ausentes}✗</span>
                            </div>
                          ) : (
                            <span className="text-xs text-orange-600 bg-orange-100 px-2 py-1 rounded">
                              Sem registro
                            </span>
                          )}
                          <div className="mt-2 flex flex-wrap gap-1 justify-end">
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                void deleteFrequencySingleOccurrence(event);
                              }}
                              className="text-xs px-2 py-1 rounded border border-amber-400 text-amber-900 hover:bg-amber-50"
                              title="Remove só esta aula na agenda e a frequência deste dia (mantém o restante da sequência)"
                            >
                              Só esta aula
                            </button>
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                void deleteFrequencySequence(event);
                              }}
                              className="text-xs px-2 py-1 rounded border border-red-300 text-red-700 hover:bg-red-50"
                              title="Excluir toda a sequência: frequência e todos os eventos vinculados"
                            >
                              Excluir sequência
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      )}

      {viewTab === 'lista' && (
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50 flex justify-between items-center">
          <h3 className="font-semibold text-orange-800">Lista de Frequências</h3>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">
              {filteredAttendance.length} registro(s)
            </span>
            {Math.ceil(filteredAttendance.length / LISTA_PAGE_SIZE) > 1 && (
              <>
                <button
                  onClick={() => setListaPage(p => Math.max(0, p - 1))}
                  disabled={listaPage === 0}
                  className="px-3 py-1 border rounded disabled:opacity-50 text-sm"
                >
                  Anterior
                </button>
                <span className="text-sm">
                  {listaPage + 1} / {Math.ceil(filteredAttendance.length / LISTA_PAGE_SIZE)}
                </span>
                <button
                  onClick={() => setListaPage(p => Math.min(Math.ceil(filteredAttendance.length / LISTA_PAGE_SIZE) - 1, p + 1))}
                  disabled={listaPage >= Math.ceil(filteredAttendance.length / LISTA_PAGE_SIZE) - 1}
                  className="px-3 py-1 border rounded disabled:opacity-50 text-sm"
                >
                  Próxima
                </button>
              </>
            )}
          </div>
        </div>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left">Data</th>
                <th className="px-3 py-2 text-left">Aluno</th>
                <th className="px-3 py-2 text-left">Turma</th>
                <th className="px-3 py-2 text-left">Disciplina</th>
                <th className="px-3 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredAttendance
                .slice(listaPage * LISTA_PAGE_SIZE, (listaPage + 1) * LISTA_PAGE_SIZE)
                .map(a => {
                  const ev = a.event_id ? eventById.get(a.event_id) : null;
                  const canOpenEvent = Boolean(ev);
                  const aluno = students.find(s => s.id === a.student_id)?.name ?? studentUsers.find(u => u.id === a.student_id || u.id === a.user_id)?.name ?? '—';
                  return (
                    <tr
                      key={a.id}
                      onClick={() => {
                        if (ev) void openAttendanceModal(ev);
                      }}
                      className={`border-t border-gray-100 hover:bg-gray-50 ${
                        canOpenEvent ? 'cursor-pointer' : ''
                      }`}
                      title={canOpenEvent ? 'Abrir chamada desta aula' : 'Registro sem evento vinculado'}
                    >
                      <td className="px-3 py-2">{a.date ? new Date(a.date + 'T12:00:00').toLocaleDateString('pt-BR') : '—'}</td>
                      <td className="px-3 py-2">{aluno}</td>
                      <td className="px-3 py-2">{getTurmaName(a.turma_id || ev?.turma_id)}</td>
                      <td className="px-3 py-2">{getDisciplinaName(a.disciplina_id || ev?.disciplina_id)}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          a.status === 'presente' ? 'bg-green-100 text-green-700' :
                          a.status === 'ausente' ? 'bg-red-100 text-red-700' :
                          a.status === 'justificado' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {a.status === 'presente' ? 'Presente' : a.status === 'ausente' ? 'Ausente' : a.status === 'justificado' ? 'Justificado' : 'Atrasado'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        {filteredAttendance.length === 0 && (
          <div className="p-8 text-center text-gray-500">
            Nenhum registro de frequência com os filtros selecionados.
          </div>
        )}
      </div>
      )}

      {/* Modal de Lançamento de Frequência */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Frequência - ${selectedEvent?.title || ''}`}
        footer={
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center w-full gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={markAllPresent}
                disabled={attendanceModalFrozen}
                className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-green-100"
              >
                ✓ Todos Presentes
              </button>
              <button
                type="button"
                onClick={markAllAbsent}
                disabled={attendanceModalFrozen}
                className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-red-100"
              >
                ✗ Todos Ausentes
              </button>
              <button
                type="button"
                onClick={() => void removeAttendanceForThisEvent()}
                disabled={saving || !selectedEvent?.id || attendanceModalFrozen}
                title="Apaga no sistema todos os registros de frequência desta aula."
                className="px-3 py-1 text-sm border border-amber-400 text-amber-900 rounded hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Remover lançamento
              </button>
              <button
                type="button"
                onClick={() => selectedEvent && void deleteFrequencySingleOccurrence(selectedEvent)}
                disabled={saving || !selectedEvent?.id}
                title="Remove só este horário na agenda e a frequência desta aula. Mantém as demais datas da sequência."
                className="px-3 py-1 text-sm border border-amber-500 text-amber-900 rounded hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Só esta aula + agenda
              </button>
              <button
                type="button"
                onClick={() => selectedEvent && void deleteFrequencySequence(selectedEvent)}
                disabled={saving || !selectedEvent?.id}
                title="Exclui toda a sequência na agenda e todas as frequências vinculadas."
                className="px-3 py-1 text-sm border border-red-400 text-red-700 rounded hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Excluir sequência + agenda
              </button>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void saveAttendance()}
                disabled={saving || attendanceModalFrozen}
                className="px-6 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Salvando...' : 'Salvar Frequência'}
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {attendanceModalFrozen && (
            <div className="rounded-lg border border-gray-400 bg-gray-100 px-3 py-2 text-sm text-gray-800">
              <strong>Aula cancelada.</strong> Não é possível lançar nem alterar frequência.
            </div>
          )}
          {/* Info do evento */}
          {selectedEvent && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-gray-500">Data:</span> {new Date(selectedEvent.start_time).toLocaleDateString('pt-BR')}</div>
                <div><span className="text-gray-500">Horário:</span> {new Date(selectedEvent.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
                <div><span className="text-gray-500">Turma:</span> {getTurmaName(selectedEvent.turma_id)}</div>
                <div><span className="text-gray-500">Disciplina:</span> {getDisciplinaName(selectedEvent.disciplina_id)}</div>
              </div>
              {frequenciaModalLaunchDisplay ? (
                <div className="mt-3 pt-3 border-t border-orange-200/80 text-xs text-gray-600 space-y-1">
                  <div>
                    <span className="text-gray-500">Último lançamento:</span>{' '}
                    <span className="text-gray-900 font-medium">{frequenciaModalLaunchDisplay.atText}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Lançado por:</span>{' '}
                    <span className="text-gray-900 font-medium">{frequenciaModalLaunchDisplay.byText}</span>
                  </div>
                </div>
              ) : (
                <p className="mt-3 pt-3 border-t border-orange-200/80 text-xs text-gray-500">
                  Ainda não há frequência salva para esta aula.
                </p>
              )}
            </div>
          )}

          {/* Lista de alunos */}
          {studentAttendances.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">👥</div>
              <p className="font-medium">Nenhum aluno encontrado nesta turma.</p>
              <p className="text-sm mt-1">Vincule alunos à turma em <strong>Gestão → Turmas → Matrícula</strong> e garanta que estejam cadastrados em <strong>Gestão → Alunos</strong>.</p>
              {selectedEvent?.turma_id && (() => {
                const usersInTurma = studentUsers.filter(u => u.turma_id === selectedEvent.turma_id);
                if (usersInTurma.length > 0) return (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-left text-sm text-gray-700">
                    <p className="font-medium text-blue-800 mb-1">Usuários vinculados à turma (sem cadastro em Alunos):</p>
                    <ul className="list-disc list-inside">{usersInTurma.map(u => <li key={u.id}>{u.name}</li>)}</ul>
                    <p className="mt-2 text-xs">Cadastre-os em Gestão → Alunos e depois vincule na Matrícula.</p>
                  </div>
                );
                return null;
              })()}
            </div>
          ) : (
            <div className={`border rounded-lg divide-y max-h-96 overflow-y-auto ${attendanceModalFrozen ? 'bg-gray-50' : ''}`}>
              {studentAttendances.map((sa, index) => (
                <div key={sa.studentId} className="p-3 hover:bg-gray-50">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="text-sm text-gray-400 w-6 shrink-0">{index + 1}.</span>
                      <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium shrink-0">
                        {sa.studentName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium truncate">{sa.studentName}</div>
                        {sa.enrollmentFormatLabel ? (
                          <div className="text-xs text-gray-500 mt-0.5">{sa.enrollmentFormatLabel}</div>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateStudentStatus(sa.studentId, 'presente')}
                        disabled={attendanceModalFrozen}
                        className={`px-3 py-1 rounded text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          sa.status === 'presente' 
                            ? 'bg-green-500 text-white' 
                            : 'bg-gray-100 text-gray-600 hover:bg-green-100'
                        }`}
                      >
                        ✓ P
                      </button>
                      <button
                        onClick={() => updateStudentStatus(sa.studentId, 'ausente')}
                        disabled={attendanceModalFrozen}
                        className={`px-3 py-1 rounded text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          sa.status === 'ausente' 
                            ? 'bg-red-500 text-white' 
                            : 'bg-gray-100 text-gray-600 hover:bg-red-100'
                        }`}
                      >
                        ✗ F
                      </button>
                      <button
                        onClick={() => updateStudentStatus(sa.studentId, 'justificado')}
                        disabled={attendanceModalFrozen}
                        className={`px-3 py-1 rounded text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          sa.status === 'justificado' 
                            ? 'bg-yellow-500 text-white' 
                            : 'bg-gray-100 text-gray-600 hover:bg-yellow-100'
                        }`}
                      >
                        J
                      </button>
                      <button
                        onClick={() => updateStudentStatus(sa.studentId, 'atrasado')}
                        disabled={attendanceModalFrozen}
                        className={`px-3 py-1 rounded text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          sa.status === 'atrasado' 
                            ? 'bg-blue-500 text-white' 
                            : 'bg-gray-100 text-gray-600 hover:bg-blue-100'
                        }`}
                      >
                        A
                      </button>
                    </div>
                  </div>
                  {(sa.status === 'justificado' || sa.status === 'atrasado') && (
                    <div className="mt-2 ml-12">
                      <input
                        type="text"
                        disabled={attendanceModalFrozen}
                        placeholder="Justificativa/Observação..."
                        value={sa.justification || ''}
                        onChange={(e) => updateStudentJustification(sa.studentId, e.target.value)}
                        className="w-full border rounded px-3 py-1 text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Legenda */}
          <div className="flex justify-center gap-4 text-xs text-gray-500 pt-2 border-t">
            <span><span className="text-green-500">P</span> = Presente</span>
            <span><span className="text-red-500">F</span> = Falta</span>
            <span><span className="text-yellow-500">J</span> = Justificado</span>
            <span><span className="text-blue-500">A</span> = Atrasado</span>
          </div>
        </div>
      </Modal>

      {/* Modal de Frequência Manual */}
      <Modal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        title="Lançar Frequência Manual"
        footer={
          <div className="flex gap-2 justify-end">
            <button onClick={() => setManualModalOpen(false)} className="px-4 py-2 border rounded-lg">
              Cancelar
            </button>
            <button
              onClick={startManualAttendance}
              className="px-6 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg font-medium"
            >
              Continuar
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Use esta opção para lançar frequência de uma aula que não está na agenda.
          </p>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Data *</label>
            <input
              type="date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              className="w-full border rounded-lg p-2 mt-1"
            />
          </div>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Turma *</label>
            <select
              value={manualTurma}
              onChange={(e) => setManualTurma(e.target.value)}
              className="w-full border rounded-lg p-2 mt-1"
            >
              <option value="">Selecione uma turma</option>
              {turmas.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Disciplina (opcional)</label>
            <select
              value={manualDisciplina}
              onChange={(e) => setManualDisciplina(e.target.value)}
              className="w-full border rounded-lg p-2 mt-1"
              disabled={!manualTurma}
            >
              <option value="">Selecione uma disciplina</option>
              {manualDisciplinas.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
