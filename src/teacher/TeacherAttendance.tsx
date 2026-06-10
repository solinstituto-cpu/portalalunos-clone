import { useState, useEffect, useMemo } from 'react';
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
  buildTurmaStudentsForFrequency,
  resolveEnrollmentAttendanceDisplayLabel,
} from '../lib/enrollmentLaunchFilter';
import { getSchoolSettings, resolveEnrollmentAttendanceTypes } from '../features/documentos/services/documentService';
import { isLessonCancelled } from '../lib/lessonCancelled';
import { useTheme } from '../contexts/ThemeContext';

function eventDayStartMs(isoString: string): number {
  const d = new Date(isoString);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Pendentes (sem lançamento) primeiro; dentro do grupo, mais próximas de hoje no topo. */
function compareTeacherAttendanceEvents(
  a: EventItem,
  b: EventItem,
  attendance: AttendanceItem[],
  todayMs: number
): number {
  const rank = (e: EventItem) => {
    if (isLessonCancelled(e)) return 2;
    const launched = attendance.some((x) => x.event_id === e.id);
    if (launched) return 1;
    return 0;
  };
  const ka = rank(a);
  const kb = rank(b);
  if (ka !== kb) return ka - kb;

  const distA = Math.abs(eventDayStartMs(a.start_time) - todayMs);
  const distB = Math.abs(eventDayStartMs(b.start_time) - todayMs);
  if (distA !== distB) return distA - distB;

  return eventDayStartMs(a.start_time) - eventDayStartMs(b.start_time);
}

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
  const [enrollmentAttendanceTypesConfig, setEnrollmentAttendanceTypesConfig] = useState(
    () => resolveEnrollmentAttendanceTypes(null)
  );
  const [saving, setSaving] = useState(false);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const teacherAttendanceFrozen = !!selectedEvent && isLessonCancelled(selectedEvent);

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
      const teacherEvents = allEvents.filter((e) => e.teacher_id === currentTeacher.id);

      setEvents(teacherEvents);
      const [studentsData, turmasData, attendanceData, enrollmentsData, enrollmentStatuses, schoolSettings] = await Promise.all([
        getStudents(),
        getTurmas(),
        getAttendance(),
        getAllEnrollments(),
        getEnrollmentStatuses(),
        getSchoolSettings(),
      ]);
      setStudents(studentsData);
      setTurmas(turmasData);
      setAllAttendance(attendanceData);
      setAllEnrollments(enrollmentsData);
      setEnrollmentAttendanceTypesConfig(resolveEnrollmentAttendanceTypes(schoolSettings ?? null));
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

  const getStudentsForEvent = (event: EventItem): StudentItem[] => {
    if (!event.turma_id) return [];
    const eventDate = new Date(event.start_time).toISOString().split('T')[0];
    const statusIdToName = buildEnrollmentStatusNameMap(enrollmentStatusesList);
    const lite = buildTurmaStudentsForFrequency(
      event.turma_id,
      event.course_id,
      students,
      allEnrollments,
      turmas,
      {
        eventDate,
        eventDisciplinaId: event.disciplina_id,
        statusIdToName,
        allowedStatusIds: launchAllowedStatusIds,
      },
      { activeOnly: true }
    );
    const idSet = new Set(lite.map((s) => s.id));
    return students.filter((s) => idSet.has(s.id));
  };

  const handleMarkAllPresent = () => {
    if (!selectedEvent || teacherAttendanceFrozen) return;
    const eventStudents = getStudentsForEvent(selectedEvent);
    const newAttendance: { [studentId: string]: boolean } = {};
    eventStudents.forEach(s => {
      newAttendance[s.id] = true;
    });
    setAttendance(newAttendance);
  };

  const handleMarkAllAbsent = () => {
    if (!selectedEvent || teacherAttendanceFrozen) return;
    const eventStudents = getStudentsForEvent(selectedEvent);
    const newAttendance: { [studentId: string]: boolean } = {};
    eventStudents.forEach(s => {
      newAttendance[s.id] = false;
    });
    setAttendance(newAttendance);
  };

  const handleSaveAttendance = async () => {
    if (!selectedEvent) return;
    if (teacherAttendanceFrozen) {
      alert('Esta aula está cancelada. Não é possível salvar frequência.');
      return;
    }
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
        await loadData();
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

  const sortedEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();
    return [...events].sort((a, b) => compareTeacherAttendanceEvents(a, b, allAttendance, todayMs));
  }, [events, allAttendance]);

  // Usar registros da tabela attendance para marcar "lançada" e contagens
  const getAttendanceStats = (event: EventItem) => {
    if (isLessonCancelled(event)) {
      return { present: 0, absent: 0, total: 0, notLaunched: true, lessonCancelled: true as const };
    }
    const eventRecords = allAttendance.filter(a => a.event_id === event.id);
    if (eventRecords.length === 0) {
      return { present: 0, absent: 0, total: 0, notLaunched: true, lessonCancelled: false as const };
    }
    const present = eventRecords.filter(a => a.status === 'presente' || a.status === 'atrasado').length;
    const absent = eventRecords.filter(a => a.status === 'ausente').length;
    return { present, absent, total: eventRecords.length, notLaunched: false, lessonCancelled: false as const };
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
            <p className={`text-xs mt-1 ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>{sortedEvents.length} aula(s)</p>
          </div>
          
          <div className={`max-h-[500px] overflow-y-auto ${isDark ? 'divide-y divide-white/10' : 'divide-y'}`}>
            {sortedEvents.length === 0 ? (
              <div className={`p-8 text-center ${isDark ? 'text-orange-300' : 'text-gray-500'}`}>
                <div className="text-4xl mb-2">📅</div>
                <p>Nenhuma aula encontrada</p>
              </div>
            ) : (
              sortedEvents.map(event => {
                const stats = getAttendanceStats(event);
                const isSelected = selectedEvent?.id === event.id;
                
                return (
                  <div
                    key={event.id}
                    onClick={() => handleSelectEvent(event)}
                    className={`p-3 cursor-pointer transition-colors ${
                      isLessonCancelled(event) ? (isDark ? 'opacity-75 bg-white/5' : 'bg-gray-50') : ''
                    } ${
                      isSelected ? (isDark ? 'bg-orange-500/20 border-l-4 border-orange-400' : 'bg-blue-50 border-l-4 border-blue-500') : (isDark ? 'hover:bg-white/10' : 'hover:bg-gray-50')
                    }`}
                  >
                    <div className={`font-medium text-sm ${isLessonCancelled(event) ? (isDark ? 'text-slate-300' : 'text-gray-600') : isDark ? 'text-white' : 'text-gray-800'}`}>{event.title}</div>
                    <div className={`text-xs mt-1 ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>
                      {formatDate(event.start_time)} • {formatTime(event.start_time)}
                    </div>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      {stats.lessonCancelled ? (
                        <span className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-slate-600 text-slate-100' : 'bg-gray-200 text-gray-700'}`}>
                          Cancelada
                        </span>
                      ) : stats.notLaunched ? (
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

              {teacherAttendanceFrozen && (
                <div className={`px-4 py-2 text-sm border-b ${isDark ? 'bg-slate-800/80 text-slate-100 border-white/10' : 'bg-gray-100 text-gray-800 border-gray-200'}`}>
                  <strong>Aula cancelada.</strong> Não é possível lançar nem alterar frequência.
                </div>
              )}

              {/* Ações rápidas */}
              <div className={`p-3 border-b flex items-center gap-2 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  disabled={teacherAttendanceFrozen}
                  className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ✓ Todos Presentes
                </button>
                <button
                  type="button"
                  onClick={handleMarkAllAbsent}
                  disabled={teacherAttendanceFrozen}
                  className="px-3 py-1.5 bg-red-600 text-white text-sm rounded hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ✗ Todos Ausentes
                </button>
                <div className="flex-1" />
                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  disabled={saving || teacherAttendanceFrozen}
                  className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Salvando...' : '💾 Salvar Frequência'}
                </button>
              </div>

              {/* Lista de Alunos */}
              <div className={`max-h-[400px] overflow-y-auto ${teacherAttendanceFrozen ? (isDark ? 'opacity-70' : 'bg-gray-50/80') : ''}`}>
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
                          const formatLabel =
                            selectedEvent?.turma_id
                              ? resolveEnrollmentAttendanceDisplayLabel(
                                  student.id,
                                  allEnrollments,
                                  selectedEvent.turma_id,
                                  selectedEvent.course_id,
                                  enrollmentAttendanceTypesConfig
                                )
                              : '';
                          
                          return (
                            <tr key={student.id} className={isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'}>
                              <td className="px-4 py-3">
                                <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-800'}`}>{student.name}</div>
                                {formatLabel ? (
                                  <div className={`text-xs mt-0.5 ${isDark ? 'text-orange-400/90' : 'text-gray-600'}`}>{formatLabel}</div>
                                ) : null}
                                <div className={`text-xs ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>{student.email}</div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex justify-center gap-2">
                                  <button
                                    type="button"
                                    disabled={teacherAttendanceFrozen}
                                    onClick={() => setAttendance(prev => ({ ...prev, [student.id]: true }))}
                                    className={`px-3 py-1 rounded text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                      isPresent 
                                        ? 'bg-green-600 text-white' 
                                        : isDark ? 'bg-white/10 text-orange-300 hover:bg-green-500/30' : 'bg-gray-100 text-gray-600 hover:bg-green-100'
                                    }`}
                                  >
                                    ✓
                                  </button>
                                  <button
                                    type="button"
                                    disabled={teacherAttendanceFrozen}
                                    onClick={() => setAttendance(prev => ({ ...prev, [student.id]: false }))}
                                    className={`px-3 py-1 rounded text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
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
