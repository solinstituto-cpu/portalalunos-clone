import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  getAllTurmaExams,
  getAttemptsForExam,
  getStudents,
  getTurmas,
  getCourses,
  getDisciplinas as getSupabaseDisciplinas,
  getEvents,
  getTeachers,
  getEnrollmentsByTurma,
  getAllStudentUsers,
  getAttendance,
  getHolidays,
  type EventItem,
  type TurmaItem,
  type StudentEnrollment,
  type StudentUserItem,
  type TeacherItem,
  type AttendanceItem,
  type HolidayItem,
  type CourseItem
} from '../lib/supabaseService';
import { supabase } from '../lib/supabase';
import { currentUserHasPermission, type StudentItem } from '../lib/storage';
import { toCanonicalUserRole } from '../lib/roleNormalization';
import { planningService } from '../features/planejamento/services/planningService';
import type { PlanningLesson } from '../features/planejamento/types';

type TurmaExamRow = {
  id: string;
  turma_id: string;
  title: string;
  disciplina_id: string;
  total_questions: number;
};
type AttemptRow = { id: string; student_id: string; exam_id: string; score: number; completed_at: string };

const STATUS_PLANEJAMENTO: Record<string, string> = {
  em_selecao: 'Em Seleção',
  professor_selecionado: 'Com Professor',
  concluido: 'Concluído',
  cancelado: 'Cancelado'
};

const STATUS_AGENDA: Record<string, string> = {
  agendado: 'Agendado',
  concluido: 'Concluído',
  cancelado: 'Cancelado'
};

export default function Relatorios() {
  const [loading, setLoading] = useState(true);
  const [turmaExams, setTurmaExams] = useState<TurmaExamRow[]>([]);
  const [attemptsByExam, setAttemptsByExam] = useState<Record<string, AttemptRow[]>>({});
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [turmas, setTurmas] = useState<{ id: string; name: string }[]>([]);
  const [disciplinas, setDisciplinas] = useState<{ id: string; name: string }[]>([]);
  const [planningLessons, setPlanningLessons] = useState<PlanningLesson[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; name: string }[]>([]);
  const [turmasFull, setTurmasFull] = useState<TurmaItem[]>([]);
  const [courses, setCourses] = useState<{ id: string; name: string }[]>([]);
  const [enrollmentsByTurma, setEnrollmentsByTurma] = useState<Record<string, StudentEnrollment[]>>({});
  const [filterStartDateTurmas, setFilterStartDateTurmas] = useState('');
  const [filterEndDateTurmas, setFilterEndDateTurmas] = useState('');
  const [filterAgendaStart, setFilterAgendaStart] = useState('');
  const [filterAgendaEnd, setFilterAgendaEnd] = useState('');
  const [filterAgendaCourse, setFilterAgendaCourse] = useState('');
  const [filterAgendaTurma, setFilterAgendaTurma] = useState('');
  const [filterAgendaDisciplina, setFilterAgendaDisciplina] = useState('');
  const [filterAgendaProfessor, setFilterAgendaProfessor] = useState('');
  const [filterPlanStart, setFilterPlanStart] = useState('');
  const [filterPlanEnd, setFilterPlanEnd] = useState('');
  const [filterPlanCourse, setFilterPlanCourse] = useState('');
  const [filterPlanTurma, setFilterPlanTurma] = useState('');
  const [filterPlanDisciplina, setFilterPlanDisciplina] = useState('');
  const [filterPlanProfessor, setFilterPlanProfessor] = useState('');
  const [alunosReportList, setAlunosReportList] = useState<StudentUserItem[]>([]);
  const [filterAlunosSearch, setFilterAlunosSearch] = useState('');
  const [filterAlunosCourse, setFilterAlunosCourse] = useState('');
  const [filterAlunosTurma, setFilterAlunosTurma] = useState('');
  const [filterAlunosPhone, setFilterAlunosPhone] = useState('');
  const [teachersFull, setTeachersFull] = useState<TeacherItem[]>([]);
  const [disciplinasFull, setDisciplinasFull] = useState<{ id: string; name: string; course_id?: string }[]>([]);
  const [lastLoginByUserId, setLastLoginByUserId] = useState<Record<string, string>>({});
  const [filterProfessoresSearch, setFilterProfessoresSearch] = useState('');
  const [disciplinasReportList, setDisciplinasReportList] = useState<{ id: string; name: string; description?: string; course_id?: string; hours?: number; semester?: number; status?: string }[]>([]);
  const [filterDisciplinasSearch, setFilterDisciplinasSearch] = useState('');
  const [filterDisciplinasCourse, setFilterDisciplinasCourse] = useState('');
  const [filterDisciplinasStatus, setFilterDisciplinasStatus] = useState<'todos' | 'ativa' | 'inativa'>('todos');
  const [attendanceList, setAttendanceList] = useState<AttendanceItem[]>([]);
  const [filterFreqCourse, setFilterFreqCourse] = useState('');
  const [filterFreqTurma, setFilterFreqTurma] = useState('');
  const [filterFreqDisciplina, setFilterFreqDisciplina] = useState('');
  const [filterFreqDateStart, setFilterFreqDateStart] = useState('');
  const [filterFreqDateEnd, setFilterFreqDateEnd] = useState('');
  const [holidaysReportList, setHolidaysReportList] = useState<HolidayItem[]>([]);
  const [filterFeriadosType, setFilterFeriadosType] = useState('');
  const [filterFeriadosDateStart, setFilterFeriadosDateStart] = useState('');
  const [filterFeriadosDateEnd, setFilterFeriadosDateEnd] = useState('');
  const [coursesReportList, setCoursesReportList] = useState<CourseItem[]>([]);
  const [filterCursosSearch, setFilterCursosSearch] = useState('');
  const [filterCursosStatus, setFilterCursosStatus] = useState<'todos' | 'active' | 'inactive'>('todos');
  const [filterFeriadosSearch, setFilterFeriadosSearch] = useState('');

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const [exams, studentsData, turmasData, coursesData, discData, lessons, eventsData, teachersData, alunosData, attendanceData, holidaysData] = await Promise.all([
        getAllTurmaExams(),
        getStudents(),
        getTurmas(),
        getCourses(),
        getSupabaseDisciplinas(),
        planningService.listLessons(),
        getEvents(),
        getTeachers(),
        getAllStudentUsers(),
        getAttendance(),
        getHolidays()
      ]);
      setAttendanceList(attendanceData || []);
      setHolidaysReportList(holidaysData || []);
      setDisciplinasReportList((discData || []).map((d) => ({
        id: d.id,
        name: d.name,
        description: d.description,
        course_id: d.course_id ?? undefined,
        hours: d.hours,
        semester: d.semester,
        status: d.status
      })));
      setAlunosReportList(alunosData || []);
      setTurmaExams(exams as TurmaExamRow[]);
      setStudents(studentsData as StudentItem[]);
      setTurmas(turmasData.map((t: { id: string; name: string }) => ({ id: t.id, name: t.name })));
      setTurmasFull(turmasData as TurmaItem[]);
      setCourses((coursesData || []).map((c: { id: string; name: string }) => ({ id: c.id, name: c.name })));
      setCoursesReportList((coursesData || []) as CourseItem[]);
      setDisciplinas(discData.map((d: { id: string; name: string }) => ({ id: d.id, name: d.name })));
      setDisciplinasFull((discData || []).map((d) => ({ id: d.id, name: d.name, course_id: d.course_id ?? undefined })));
      setPlanningLessons(lessons);
      setEvents(eventsData);
      setTeachersFull((teachersData || []) as TeacherItem[]);
      setTeachers(Array.isArray(teachersData) ? teachersData.map((t: { id: string; name: string }) => ({ id: t.id, name: t.name })) : []);
      const { data: usersData } = await supabase.from('users').select('id, email, last_login');
      const loginMap: Record<string, string> = {};
      for (const u of usersData || []) {
        const id = (u as { id: string }).id;
        const email = ((u as { email?: string }).email || '').toLowerCase().trim();
        const last = (u as { last_login?: string }).last_login;
        const formatted = last ? new Date(last).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', hour12: false }) : '';
        if (id) loginMap[id] = formatted;
        if (email) loginMap[email] = formatted;
      }
      setLastLoginByUserId(loginMap);
      const byExam: Record<string, AttemptRow[]> = {};
      for (const exam of exams) {
        const attempts = await getAttemptsForExam(exam.id);
        byExam[exam.id] = attempts as AttemptRow[];
      }
      setAttemptsByExam(byExam);
      const byTurma: Record<string, StudentEnrollment[]> = {};
      await Promise.all(
        (turmasData || []).map(async (t: TurmaItem) => {
          byTurma[t.id] = await getEnrollmentsByTurma(t.id);
        })
      );
      setEnrollmentsByTurma(byTurma);
    } catch (e) {
      console.error('Erro ao carregar relatórios:', e);
    } finally {
      setLoading(false);
    }
  };

  const getStudentName = (id: string) => students.find((s) => s.id === id)?.name ?? 'Aluno';
  const getStudentNameForFreq = (id?: string) =>
    students.find((s) => s.id === id)?.name ?? alunosReportList.find((a) => a.id === id)?.name ?? (id || '—');
  const getTurmaName = (id: string) => turmas.find((t) => t.id === id)?.name ?? id;
  const getDisciplinaName = (id: string) => disciplinas.find((d) => d.id === id)?.name ?? id;
  const getTeacherName = (id: string) => teachers.find((t) => t.id === id)?.name ?? id;
  const getCourseName = (id: string) => courses.find((c) => c.id === id)?.name ?? id;

  const filteredAlunosReport = alunosReportList
    .filter((a) => {
      if (filterAlunosSearch.trim()) {
        const q = filterAlunosSearch.toLowerCase().trim();
        if (!a.name?.toLowerCase().includes(q) && !a.email?.toLowerCase().includes(q)) return false;
      }
      if (filterAlunosCourse) {
        const match = a.course_id === filterAlunosCourse || (Array.isArray(a.course_ids) && a.course_ids.includes(filterAlunosCourse));
        if (!match) return false;
      }
      if (filterAlunosTurma) {
        const match = a.turma_id === filterAlunosTurma || (Array.isArray(a.turma_ids) && a.turma_ids.includes(filterAlunosTurma));
        if (!match) return false;
      }
      if (filterAlunosPhone.trim()) {
        const q = filterAlunosPhone.toLowerCase().trim();
        if (!a.phone?.toLowerCase().includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));

  const exportAlunosCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Email', 'Telefone', 'Curso', 'Turma', 'Status'];
    const rows = filteredAlunosReport.map((a) => [
      a.name || '',
      a.email || '',
      a.phone || '',
      getCourseName(a.course_id || ''),
      getTurmaName(a.turma_id || ''),
      (a.status === 'active' || a.status === 'ativo') ? 'Ativo' : 'Inativo'
    ]);
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_alunos_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const filteredCursosReport = coursesReportList
    .filter((c) => {
      if (filterCursosStatus !== 'todos' && c.status !== filterCursosStatus) return false;
      if (filterCursosSearch.trim()) {
        const k = filterCursosSearch.toLowerCase().trim();
        const name = (c.name || '').toLowerCase();
        const desc = (c.description || '').toLowerCase();
        const duration = (c.duration_months != null ? `${c.duration_months}` : '');
        if (!name.includes(k) && !desc.includes(k) && !duration.includes(k)) return false;
      }
      return true;
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));

  const exportCursosCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Descrição', 'Duração (meses)', 'Status', 'Disciplinas'];
    const rows = filteredCursosReport.map((c) => {
      const discNames = disciplinasFull.filter((d) => d.course_id === c.id).map((d) => d.name).join('; ');
      return [
        c.name || '',
        c.description || '',
        c.duration_months != null ? String(c.duration_months) : '-',
        c.status === 'active' ? 'Ativo' : 'Inativo',
        discNames || '-'
      ];
    });
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_cursos_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const getCourseNameForDisc = (courseId?: string) => (courseId ? getCourseName(courseId) : 'Sem curso vinculado');
  const filteredDisciplinasReport = disciplinasReportList
    .filter((d) => {
      if (filterDisciplinasCourse && d.course_id !== filterDisciplinasCourse) return false;
      if (filterDisciplinasStatus !== 'todos' && d.status !== filterDisciplinasStatus) return false;
      if (filterDisciplinasSearch.trim()) {
        const k = filterDisciplinasSearch.toLowerCase().trim();
        const courseName = getCourseNameForDisc(d.course_id).toLowerCase();
        const name = (d.name || '').toLowerCase();
        const hours = (d.hours != null ? `${d.hours}` : '').toLowerCase();
        const semester = (d.semester != null ? `${d.semester}` : '').toLowerCase();
        const status = (d.status || '').toLowerCase();
        if (!name.includes(k) && !courseName.includes(k) && !hours.includes(k) && !semester.includes(k) && !status.includes(k)) return false;
      }
      return true;
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));

  const exportDisciplinasCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Curso', 'Descrição', 'Carga Horária', 'Semestre', 'Status'];
    const rows = filteredDisciplinasReport.map((d) => [
      d.name || '',
      getCourseNameForDisc(d.course_id),
      d.description || '',
      d.hours != null ? `${d.hours}h` : '-',
      d.semester != null ? `${d.semester}º` : '-',
      (d.status === 'ativa' || d.status === 'active') ? 'Ativa' : 'Inativa'
    ]);
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_disciplinas_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const filteredEventsFreq = events.filter((e) => {
    if (e.type === 'feriado' || e.type === 'recesso') return false;
    if (filterFreqCourse && e.course_id !== filterFreqCourse) return false;
    if (filterFreqTurma && e.turma_id !== filterFreqTurma) return false;
    if (filterFreqDisciplina && e.disciplina_id !== filterFreqDisciplina) return false;
    const eventDate = new Date(e.start_time).toISOString().split('T')[0];
    if (filterFreqDateStart && eventDate < filterFreqDateStart) return false;
    if (filterFreqDateEnd && eventDate > filterFreqDateEnd) return false;
    return true;
  });
  const filteredFreqEventIds = new Set(filteredEventsFreq.map((e) => e.id));
  const eventByIdFreq = new Map(filteredEventsFreq.map((e) => [e.id, e]));
  const frequenciaReportRows = attendanceList
    .filter((a) => a.event_id && filteredFreqEventIds.has(a.event_id))
    .map((a) => {
      const ev = eventByIdFreq.get(a.event_id!);
      const dateStr = a.date ? new Date(a.date + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
      const timeStr = ev?.start_time ? new Date(ev.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—';
      const statusLabel = a.status === 'presente' ? 'Presente' : a.status === 'ausente' ? 'Ausente' : a.status === 'justificado' ? 'Justificado' : 'Atrasado';
      const aluno = getStudentNameForFreq(a.student_id || a.user_id);
      return {
        data: dateStr,
        horario: timeStr,
        curso: getCourseName(a.course_id || ev?.course_id || ''),
        turma: getTurmaName(a.turma_id || ev?.turma_id || ''),
        disciplina: getDisciplinaName(a.disciplina_id || ev?.disciplina_id || ''),
        professor: getTeacherName(ev?.teacher_id || ''),
        aluno,
        status: statusLabel,
        justificativa: a.justification || '',
        sortKey: `${a.date}_${ev?.start_time || ''}_${aluno}`
      };
    })
    .sort((x, y) => y.sortKey.localeCompare(x.sortKey));

  const exportFrequenciaCSV = () => {
    const BOM = '\uFEFF';
    const generatedAt = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', hour12: false });
    const filterParts: string[] = [];
    if (filterFreqCourse) filterParts.push(`Curso: ${getCourseName(filterFreqCourse)}`);
    if (filterFreqTurma) filterParts.push(`Turma: ${getTurmaName(filterFreqTurma)}`);
    if (filterFreqDisciplina) filterParts.push(`Disciplina: ${getDisciplinaName(filterFreqDisciplina)}`);
    if (filterFreqDateStart) filterParts.push(`Data de: ${new Date(filterFreqDateStart + 'T12:00:00').toLocaleDateString('pt-BR')}`);
    if (filterFreqDateEnd) filterParts.push(`Data até: ${new Date(filterFreqDateEnd + 'T12:00:00').toLocaleDateString('pt-BR')}`);
    const filterLine = filterParts.length > 0 ? filterParts.join(' | ') : 'Todos os filtros';
    const summary = [
      `"Relatório de Frequência - Gerado em ${generatedAt}"`,
      `"Filtros aplicados: ${filterLine}"`,
      `"Total de registros: ${frequenciaReportRows.length}"`,
      ''
    ].join('\r\n');
    const headers = ['Data', 'Horário', 'Curso', 'Turma', 'Disciplina', 'Professor', 'Aluno', 'Status', 'Justificativa'];
    const dataRows = frequenciaReportRows.map((r) =>
      [r.data, r.horario, r.curso, r.turma, r.disciplina, r.professor, r.aluno, r.status, r.justificativa]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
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

  const getFeriadosTypeLabel = (type: string) => (type === 'feriado' ? 'Feriado' : type === 'recesso' ? 'Recesso' : 'Período de Férias');
  const formatFeriadosDate = (dateStr: string) => new Date(dateStr + 'T00:00:00').toLocaleDateString('pt-BR');
  const filteredFeriadosReport = holidaysReportList.filter((h) => {
    if (filterFeriadosType && (h.type === 'recesso' ? 'ferias' : h.type) !== filterFeriadosType) return false;
    if (filterFeriadosDateStart && h.end_date < filterFeriadosDateStart) return false;
    if (filterFeriadosDateEnd && h.start_date > filterFeriadosDateEnd) return false;
    if (filterFeriadosSearch.trim()) {
      const q = filterFeriadosSearch.toLowerCase();
      const name = (h.name || '').toLowerCase();
      const type = getFeriadosTypeLabel(h.type).toLowerCase();
      const period = `${formatFeriadosDate(h.start_date)} ${formatFeriadosDate(h.end_date)}`.toLowerCase();
      const desc = (h.description || '').toLowerCase();
      if (!name.includes(q) && !type.includes(q) && !period.includes(q) && !desc.includes(q)) return false;
    }
    return true;
  });

  const exportFeriadosCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Tipo', 'Data Início', 'Data Fim', 'Descrição'];
    const rows = filteredFeriadosReport.map((h) => [
      h.name || '',
      getFeriadosTypeLabel(h.type),
      formatFeriadosDate(h.start_date),
      formatFeriadosDate(h.end_date),
      h.description || ''
    ]);
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_ferias_feriados_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const filteredProfessoresReport = teachersFull.filter((t) => {
    if (!filterProfessoresSearch.trim()) return true;
    const q = filterProfessoresSearch.toLowerCase().trim();
    return (t.name || '').toLowerCase().includes(q) || (t.email || '').toLowerCase().includes(q);
  });

  type ProfessorDisciplinaRow = { nome: string; email: string; status: string; meetLink: string; ultimoAcesso: string; curso: string; disciplina: string };
  const professoresDisciplinasRows: ProfessorDisciplinaRow[] = [];
  for (const t of filteredProfessoresReport) {
    const ultimoAcesso = lastLoginByUserId[t.user_id || ''] || lastLoginByUserId[(t.email || '').toLowerCase().trim()] || '-';
    const specialtyIds = t.specialties || [];
    if (specialtyIds.length === 0) {
      professoresDisciplinasRows.push({
        nome: t.name || '',
        email: t.email || '',
        status: t.status || '',
        meetLink: t.meet_link || '',
        ultimoAcesso,
        curso: '',
        disciplina: '(nenhuma disciplina vinculada)'
      });
    } else {
      for (const discId of specialtyIds) {
        const d = disciplinasFull.find((x) => x.id === discId);
        const curso = d?.course_id ? getCourseName(d.course_id) : '';
        const disciplina = getDisciplinaName(discId);
        professoresDisciplinasRows.push({
          nome: t.name || '',
          email: t.email || '',
          status: t.status || '',
          meetLink: t.meet_link || '',
          ultimoAcesso,
          curso,
          disciplina
        });
      }
    }
  }

  const exportProfessoresDisciplinasCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Email', 'Status', 'Link aula online', 'Último acesso', 'Curso', 'Disciplina'];
    const rows = professoresDisciplinasRows.map((r) =>
      [r.nome, r.email, r.status, r.meetLink, r.ultimoAcesso, r.curso, r.disciplina].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')
    );
    const csv = BOM + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_professores_disciplinas_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const allRows: { aluno: string; prova: string; turma: string; disciplina: string; nota: string; pontos: string; data: string }[] = [];
  turmaExams.forEach((exam) => {
    const attempts = attemptsByExam[exam.id] ?? [];
    const total = exam.total_questions || 10;
    attempts.forEach((a) => {
      allRows.push({
        aluno: getStudentName(a.student_id),
        prova: exam.title,
        turma: getTurmaName(exam.turma_id),
        disciplina: getDisciplinaName(exam.disciplina_id),
        nota: total > 0 ? ((a.score / total) * 10).toFixed(1) : '0',
        pontos: `${a.score}/${total}`,
        data: new Date(a.completed_at).toLocaleDateString('pt-BR')
      });
    });
  });

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Aluno', 'Prova', 'Turma', 'Disciplina', 'Nota (0-10)', 'Pontos', 'Data'];
    const rows = allRows.map((r) => [r.aluno, r.prova, r.turma, r.disciplina, r.nota, r.pontos, r.data].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'));
    const csv = BOM + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `relatorio_provas_detalhado_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const planningLessonsFiltered = planningLessons.filter((l) => {
    if (filterPlanStart) {
      const filterStartMs = new Date(filterPlanStart + 'T00:00:00').getTime();
      if (l.date < filterStartMs) return false;
    }
    if (filterPlanEnd) {
      const filterEndMs = new Date(filterPlanEnd + 'T23:59:59.999').getTime();
      if (l.date > filterEndMs) return false;
    }
    if (filterPlanCourse && l.courseId !== filterPlanCourse) return false;
    if (filterPlanTurma && l.turmaId !== filterPlanTurma) return false;
    if (filterPlanDisciplina && l.disciplinaId !== filterPlanDisciplina) return false;
    if (filterPlanProfessor && l.professorSelecionadoId !== filterPlanProfessor) return false;
    return true;
  });

  const planningRows = planningLessonsFiltered.map((l) => {
    const votosEntries = l.votes
      ? Object.entries(l.votes).map(
          ([, e]) =>
            `${e.voterName || '?'} em ${getTeacherName(e.professorId)}: ${e.comment || '(sem comentário)'}`
        )
      : [];
    const votos = votosEntries.length > 0 ? votosEntries.join(' | ') : '-';
    return {
      titulo: l.title,
      data: new Date(l.date).toLocaleDateString('pt-BR'),
      hora: [l.startTime, l.endTime].filter(Boolean).join(' - ') || '-',
      disciplina: l.disciplinaName,
      turma: l.turmaName,
      curso: l.courseName,
      tipo: l.modality === 'online' ? 'Online' : l.modality === 'hibrido' ? 'Híbrido' : 'Presencial',
      status: STATUS_PLANEJAMENTO[l.status] ?? l.status,
      recorrencia: l.hasRecurrence ? 'Recorrente' : 'Única',
      professor: l.professorSelecionadoName ?? '-',
      votos
    };
  });

  const eventsFilteredAgenda = events.filter((e) => {
    if (filterAgendaStart) {
      const startMs = new Date(e.start_time).getTime();
      const filterStartMs = new Date(filterAgendaStart + 'T00:00:00').getTime();
      if (startMs < filterStartMs) return false;
    }
    if (filterAgendaEnd) {
      const startMs = new Date(e.start_time).getTime();
      const filterEndMs = new Date(filterAgendaEnd + 'T23:59:59.999').getTime();
      if (startMs > filterEndMs) return false;
    }
    if (filterAgendaCourse) {
      const turma = turmasFull.find((t) => t.id === e.turma_id);
      if (turma?.course_id !== filterAgendaCourse) return false;
    }
    if (filterAgendaTurma && e.turma_id !== filterAgendaTurma) return false;
    if (filterAgendaDisciplina && e.disciplina_id !== filterAgendaDisciplina) return false;
    if (filterAgendaProfessor && e.teacher_id !== filterAgendaProfessor) return false;
    return true;
  });

  const eventRows = eventsFilteredAgenda.map((e) => ({
    titulo: e.title,
    inicio: e.start_time ? new Date(e.start_time).toLocaleString('pt-BR') : '-',
    fim: e.end_time ? new Date(e.end_time).toLocaleString('pt-BR') : '-',
    disciplina: e.disciplina_id ? getDisciplinaName(e.disciplina_id) : '-',
    turma: e.turma_id ? getTurmaName(e.turma_id) : '-',
    professor: e.teacher_id ? getTeacherName(e.teacher_id) : '-',
    tipo: e.modality === 'online' ? 'Online' : e.modality === 'hibrido' ? 'Híbrido' : 'Presencial',
    status: STATUS_AGENDA[e.status] ?? e.status
  }));

  const turmasFilteredByDate = turmasFull.filter((t) => {
    if (filterStartDateTurmas && t.start_date && t.start_date < filterStartDateTurmas) return false;
    if (filterEndDateTurmas && t.end_date && t.end_date > filterEndDateTurmas) return false;
    return true;
  });

  const turmasReportRows = turmasFilteredByDate.map((t) => ({
    turma: t.name,
    dataInicio: t.start_date ? new Date(t.start_date + 'T12:00:00').toLocaleDateString('pt-BR') : '-',
    dataTermino: t.end_date ? new Date(t.end_date + 'T12:00:00').toLocaleDateString('pt-BR') : '-',
    curso: getCourseName(t.course_id || ''),
    disciplina: getDisciplinaName(t.disciplina_id || ''),
    alunos: `${enrollmentsByTurma[t.id]?.length ?? 0}/${t.max_students ?? 40}`
  }));

  const exportPlanningCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Título', 'Data', 'Hora', 'Disciplina', 'Turma', 'Curso', 'Tipo', 'Status', 'Recorrência', 'Professor', 'Votos (quem e comentários)'];
    const rows = planningRows.map((r) =>
      [r.titulo, r.data, r.hora, r.disciplina, r.turma, r.curso, r.tipo, r.status, r.recorrencia, r.professor, r.votos]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(';')
    );
    const csv = BOM + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `relatorio_planejamento_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportAgendaCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Título', 'Início', 'Fim', 'Disciplina', 'Turma', 'Professor', 'Tipo', 'Status'];
    const rows = eventRows.map((r) =>
      [r.titulo, r.inicio, r.fim, r.disciplina, r.turma, r.professor, r.tipo, r.status]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(';')
    );
    const csv = BOM + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `relatorio_agenda_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportTurmasReportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Turma', 'Data início', 'Data término', 'Curso', 'Disciplina', 'Nome do aluno'];
    const rows: string[] = [];
    turmasFilteredByDate.forEach((t) => {
      const dataInicio = t.start_date ? new Date(t.start_date + 'T12:00:00').toLocaleDateString('pt-BR') : '-';
      const dataTermino = t.end_date ? new Date(t.end_date + 'T12:00:00').toLocaleDateString('pt-BR') : '-';
      const curso = getCourseName(t.course_id || '');
      const disciplina = getDisciplinaName(t.disciplina_id || '');
      const enrollments = enrollmentsByTurma[t.id] || [];
      if (enrollments.length === 0) {
        rows.push([t.name, dataInicio, dataTermino, curso, disciplina, '(nenhum aluno matriculado)'].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'));
      } else {
        enrollments.forEach((e) => {
          const nomeAluno = getStudentName(e.student_id || e.user_id || '');
          rows.push([t.name, dataInicio, dataTermino, curso, disciplina, nomeAluno].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'));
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
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  const appRole = typeof window !== 'undefined' ? toCanonicalUserRole(localStorage.getItem('role') || '') : '';
  const canViewReports = appRole === 'admin' || currentUserHasPermission('reports_view');
  if (!canViewReports) {
    return (
      <div className="max-w-lg mx-auto mt-12 p-6 rounded-xl border border-amber-200 bg-amber-50 text-center">
        <h1 className="text-lg font-semibold text-gray-900">Relatórios</h1>
        <p className="text-sm text-gray-600 mt-2">
          Você não tem a permissão <strong>Ver Relatórios</strong>. Peça a um administrador para liberar em Usuários → permissões.
        </p>
        <Link to="/gestao" className="mt-4 inline-block text-orange-700 font-medium hover:underline">
          Voltar à gestão
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
          <p className="text-gray-500 mt-1">Relatórios detalhados de provas, turmas, planejamento de aulas e agenda escolar com exportação CSV</p>
        </div>
        <Link
          to="/gestao/provas"
          className="px-4 py-2 bg-orange-100 text-orange-800 rounded-lg hover:bg-orange-200 text-sm font-medium"
        >
          ← Voltar para Provas
        </Link>
      </div>

      {/* Relatório de Alunos */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Relatório de Alunos</h2>
            <p className="text-sm text-gray-500 mt-0.5">Listagem de alunos com filtros por nome/email, curso, turma e telefone. O CSV exporta conforme os filtros aplicados.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Nome ou email..."
              value={filterAlunosSearch}
              onChange={(e) => setFilterAlunosSearch(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            />
            <select
              value={filterAlunosCourse}
              onChange={(e) => setFilterAlunosCourse(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
            >
              <option value="">Curso: Todos</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={filterAlunosTurma}
              onChange={(e) => setFilterAlunosTurma(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
            >
              <option value="">Turma: Todas</option>
              {turmasFull.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Telefone..."
              value={filterAlunosPhone}
              onChange={(e) => setFilterAlunosPhone(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[100px]"
            />
            {filteredAlunosReport.length > 0 && (
              <button
                type="button"
                onClick={exportAlunosCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar CSV
              </button>
            )}
          </div>
        </div>
        {filteredAlunosReport.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhum aluno encontrado.</p>
            {(filterAlunosSearch || filterAlunosCourse || filterAlunosTurma || filterAlunosPhone) && (
              <p className="text-sm mt-2">Tente ajustar os filtros.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Email</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Telefone</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Curso</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Turma</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredAlunosReport.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{a.name}</td>
                    <td className="px-4 py-2 text-gray-700">{a.email}</td>
                    <td className="px-4 py-2 text-gray-700">{a.phone || '-'}</td>
                    <td className="px-4 py-2 text-gray-700">{getCourseName(a.course_id || '')}</td>
                    <td className="px-4 py-2 text-gray-700">{getTurmaName(a.turma_id || '')}</td>
                    <td className="px-4 py-2">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${(a.status === 'active' || a.status === 'ativo') ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {(a.status === 'active' || a.status === 'ativo') ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Relatório de Cursos */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Relatório de Cursos</h2>
            <p className="text-sm text-gray-500 mt-0.5">Filtre por status ou busca (nome, descrição, duração). O CSV exporta o que está na lista (se nada estiver filtrado, exporta tudo).</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 flex-wrap items-end">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Status</label>
              <select
                value={filterCursosStatus}
                onChange={(e) => setFilterCursosStatus(e.target.value as 'todos' | 'active' | 'inactive')}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              >
                <option value="todos">Todos</option>
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Busca (nome, descrição, duração)</label>
              <input
                type="text"
                placeholder="Digite para buscar..."
                value={filterCursosSearch}
                onChange={(e) => setFilterCursosSearch(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div>
              <button
                type="button"
                onClick={() => { setFilterCursosStatus('todos'); setFilterCursosSearch(''); }}
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm hover:bg-gray-50"
              >
                Limpar filtros
              </button>
            </div>
            {filteredCursosReport.length > 0 && (
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={exportCursosCSV}
                  className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
                >
                  📥 Exportar CSV
                </button>
              </div>
            )}
          </div>
          {(filterCursosSearch.trim() || filterCursosStatus !== 'todos') && coursesReportList.length > 0 && (
            <p className="text-xs text-gray-500 mt-2">{filteredCursosReport.length} de {coursesReportList.length} resultado(s)</p>
          )}
        </div>
        {filteredCursosReport.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhum curso encontrado.</p>
            {(filterCursosSearch || filterCursosStatus !== 'todos') && (
              <p className="text-sm mt-2">Tente ajustar os filtros.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Duração</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Disciplinas</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCursosReport.map((c) => {
                  const discNames = disciplinasFull.filter((d) => d.course_id === c.id).map((d) => d.name).join(', ');
                  return (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium text-gray-900">{c.name}</td>
                      <td className="px-4 py-2 text-gray-700">{c.duration_months != null ? `${c.duration_months} meses` : '-'}</td>
                      <td className="px-4 py-2 text-gray-700">{discNames || '-'}</td>
                      <td className="px-4 py-2">
                        <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${c.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {c.status === 'active' ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Relatório de Disciplinas */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Relatório de Disciplinas</h2>
            <p className="text-sm text-gray-500 mt-0.5">Filtre por curso, status ou busca. O CSV exporta o que está na lista (se nada estiver filtrado, exporta tudo).</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 flex-wrap items-end">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Curso</label>
              <select
                value={filterDisciplinasCourse}
                onChange={(e) => setFilterDisciplinasCourse(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              >
                <option value="">Todos os cursos</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Status</label>
              <select
                value={filterDisciplinasStatus}
                onChange={(e) => setFilterDisciplinasStatus(e.target.value as 'todos' | 'ativa' | 'inativa')}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              >
                <option value="todos">Todos</option>
                <option value="ativa">Ativa</option>
                <option value="inativa">Inativa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Busca (nome, carga horária, semestre…)</label>
              <input
                type="text"
                placeholder="Digite para buscar..."
                value={filterDisciplinasSearch}
                onChange={(e) => setFilterDisciplinasSearch(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div>
              <button
                type="button"
                onClick={() => { setFilterDisciplinasCourse(''); setFilterDisciplinasStatus('todos'); setFilterDisciplinasSearch(''); }}
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm hover:bg-gray-50"
              >
                Limpar filtros
              </button>
            </div>
            {filteredDisciplinasReport.length > 0 && (
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={exportDisciplinasCSV}
                  className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
                >
                  📥 Exportar CSV
                </button>
              </div>
            )}
          </div>
          {(filterDisciplinasSearch.trim() || filterDisciplinasCourse || filterDisciplinasStatus !== 'todos') && disciplinasReportList.length > 0 && (
            <p className="text-xs text-gray-500 mt-2">{filteredDisciplinasReport.length} de {disciplinasReportList.length} resultado(s)</p>
          )}
        </div>
        {filteredDisciplinasReport.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhuma disciplina encontrada.</p>
            {(filterDisciplinasSearch || filterDisciplinasCourse || filterDisciplinasStatus !== 'todos') && (
              <p className="text-sm mt-2">Tente ajustar os filtros.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Curso</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Carga Horária</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Semestre</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredDisciplinasReport.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{d.name}</td>
                    <td className="px-4 py-2 text-gray-700">{getCourseNameForDisc(d.course_id)}</td>
                    <td className="px-4 py-2 text-gray-700">{d.hours != null ? `${d.hours}h` : '-'}</td>
                    <td className="px-4 py-2 text-gray-700">{d.semester != null ? `${d.semester}º` : '-'}</td>
                    <td className="px-4 py-2">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${(d.status === 'ativa' || d.status === 'active') ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {(d.status === 'ativa' || d.status === 'active') ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Relatório de Frequência */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Relatório de Frequência</h2>
            <p className="text-sm text-gray-500 mt-0.5">Registros de frequência por aula. Use os filtros e exporte em CSV (mesmo relatório da página Frequência).</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filterFreqCourse}
              onChange={(e) => setFilterFreqCourse(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
            >
              <option value="">Curso: Todos</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={filterFreqTurma}
              onChange={(e) => setFilterFreqTurma(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
            >
              <option value="">Turma: Todas</option>
              {turmasFull.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <select
              value={filterFreqDisciplina}
              onChange={(e) => setFilterFreqDisciplina(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            >
              <option value="">Disciplina: Todas</option>
              {disciplinas.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <input
              type="date"
              value={filterFreqDateStart}
              onChange={(e) => setFilterFreqDateStart(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
            <input
              type="date"
              value={filterFreqDateEnd}
              onChange={(e) => setFilterFreqDateEnd(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
            {frequenciaReportRows.length > 0 && (
              <button
                type="button"
                onClick={exportFrequenciaCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar CSV
              </button>
            )}
          </div>
        </div>
        {frequenciaReportRows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhum registro de frequência com os filtros aplicados.</p>
            <p className="text-sm mt-2">Ajuste os filtros ou lance frequência na página Frequência.</p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Data</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Horário</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Curso</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Turma</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Disciplina</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Professor</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Aluno</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Justificativa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {frequenciaReportRows.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-700">{r.data}</td>
                    <td className="px-4 py-2 text-gray-700">{r.horario}</td>
                    <td className="px-4 py-2 text-gray-700">{r.curso}</td>
                    <td className="px-4 py-2 text-gray-700">{r.turma}</td>
                    <td className="px-4 py-2 text-gray-700">{r.disciplina}</td>
                    <td className="px-4 py-2 text-gray-700">{r.professor}</td>
                    <td className="px-4 py-2 font-medium text-gray-900">{r.aluno}</td>
                    <td className="px-4 py-2 text-gray-700">{r.status}</td>
                    <td className="px-4 py-2 text-gray-600 max-w-[200px] truncate" title={r.justificativa}>{r.justificativa || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Relatório Férias e Feriados */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Relatório Férias e Feriados</h2>
            <p className="text-sm text-gray-500 mt-0.5">Filtre por tipo, período ou busca. O CSV exporta o que está na lista (se nada estiver filtrado, exporta tudo).</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Tipo</label>
              <select
                value={filterFeriadosType}
                onChange={(e) => setFilterFeriadosType(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              >
                <option value="">Todos</option>
                <option value="feriado">Feriado</option>
                <option value="ferias">Período de Férias</option>
                <option value="recesso">Recesso</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Data início (período)</label>
              <input
                type="date"
                value={filterFeriadosDateStart}
                onChange={(e) => setFilterFeriadosDateStart(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Data fim (período)</label>
              <input
                type="date"
                value={filterFeriadosDateEnd}
                onChange={(e) => setFilterFeriadosDateEnd(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Busca (nome, descrição…)</label>
              <input
                type="text"
                placeholder="Digite para buscar..."
                value={filterFeriadosSearch}
                onChange={(e) => setFilterFeriadosSearch(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { setFilterFeriadosType(''); setFilterFeriadosDateStart(''); setFilterFeriadosDateEnd(''); setFilterFeriadosSearch(''); }}
                className="px-3 py-1.5 border border-gray-300 rounded text-sm hover:bg-gray-50"
              >
                Limpar
              </button>
              {filteredFeriadosReport.length > 0 && (
                <button
                  type="button"
                  onClick={exportFeriadosCSV}
                  className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
                >
                  📥 Exportar CSV
                </button>
              )}
            </div>
          </div>
          {(filterFeriadosSearch.trim() || filterFeriadosType || filterFeriadosDateStart || filterFeriadosDateEnd) && holidaysReportList.length > 0 && (
            <p className="text-xs text-gray-500 mt-2">{filteredFeriadosReport.length} de {holidaysReportList.length} resultado(s)</p>
          )}
        </div>
        {filteredFeriadosReport.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhum período encontrado.</p>
            {(filterFeriadosSearch || filterFeriadosType || filterFeriadosDateStart || filterFeriadosDateEnd) && (
              <p className="text-sm mt-2">Tente ajustar os filtros.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Tipo</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Período</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Descrição</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredFeriadosReport.map((h) => (
                  <tr key={h.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{h.name}</td>
                    <td className="px-4 py-2">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${h.type === 'feriado' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                        {getFeriadosTypeLabel(h.type)}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-700">{formatFeriadosDate(h.start_date)} até {formatFeriadosDate(h.end_date)}</td>
                    <td className="px-4 py-2 text-gray-600">{h.description || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Relatório Professores x Disciplinas */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Relatório Professores x Disciplinas</h2>
            <p className="text-sm text-gray-500 mt-0.5">Uma linha por disciplina vinculada. Filtre por nome ou e-mail do professor. CSV inclui último acesso (quando disponível).</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Filtrar por nome ou e-mail do professor..."
              value={filterProfessoresSearch}
              onChange={(e) => setFilterProfessoresSearch(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[220px]"
            />
            {professoresDisciplinasRows.length > 0 && (
              <button
                type="button"
                onClick={exportProfessoresDisciplinasCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar CSV
              </button>
            )}
          </div>
        </div>
        {professoresDisciplinasRows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhum professor encontrado ou nenhuma disciplina vinculada.</p>
            {filterProfessoresSearch && (
              <p className="text-sm mt-2">Tente outro filtro de nome ou e-mail.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Email</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Link aula online</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Último acesso</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Curso</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Disciplina</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {professoresDisciplinasRows.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{r.nome}</td>
                    <td className="px-4 py-2 text-gray-700">{r.email}</td>
                    <td className="px-4 py-2 text-gray-700">{r.status}</td>
                    <td className="px-4 py-2 text-gray-600 truncate max-w-[180px]" title={r.meetLink}>{r.meetLink || '-'}</td>
                    <td className="px-4 py-2 text-gray-600">{r.ultimoAcesso}</td>
                    <td className="px-4 py-2 text-gray-700">{r.curso}</td>
                    <td className="px-4 py-2 text-gray-700">{r.disciplina}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Relatório detalhado de provas</h2>
            <p className="text-sm text-gray-500 mt-0.5">Todas as tentativas de provas por turma (igual ao Histórico de Notas)</p>
          </div>
          {allRows.length > 0 && (
            <button
              type="button"
              onClick={exportCSV}
              className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
            >
              📥 Exportar CSV
            </button>
          )}
        </div>
        {allRows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhuma nota de prova por turma registrada ainda.</p>
            <p className="text-sm mt-2">As notas aparecem aqui quando os alunos realizam provas em &quot;Provas por Turma&quot;.</p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Aluno</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Prova</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Turma</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Disciplina</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Nota</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Pontos</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {allRows.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{r.aluno}</td>
                    <td className="px-4 py-2 text-gray-700">{r.prova}</td>
                    <td className="px-4 py-2 text-gray-700">{r.turma}</td>
                    <td className="px-4 py-2 text-gray-700">{r.disciplina}</td>
                    <td className="px-4 py-2">{r.nota}</td>
                    <td className="px-4 py-2 text-gray-600">{r.pontos}</td>
                    <td className="px-4 py-2 text-gray-600">{r.data}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Relatório detalhado - Turmas */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Relatório detalhado – Turmas</h2>
            <p className="text-sm text-gray-500 mt-0.5">Turma, data de início e término, curso, disciplina, alunos (filtros opcionais por data)</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Início:</label>
              <input
                type="date"
                value={filterStartDateTurmas}
                onChange={(e) => setFilterStartDateTurmas(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Término:</label>
              <input
                type="date"
                value={filterEndDateTurmas}
                onChange={(e) => setFilterEndDateTurmas(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            {turmasReportRows.length > 0 && (
              <button
                type="button"
                onClick={exportTurmasReportCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar CSV
              </button>
            )}
          </div>
        </div>
        {turmasReportRows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhuma turma encontrada.</p>
            {(filterStartDateTurmas || filterEndDateTurmas) && (
              <p className="text-sm mt-2">Tente ajustar os filtros de data de início e término.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Turma</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Data início</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Data término</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Curso</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Disciplina</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Alunos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {turmasReportRows.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{r.turma}</td>
                    <td className="px-4 py-2 text-gray-700">{r.dataInicio}</td>
                    <td className="px-4 py-2 text-gray-700">{r.dataTermino}</td>
                    <td className="px-4 py-2 text-gray-700">{r.curso}</td>
                    <td className="px-4 py-2 text-gray-700">{r.disciplina}</td>
                    <td className="px-4 py-2 text-gray-700">{r.alunos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Relatório detalhado - Planejamento de Aulas */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Relatório detalhado – Planejamento de Aulas</h2>
            <p className="text-sm text-gray-500 mt-0.5">Planejamentos de aula (status, disciplina, turma, professor). Filtros opcionais por período, curso, turma, disciplina e professor. O CSV exporta conforme os filtros.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Início:</label>
              <input
                type="date"
                value={filterPlanStart}
                onChange={(e) => setFilterPlanStart(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Término:</label>
              <input
                type="date"
                value={filterPlanEnd}
                onChange={(e) => setFilterPlanEnd(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <select
              value={filterPlanCourse}
              onChange={(e) => setFilterPlanCourse(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
              title="Curso"
            >
              <option value="">Curso: Todos</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={filterPlanTurma}
              onChange={(e) => setFilterPlanTurma(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
              title="Turma"
            >
              <option value="">Turma: Todas</option>
              {turmasFull.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <select
              value={filterPlanDisciplina}
              onChange={(e) => setFilterPlanDisciplina(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
              title="Disciplina"
            >
              <option value="">Disciplina: Todas</option>
              {disciplinas.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select
              value={filterPlanProfessor}
              onChange={(e) => setFilterPlanProfessor(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
              title="Professor"
            >
              <option value="">Professor: Todos</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            {planningRows.length > 0 && (
              <button
                type="button"
                onClick={exportPlanningCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar CSV
              </button>
            )}
          </div>
        </div>
        {planningRows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhum planejamento de aula registrado.</p>
            <p className="text-sm mt-2">Os dados vêm da página Planejamento de Aulas.</p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Título</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Data</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Hora</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Disciplina</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Turma</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Curso</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Tipo</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Recorrência</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Professor</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Votos (quem e comentários)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {planningRows.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{r.titulo}</td>
                    <td className="px-4 py-2 text-gray-700">{r.data}</td>
                    <td className="px-4 py-2 text-gray-700">{r.hora}</td>
                    <td className="px-4 py-2 text-gray-700">{r.disciplina}</td>
                    <td className="px-4 py-2 text-gray-700">{r.turma}</td>
                    <td className="px-4 py-2 text-gray-700">{r.curso}</td>
                    <td className="px-4 py-2 text-gray-700">{r.tipo}</td>
                    <td className="px-4 py-2 text-gray-700">{r.status}</td>
                    <td className="px-4 py-2 text-gray-700">{r.recorrencia}</td>
                    <td className="px-4 py-2 text-gray-700">{r.professor}</td>
                    <td className="px-4 py-2 text-gray-600 text-xs max-w-xs truncate" title={r.votos}>{r.votos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Planejamento Financeiro – link para a página dedicada */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Planejamento Financeiro</h2>
            <p className="text-sm text-gray-500 mt-0.5">Valores por aula (presencial, online, híbrido), valor diferenciado por item, filtros por data, curso, disciplina, professor, turma e modalidade. Exportação CSV e PDF na página dedicada.</p>
          </div>
          <Link
            to="/gestao/planejamento-financeiro"
            className="px-4 py-2 bg-amber-100 text-amber-800 rounded-lg hover:bg-amber-200 text-sm font-medium whitespace-nowrap"
          >
            Abrir Planejamento Financeiro →
          </Link>
        </div>
      </div>

      {/* Relatório detalhado - Agenda Escolar */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Relatório detalhado – Agenda Escolar</h2>
            <p className="text-sm text-gray-500 mt-0.5">Eventos e aulas da agenda (início, fim, disciplina, turma, professor). Filtros opcionais por período, curso, turma, disciplina e professor. O CSV exporta conforme os filtros.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Início:</label>
              <input
                type="date"
                value={filterAgendaStart}
                onChange={(e) => setFilterAgendaStart(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Término:</label>
              <input
                type="date"
                value={filterAgendaEnd}
                onChange={(e) => setFilterAgendaEnd(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <select
              value={filterAgendaCourse}
              onChange={(e) => setFilterAgendaCourse(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
              title="Curso"
            >
              <option value="">Curso: Todos</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={filterAgendaTurma}
              onChange={(e) => setFilterAgendaTurma(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
              title="Turma"
            >
              <option value="">Turma: Todas</option>
              {turmasFull.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <select
              onChange={(e) => setFilterAgendaDisciplina(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
              title="Disciplina"
            >
              <option value="">Disciplina: Todas</option>
              {disciplinas.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select
              value={filterAgendaProfessor}
              onChange={(e) => setFilterAgendaProfessor(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
              title="Professor"
            >
              <option value="">Professor: Todos</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            {eventRows.length > 0 && (
              <button
                type="button"
                onClick={exportAgendaCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar CSV
              </button>
            )}
          </div>
        </div>
        {eventRows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhum evento na agenda.</p>
            <p className="text-sm mt-2">Os dados vêm da página Agenda Escolar.</p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Título</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Início</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Fim</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Disciplina</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Turma</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Professor</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Tipo</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {eventRows.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{r.titulo}</td>
                    <td className="px-4 py-2 text-gray-700">{r.inicio}</td>
                    <td className="px-4 py-2 text-gray-700">{r.fim}</td>
                    <td className="px-4 py-2 text-gray-700">{r.disciplina}</td>
                    <td className="px-4 py-2 text-gray-700">{r.turma}</td>
                    <td className="px-4 py-2 text-gray-700">{r.professor}</td>
                    <td className="px-4 py-2 text-gray-700">{r.tipo}</td>
                    <td className="px-4 py-2 text-gray-700">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
