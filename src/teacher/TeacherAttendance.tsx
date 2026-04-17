import { useState, useEffect } from 'react';
import { getCurrentUser } from '../lib/storage';
import { 
  getEvents, getStudents, getTurmas, getTeacherByCurrentUser,
  getAttendance, getAttendanceByEvent, upsertAttendanceBatch,
  getAllEnrollments, getEnrollmentStatuses,
  type EventItem, type StudentItem, type TurmaItem, type TeacherItem, type AttendanceItem 
} from '../lib/supabaseService';
import {
  resolveLaunchAllowedStatusIds,
  buildEnrollmentStatusNameMap,
  filterStudentItemsForTurmaFrequency,
} from '../lib/enrollmentLaunchFilter';
import { useTheme } from '../contexts/ThemeContext';

export default function TeacherAttendance() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [allAttendance, setAllAttendance] = useState<AttendanceItem[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [attendance, setAttendance] = useState<{ [studentId: string]: boolean }>({});
  const [existingAttendanceRecords, setExistingAttendanceRecords] = useState<AttendanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [teacher, setTeacher] = useState<TeacherItem | null>(null);
  const [allEnrollments, setAllEnrollments] = useState<Awaited<ReturnType<typeof getAllEnrollments>>>([]);
  const [launchAllowedStatusIds, setLaunchAllowedStatusIds] = useState<Set<string>>(new Set());
  const [enrollmentStatusesList, setEnrollmentStatusesList] = useState<{ id: string; name: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const currentUser = getCurrentUser();
  const userId = currentUser?.id || localStorage.getItem('userId') || '';

  useEffect(() => {
    loadData();
  }, [userId]);

  const loadData = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      const currentTeacher = await getTeacherByCurrentUser(userId, currentUser?.email);
      setTeacher(currentTeacher || null);

      if (!currentTeacher) {
        setLoading(false);
        return;
      }

      // Carregar eventos do professor
      const allEvents = await getEvents();
      const teacherEvents = allEvents
        .filter(e => e.teacher_id === currentTeacher.id)
        .sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());
      
      setEvents(teacherEvents);
      const [studentsData, turmasData, attendanceData, enrollmentsData, enrollmentStatuses] = await Promise.all([
        getStudents(),
        getTurmas(),
        getAttendance(),
        getAllEnrollments(),
        getEnrollmentStatuses(),
      ]);
      setStudents(studentsData);
      setTurmas(turmasData);
      setAllAttendance(attendanceData);
      setAllEnrollments(enrollmentsData);
      const { ids: allowedIds } = resolveLaunchAllowedStatusIds(enrollmentStatuses);
      setLaunchAllowedStatusIds(allowedIds);
      setEnrollmentStatusesList(enrollmentStatuses);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectEvent = async (event: EventItem) => {
    setSelectedEvent(event);
    const records = await getAttendanceByEvent(event.id);
    setExistingAttendanceRecords(records);
    const existingAttendance: { [studentId: string]: boolean } = {};
    records.forEach(a => {
      const sid = a.student_id || a.user_id;
      if (sid) existingAttendance[sid] = a.status === 'presente';
    });
    setAttendance(existingAttendance);
  };

  // Alunos da turma: por turma_id na tabela students (e opcionalmente em turma.student_ids)
  const getStudentsForEvent = (event: EventItem): StudentItem[] => {
    if (!event.turma_id) return [];
    let list = students.filter(
      s => (s.turma_id === event.turma_id || turmas.find(t => t.id === event.turma_id)?.student_ids?.includes(s.id))
        && s.status === 'ativo'
    );
    const eventDate = new Date(event.start_time).toISOString().split('T')[0];
    const statusIdToName = buildEnrollmentStatusNameMap(enrollmentStatusesList);
    list = filterStudentItemsForTurmaFrequency(
      list,
      allEnrollments,
      event.turma_id,
      event.course_id,
      {
        eventDate,
        eventDisciplinaId: event.disciplina_id,
        statusIdToName,
        allowedStatusIds: launchAllowedStatusIds,
      }
    );
    return list;
  };

  const handleMarkAllPresent = () => {
    if (!selectedEvent) return;
    const eventStudents = getStudentsForEvent(selectedEvent);
    const newAttendance: { [studentId: string]: boolean } = {};
    eventStudents.forEach(s => {
      newAttendance[s.id] = true;
    });
    setAttendance(newAttendance);
  };

  const handleMarkAllAbsent = () => {
    if (!selectedEvent) return;
    const eventStudents = getStudentsForEvent(selectedEvent);
    const newAttendance: { [studentId: string]: boolean } = {};
    eventStudents.forEach(s => {
      newAttendance[s.id] = false;
    });
    setAttendance(newAttendance);
  };

  const handleSaveAttendance = async () => {
    if (!selectedEvent) return;
    const eventStudents = getStudentsForEvent(selectedEvent);
    if (eventStudents.length === 0) {
      alert('Nenhum aluno na turma desta aula.');
      return;
    }

    setSaving(true);
    try {
      const dateStr = new Date(selectedEvent.start_time).toISOString().split('T')[0];
      const records: Partial<AttendanceItem>[] = eventStudents.map(student => {
        const existing = existingAttendanceRecords.find(
          a => (a.student_id === student.id || a.user_id === student.id)
        );
        const present = attendance[student.id] === true;
        return {
          id: existing?.id,
          event_id: selectedEvent.id,
          student_id: student.id,
          turma_id: selectedEvent.turma_id,
          disciplina_id: selectedEvent.disciplina_id,
          course_id: selectedEvent.course_id,
          date: dateStr,
          status: present ? 'presente' : 'ausente',
          registered_by: userId || undefined
        };
      });

      const success = await upsertAttendanceBatch(records);
      if (success) {
        const updatedRecords = await getAttendanceByEvent(selectedEvent.id);
        setExistingAttendanceRecords(updatedRecords);
        setAllAttendance(prev => [...prev.filter(a => a.event_id !== selectedEvent.id), ...updatedRecords]);
        alert('Frequência salva com sucesso!');
      } else {
        alert('Erro ao salvar frequência. Tente novamente.');
      }
    } catch (error) {
      console.error('Erro ao salvar frequência:', error);
      alert('Erro ao salvar frequência.');
    }
    setSaving(false);
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Usar registros da tabela attendance para marcar "lançada" e contagens
  const getAttendanceStats = (event: EventItem) => {
    const eventRecords = allAttendance.filter(a => a.event_id === event.id);
    if (eventRecords.length === 0) {
      return { present: 0, absent: 0, total: 0, notLaunched: true };
    }
    const present = eventRecords.filter(a => a.status === 'presente' || a.status === 'atrasado').length;
    const absent = eventRecords.filter(a => a.status === 'ausente').length;
    return { present, absent, total: eventRecords.length, notLaunched: false };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className={`text-lg ${isDark ? 'text-orange-300' : 'text-gray-600'}`}>Carregando...</div>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="p-6">
        <div className={`rounded-lg p-6 text-center border ${isDark ? 'bg-amber-500/20 border-amber-400/30' : 'bg-amber-50 border-amber-200'}`}>
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-amber-200' : 'text-amber-800'}`}>
            Registro de Professor não Encontrado
          </h2>
          <p className={isDark ? 'text-amber-300' : 'text-amber-700'}>
            Seu usuário não está vinculado a um registro de professor no sistema.
          </p>
          <p className={`text-sm mt-3 ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
            Peça a um administrador para vincular em <strong>Gestão Escolar → Professores</strong> (mesmo e-mail ou vínculo por usuário).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Lançar Frequência</h1>
        <p className={isDark ? 'text-orange-300' : 'text-gray-600'}>
          Selecione uma aula para registrar a presença dos alunos
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Aulas */}
        <div className={`lg:col-span-1 rounded-lg shadow border overflow-hidden ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          <div className={`p-4 border-b ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>Minhas Aulas</h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>{events.length} aula(s)</p>
          </div>
          
          <div className={`max-h-[500px] overflow-y-auto ${isDark ? 'divide-y divide-white/10' : 'divide-y'}`}>
            {events.length === 0 ? (
              <div className={`p-8 text-center ${isDark ? 'text-orange-300' : 'text-gray-500'}`}>
                <div className="text-4xl mb-2">📅</div>
                <p>Nenhuma aula encontrada</p>
              </div>
            ) : (
              events.map(event => {
                const stats = getAttendanceStats(event);
                const isSelected = selectedEvent?.id === event.id;
                
                return (
                  <div
                    key={event.id}
                    onClick={() => handleSelectEvent(event)}
                    className={`p-3 cursor-pointer transition-colors ${
                      isSelected ? (isDark ? 'bg-orange-500/20 border-l-4 border-orange-400' : 'bg-blue-50 border-l-4 border-blue-500') : (isDark ? 'hover:bg-white/10' : 'hover:bg-gray-50')
                    }`}
                  >
                    <div className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>{event.title}</div>
                    <div className={`text-xs mt-1 ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>
                      {formatDate(event.start_time)} • {formatTime(event.start_time)}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      {stats.notLaunched ? (
                        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded">
                          Não lançada
                        </span>
                      ) : (
                        <>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded">
                            {stats.present} presente(s)
                          </span>
                          <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded">
                            {stats.absent} falta(s)
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Detalhes da Aula e Lista de Presença */}
        <div className="lg:col-span-2">
          {!selectedEvent ? (
            <div className={`rounded-lg shadow border p-12 text-center ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
              <div className="text-6xl mb-4">📋</div>
              <h3 className={`text-lg font-medium ${isDark ? 'text-orange-200' : 'text-gray-700'}`}>Selecione uma aula</h3>
              <p className={`mt-2 ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>
                Clique em uma aula na lista ao lado para lançar a frequência
              </p>
            </div>
          ) : (
            <div className={`rounded-lg shadow border overflow-hidden ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
              {/* Header */}
              <div className={`p-4 border-b ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>{selectedEvent.title}</h2>
                <div className={`flex items-center gap-4 mt-2 text-sm ${isDark ? 'text-orange-300' : 'text-gray-600'}`}>
                  <span>📅 {formatDate(selectedEvent.start_time)}</span>
                  <span>🕐 {formatTime(selectedEvent.start_time)} - {formatTime(selectedEvent.end_time)}</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    selectedEvent.modality === 'online' ? 'bg-blue-100 text-blue-800' :
                    selectedEvent.modality === 'presencial' ? 'bg-green-100 text-green-800' :
                    'bg-purple-100 text-purple-800'
                  }`}>
                    {selectedEvent.modality}
                  </span>
                </div>
              </div>

              {/* Ações rápidas */}
              <div className={`p-3 border-b flex items-center gap-2 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                <button
                  onClick={handleMarkAllPresent}
                  className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                >
                  ✓ Todos Presentes
                </button>
                <button
                  onClick={handleMarkAllAbsent}
                  className="px-3 py-1.5 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                >
                  ✗ Todos Ausentes
                </button>
                <div className="flex-1" />
                <button
                  onClick={handleSaveAttendance}
                  disabled={saving}
                  className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 font-medium disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : '💾 Salvar Frequência'}
                </button>
              </div>

              {/* Lista de Alunos */}
              <div className="max-h-[400px] overflow-y-auto">
                {(() => {
                  const eventStudents = getStudentsForEvent(selectedEvent);
                  
                  if (eventStudents.length === 0) {
                    return (
                      <div className={`p-8 text-center ${isDark ? 'text-orange-300' : 'text-gray-500'}`}>
                        <div className="text-4xl mb-2">👥</div>
                        <p>Nenhum aluno matriculado nesta turma</p>
                        <p className="text-xs mt-1">
                          Turma: {turmas.find(t => t.id === selectedEvent.turma_id)?.name || 'Não definida'}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <table className="w-full">
                      <thead className={`sticky top-0 ${isDark ? 'bg-white/10' : 'bg-gray-50'}`}>
                        <tr>
                          <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>Aluno</th>
                          <th className={`px-4 py-2 text-center text-xs font-medium uppercase w-32 ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>Presença</th>
                        </tr>
                      </thead>
                      <tbody className={isDark ? 'divide-y divide-white/10' : 'divide-y'}>
                        {eventStudents.map(student => {
                          const isPresent = attendance[student.id] === true;
                          const isAbsent = attendance[student.id] === false;
                          
                          return (
                            <tr key={student.id} className={isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'}>
                              <td className="px-4 py-3">
                                <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-800'}`}>{student.name}</div>
                                <div className={`text-xs ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>{student.email}</div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex justify-center gap-2">
                                  <button
                                    onClick={() => setAttendance(prev => ({ ...prev, [student.id]: true }))}
                                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                                      isPresent 
                                        ? 'bg-green-600 text-white' 
                                        : isDark ? 'bg-white/10 text-orange-300 hover:bg-green-500/30' : 'bg-gray-100 text-gray-600 hover:bg-green-100'
                                    }`}
                                  >
                                    ✓
                                  </button>
                                  <button
                                    onClick={() => setAttendance(prev => ({ ...prev, [student.id]: false }))}
                                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                                      isAbsent 
                                        ? 'bg-red-600 text-white' 
                                        : isDark ? 'bg-white/10 text-orange-300 hover:bg-red-500/30' : 'bg-gray-100 text-gray-600 hover:bg-red-100'
                                    }`}
                                  >
                                    ✗
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  );
                })()}
              </div>

              {/* Resumo */}
              <div className={`p-3 border-t text-sm flex items-center gap-4 ${isDark ? 'bg-white/5 border-white/10 text-orange-300' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
                <span>
                  Presentes: <strong className="text-green-600">{Object.values(attendance).filter(v => v === true).length}</strong>
                </span>
                <span>
                  Ausentes: <strong className="text-red-600">{Object.values(attendance).filter(v => v === false).length}</strong>
                </span>
                <span>
                  Não marcados: <strong className={isDark ? 'text-white' : 'text-gray-700'}>
                    {getStudentsForEvent(selectedEvent).length - Object.keys(attendance).length}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
