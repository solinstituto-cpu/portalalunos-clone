import { useEffect, useState, useMemo, useCallback } from 'react';
import { getCurrentUser } from '../lib/storage';
import {
  getEvents,
  getTeacherByCurrentUser,
  getDisciplinas,
  getCourses,
  getTurmas,
  getRooms,
  getStudents,
  getAllEnrollments,
} from '../lib/supabaseService';
import type { EventItem, StudentItem, StudentEnrollment } from '../lib/supabaseService';
import WeekCalendar from '../components/WeekCalendar';
import type { CalendarEvent } from '../components/WeekCalendar';
import {
  mergeTurmaStudentLists,
  getStudentsForTurmaFromEnrollments,
  getStudentsForTurmaLegacy,
  sortStudentNamesAlphabetically,
} from '../lib/enrollmentLaunchFilter';
import { useTheme } from '../contexts/ThemeContext';

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default function TeacherAgenda() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [filterStart, setFilterStart] = useState('');
  const [filterEnd, setFilterEnd] = useState('');
  const [filterDisciplinaId, setFilterDisciplinaId] = useState('');
  const [filterCourseId, setFilterCourseId] = useState('');
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [disciplinas, setDisciplinas] = useState<{ id: string; name: string }[]>([]);
  const [courses, setCourses] = useState<{ id: string; name: string; color?: string | null }[]>([]);
  const [turmas, setTurmas] = useState<{ id: string; name: string; course_id?: string }[]>([]);
  const [rooms, setRooms] = useState<{ id: string; name: string }[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [allEnrollments, setAllEnrollments] = useState<StudentEnrollment[]>([]);
  const [classStudentsModal, setClassStudentsModal] = useState<{
    title: string;
    names: string[];
  } | null>(null);

  const agora = new Date();

  useEffect(() => {
    (async () => {
      const user = getCurrentUser();
      const uid = user?.id || localStorage.getItem('userId') || '';
      const teacher = await getTeacherByCurrentUser(uid, user?.email);
      setTeacherId(teacher?.id || null);
      const [allEvents, disciplinasData, coursesData, turmasData, roomsData, studentsData, enrollmentsData] = await Promise.all([
        getEvents(),
        getDisciplinas(),
        getCourses(),
        getTurmas(),
        getRooms(),
        getStudents(),
        getAllEnrollments(),
      ]);
      setEvents(teacher ? allEvents.filter(e => e.teacher_id === teacher.id) : []);
      setDisciplinas(disciplinasData.filter(d => d.status === 'ativa').map(d => ({ id: d.id, name: d.name })));
      setCourses(coursesData.filter(c => c.status === 'active').map(c => ({ id: c.id, name: c.name, color: c.color })));
      setTurmas(turmasData.filter(t => t.status === 'ativa').map(t => ({ id: t.id, name: t.name, course_id: t.course_id })));
      setRooms(roomsData.filter(r => r.status === 'ativo').map(r => ({ id: r.id, name: r.name })));
      setStudents(studentsData);
      setAllEnrollments(enrollmentsData);
      setLoading(false);
    })();
  }, []);

  const filteredList = useMemo(() => {
    const nowMs = Date.now();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const sixMonthsAgoMs = sixMonthsAgo.getTime();
    let list = events.map((ev: EventItem) => {
      const startMs = new Date(ev.start_time).getTime();
      const endMs = new Date(ev.end_time).getTime();
      const diffMin = Math.floor((startMs - agora.getTime()) / 60000);
      const podeIniciar = ev.modality !== 'online' ? false : diffMin <= 5 && diffMin >= -120;
      return { ...ev, start: startMs, end: endMs, diffMin, podeIniciar };
    }).sort((a, b) => {
      const aPast = a.end < nowMs;
      const bPast = b.end < nowMs;
      if (aPast !== bPast) return aPast ? 1 : -1; // futuras/atuais primeiro
      if (!aPast && !bPast) return a.start - b.start; // próximas primeiro
      return b.start - a.start; // passadas: mais recente primeiro
    });

    // Ocultar aulas muito antigas no portal do professor (mais de 6 meses passadas).
    list = list.filter((ev) => ev.end >= sixMonthsAgoMs);

    if (filterStart) {
      const start = new Date(filterStart + 'T00:00:00').getTime();
      list = list.filter(ev => ev.end >= start);
    }
    if (filterEnd) {
      const end = new Date(filterEnd + 'T23:59:59.999').getTime();
      list = list.filter(ev => ev.start <= end);
    }
    if (filterDisciplinaId) list = list.filter(ev => ev.disciplina_id === filterDisciplinaId);
    if (filterCourseId) list = list.filter(ev => ev.course_id === filterCourseId);

    return list;
  }, [events, agora, filterStart, filterEnd, filterDisciplinaId, filterCourseId]);

  const calendarEvents: CalendarEvent[] = useMemo(() => {
    return filteredList.map(ev => {
      const turma = turmas.find(t => t.id === ev.turma_id);
      const course = courses.find(c => c.id === (turma?.course_id || ev.course_id));
      return {
        id: ev.id,
        title: ev.title,
        start: ev.start,
        end: ev.end,
        type: (ev.modality || 'presencial') as 'presencial' | 'online' | 'hibrido',
        teacherId: ev.teacher_id,
        disciplinaId: ev.disciplina_id,
        turmaId: ev.turma_id,
        roomId: ev.room_id,
        meetLink: ev.online_link,
        recordingLink: ev.recording_link,
        teacherName: undefined,
        disciplinaName: disciplinas.find(d => d.id === ev.disciplina_id)?.name,
        courseName: course?.name,
        turmaName: turmas.find(t => t.id === ev.turma_id)?.name,
        courseColor: course?.color ?? undefined,
      } as CalendarEvent;
    });
  }, [filteredList, disciplinas, courses, turmas]);

  const getStudentNamesForTurma = useCallback(
    (turmaId?: string | null): string[] => {
      if (!turmaId) return [];
      const merged = mergeTurmaStudentLists(
        getStudentsForTurmaFromEnrollments(turmaId, allEnrollments, students),
        getStudentsForTurmaLegacy(turmaId, students, turmas)
      );
      return sortStudentNamesAlphabetically(merged.map((s) => s.name));
    },
    [allEnrollments, students, turmas]
  );

  const getEventStudentNames = useCallback(
    (ev: CalendarEvent): string[] => getStudentNamesForTurma(ev.turmaId),
    [getStudentNamesForTurma]
  );

  const openClassStudentsModal = useCallback(
    (title: string, turmaId?: string | null) => {
      setClassStudentsModal({
        title,
        names: getStudentNamesForTurma(turmaId),
      });
    },
    [getStudentNamesForTurma]
  );

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${isDark ? 'border-orange-400' : 'border-orange-500'}`} />
      </div>
    );
  }

  if (!teacherId) {
    return (
      <div className={`rounded-xl p-6 text-center border ${isDark ? 'bg-amber-500/20 border-amber-400/30' : 'bg-amber-50 border-amber-200'}`}>
        <p className={`font-medium ${isDark ? 'text-amber-200' : 'text-amber-800'}`}>Usuário não vinculado a um professor.</p>
        <p className={`text-sm mt-1 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>Peça a um administrador para vincular em Gestão Escolar → Professores.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Agenda</h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-sm ${isDark ? 'text-orange-300' : 'text-gray-600'}`}>Modo:</span>
          <div className={`flex rounded-lg p-0.5 ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium ${viewMode === 'list' ? (isDark ? 'bg-white/20 text-white shadow-sm' : 'bg-white text-orange-600 shadow-sm') : (isDark ? 'text-orange-200 hover:text-white' : 'text-gray-600 hover:text-gray-900')}`}
            >
              Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium ${viewMode === 'calendar' ? (isDark ? 'bg-white/20 text-white shadow-sm' : 'bg-white text-orange-600 shadow-sm') : (isDark ? 'text-orange-200 hover:text-white' : 'text-gray-600 hover:text-gray-900')}`}
            >
              Calendário
            </button>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className={`rounded-xl p-4 shadow-sm border ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-gray-200'}`}>
        <h3 className={`text-sm font-semibold mb-3 ${isDark ? 'text-orange-200' : 'text-gray-700'}`}>Filtrar</h3>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Data inicial</label>
            <input
              type="date"
              value={filterStart}
              onChange={(e) => setFilterStart(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Data final</label>
            <input
              type="date"
              value={filterEnd}
              onChange={(e) => setFilterEnd(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Disciplina</label>
            <select
              value={filterDisciplinaId}
              onChange={(e) => setFilterDisciplinaId(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm min-w-[160px]"
            >
              <option value="">Todas</option>
              {disciplinas.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Curso</label>
            <select
              value={filterCourseId}
              onChange={(e) => setFilterCourseId(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm min-w-[160px]"
            >
              <option value="">Todos</option>
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => { setFilterStart(''); setFilterEnd(''); setFilterDisciplinaId(''); setFilterCourseId(''); }}
            className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 underline"
          >
            Limpar filtros
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className={`rounded-xl shadow border overflow-hidden ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-gray-200'}`}>
          <WeekCalendar
            events={calendarEvents}
            weekStart={weekStart}
            onPrev={() => setWeekStart(prev => addDays(prev, -7))}
            onNext={() => setWeekStart(prev => addDays(prev, 7))}
            onJumpToDate={(date) => setWeekStart(startOfWeek(date))}
            onAdd={() => {}}
            portalMode
            compact
            getEventStudentNames={getEventStudentNames}
            onEventClick={(ev) => openClassStudentsModal(ev.title, ev.turmaId)}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredList.length === 0 ? (
            <div className={`rounded-xl p-8 text-center border ${isDark ? 'bg-white/10 border-white/20 text-orange-200' : 'bg-white border-orange-200 text-gray-600'}`}>
              Nenhuma aula encontrada para os filtros selecionados.
            </div>
          ) : (
            filteredList.map(ev => {
              const disciplinaName = disciplinas.find(d => d.id === ev.disciplina_id)?.name;
              const turma = turmas.find(t => t.id === ev.turma_id);
              const courseName = turma?.course_id ? courses.find(c => c.id === turma.course_id)?.name : courses.find(c => c.id === ev.course_id)?.name;
              const turmaName = turmas.find(t => t.id === ev.turma_id)?.name;
              const roomName = rooms.find(r => r.id === ev.room_id)?.name;
              const modalityLabel = ev.modality === 'online' ? 'Online' : ev.modality === 'hibrido' ? 'Híbrido' : 'Presencial';
              return (
                <div
                  key={ev.id}
                  className={`rounded-xl p-4 shadow-sm transition-colors border ${isDark ? 'bg-white/10 border-white/20 hover:border-orange-400/50' : 'bg-white border-gray-200 hover:border-orange-300'}`}
                >
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{ev.title}</div>
                      <div className={`mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${isDark ? 'text-orange-200' : 'text-gray-600'}`}>
                        <span>
                          {new Date(ev.start_time).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                          {' · '}
                          {new Date(ev.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          {' – '}
                          {new Date(ev.end_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {disciplinaName && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 text-xs font-medium">
                            {disciplinaName}
                          </span>
                        )}
                        {courseName && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                            {courseName}
                          </span>
                        )}
                        {turmaName && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                            {turmaName}
                          </span>
                        )}
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${
                          ev.modality === 'online' ? 'bg-sky-50 text-sky-800' :
                          ev.modality === 'hibrido' ? 'bg-purple-50 text-purple-800' : 'bg-green-50 text-green-800'
                        }`}>
                          {modalityLabel}
                        </span>
                        {roomName && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-xs font-medium">
                            Sala: {roomName}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        {ev.turma_id && (
                          <button
                            type="button"
                            onClick={() => openClassStudentsModal(ev.title, ev.turma_id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold border ${
                              isDark
                                ? 'bg-violet-600/25 text-violet-100 border-violet-400/40 hover:bg-violet-600/40'
                                : 'bg-violet-50 text-violet-800 border-violet-200 hover:bg-violet-100'
                            }`}
                            title="Ver lista de alunos da turma"
                          >
                            <span aria-hidden>👥</span>
                            Alunos...
                          </button>
                        )}
                        {ev.online_link && (ev.modality === 'online' || ev.modality === 'hibrido') && (
                          <a
                            href={ev.online_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 text-sm font-medium hover:underline ${
                              isDark ? 'text-sky-300 hover:text-sky-200' : 'text-sky-600 hover:text-sky-800'
                            }`}
                          >
                            🔗 Link da aula
                          </a>
                        )}
                        {ev.recording_link?.trim() && (
                          <a
                            href={ev.recording_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 text-sm font-medium hover:underline ${
                              isDark ? 'text-emerald-300 hover:text-emerald-200' : 'text-emerald-600 hover:text-emerald-800'
                            }`}
                            title="Assistir a gravação desta aula"
                          >
                            🎬 Link gravação da aula
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center shrink-0">
                      {ev.modality === 'online' && (
                        <button
                          type="button"
                          className={`px-4 py-2 rounded-lg font-semibold text-sm ${ev.podeIniciar ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-200 text-gray-500 cursor-not-allowed'}`}
                          disabled={!ev.podeIniciar}
                          onClick={() => ev.online_link && window.open(ev.online_link, '_blank')}
                        >
                          Iniciar aula ao vivo
                        </button>
                      )}
                      {(ev.modality === 'presencial' || ev.modality === 'hibrido') && (
                        <span className={`text-sm ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>
                          {ev.modality === 'hibrido' ? 'Aula híbrida' : 'Aula presencial'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {classStudentsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setClassStudentsModal(null)}
        >
          <div
            className={`rounded-xl shadow-xl max-w-md w-full max-h-[80vh] flex flex-col ${isDark ? 'bg-slate-800 border border-white/20' : 'bg-white'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-start justify-between gap-3 p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Alunos da aula</h3>
                <p className={`text-sm mt-0.5 ${isDark ? 'text-orange-200' : 'text-gray-600'}`}>{classStudentsModal.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setClassStudentsModal(null)}
                className={isDark ? 'text-orange-300 hover:text-white' : 'text-gray-400 hover:text-gray-600'}
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1">
              {classStudentsModal.names.length === 0 ? (
                <p className={`text-sm ${isDark ? 'text-orange-200' : 'text-gray-500'}`}>Nenhum aluno matriculado nesta turma.</p>
              ) : (
                <ul className={`space-y-1 text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>
                  {classStudentsModal.names.map((name) => (
                    <li key={name} className="py-1 border-b border-gray-100 dark:border-white/10 last:border-0">
                      {name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
