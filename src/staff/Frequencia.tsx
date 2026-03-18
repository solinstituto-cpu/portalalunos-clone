import { useState, useEffect, useMemo } from 'react';
import {
  getAttendance, upsertAttendanceBatch, getEvents, getStudents, getTurmas,
  getDisciplinas, getCourses, getTeachers, getAllStudentUsers,
  type AttendanceItem, type EventItem, type StudentItem, type TurmaItem,
  type DisciplinaItem, type CourseItem, type TeacherItem
} from '../lib/supabaseService';
import Modal from '../components/Modal';
import {
  parseFrequenciaCSV,
  previewFrequenciaImport,
  runFrequenciaImport,
  type FrequenciaImportPreview,
  type FrequenciaImportOptions,
} from '../features/frequencia/importFrequenciaService';

type AttendanceStatus = 'presente' | 'ausente' | 'justificado' | 'atrasado';

interface StudentAttendance {
  id?: string;
  studentId: string;
  studentName: string;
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

  // Filtros
  const [filterTurma, setFilterTurma] = useState('');
  const [filterDisciplina, setFilterDisciplina] = useState('');
  const [filterCourse, setFilterCourse] = useState('');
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
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: string[]; created: { courses: number; turmas: number; disciplinas: number; teachers: number; events: number }; enrollments: number } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        attendanceData, eventsData, studentsData, usersData, turmasData,
        disciplinasData, coursesData, teachersData
      ] = await Promise.all([
        getAttendance(),
        getEvents(),
        getStudents(),
        getAllStudentUsers(),
        getTurmas(),
        getDisciplinas(),
        getCourses(),
        getTeachers()
      ]);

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

  // Agrupar eventos por data para exibição
  const eventsByDate = useMemo(() => {
    const filtered = events.filter(e => {
      // Filtrar apenas aulas (não feriados, etc)
      if (e.type === 'feriado' || e.type === 'recesso') return false;
      
      if (filterTurma && e.turma_id !== filterTurma) return false;
      if (filterDisciplina && e.disciplina_id !== filterDisciplina) return false;
      if (filterCourse && e.course_id !== filterCourse) return false;
      
      const eventDate = new Date(e.start_time).toISOString().split('T')[0];
      if (filterDateStart && eventDate < filterDateStart) return false;
      if (filterDateEnd && eventDate > filterDateEnd) return false;
      
      return true;
    });

    // Agrupar por data
    const grouped: Record<string, EventItem[]> = {};
    for (const event of filtered) {
      const date = new Date(event.start_time).toISOString().split('T')[0];
      if (!grouped[date]) grouped[date] = [];
      grouped[date].push(event);
    }

    // Ordenar por data decrescente
    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 50); // Limitar a 50 datas
  }, [events, filterTurma, filterDisciplina, filterCourse, filterDateStart, filterDateEnd]);

  // Estatísticas gerais
  const stats = useMemo(() => {
    const total = attendance.length;
    const presentes = attendance.filter(a => a.status === 'presente').length;
    const ausentes = attendance.filter(a => a.status === 'ausente').length;
    const justificados = attendance.filter(a => a.status === 'justificado').length;
    const atrasados = attendance.filter(a => a.status === 'atrasado').length;
    
    return { total, presentes, ausentes, justificados, atrasados };
  }, [attendance]);

  // Funções auxiliares
  const getTurmaName = (id?: string) => turmas.find(t => t.id === id)?.name || '—';
  const getDisciplinaName = (id?: string) => disciplinas.find(d => d.id === id)?.name || '—';
  const getTeacherName = (id?: string) => teachers.find(t => t.id === id)?.name || '—';
  const getCourseName = (id?: string) => courses.find(c => c.id === id)?.name || '—';

  // Alunos da turma: mesma lógica do portal do professor (turma_id ou turma.student_ids)
  const getStudentsForTurma = (turmaId: string): { id: string; name: string }[] => {
    const turma = turmas.find(t => t.id === turmaId);
    const turmaStudents = students.filter(
      s => s.turma_id === turmaId || (turma?.student_ids?.length && turma.student_ids?.includes(s.id))
    );
    return turmaStudents.map(s => ({ id: s.id, name: s.name }));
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

  // Eventos filtrados (lista plana) para export
  const filteredEventsFlat = useMemo(
    () => eventsByDate.flatMap(([, evs]) => evs),
    [eventsByDate]
  );
  const filteredEventIds = useMemo(() => new Set(filteredEventsFlat.map(e => e.id)), [filteredEventsFlat]);
  const eventById = useMemo(() => new Map(filteredEventsFlat.map(e => [e.id, e])), [filteredEventsFlat]);

  // Registros de frequência que respeitam os filtros (para CSV)
  const exportAttendanceRows = useMemo(() => {
    const list = attendance.filter(
      a => a.event_id && filteredEventIds.has(a.event_id)
    );
    const getCourse = (id?: string) => courses.find(c => c.id === id)?.name || '—';
    const getTurma = (id?: string) => turmas.find(t => t.id === id)?.name || '—';
    const getDisc = (id?: string) => disciplinas.find(d => d.id === id)?.name || '—';
    const getTeach = (id?: string) => teachers.find(t => t.id === id)?.name || '—';
    const getStud = (id?: string) => students.find(s => s.id === id)?.name ?? studentUsers.find(u => u.id === id)?.name ?? (id || '—');
    return list
      .map(a => {
        const ev = eventById.get(a.event_id!);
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
  }, [attendance, filteredEventIds, eventById, courses, turmas, disciplinas, teachers, students, studentUsers]);

  const exportFrequenciaCSV = () => {
    const BOM = '\uFEFF';
    const generatedAt = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', hour12: false });
    const filterParts: string[] = [];
    if (filterCourse) filterParts.push(`Curso: ${getCourseName(filterCourse)}`);
    if (filterTurma) filterParts.push(`Turma: ${getTurmaName(filterTurma)}`);
    if (filterDisciplina) filterParts.push(`Disciplina: ${getDisciplinaName(filterDisciplina)}`);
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
  const openAttendanceModal = (event: EventItem) => {
    setSelectedEvent(event);
    
    // Obter alunos da turma
    const turmaStudents = event.turma_id ? getStudentsForTurma(event.turma_id) : [];
    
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
    
    setSaving(true);
    
    try {
      const attendanceRecords: Partial<AttendanceItem>[] = studentAttendances.map(sa => ({
        id: sa.id,
        event_id: selectedEvent.id,
        student_id: sa.studentId,
        turma_id: selectedEvent.turma_id,
        disciplina_id: selectedEvent.disciplina_id,
        course_id: selectedEvent.course_id,
        date: new Date(selectedEvent.start_time).toISOString().split('T')[0],
        status: sa.status,
        justification: sa.justification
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

  // Atualizar status de um aluno
  const updateStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setStudentAttendances(prev => 
      prev.map(sa => sa.studentId === studentId ? { ...sa, status } : sa)
    );
  };

  // Atualizar justificativa de um aluno
  const updateStudentJustification = (studentId: string, justification: string) => {
    setStudentAttendances(prev => 
      prev.map(sa => sa.studentId === studentId ? { ...sa, justification } : sa)
    );
  };

  // Marcar todos como presente
  const markAllPresent = () => {
    setStudentAttendances(prev => prev.map(sa => ({ ...sa, status: 'presente' })));
  };

  // Marcar todos como ausente
  const markAllAbsent = () => {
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
    openAttendanceModal(virtualEvent);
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
      if (result.imported > 0) {
        alert(`Importação concluída! ${result.imported} registros importados.${result.errors.length ? `\n${result.errors.length} avisos.` : ''}`);
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao importar.');
    }
    setImporting(false);
  };

  // Filtrar disciplinas por curso selecionado
  const filteredDisciplinas = useMemo(() => {
    if (!filterCourse) return disciplinas;
    return disciplinas.filter(d => d.course_id === filterCourse);
  }, [disciplinas, filterCourse]);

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
              <div className="p-4 bg-gray-50 rounded-lg text-sm">
                <strong>Resultado:</strong> {importResult.imported} importados, {importResult.skipped} ignorados.
                {(Object.values(importResult.created).some((v) => v > 0) || (importResult.enrollments ?? 0) > 0) && (
                  <span className="ml-2">
                    Criados: {importResult.created.courses} curso(s), {importResult.created.turmas} turma(s), {importResult.created.disciplinas} disciplina(s), {importResult.created.teachers} professor(es), {importResult.created.events} aula(s).
                    {(importResult.enrollments ?? 0) > 0 && ` ${importResult.enrollments} vínculo(s) aluno-turma.`}
                  </span>
                )}
                {importResult.errors.length > 0 && (
                  <div className="mt-2 text-red-600 max-h-24 overflow-y-auto">
                    {importResult.errors.slice(0, 5).map((e, i) => (
                      <div key={i}>{e}</div>
                    ))}
                    {importResult.errors.length > 5 && (
                      <div>... e mais {importResult.errors.length - 5} avisos</div>
                    )}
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

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-700 mb-3">Filtros</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="text-xs text-gray-500">Curso</label>
            <select
              value={filterCourse}
              onChange={(e) => { setFilterCourse(e.target.value); setFilterDisciplina(''); }}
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
              onChange={(e) => setFilterTurma(e.target.value)}
              className="w-full border rounded-lg p-2 text-sm"
            >
              <option value="">Todas as turmas</option>
              {turmas.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Disciplina</label>
            <select
              value={filterDisciplina}
              onChange={(e) => setFilterDisciplina(e.target.value)}
              className="w-full border rounded-lg p-2 text-sm"
            >
              <option value="">Todas as disciplinas</option>
              {filteredDisciplinas.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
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
          <div className="flex items-end">
            <button
              onClick={() => {
                setFilterCourse('');
                setFilterTurma('');
                setFilterDisciplina('');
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

      {/* Lista de Aulas por Data */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50">
          <h3 className="font-semibold text-orange-800">Aulas e Eventos</h3>
          <p className="text-sm text-orange-600">Clique em uma aula para lançar ou editar a frequência</p>
        </div>

        <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
          {eventsByDate.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-5xl mb-3">📅</div>
              <p>Nenhuma aula encontrada com os filtros selecionados.</p>
              <p className="text-sm mt-1">Cadastre aulas na Agenda ou ajuste os filtros.</p>
            </div>
          ) : (
            eventsByDate.map(([date, dayEvents]) => (
              <div key={date} className="p-4">
                {/* Data */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 text-sm font-bold">
                    {new Date(date + 'T12:00:00').getDate()}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800">
                      {new Date(date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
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
                        onClick={() => openAttendanceModal(event)}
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

      {/* Modal de Lançamento de Frequência */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Frequência - ${selectedEvent?.title || ''}`}
        footer={
          <div className="flex justify-between items-center w-full">
            <div className="flex gap-2">
              <button
                onClick={markAllPresent}
                className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
              >
                ✓ Todos Presentes
              </button>
              <button
                onClick={markAllAbsent}
                className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
              >
                ✗ Todos Ausentes
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={saveAttendance}
                disabled={saving}
                className="px-6 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg font-medium disabled:opacity-50"
              >
                {saving ? 'Salvando...' : 'Salvar Frequência'}
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Info do evento */}
          {selectedEvent && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-gray-500">Data:</span> {new Date(selectedEvent.start_time).toLocaleDateString('pt-BR')}</div>
                <div><span className="text-gray-500">Horário:</span> {new Date(selectedEvent.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
                <div><span className="text-gray-500">Turma:</span> {getTurmaName(selectedEvent.turma_id)}</div>
                <div><span className="text-gray-500">Disciplina:</span> {getDisciplinaName(selectedEvent.disciplina_id)}</div>
              </div>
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
            <div className="border rounded-lg divide-y max-h-96 overflow-y-auto">
              {studentAttendances.map((sa, index) => (
                <div key={sa.studentId} className="p-3 hover:bg-gray-50">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-gray-400 w-6">{index + 1}.</span>
                      <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium">
                        {sa.studentName.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium">{sa.studentName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateStudentStatus(sa.studentId, 'presente')}
                        className={`px-3 py-1 rounded text-sm transition-all ${
                          sa.status === 'presente' 
                            ? 'bg-green-500 text-white' 
                            : 'bg-gray-100 text-gray-600 hover:bg-green-100'
                        }`}
                      >
                        ✓ P
                      </button>
                      <button
                        onClick={() => updateStudentStatus(sa.studentId, 'ausente')}
                        className={`px-3 py-1 rounded text-sm transition-all ${
                          sa.status === 'ausente' 
                            ? 'bg-red-500 text-white' 
                            : 'bg-gray-100 text-gray-600 hover:bg-red-100'
                        }`}
                      >
                        ✗ F
                      </button>
                      <button
                        onClick={() => updateStudentStatus(sa.studentId, 'justificado')}
                        className={`px-3 py-1 rounded text-sm transition-all ${
                          sa.status === 'justificado' 
                            ? 'bg-yellow-500 text-white' 
                            : 'bg-gray-100 text-gray-600 hover:bg-yellow-100'
                        }`}
                      >
                        J
                      </button>
                      <button
                        onClick={() => updateStudentStatus(sa.studentId, 'atrasado')}
                        className={`px-3 py-1 rounded text-sm transition-all ${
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
                        placeholder="Justificativa/Observação..."
                        value={sa.justification || ''}
                        onChange={(e) => updateStudentJustification(sa.studentId, e.target.value)}
                        className="w-full border rounded px-3 py-1 text-sm"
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
