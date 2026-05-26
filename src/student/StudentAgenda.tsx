import { useEffect, useState, useMemo } from 'react';
import { getCurrentUser } from '../lib/storage';
import { 
  getEvents, getDisciplinas, getTurmas, getTeachers,
  getPortalStudentEnrollments, getCourses, getRooms, eventMatchesStudentEnrollments,
  type EventItem, type DisciplinaItem, type TurmaItem, type TeacherItem, type StudentEnrollment,
} from '../lib/supabaseService';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import { useTheme } from '../contexts/ThemeContext';
import { useStudentPreview } from '../contexts/StudentPreviewContext';

// Verifica se é role de aluno (aceita variações)
function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

// Helpers
function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = x.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  x.setDate(x.getDate() + diff);
  x.setHours(0,0,0,0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function startOfMonth(d: Date) {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addMonths(d: Date, n: number) {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}

function getDayMondayFirst(d: Date) {
  const day = d.getDay();
  return day === 0 ? 6 : day - 1;
}

const typeColors: Record<string, { bg: string; text: string; border: string }> = {
  online: { bg: 'bg-blue-500', text: 'text-blue-800', border: 'border-blue-200' },
  presencial: { bg: 'bg-green-500', text: 'text-green-800', border: 'border-green-200' },
  hibrido: { bg: 'bg-purple-500', text: 'text-purple-800', border: 'border-purple-200' }
};

const typeLabels: Record<string, string> = {
  online: 'Online',
  presencial: 'Presencial',
  hibrido: 'Híbrido'
};

export default function StudentAgenda() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'calendar' | 'list' | 'month'>('calendar');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [courses, setCourses] = useState<{ id: string; name: string }[]>([]);
  const [rooms, setRooms] = useState<{ id: string; name: string }[]>([]);
  const [agendaStartHour, setAgendaStartHour] = useState(7);
  const [agendaEndHour, setAgendaEndHour] = useState(22);
  const [studentEnrollments, setStudentEnrollments] = useState<StudentEnrollment[]>([]);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const { isPreviewMode, currentStudent } = useStudentPreview();

  useEffect(() => {
    loadData();
  }, [isPreviewMode, currentStudent?.id]);

  const loadData = async () => {
    const user = getCurrentUser();
    const isPreviewWithStudent = isPreviewMode && currentStudent;
    if (!isPreviewWithStudent && (!user || !isStudentRole(user.role))) {
      setLoading(false);
      return;
    }

    const effectiveId = isPreviewWithStudent ? currentStudent!.id : user!.id;
    try {
      const [allEvents, disciplinasData, turmasData, teachersData, enrollments, coursesData, roomsData, schoolSettings] = await Promise.all([
        getEvents(),
        getDisciplinas(),
        getTurmas(),
        getTeachers(),
        getPortalStudentEnrollments(effectiveId),
        getCourses(),
        getRooms(),
        getSchoolSettings()
      ]);

      setStudentEnrollments(enrollments);

      setDisciplinas(disciplinasData);
      setTurmas(turmasData);
      setTeachers(teachersData);
      setCourses((coursesData || []).filter(c => c.status === 'active').map(c => ({ id: c.id, name: c.name })));
      setRooms((roomsData || []).filter(r => r.status === 'ativo').map(r => ({ id: r.id, name: r.name })));
      if (schoolSettings) {
        setAgendaStartHour(schoolSettings.agenda_start_hour ?? 7);
        setAgendaEndHour(schoolSettings.agenda_end_hour ?? 22);
      }

      const turmaIdLegacy = isPreviewWithStudent ? currentStudent!.turmaId : user!.turmaId;
      const courseIdLegacy = isPreviewWithStudent ? currentStudent!.courseId : user!.courseId;

      const studentEvents = allEvents.filter((event) => {
        if (!event.turma_id && !event.course_id) return true;

        // No modo "Ver como aluno", priorizar turma/curso selecionados no preview.
        // Isso evita ocultar aulas quando a matrícula não está sincronizada.
        if (isPreviewWithStudent) {
          if (turmaIdLegacy && event.turma_id) return event.turma_id === turmaIdLegacy;
          if (courseIdLegacy && event.course_id) return event.course_id === courseIdLegacy;
        }

        if (enrollments.length > 0) return eventMatchesStudentEnrollments(event, enrollments);
        if (turmaIdLegacy) {
          const synthetic: StudentEnrollment[] = [
            {
              id: 'legacy',
              user_id: effectiveId,
              student_id: effectiveId,
              course_id: courseIdLegacy || '',
              turma_id: turmaIdLegacy,
              disciplina_ids: [],
            },
          ];
          return eventMatchesStudentEnrollments(event, synthetic);
        }
        if (courseIdLegacy) return event.course_id === courseIdLegacy;
        return false;
      }).sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

      setEvents(studentEvents);
    } catch (error) {
      console.error('Erro ao carregar agenda:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculando a semana atual com offset
  const baseWeek = useMemo(() => {
    const today = new Date();
    return startOfWeek(addDays(today, weekOffset * 7));
  }, [weekOffset]);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(baseWeek, i)), [baseWeek]);
  const monthStart = useMemo(() => {
    const today = new Date();
    return startOfMonth(addMonths(today, monthOffset));
  }, [monthOffset]);
  const monthGridDays = useMemo(() => {
    const first = startOfMonth(monthStart);
    const skip = getDayMondayFirst(first);
    const start = addDays(first, -skip);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [monthStart]);
  const hours = useMemo(() => {
    const length = Math.max(1, (agendaEndHour - agendaStartHour + 1) || 14);
    return Array.from({ length }, (_, i) => (agendaStartHour + i).toString().padStart(2, '0') + ':00');
  }, [agendaStartHour, agendaEndHour]);

  const getEventsForDay = (day: Date) => {
    return events.filter(e => {
      const start = new Date(e.start_time);
      const dayStart = new Date(day);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(day);
      dayEnd.setHours(23, 59, 59, 999);
      return start >= dayStart && start <= dayEnd;
    });
  };

  const listEvents = useMemo(() => {
    return [...events].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  }, [events]);

  const isToday = (d: Date) => {
    const today = new Date();
    return d.toDateString() === today.toDateString();
  };

  const getEventInfo = (event: EventItem) => {
    const disciplina = disciplinas.find(d => d.id === event.disciplina_id);
    const turma = turmas.find(t => t.id === event.turma_id);
    const teacher = teachers.find(t => t.id === event.teacher_id);
    const courseName = turma?.course_id ? courses.find(c => c.id === turma.course_id)?.name : courses.find(c => c.id === event.course_id)?.name;
    const roomName = rooms.find(r => r.id === event.room_id)?.name;
    return { disciplina, turma, teacher, courseName: courseName ?? null, roomName: roomName ?? null };
  };

  const buildEventHoverTitle = (event: EventItem, disciplinaName?: string) => {
    const lines = [
      event.title,
      disciplinaName,
      `${formatTime(event.start_time)} - ${formatTime(event.end_time)}`,
    ].filter(Boolean);
    return lines.join('\n');
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long'
    });
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const canJoinOnlineClass = (event: EventItem) => {
    if (event.modality === 'presencial') return false;
    const now = Date.now();
    const startTime = new Date(event.start_time).getTime();
    const endTime = new Date(event.end_time).getTime();
    // 5 minutos antes até 30 minutos depois do fim
    return now >= startTime - 5 * 60 * 1000 && now <= endTime + 30 * 60 * 1000;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`rounded-lg shadow-md p-6 border ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
        <div className="flex justify-between items-start">
          <div>
            <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Agenda de Aulas</h1>
            <p className={`mt-1 ${isDark ? 'text-blue-200' : 'text-gray-600'}`}>
              Visualize suas aulas e acesse as salas virtuais
            </p>
          </div>
          <div className={`flex rounded-lg p-1 ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 text-sm rounded ${viewMode === 'calendar' ? (isDark ? 'bg-white/20 text-white shadow' : 'bg-white shadow text-blue-700') : (isDark ? 'text-blue-200' : 'text-gray-600')}`}
            >
              Semana
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 text-sm rounded ${viewMode === 'month' ? (isDark ? 'bg-white/20 text-white shadow' : 'bg-white shadow text-blue-700') : (isDark ? 'text-blue-200' : 'text-gray-600')}`}
            >
              Mês
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-sm rounded ${viewMode === 'list' ? (isDark ? 'bg-white/20 text-white shadow' : 'bg-white shadow text-blue-700') : (isDark ? 'text-blue-200' : 'text-gray-600')}`}
            >
              Lista
            </button>
          </div>
        </div>
      </div>

      {/* Legenda de tipos */}
      <div className="flex items-center gap-4 text-sm">
        <span className={isDark ? 'text-blue-400' : 'text-gray-500'}>Tipo de aula:</span>
        {Object.entries(typeLabels).map(([key, label]) => (
          <div key={key} className="flex items-center gap-1">
            <div className={`w-3 h-3 rounded ${typeColors[key].bg}`} />
            <span className={isDark ? 'text-blue-200' : 'text-gray-600'}>{label}</span>
          </div>
        ))}
      </div>

      {/* Visualização em Calendário */}
      {viewMode === 'calendar' && (
        <div className={`rounded-lg shadow border overflow-hidden ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          {/* Header do calendário */}
          <div className={`flex items-center justify-between px-4 py-3 border-b ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <button
              onClick={() => setWeekOffset(w => w - 1)}
              className={`p-1.5 rounded text-sm ${isDark ? 'hover:bg-white/10 text-blue-200' : 'hover:bg-gray-200 text-gray-600'}`}
            >
              ← Anterior
            </button>
            <div className="flex items-center gap-3">
              <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-800'}`}>
                {days[0].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} - {days[6].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
              {weekOffset !== 0 && (
                <button
                  onClick={() => setWeekOffset(0)}
                  className={`px-2 py-1 text-xs rounded ${isDark ? 'bg-blue-500/30 text-blue-200 hover:bg-blue-500/50' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                >
                  Hoje
                </button>
              )}
            </div>
            <button
              onClick={() => setWeekOffset(w => w + 1)}
              className={`p-1.5 rounded text-sm ${isDark ? 'hover:bg-white/10 text-blue-200' : 'hover:bg-gray-200 text-gray-600'}`}
            >
              Próxima →
            </button>
          </div>

          {/* Grade do calendário (horário definido em Configurações da Escola) */}
          <div className="max-h-[70vh] min-h-[420px] overflow-auto">
            <div className="min-w-[700px]">
              {/* Header dos dias */}
              <div className={`grid sticky top-0 z-10 border-b ${isDark ? 'bg-white/10 border-white/10' : 'bg-white border-gray-200'}`} style={{ gridTemplateColumns: '50px repeat(7, 1fr)' }}>
                <div className={`p-2 border-r text-xs ${isDark ? 'bg-white/5 text-blue-400' : 'bg-gray-50 text-gray-500'}`}>Hora</div>
                {days.map(d => (
                  <div 
                    key={d.toDateString()} 
                    className={`text-center p-2 border-r last:border-r-0 ${isToday(d) ? (isDark ? 'bg-blue-500/20' : 'bg-blue-50') : (isDark ? 'bg-white/5' : 'bg-gray-50')}`}
                  >
                    <div className={`text-xs ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>{d.toLocaleDateString('pt-BR', { weekday: 'short' })}</div>
                    <div className={`text-lg font-bold ${isToday(d) ? 'text-blue-600' : (isDark ? 'text-white' : 'text-gray-700')}`}>{d.getDate()}</div>
                  </div>
                ))}
              </div>

              {/* Grade de horários */}
              {hours.map(h => (
                <div key={h} className={`grid border-b last:border-b-0 ${isDark ? 'border-white/10' : ''}`} style={{ gridTemplateColumns: '50px repeat(7, 1fr)' }}>
                  <div className={`p-1 text-xs border-r text-center ${isDark ? 'bg-white/5 text-blue-400' : 'bg-gray-50 text-gray-400'}`}>{h}</div>
                  {days.map(d => {
                    const dayEvents = getEventsForDay(d);
                    const hourEvents = dayEvents.filter(e => {
                      const start = new Date(e.start_time);
                      return start.getHours() === parseInt(h.split(':')[0]);
                    });

                    return (
                      <div 
                        key={`${d.toDateString()}-${h}`} 
                        className={`min-h-[56px] p-1 border-r last:border-r-0 ${isToday(d) ? (isDark ? 'bg-blue-500/10' : 'bg-blue-50/30') : ''} ${isDark ? 'border-white/10' : ''}`}
                      >
                        {hourEvents.map(event => {
                          const colors = typeColors[event.modality || 'presencial'] || typeColors.presencial;
                          const canJoin = canJoinOnlineClass(event);
                          const { disciplina } = getEventInfo(event);
                          const detailTitle = buildEventHoverTitle(event, disciplina?.name);
                          
                          return (
                            <div
                              key={event.id}
                              onClick={() => setSelectedEvent(event)}
                              className={`mb-1 p-2 rounded text-white text-xs cursor-pointer ${colors.bg} hover:opacity-90 min-h-[50px] flex flex-col justify-center`}
                              title={detailTitle}
                            >
                              <div className="font-medium truncate text-[11px] leading-tight">{event.title}</div>
                              {disciplina && <div className="opacity-90 truncate text-[10px] leading-tight">{disciplina.name}</div>}
                              <div className="opacity-80 text-[10px] mt-0.5">
                                {formatTime(event.start_time)}
                                {canJoin && event.online_link && ' 🔴'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Visualização por Mês */}
      {viewMode === 'month' && (
        <div className={`rounded-lg shadow border overflow-hidden ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          <div className={`flex items-center justify-between px-4 py-3 border-b ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m - 1)}
              className={`p-1.5 rounded text-sm ${isDark ? 'hover:bg-white/10 text-blue-200' : 'hover:bg-gray-200 text-gray-600'}`}
            >
              ← Anterior
            </button>
            <div className="flex items-center gap-2">
              <span className={`font-medium capitalize ${isDark ? 'text-white' : 'text-gray-800'}`}>
                {monthStart.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </span>
              {monthOffset !== 0 && (
                <button
                  type="button"
                  onClick={() => setMonthOffset(0)}
                  className={`px-2 py-1 text-xs rounded ${isDark ? 'bg-blue-500/30 text-blue-200 hover:bg-blue-500/50' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                >
                  Hoje
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m + 1)}
              className={`p-1.5 rounded text-sm ${isDark ? 'hover:bg-white/10 text-blue-200' : 'hover:bg-gray-200 text-gray-600'}`}
            >
              Próxima →
            </button>
          </div>
          <div className="max-h-[70vh] overflow-auto">
            <div className={`grid border-b ${isDark ? 'border-white/10' : ''}`} style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
              {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label) => (
                <div key={label} className={`p-1.5 text-center text-xs font-medium border-r last:border-r-0 ${isDark ? 'bg-white/5 text-blue-400' : 'bg-gray-50 text-gray-500'}`}>
                  {label}
                </div>
              ))}
              {monthGridDays.map((d) => {
                const isCurrentMonth = d.getMonth() === monthStart.getMonth();
                const dayEvents = getEventsForDay(d);
                const maxShow = 3;
                const toShow = dayEvents.slice(0, maxShow);
                const rest = dayEvents.length - maxShow;
                return (
                  <div
                    key={d.toDateString()}
                    className={`min-h-[70px] p-1 border-r border-b last:border-r-0 ${!isCurrentMonth ? (isDark ? 'bg-white/5' : 'bg-gray-50') : ''} ${isToday(d) ? (isDark ? 'bg-blue-500/20' : 'bg-blue-50') : ''} ${isDark ? 'border-white/10' : ''}`}
                  >
                    <div className={`text-right text-sm font-medium ${!isCurrentMonth ? (isDark ? 'text-blue-500' : 'text-gray-400') : isToday(d) ? 'text-blue-600' : (isDark ? 'text-white' : 'text-gray-700')}`}>
                      {d.getDate()}
                    </div>
                    <div className="space-y-0.5 mt-0.5">
                      {toShow.map((event) => {
                        const colors = typeColors[event.modality || 'presencial'] || typeColors.presencial;
                        const { disciplina } = getEventInfo(event);
                        return (
                          <div
                            key={event.id}
                            role="button"
                            tabIndex={0}
                            className={`p-1 rounded text-white text-[11px] cursor-pointer truncate ${colors.bg} hover:opacity-90`}
                            onClick={() => setSelectedEvent(event)}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(event); } }}
                            title={buildEventHoverTitle(event, disciplina?.name)}
                          >
                            {event.title}
                          </div>
                        );
                      })}
                      {rest > 0 && <div className={`text-[10px] pl-0.5 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>+{rest}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Visualização em Lista (mais detalhes, sem botões editar/excluir) */}
      {viewMode === 'list' && (
        <div className={`rounded-lg shadow border divide-y ${isDark ? 'bg-white/10 border-white/20 divide-white/10' : 'bg-white border-orange-200 divide-gray-100'}`}>
          {listEvents.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-4xl mb-3">📅</div>
              <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Nenhuma aula programada</h3>
              <p className={`mt-1 ${isDark ? 'text-blue-300' : 'text-gray-500'}`}>Suas aulas aparecerão aqui</p>
            </div>
          ) : (
            listEvents.map(event => {
              const { disciplina, turma, teacher, courseName, roomName } = getEventInfo(event);
              const colors = typeColors[event.modality || 'presencial'] || typeColors.presencial;
              const canJoin = canJoinOnlineClass(event);
              const modalityLabel = typeLabels[event.modality || 'presencial'];
              
              return (
                <div 
                  key={event.id} 
                  className={`p-4 cursor-pointer transition-colors border-b last:border-b-0 ${isDark ? 'hover:bg-white/10 border-white/10' : 'hover:bg-gray-50 border-gray-100'}`}
                  onClick={() => setSelectedEvent(event)}
                >
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{event.title}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded ${colors.bg} text-white font-medium`}>
                          {modalityLabel}
                        </span>
                        {canJoin && event.online_link && (
                          <span className="text-xs px-2 py-0.5 rounded bg-red-500 text-white animate-pulse font-medium">
                            AO VIVO
                          </span>
                        )}
                      </div>
                      <div className={`mt-1 text-sm ${isDark ? 'text-blue-200' : 'text-gray-600'}`}>
                        {formatDate(event.start_time)}
                        {' · '}
                        {formatTime(event.start_time)} – {formatTime(event.end_time)}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {disciplina && (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${isDark ? 'bg-blue-500/30 text-blue-200' : 'bg-blue-50 text-blue-800'}`}>
                            {disciplina.name}
                          </span>
                        )}
                        {courseName && (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${isDark ? 'bg-white/10 text-blue-200' : 'bg-gray-100 text-gray-700'}`}>
                            {courseName}
                          </span>
                        )}
                        {turma && (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${isDark ? 'bg-white/10 text-blue-200' : 'bg-gray-100 text-gray-700'}`}>
                            {turma.name}
                          </span>
                        )}
                        {teacher && (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${isDark ? 'bg-amber-500/30 text-amber-200' : 'bg-amber-50 text-amber-800'}`}>
                            👨‍🏫 {teacher.name}
                          </span>
                        )}
                        {roomName && (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
                            Sala: {roomName}
                          </span>
                        )}
                      </div>
                      {event.online_link && (event.modality === 'online' || event.modality === 'hibrido') && (
                        <a
                          href={event.online_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="inline-flex items-center gap-1 mt-2 text-sm text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          🔗 Link da aula
                        </a>
                      )}
                      {event.recording_link?.trim() && (
                        <a
                          href={event.recording_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="inline-flex items-center gap-1 mt-2 text-sm text-emerald-600 hover:text-emerald-800 hover:underline"
                        >
                          🎬 Link gravação da aula
                        </a>
                      )}
                    </div>
                    {canJoin && event.online_link && (
                      <a
                        href={event.online_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="shrink-0 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 flex items-center gap-1"
                      >
                        ▶ Entrar na aula
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal de detalhes do evento */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setSelectedEvent(null)}>
          <div className={`rounded-lg shadow-xl max-w-md w-full p-6 ${isDark ? 'bg-slate-800 border border-white/20' : 'bg-white'}`} onClick={e => e.stopPropagation()}>
            {(() => {
              const { disciplina, turma, teacher, courseName, roomName } = getEventInfo(selectedEvent);
              const colors = typeColors[selectedEvent.modality || 'presencial'] || typeColors.presencial;
              const canJoin = canJoinOnlineClass(selectedEvent);
              
              return (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`text-xs px-2 py-1 rounded ${colors.bg} text-white font-medium`}>
                      {typeLabels[selectedEvent.modality || 'presencial']}
                    </span>
                    <button onClick={() => setSelectedEvent(null)} className={isDark ? 'text-blue-300 hover:text-white' : 'text-gray-400 hover:text-gray-600'}>
                      ✕
                    </button>
                  </div>
                  
                  <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>{selectedEvent.title}</h2>
                  
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`w-24 shrink-0 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Data:</span>
                      <span className={isDark ? 'text-white' : 'text-gray-800'}>{formatDate(selectedEvent.start_time)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`w-24 shrink-0 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Horário:</span>
                      <span className={isDark ? 'text-white' : 'text-gray-800'}>{formatTime(selectedEvent.start_time)} - {formatTime(selectedEvent.end_time)}</span>
                    </div>
                    {disciplina && (
                      <div className="flex items-center gap-2">
                        <span className={`w-24 shrink-0 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Disciplina:</span>
                        <span className={isDark ? 'text-white' : 'text-gray-800'}>{disciplina.name}</span>
                      </div>
                    )}
                    {courseName && (
                      <div className="flex items-center gap-2">
                        <span className={`w-24 shrink-0 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Curso:</span>
                        <span className={isDark ? 'text-white' : 'text-gray-800'}>{courseName}</span>
                      </div>
                    )}
                    {turma && (
                      <div className="flex items-center gap-2">
                        <span className={`w-24 shrink-0 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Turma:</span>
                        <span className={isDark ? 'text-white' : 'text-gray-800'}>{turma.name}</span>
                      </div>
                    )}
                    {teacher && (
                      <div className="flex items-center gap-2">
                        <span className={`w-24 shrink-0 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Professor:</span>
                        <span className={isDark ? 'text-white' : 'text-gray-800'}>{teacher.name}</span>
                      </div>
                    )}
                    {roomName && (
                      <div className="flex items-center gap-2">
                        <span className={`w-24 shrink-0 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Sala:</span>
                        <span className={isDark ? 'text-white' : 'text-gray-800'}>{roomName}</span>
                      </div>
                    )}
                  </div>

                  {(selectedEvent.modality === 'online' || selectedEvent.modality === 'hibrido') && selectedEvent.online_link && (
                    <div className={`mt-6 p-4 rounded-lg border ${isDark ? 'bg-blue-500/20 border-blue-400/30' : 'bg-blue-50 border-blue-200'}`}>
                      <div className={`text-sm font-medium mb-2 ${isDark ? 'text-blue-200' : 'text-blue-800'}`}>
                        Link da Aula {canJoin ? '(Disponível agora!)' : ''}
                      </div>
                      {canJoin ? (
                        <a
                          href={selectedEvent.online_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block w-full text-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                        >
                          ▶ Entrar na Aula Agora
                        </a>
                      ) : (
                        <div className={`text-sm ${isDark ? 'text-blue-300' : 'text-blue-600'}`}>
                          O link estará disponível 5 minutos antes do início da aula.
                        </div>
                      )}
                    </div>
                  )}
                  {/* Link Gravação da Aula */}
                  {selectedEvent.recording_link?.trim() && (
                    <div className={`mt-4 p-4 rounded-lg border ${isDark ? 'bg-emerald-500/20 border-emerald-400/30' : 'bg-emerald-50 border-emerald-200'}`}>
                      <div className={`text-sm font-medium mb-2 ${isDark ? 'text-emerald-200' : 'text-emerald-800'}`}>
                        Link Gravação da Aula
                      </div>
                      <a
                        href={selectedEvent.recording_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full text-center px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium"
                      >
                        🎬 Acessar Gravação
                      </a>
                      <p className={`text-xs mt-2 ${isDark ? 'text-emerald-300' : 'text-emerald-600'}`}>
                        Assista à gravação da aula quando quiser.
                      </p>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
