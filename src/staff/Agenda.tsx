import { useState, useEffect, useMemo } from 'react';
import { flushSync } from 'react-dom';
import { 
  getEvents, upsertEvent, deleteEvent, 
  getTeachers, getDisciplinas, getTurmas, getRooms, getCourses,
  getHolidays, findHolidayBlockingDate,
  getStudents, getAttendance, upsertAttendanceBatch,
  getEnrollmentStatuses, getEnrollmentsByTurma, getAllEnrollments,
  type EventItem, type TeacherItem, 
  type StudentEnrollment,
  type DisciplinaItem, type TurmaItem, type RoomItem, type CourseItem,
  type AttendanceItem
} from '../lib/supabaseService';
import {
  resolveLaunchAllowedStatusIds,
  buildEnrollmentStatusNameMap,
  buildTurmaStudentsForFrequency,
  getStudentsForTurmaFromEnrollments,
  getStudentsForTurmaLegacy,
  mergeTurmaStudentLists,
  sortStudentNamesAlphabetically,
  sortTurmaStudentsByName,
  resolveEnrollmentAttendanceDisplayLabel,
} from '../lib/enrollmentLaunchFilter';
import { isLessonCancelled } from '../lib/lessonCancelled';
import { getSchoolSettings, resolveEnrollmentAttendanceTypes } from '../features/documentos/services/documentService';
import type { EventTypeConfig, AgendaStatusConfig } from '../features/documentos/types';
import { uid, randomUUID, logGestaoAuditoria, getCurrentUser } from '../lib/storage';
import Modal from '../components/Modal';
import ConfirmActionModal, { DEFAULT_CONFIRM_MESSAGE } from '../components/ConfirmActionModal';
import WeekCalendar from '../components/WeekCalendar';
import DatePickerPtBr from '../components/DatePickerPtBr';
import { formatAttendanceLaunchMeta } from '../lib/attendanceLaunchMeta';

type AttendanceStatus = 'presente' | 'ausente' | 'justificado' | 'atrasado';
const DEFAULT_AGENDA_STATUSES: AgendaStatusConfig[] = [
  { value: 'pendente', label: 'Não definido', color: '#94a3b8' },
  { value: 'agendado', label: 'Agendada', color: '#f59e0b' },
  { value: 'concluido', label: 'Aula dada', color: '#16a34a' },
  { value: 'cancelado', label: 'Cancelada', color: '#ef4444' },
];

interface StudentAttendanceRow {
  id?: string;
  studentId: string;
  studentName: string;
  enrollmentFormatLabel?: string;
  status: AttendanceStatus;
  justification?: string;
}

// Conflitos: só bloqueia se o MESMO professor ou a MESMA sala estiver ocupada no horário.
// Permite vários eventos no mesmo dia/hora desde que professor e sala sejam diferentes.
function getConflictsAgainstAgenda(
  agendaEvents: EventItem[],
  payload: { teacherId: string; roomId?: string; start: number; end: number; id?: string }
): { hasConflicts: boolean; teacherConflicts: EventItem[]; roomConflicts: EventItem[] } {
  const start = payload.start;
  const end = payload.end;
  const teacherConflicts = agendaEvents.filter((ev) => {
    if (ev.status === 'cancelado') return false;
    if (payload.id && ev.id === payload.id) return false;
    if (!payload.teacherId || ev.teacher_id !== payload.teacherId) return false;
    const evStart = new Date(ev.start_time).getTime();
    const evEnd = new Date(ev.end_time).getTime();
    return start < evEnd && end > evStart;
  });
  const roomIdToCheck = payload.roomId && payload.roomId.trim() ? payload.roomId : undefined;
  const roomConflicts = roomIdToCheck
    ? agendaEvents.filter((ev) => {
        if (ev.status === 'cancelado') return false;
        if (payload.id && ev.id === payload.id) return false;
        if (!ev.room_id || ev.room_id !== roomIdToCheck) return false;
        const evStart = new Date(ev.start_time).getTime();
        const evEnd = new Date(ev.end_time).getTime();
        return start < evEnd && end > evStart;
      })
    : [];
  return {
    hasConflicts: teacherConflicts.length > 0 || roomConflicts.length > 0,
    teacherConflicts,
    roomConflicts
  };
}

// Funções auxiliares para manipulação de datas
function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = x.getDay(); // 0-6, Sun=0
  const diff = (day === 0 ? -6 : 1 - day); // start Monday
  x.setDate(x.getDate() + diff);
  x.setHours(0,0,0,0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

type FormState = {
  id?: string;
  title: string;
  startDate: string; // yyyy-mm-dd - data de início das aulas
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  type: string; // valor do tipo (presencial, online, hibrido ou outro cadastrado)
  teacherId: string;
  courseId: string; // opcional: filtra disciplinas e turmas por curso
  disciplinaId: string;
  turmaId: string;
  roomId?: string;
  meetLink?: string;
  recordingLink?: string;
  location?: string;
  description?: string;
  // Novos campos para recorrência
  hasRecurrence: boolean;
  repetitions: number; // Total de aulas da série (não multiplica pelos dias da semana)
  weekDays: number[]; // Dias da semana selecionados (0=Dom, 1=Seg, ..., 6=Sab)
  recurrenceType: 'weekly' | 'weekend'; // Tipo de recorrência
  status: string;
};

function toLocalDateString(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_FORM: FormState = {
  title: '',
  startDate: toLocalDateString(new Date()),
  startTime: '09:00',
  endTime: '10:00',
  type: 'presencial',
  teacherId: '',
  courseId: '',
  disciplinaId: '',
  turmaId: '',
  roomId: '',
  meetLink: '',
  recordingLink: '',
  hasRecurrence: false,
  repetitions: 1,
  weekDays: [],
  recurrenceType: 'weekly',
  status: 'pendente'
};

// Tipo interno para eventos gerados localmente (antes de salvar no Supabase)
type LocalEvent = {
  id: string;
  title: string;
  start: number;
  end: number;
  type: string;
  teacherId: string;
  disciplinaId: string;
  turmaId: string;
  roomId?: string;
  meetLink?: string;
  recordingLink?: string;
  location?: string;
  status: string;
  /** Só preenchido quando é uma série recorrente (mesmo ID para todas as ocorrências) */
  recurrence_series_id?: string;
};

type GeneratedEventsResult = {
  events: LocalEvent[];
  targetCount: number;
  skippedBlockedDates: string[];
};

export default function Agenda() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [weekStart, setWeekStart] = useState<Date>();
  const [loading, setLoading] = useState(true);
  
  // Dados auxiliares
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [conflicts, setConflicts] = useState<{
    teacherConflicts: any[];
    roomConflicts: any[];
    hasConflicts: boolean;
  }>({ teacherConflicts: [], roomConflicts: [], hasConflicts: false });
  const [holidays, setHolidays] = useState<Awaited<ReturnType<typeof getHolidays>>>([]);
  // Alunos e frequência (para modal "Alunos da turma" na Agenda)
  const [students, setStudents] = useState<Awaited<ReturnType<typeof getStudents>>>([]);
  const [allEnrollments, setAllEnrollments] = useState<StudentEnrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceItem[]>([]);
  const [eventForFrequencia, setEventForFrequencia] = useState<EventItem | null>(null);
  const [studentAttendances, setStudentAttendances] = useState<StudentAttendanceRow[]>([]);
  const [savingFrequencia, setSavingFrequencia] = useState(false);
  const [launchAllowedStatusIds, setLaunchAllowedStatusIds] = useState<Set<string>>(new Set());
  const [enrollmentStatusesList, setEnrollmentStatusesList] = useState<{ id: string; name: string }[]>([]);
  const [enrollmentAttendanceTypesConfig, setEnrollmentAttendanceTypesConfig] = useState(
    () => resolveEnrollmentAttendanceTypes(null)
  );
  // Configurações da escola: horário do calendário e tipos de aula
  const [agendaStartHour, setAgendaStartHour] = useState(7);
  const [agendaEndHour, setAgendaEndHour] = useState(20);
  const [eventTypes, setEventTypes] = useState<EventTypeConfig[]>([
    { value: 'presencial', label: 'Presencial', hasLink: false, hasRoom: true },
    { value: 'online', label: 'Online', hasLink: true, hasRoom: false },
    { value: 'hibrido', label: 'Híbrido', hasLink: true, hasRoom: true },
  ]);
  const [agendaStatusOptions, setAgendaStatusOptions] = useState<AgendaStatusConfig[]>(DEFAULT_AGENDA_STATUSES);
  // Filtros do relatório exportável (só CSV; o calendário mostra todos os eventos ativos)
  const [filterReportStart, setFilterReportStart] = useState('');
  const [filterReportEnd, setFilterReportEnd] = useState('');
  const [filterReportCourse, setFilterReportCourse] = useState('');
  const [filterReportTurma, setFilterReportTurma] = useState('');
  const [filterReportDisciplina, setFilterReportDisciplina] = useState('');
  const [filterReportProfessor, setFilterReportProfessor] = useState('');
  const [agendaCardFilter, setAgendaCardFilter] = useState<'this_week' | 'this_month' | 'year' | 'custom' | null>(null);
  const [customAgendaMonth, setCustomAgendaMonth] = useState('');
  // Arrastar e soltar: mover evento para outro dia (modal "apenas este" vs "recorrência")
  const [showDropModal, setShowDropModal] = useState(false);
  const [dropEventId, setDropEventId] = useState<string | null>(null);
  const [dropTargetDay, setDropTargetDay] = useState<Date | null>(null);
  const [dropSiblings, setDropSiblings] = useState<EventItem[]>([]);
  const [dropSaving, setDropSaving] = useState(false);
  // Edição de evento recorrente: escopo (apenas este / todos / deste em diante) + confirmação
  const [showEditScopeModal, setShowEditScopeModal] = useState(false);
  const [showEditConfirmModal, setShowEditConfirmModal] = useState(false);
  const [pendingEditScope, setPendingEditScope] = useState<'only' | 'all' | 'from' | null>(null);
  const [editConfirmLoading, setEditConfirmLoading] = useState(false);
  // Exclusão: escopo (apenas este / todos / deste em diante), igual ao alterar
  const [showDeleteScopeModal, setShowDeleteScopeModal] = useState(false);
  /** Quando definido, o modal de exclusão foi aberto a partir do calendário/lista (sem formulário). */
  const [deleteScopeEventId, setDeleteScopeEventId] = useState<string | null>(null);
  // Drop: confirmação antes de mover (mesma modal de "ação irreversível")
  const [dropConfirmAction, setDropConfirmAction] = useState<'only' | 'all' | null>(null);

  const loadData = async () => {
    setLoading(true);
    const [eventsData, teachersData, disciplinasData, turmasData, coursesData, roomsData, holidaysData, schoolSettings, studentsData, attendanceData, enrollmentStatuses, allEnrollmentsData] = await Promise.all([
      getEvents(),
      getTeachers(),
      getDisciplinas(),
      getTurmas(),
      getCourses(),
      getRooms(),
      getHolidays(),
      getSchoolSettings(),
      getStudents(),
      getAttendance(),
      getEnrollmentStatuses(),
      getAllEnrollments(),
    ]);
    const { ids: allowedLaunchIds } = resolveLaunchAllowedStatusIds(enrollmentStatuses);
    setLaunchAllowedStatusIds(allowedLaunchIds);
    setEnrollmentStatusesList(enrollmentStatuses);
    setEvents(eventsData);
    setTeachers(teachersData);
    setDisciplinas(disciplinasData);
    setTurmas(turmasData);
    setCourses(coursesData);
    setRooms(roomsData);
    setHolidays(holidaysData);
    setStudents(studentsData);
    setAllEnrollments(allEnrollmentsData);
    setAttendance(attendanceData);
    setEnrollmentAttendanceTypesConfig(resolveEnrollmentAttendanceTypes(schoolSettings ?? null));
    if (schoolSettings) {
      setAgendaStartHour(schoolSettings.agenda_start_hour ?? 7);
      setAgendaEndHour(schoolSettings.agenda_end_hour ?? 22);
      if (schoolSettings.event_types?.length) setEventTypes(schoolSettings.event_types);
      if (schoolSettings.agenda_event_statuses?.length) {
        setAgendaStatusOptions(schoolSettings.agenda_event_statuses);
      } else {
        setAgendaStatusOptions(DEFAULT_AGENDA_STATUSES);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    const newStart = toLocalDateString(new Date());
    setForm({ ...DEFAULT_FORM, startDate: newStart });
    setEditing(false);
    setConflicts({ teacherConflicts: [], roomConflicts: [], hasConflicts: false });
  }

  function clearReportFilters() {
    setFilterReportStart('');
    setFilterReportEnd('');
    setFilterReportCourse('');
    setFilterReportTurma('');
    setFilterReportDisciplina('');
    setFilterReportProfessor('');
    setAgendaCardFilter(null);
    setCustomAgendaMonth('');
  }

  /** Após criar/editar: ir para a semana do evento e limpar filtros que escondiam o calendário. */
  function focusAgendaOnEventTime(startMs: number) {
    setWeekStart(startOfWeek(new Date(startMs)));
    clearReportFilters();
  }

  function mapEventToCalendar(ev: EventItem) {
    const startMs = new Date(ev.start_time).getTime();
    const endMs = new Date(ev.end_time).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
    const turma = turmas.find((t) => t.id === ev.turma_id);
    const courseName = turma?.course_id ? courses.find((c) => c.id === turma.course_id)?.name : undefined;
    const course = ev.course_id ? courses.find((c) => c.id === ev.course_id) : undefined;
    return {
      ...ev,
      id: ev.id,
      title: ev.title,
      start: startMs,
      end: endMs,
      teacherId: ev.teacher_id || '',
      disciplinaId: ev.disciplina_id || '',
      turmaId: ev.turma_id || '',
      roomId: ev.room_id,
      meetLink: ev.online_link,
      recordingLink: ev.recording_link,
      type: ev.modality || 'presencial',
      teacherName: ev.teacher_id ? teachers.find((t) => t.id === ev.teacher_id)?.name : undefined,
      disciplinaName: ev.disciplina_id ? disciplinas.find((d) => d.id === ev.disciplina_id)?.name : undefined,
      courseName: courseName ?? course?.name,
      turmaName: ev.turma_id ? turmas.find((t) => t.id === ev.turma_id)?.name : undefined,
      courseColor: course?.color ?? undefined,
    };
  }

  /** Retorna a data da última aula da recorrência (só exibição; não editável). */
  function getLastRecurrenceDate(): Date | null {
    if (!form.hasRecurrence || !form.startDate || form.repetitions < 1) return null;
    const startDate = parseLocalDate(form.startDate);
    const selectedDays = [...form.weekDays].sort((a, b) => a - b);
    if (selectedDays.length === 0) return null;
    let currentWeek = new Date(startDate);
    currentWeek.setDate(currentWeek.getDate() - currentWeek.getDay());
    let lastDate: Date | null = null;
    if (form.recurrenceType === 'weekend' && selectedDays.includes(6) && selectedDays.includes(0)) {
      let count = 0;
      for (let rep = 0; rep < form.repetitions + 200; rep++) {
        for (const dayOfWeek of [6, 0]) {
          const eventDate = new Date(currentWeek);
          eventDate.setDate(eventDate.getDate() + (dayOfWeek === 6 ? 6 : 7));
          if (eventDate < new Date(startDate.toDateString())) continue;
          count++;
          lastDate = new Date(eventDate);
          if (count >= form.repetitions) return lastDate;
        }
        currentWeek.setDate(currentWeek.getDate() + 7);
      }
    } else {
      let count = 0;
      for (let rep = 0; rep < form.repetitions + 10; rep++) {
        for (const dayOfWeek of selectedDays) {
          const eventDate = new Date(currentWeek);
          eventDate.setDate(eventDate.getDate() + dayOfWeek);
          if (eventDate >= new Date(startDate.toDateString())) {
            count++;
            lastDate = new Date(eventDate);
            if (count >= form.repetitions) return lastDate;
          }
        }
        currentWeek.setDate(currentWeek.getDate() + 7);
      }
    }
    return lastDate;
  }

  function checkConflicts() {
    if (!form.teacherId || !form.startDate || !form.startTime || !form.endTime) {
      setConflicts({ teacherConflicts: [], roomConflicts: [], hasConflicts: false });
      return;
    }

    const d = parseLocalDate(form.startDate);
    const [sh, sm] = form.startTime.split(':').map(Number);
    const [eh, em] = form.endTime.split(':').map(Number);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), sh, sm, 0).getTime();
    const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), eh, em, 0).getTime();
    
    const eventConflicts = getConflictsAgainstAgenda(events, {
      id: form.id,
      teacherId: form.teacherId,
      roomId: form.roomId,
      start,
      end
    });
    
    setConflicts(eventConflicts);
  }

  // Verificar conflitos sempre que dados relevantes mudarem (usa eventos da Agenda/Supabase)
  useEffect(() => {
    checkConflicts();
  }, [events, form.teacherId, form.roomId, form.startDate, form.startTime, form.endTime]);

  
  // Verificar se uma data está em período de férias ou feriado (Supabase)
  function isDateBlocked(date: Date): { blocked: boolean; reason?: string } {
    const dateStr = toLocalDateString(date);
    const holiday = findHolidayBlockingDate(dateStr, holidays);
    if (holiday) {
      return {
        blocked: true,
        reason: `${holiday.type === 'feriado' ? 'Feriado' : 'Período de Férias'}: ${holiday.name}`
      };
    }
    return { blocked: false };
  }

  // Parse yyyy-mm-dd como data LOCAL (evita new Date('yyyy-mm-dd') = UTC meia-noite = dia anterior no Brasil)
  function parseLocalDate(isoDate: string): Date {
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Date(y, (m ?? 1) - 1, d ?? 1);
  }

  // Função para gerar eventos recorrentes (usa eventos atuais da agenda para conflitos)
  function generateRecurrentEvents(baseEvent: Omit<LocalEvent, 'id' | 'start' | 'end'>, agendaEvents: EventItem[]): GeneratedEventsResult {
    const createdEvents: LocalEvent[] = [];
    const skippedBlockedDates: string[] = [];
    const startDate = parseLocalDate(form.startDate);
    const startTime = form.startTime.split(':').map(Number);
    const endTime = form.endTime.split(':').map(Number);

    if (!form.hasRecurrence) {
      // Evento único
      const start = new Date(startDate);
      start.setHours(startTime[0], startTime[1], 0, 0);
      
      const end = new Date(startDate);
      end.setHours(endTime[0], endTime[1], 0, 0);

      // Verificar se a data está bloqueada por férias ou feriados
      const dateCheck = isDateBlocked(start);
      if (dateCheck.blocked) {
        alert(`Não é possível agendar nesta data. ${dateCheck.reason}`);
        return { events: [], targetCount: 1, skippedBlockedDates: [] };
      }

      createdEvents.push({
        ...baseEvent,
        id: uid('ev'),
        start: start.getTime(),
        end: end.getTime()
      });
      return { events: createdEvents, targetCount: 1, skippedBlockedDates };
    }

    // Lógica para eventos recorrentes: vincular todos à mesma série
    const seriesId = randomUUID();
    const selectedDays = [...form.weekDays].sort((a, b) => a - b);
    const isWeekendMode = form.recurrenceType === 'weekend' && selectedDays.includes(6) && selectedDays.includes(0);
    const candidateDays = isWeekendMode ? [6, 0] : selectedDays;
    /** Número total de aulas a criar (não multiplica pelos dias da semana). */
    const targetCount = form.repetitions;
    let currentWeek = new Date(startDate);
    currentWeek.setDate(currentWeek.getDate() - currentWeek.getDay()); // Início da semana (domingo)
    const maxWeeksToSearch = Math.max(
      104,
      Math.ceil(form.repetitions / Math.max(1, candidateDays.length)) * 24
    );

    for (let week = 0; week < maxWeeksToSearch && createdEvents.length < targetCount; week++) {
      for (const dayOfWeek of candidateDays) {
        if (createdEvents.length >= targetCount) break;

        const eventDate = new Date(currentWeek);
        eventDate.setDate(eventDate.getDate() + (isWeekendMode && dayOfWeek === 0 ? 7 : dayOfWeek));
        if (eventDate < new Date(startDate.toDateString())) continue;

        const eventStart = new Date(eventDate);
        eventStart.setHours(startTime[0], startTime[1], 0, 0);

        const eventEnd = new Date(eventDate);
        eventEnd.setHours(endTime[0], endTime[1], 0, 0);

        const dateCheck = isDateBlocked(eventStart);
        if (dateCheck.blocked) {
          const label = `${eventStart.toLocaleDateString('pt-BR')} (${dateCheck.reason})`;
          if (!skippedBlockedDates.includes(label)) skippedBlockedDates.push(label);
          continue;
        }

        const conflictsFound = getConflictsAgainstAgenda(agendaEvents, {
          teacherId: form.teacherId,
          roomId: form.roomId,
          start: eventStart.getTime(),
          end: eventEnd.getTime()
        });
        if (conflictsFound.hasConflicts) continue;

        createdEvents.push({
          ...baseEvent,
          id: uid('ev'),
          start: eventStart.getTime(),
          end: eventEnd.getTime(),
          recurrence_series_id: seriesId
        });
      }
      currentWeek.setDate(currentWeek.getDate() + 7);
    }

    return { events: createdEvents, targetCount, skippedBlockedDates };
  }

  async function submit() {
    if (!form.title.trim()) return alert('Informe o título');
    if (!form.courseId) return alert('Selecione um curso');
    if (!form.teacherId) return alert('Selecione um professor');
    if (!form.disciplinaId) return alert('Selecione uma disciplina');
    if (!form.turmaId) return alert('Selecione uma turma');
    if (form.hasRecurrence && form.weekDays.length === 0) return alert('Selecione pelo menos um dia da semana');
    if (form.hasRecurrence && form.repetitions < 1) return alert('O número de aulas deve ser maior que 0');
    if (conflicts.hasConflicts) {
      return alert('Não é possível salvar: o professor ou a sala já está ocupado(a) neste horário. Corrija a data, o horário ou escolha outro professor/sala.');
    }

    const courseId = form.courseId || turmas.find((t) => t.id === form.turmaId)?.course_id;

    // Edição: se for evento de uma série com mais de um, perguntar escopo (apenas este / todos / deste em diante)
    if (editing && form.id) {
      const ev = events.find(e => e.id === form.id);
      if (!ev) return;
      const siblings = getSiblingEvents(ev);
      if (siblings.length > 1) {
        setShowEditScopeModal(true);
        return;
      }
      // Um único evento: atualizar direto
      const d = parseLocalDate(form.startDate);
      const [sh, sm] = form.startTime.split(':').map(Number);
      const [eh, em] = form.endTime.split(':').map(Number);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), sh, sm, 0).getTime();
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), eh, em, 0).getTime();
      const supabaseEvent: Partial<EventItem> = {
        id: form.id,
        title: form.title.trim(),
        start_time: new Date(start).toISOString(),
        end_time: new Date(end).toISOString(),
        teacher_id: form.teacherId,
        course_id: courseId,
        disciplina_id: form.disciplinaId,
        turma_id: form.turmaId,
        room_id: form.roomId || undefined,
        modality: form.type as 'online' | 'presencial' | 'hibrido',
        online_link: form.meetLink || undefined,
        recording_link: form.recordingLink || undefined,
        status: form.status,
        ...(ev.recurrence_series_id && { recurrence_series_id: ev.recurrence_series_id })
      };
      await upsertEvent(supabaseEvent);
      await loadData();
      focusAgendaOnEventTime(start);
      setOpen(false);
      resetForm();
      logGestaoAuditoria(
        'Edição',
        'Agenda',
        `Atualizou aula "${form.title.trim()}" em ${form.startDate} (${form.startTime}–${form.endTime})`
      );
      alert('Evento atualizado com sucesso!');
      return;
    }

    // Criação: evento único ou série recorrente (todas as ocorrências vão para a agenda)
    const baseEvent = {
      title: form.title.trim(),
      type: form.type,
      teacherId: form.teacherId,
      disciplinaId: form.disciplinaId,
      turmaId: form.turmaId,
      roomId: form.roomId,
      meetLink: form.meetLink,
      recordingLink: form.recordingLink,
      location: form.location,
      status: form.status
    };

    const generation = generateRecurrentEvents(baseEvent, events);
    const eventsToCreate = generation.events;
    
    if (eventsToCreate.length === 0) {
      return alert('Nenhum evento pôde ser criado devido a conflitos de agenda ou datas bloqueadas (feriados/férias).');
    }

    for (const event of eventsToCreate) {
      const supabaseEvent: Partial<EventItem> = {
        title: event.title,
        start_time: new Date(event.start).toISOString(),
        end_time: new Date(event.end).toISOString(),
        teacher_id: event.teacherId,
        course_id: courseId,
        disciplina_id: event.disciplinaId,
        turma_id: event.turmaId,
        room_id: event.roomId || undefined,
        modality: event.type as 'online' | 'presencial' | 'hibrido',
        online_link: event.meetLink || undefined,
        recording_link: event.recordingLink || undefined,
        status: event.status as EventItem['status'],
        ...(event.recurrence_series_id && { recurrence_series_id: event.recurrence_series_id })
      };
      const created = await upsertEvent(supabaseEvent);
      if (!created) {
        await loadData();
        alert(
          'Erro ao salvar um ou mais eventos no banco (Supabase). Abra o console (F12) e procure "Erro ao criar evento". Os eventos podem não ter sido gravados.'
        );
        return;
      }
    }

    logGestaoAuditoria(
      'Criação',
      'Agenda',
      `Criou ${eventsToCreate.length} evento(s) na agenda · "${form.title.trim()}"${form.hasRecurrence ? ' (recorrente)' : ''}`
    );
    
    await loadData();
    const firstCreatedMs = Math.min(...eventsToCreate.map((e) => e.start));
    focusAgendaOnEventTime(firstCreatedMs);
    setOpen(false);
    resetForm();

    const expectedCount = generation.targetCount;
    const skippedPreview = generation.skippedBlockedDates.slice(0, 5).join('\n- ');
    const hasBlockedSkips = generation.skippedBlockedDates.length > 0;
    if (eventsToCreate.length < expectedCount && form.hasRecurrence) {
      const firstDate = new Date(Math.min(...eventsToCreate.map(e => e.start)));
      const lastDate = new Date(Math.max(...eventsToCreate.map(e => e.end)));
      const firstStr = firstDate.toLocaleDateString('pt-BR');
      const lastStr = lastDate.toLocaleDateString('pt-BR');
      alert(`${eventsToCreate.length} de ${expectedCount} aula(s) criada(s). Algumas não foram criadas (conflitos de professor/sala).\nInício: ${firstStr}\nTérmino: ${lastStr}${hasBlockedSkips ? `\n\nDatas bloqueadas puladas (feriado/férias):\n- ${skippedPreview}${generation.skippedBlockedDates.length > 5 ? '\n- ...' : ''}` : ''}`);
    } else if (form.hasRecurrence && eventsToCreate.length > 0) {
      const firstDate = new Date(Math.min(...eventsToCreate.map(e => e.start)));
      const lastDate = new Date(Math.max(...eventsToCreate.map(e => e.end)));
      alert(`${eventsToCreate.length} aula(s) criada(s) na agenda.\nInício: ${firstDate.toLocaleDateString('pt-BR')} (1ª aula)\nTérmino: ${lastDate.toLocaleDateString('pt-BR')} (última recorrência)\nRespeitando feriados e férias.${hasBlockedSkips ? `\n\nDatas bloqueadas puladas:\n- ${skippedPreview}${generation.skippedBlockedDates.length > 5 ? '\n- ...' : ''}` : ''}`);
    } else {
      alert('Evento criado com sucesso! A agenda foi posicionada na semana da aula.');
    }
  }

  /** Aplica a edição do formulário ao(s) evento(s) conforme o escopo escolhido (apenas este / todos / deste em diante). */
  async function applyEditWithScope(scope: 'only' | 'all' | 'from') {
    const ev = events.find(e => e.id === form.id);
    if (!ev) return;
    const siblings = getSiblingEvents(ev);
    const currentStart = new Date(ev.start_time).getTime();
    const sortedSiblings = [...siblings].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
    let targets: EventItem[];
    if (scope === 'only') targets = [ev];
    else if (scope === 'all') targets = sortedSiblings;
    else targets = sortedSiblings.filter(s => new Date(s.start_time).getTime() >= currentStart);
    const courseId = form.courseId || turmas.find((t) => t.id === form.turmaId)?.course_id;
    for (const target of targets) {
      const useFormDateTime = target.id === form.id;
      let start_time: string;
      let end_time: string;
      if (useFormDateTime) {
        const d = parseLocalDate(form.startDate);
        const [sh, sm] = form.startTime.split(':').map(Number);
        const [eh, em] = form.endTime.split(':').map(Number);
        start_time = new Date(d.getFullYear(), d.getMonth(), d.getDate(), sh, sm, 0).toISOString();
        end_time = new Date(d.getFullYear(), d.getMonth(), d.getDate(), eh, em, 0).toISOString();
      } else {
        start_time = target.start_time;
        end_time = target.end_time;
      }
      await upsertEvent({
        id: target.id,
        title: form.title.trim(),
        start_time,
        end_time,
        teacher_id: form.teacherId,
        course_id: courseId,
        disciplina_id: form.disciplinaId,
        turma_id: form.turmaId,
        room_id: form.roomId || undefined,
        modality: form.type as 'online' | 'presencial' | 'hibrido',
        online_link: form.meetLink || undefined,
        recording_link: form.recordingLink || undefined,
        status: form.status,
        ...(target.recurrence_series_id && { recurrence_series_id: target.recurrence_series_id })
      });
    }
    const scopeLabel = scope === 'only' ? 'apenas este' : scope === 'all' ? 'toda a série' : 'deste em diante';
    logGestaoAuditoria(
      'Edição',
      'Agenda',
      `Atualizou ${targets.length} evento(s) "${form.title.trim()}" (${scopeLabel})`
    );
  }

  function edit(ev: EventItem) {
    const startDt = new Date(ev.start_time);
    const endDt = new Date(ev.end_time);
    const localDateStr = `${startDt.getFullYear()}-${String(startDt.getMonth() + 1).padStart(2, '0')}-${String(startDt.getDate()).padStart(2, '0')}`;
    const turma = ev.turma_id ? turmas.find((t) => t.id === ev.turma_id) : undefined;
    setForm({
      id: ev.id,
      title: ev.title,
      startDate: localDateStr,
      startTime: `${String(startDt.getHours()).padStart(2, '0')}:${String(startDt.getMinutes()).padStart(2, '0')}`,
      endTime: `${String(endDt.getHours()).padStart(2, '0')}:${String(endDt.getMinutes()).padStart(2, '0')}`,
      type: (ev.modality as any) || 'presencial',
      teacherId: ev.teacher_id || '',
      courseId: turma?.course_id || '',
      disciplinaId: ev.disciplina_id || '',
      turmaId: ev.turma_id || '',
      roomId: ev.room_id,
      meetLink: ev.online_link,
      recordingLink: ev.recording_link,
      location: '',
      hasRecurrence: false,
      repetitions: 1,
      weekDays: [],
      recurrenceType: 'weekly',
      status: ev.status || 'agendado'
    });
    setEditing(true);
    setOpen(true);
  }

  /** Exclusão direta (sem confirm — a confirmação fica em openDeleteFlow ou no modal de recorrência). */
  async function remove(id: string) {
    const ev = events.find((e) => e.id === id);
    await deleteEvent(id);
    logGestaoAuditoria('Exclusão', 'Agenda', `Excluiu evento "${ev?.title ?? id}"`);
    await loadData();
    alert('Evento excluído com sucesso!');
  }

  /** Aplica a exclusão conforme o escopo: apenas este / todos / deste em diante. eventId: do formulário ou do calendário/lista. */
  async function applyDeleteWithScope(scope: 'only' | 'all' | 'from', eventId?: string) {
    const id = eventId ?? deleteScopeEventId ?? form.id;
    const ev = events.find(e => e.id === id);
    if (!ev) return;
    const siblings = getSiblingEvents(ev);
    const currentStart = new Date(ev.start_time).getTime();
    const sortedSiblings = [...siblings].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
    let toDelete: EventItem[];
    if (scope === 'only') toDelete = [ev];
    else if (scope === 'all') toDelete = sortedSiblings;
    else toDelete = sortedSiblings.filter(s => new Date(s.start_time).getTime() >= currentStart);
    for (const e of toDelete) {
      await deleteEvent(e.id);
    }
    await loadData();
    setOpen(false);
    resetForm();
    setShowDeleteScopeModal(false);
    setDeleteScopeEventId(null);
    logGestaoAuditoria(
      'Exclusão',
      'Agenda',
      `Excluiu ${toDelete.length} evento(s) "${ev.title}" (escopo: ${scope === 'only' ? 'apenas este' : scope === 'all' ? 'todos' : 'deste em diante'})`
    );
    alert(toDelete.length === 1 ? 'Evento excluído com sucesso!' : `${toDelete.length} evento(s) excluído(s) com sucesso!`);
  }

  /** Abre o fluxo de exclusão: pelo formulário (sem arg) ou pelo calendário/lista (passando eventId). */
  function openDeleteFlow(eventId?: string) {
    const id = eventId ?? form.id;
    if (!id) return;
    const ev = events.find(e => e.id === id);
    if (!ev) return;
    const siblings = getSiblingEvents(ev);
    if (siblings.length <= 1) {
      if (confirm('Deseja realmente excluir este evento? Esta ação não pode ser desfeita.')) {
        remove(id);
        if (!eventId) {
          setOpen(false);
          resetForm();
        }
      }
      return;
    }
    setDeleteScopeEventId(id);
    setShowDeleteScopeModal(true);
  }

  // --- Alunos e Frequência (modal a partir do calendário) ---
  const frequenciaLaunchDisplay = useMemo(
    () =>
      formatAttendanceLaunchMeta(eventForFrequencia?.id, attendance, teachers, {
        currentUserId: getCurrentUser()?.id ?? null,
        currentUserName: getCurrentUser()?.name ?? null,
      }),
    [eventForFrequencia?.id, attendance, teachers]
  );

  function getTurmaStudentNames(turmaId: string): string[] {
    if (!turmaId) return [];
    const enrollmentsInTurma = allEnrollments.filter((e) => e.turma_id === turmaId);
    const merged = mergeTurmaStudentLists(
      getStudentsForTurmaFromEnrollments(turmaId, enrollmentsInTurma, students),
      getStudentsForTurmaLegacy(turmaId, students, turmas)
    );
    return sortStudentNamesAlphabetically(merged.map((s) => s.name));
  }

  async function openFrequenciaModal(calEvent: { id: string }) {
    const ev = events.find(e => e.id === calEvent.id);
    if (!ev) return;
    setEventForFrequencia(ev);
    try {
      let turmaStudents: { id: string; name: string }[] = [];
      let enrollmentsForModal: Awaited<ReturnType<typeof getEnrollmentsByTurma>> = [];
      if (ev.turma_id) {
        const enrollments = await getEnrollmentsByTurma(ev.turma_id);
        enrollmentsForModal = enrollments;
        const eventDate = new Date(ev.start_time).toISOString().split('T')[0];
        const statusIdToName = buildEnrollmentStatusNameMap(enrollmentStatusesList);
        turmaStudents = buildTurmaStudentsForFrequency(
          ev.turma_id,
          ev.course_id,
          students,
          enrollments,
          turmas,
          {
            eventDate,
            eventDisciplinaId: ev.disciplina_id,
            statusIdToName,
            allowedStatusIds: launchAllowedStatusIds,
          }
        );
      }
      const existing = attendance.filter(a => a.event_id === ev.id);
      const rows: StudentAttendanceRow[] = sortTurmaStudentsByName(turmaStudents).map((student) => {
        const studentRow = students.find((s) => s.id === student.id);
        const rec = existing.find(
          (a) =>
            a.student_id === student.id ||
            a.user_id === student.id ||
            (studentRow?.user_id &&
              (a.student_id === studentRow.user_id || a.user_id === studentRow.user_id))
        );
        return {
          id: rec?.id,
          studentId: student.id,
          studentName: student.name,
          enrollmentFormatLabel: ev.turma_id
            ? resolveEnrollmentAttendanceDisplayLabel(
                student.id,
                enrollmentsForModal,
                ev.turma_id,
                ev.course_id,
                enrollmentAttendanceTypesConfig,
                studentRow
              )
            : undefined,
          status: (rec?.status as AttendanceStatus) || 'presente',
          justification: rec?.justification
        };
      });
      setStudentAttendances(rows);
    } catch (err) {
      console.error('Erro ao abrir frequência na agenda:', err);
      setEventForFrequencia(null);
      alert(
        'Não foi possível abrir a lista de alunos desta aula. Atualize a página (Ctrl+F5) e tente de novo.'
      );
    }
  }

  function updateFrequenciaStatus(studentId: string, status: AttendanceStatus) {
    if (eventForFrequencia && isLessonCancelled(eventForFrequencia)) return;
    setStudentAttendances(prev =>
      prev.map(sa => sa.studentId === studentId ? { ...sa, status } : sa)
    );
  }

  function updateFrequenciaJustification(studentId: string, justification: string) {
    if (eventForFrequencia && isLessonCancelled(eventForFrequencia)) return;
    setStudentAttendances(prev =>
      prev.map(sa => sa.studentId === studentId ? { ...sa, justification } : sa)
    );
  }

  function markAllFrequenciaPresent() {
    if (eventForFrequencia && isLessonCancelled(eventForFrequencia)) return;
    setStudentAttendances(prev => prev.map(sa => ({ ...sa, status: 'presente' as AttendanceStatus })));
  }

  function markAllFrequenciaAbsent() {
    if (eventForFrequencia && isLessonCancelled(eventForFrequencia)) return;
    setStudentAttendances(prev => prev.map(sa => ({ ...sa, status: 'ausente' as AttendanceStatus })));
  }

  async function saveFrequencia() {
    if (!eventForFrequencia) return;
    if (isLessonCancelled(eventForFrequencia)) {
      alert('Esta aula está cancelada. Não é possível salvar frequência.');
      return;
    }
    setSavingFrequencia(true);
    try {
      const eventDate = new Date(eventForFrequencia.start_time).toISOString().split('T')[0];
      const actor = getCurrentUser();
      const registeredAt = new Date().toISOString();
      const records: Partial<AttendanceItem>[] = studentAttendances.map(sa => ({
        id: sa.id,
        event_id: eventForFrequencia.id,
        student_id: sa.studentId,
        turma_id: eventForFrequencia.turma_id,
        disciplina_id: eventForFrequencia.disciplina_id,
        course_id: eventForFrequencia.course_id,
        date: eventDate,
        status: sa.status,
        justification: sa.justification,
        registered_by: actor?.id || undefined,
        registered_at: registeredAt,
      }));
      const ok = await upsertAttendanceBatch(records);
      if (ok) {
        await loadData();
        const updated = await getAttendance();
        setAttendance(updated);
        setEventForFrequencia(null);
        logGestaoAuditoria(
          'Edição',
          'Agenda',
          `Salvou frequência da aula "${eventForFrequencia.title}" em ${eventDate} (${records.length} aluno(s))`
        );
        alert('Frequência salva com sucesso!');
      } else {
        alert('Erro ao salvar frequência.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar frequência.');
    } finally {
      setSavingFrequencia(false);
    }
  }

  /** Retorna eventos da mesma série: por recurrence_series_id (novos) ou por título/professor/turma/horário (retrocompat). */
  function getSiblingEvents(ev: EventItem): EventItem[] {
    if (ev.recurrence_series_id) {
      return events.filter(e => e.status !== 'cancelado' && e.recurrence_series_id === ev.recurrence_series_id);
    }
    const startDt = new Date(ev.start_time);
    const endDt = new Date(ev.end_time);
    const startKey = `${startDt.getHours()}:${startDt.getMinutes()}`;
    const endKey = `${endDt.getHours()}:${endDt.getMinutes()}`;
    return events.filter(e => {
      if (e.status === 'cancelado') return false;
      if (e.title !== ev.title || e.teacher_id !== ev.teacher_id || e.turma_id !== ev.turma_id) return false;
      const s = new Date(e.start_time);
      const en = new Date(e.end_time);
      return `${s.getHours()}:${s.getMinutes()}` === startKey && `${en.getHours()}:${en.getMinutes()}` === endKey;
    });
  }

  async function handleEventDrop(eventId: string, targetDay: Date) {
    const ev = events.find(e => e.id === eventId);
    if (!ev || ev.status === 'cancelado') return;
    const startDt = new Date(ev.start_time);
    const endDt = new Date(ev.end_time);
    const targetDateStr = targetDay.toDateString();
    if (startDt.toDateString() === targetDateStr) return;

    const newStart = new Date(targetDay);
    newStart.setHours(startDt.getHours(), startDt.getMinutes(), 0, 0);
    const newEnd = new Date(targetDay);
    newEnd.setHours(endDt.getHours(), endDt.getMinutes(), 0, 0);

    const siblings = getSiblingEvents(ev);
    if (siblings.length <= 1) {
      await upsertEvent({
        id: ev.id,
        start_time: newStart.toISOString(),
        end_time: newEnd.toISOString(),
        title: ev.title,
        teacher_id: ev.teacher_id,
        turma_id: ev.turma_id,
        disciplina_id: ev.disciplina_id,
        course_id: ev.course_id,
        room_id: ev.room_id,
        modality: ev.modality,
        online_link: ev.online_link,
        recording_link: ev.recording_link,
        status: ev.status ?? 'agendado'
      });
      await loadData();
      logGestaoAuditoria(
        'Edição',
        'Agenda',
        `Moveu aula "${ev.title}" para ${newStart.toLocaleDateString('pt-BR')}`
      );
      alert('Evento movido para ' + newStart.toLocaleDateString('pt-BR') + '.');
      return;
    }
    setDropEventId(eventId);
    setDropTargetDay(targetDay);
    setDropSiblings(siblings);
    setShowDropModal(true);
  }

  function addDaysToDate(iso: string, days: number): string {
    const d = new Date(iso);
    d.setDate(d.getDate() + days);
    return d.toISOString();
  }

  async function handleDropOnlyThis() {
    if (!dropEventId || !dropTargetDay) return;
    const ev = events.find(e => e.id === dropEventId);
    if (!ev) return;
    setDropSaving(true);
    const startDt = new Date(ev.start_time);
    const endDt = new Date(ev.end_time);
    const newStart = new Date(dropTargetDay);
    newStart.setHours(startDt.getHours(), startDt.getMinutes(), 0, 0);
    const newEnd = new Date(dropTargetDay);
    newEnd.setHours(endDt.getHours(), endDt.getMinutes(), 0, 0);
    await upsertEvent({
      id: ev.id,
      start_time: newStart.toISOString(),
      end_time: newEnd.toISOString(),
      title: ev.title,
      teacher_id: ev.teacher_id,
      turma_id: ev.turma_id,
      disciplina_id: ev.disciplina_id,
      course_id: ev.course_id,
      room_id: ev.room_id,
      modality: ev.modality,
      online_link: ev.online_link,
      recording_link: ev.recording_link,
      status: ev.status ?? 'agendado'
    });
    await loadData();
    setShowDropModal(false);
    setDropEventId(null);
    setDropTargetDay(null);
    setDropSiblings([]);
    setDropSaving(false);
    logGestaoAuditoria('Edição', 'Agenda', `Moveu um evento da recorrência "${ev.title}" para ${newStart.toLocaleDateString('pt-BR')}`);
    alert('Evento movido para ' + newStart.toLocaleDateString('pt-BR') + '.');
  }

  async function handleDropRecurrence() {
    if (!dropEventId || !dropTargetDay) return;
    const ev = events.find(e => e.id === dropEventId);
    if (!ev) return;
    setDropSaving(true);
    const startDt = new Date(ev.start_time);
    const offsetDays = Math.round((dropTargetDay.getTime() - startDt.getTime()) / (24 * 60 * 60 * 1000));
    for (const s of dropSiblings) {
      const newStart = addDaysToDate(s.start_time, offsetDays);
      const newEnd = addDaysToDate(s.end_time, offsetDays);
      await upsertEvent({
        id: s.id,
        start_time: newStart,
        end_time: newEnd,
        title: s.title,
        teacher_id: s.teacher_id,
        turma_id: s.turma_id,
        disciplina_id: s.disciplina_id,
        course_id: s.course_id,
        room_id: s.room_id,
        modality: s.modality,
        online_link: s.online_link,
        recording_link: s.recording_link,
        status: s.status ?? 'agendado'
      });
    }
    await loadData();
    setShowDropModal(false);
    setDropEventId(null);
    setDropTargetDay(null);
    setDropSiblings([]);
    setDropSaving(false);
    logGestaoAuditoria(
      'Edição',
      'Agenda',
      `Moveu ${dropSiblings.length} evento(s) da recorrência "${ev?.title ?? ''}"`
    );
    alert(dropSiblings.length + ' evento(s) da recorrência movidos.');
  }

  const availableRooms = rooms.filter(room => room.status === 'ativo');
  // Turmas: primeiro por curso (se selecionado), depois as que têm a disciplina (usa disciplina_ids)
  const turmasByCourse = form.courseId
    ? turmas.filter((t) => t.course_id === form.courseId)
    : turmas;
  const filteredTurmas = form.disciplinaId
    ? turmasByCourse.filter((turma) => {
        const ids = turma.disciplina_ids ?? (turma.disciplina_id ? [turma.disciplina_id] : []);
        return ids.includes(form.disciplinaId);
      })
    : form.teacherId
      ? turmasByCourse.filter((turma) => {
          const ids = turma.disciplina_ids ?? (turma.disciplina_id ? [turma.disciplina_id] : []);
          const spec = teachers.find((t) => t.id === form.teacherId)?.specialties ?? [];
          return spec.some((discId) => ids.includes(discId));
        })
      : turmasByCourse;

  // Professores no modal: se curso selecionado, só os que têm alguma disciplina daquele curso (specialties)
  const teachersForModal = form.courseId
    ? teachers.filter((t) => t.status === 'ativo' && (t.specialties || []).some((discId) => disciplinas.find((d) => d.id === discId)?.course_id === form.courseId))
    : teachers.filter((t) => t.status === 'ativo');

  // Disciplinas no modal: por curso → por professor (specialties) → por turma (disciplinas disponíveis na turma)
  let disciplinasForModal = form.courseId
    ? disciplinas.filter((d) => d.course_id === form.courseId)
    : disciplinas;
  if (form.teacherId) {
    const teacher = teachers.find((t) => t.id === form.teacherId);
    const spec = teacher?.specialties ?? [];
    if (spec.length) disciplinasForModal = disciplinasForModal.filter((d) => spec.includes(d.id));
  }
  if (form.turmaId) {
    const turma = turmas.find((t) => t.id === form.turmaId);
    const ids = turma?.disciplina_ids ?? (turma?.disciplina_id ? [turma.disciplina_id] : []);
    if (ids.length) disciplinasForModal = disciplinasForModal.filter((d) => ids.includes(d.id));
  }

  const activeEvents = events.filter((e) => e.status !== 'cancelado');

  const calendarEvents = useMemo(
    () =>
      activeEvents
        .map((ev) => mapEventToCalendar(ev))
        .filter((ev): ev is NonNullable<ReturnType<typeof mapEventToCalendar>> => ev != null),
    [activeEvents, turmas, courses, teachers, disciplinas]
  );

  const hasReportFilters = Boolean(
    filterReportStart ||
      filterReportEnd ||
      filterReportCourse ||
      filterReportTurma ||
      filterReportDisciplina ||
      filterReportProfessor
  );

  const agendaStats = useMemo(() => {
    const now = new Date();
    const thisYear = now.getFullYear();
    const thisMonth = now.getMonth() + 1;
    const inPeriod = (e: EventItem, startStr: string, endStr: string) => {
      const ms = new Date(e.start_time).getTime();
      const start = new Date(startStr + 'T00:00:00').getTime();
      const end = new Date(endStr + 'T23:59:59').getTime();
      return ms >= start && ms <= end;
    };
    const weekStart = startOfWeek(now);
    const weekEnd = addDays(weekStart, 6);
    const weekStartStr = toLocalDateString(weekStart);
    const weekEndStr = toLocalDateString(weekEnd);
    const thisWeekCount = activeEvents.filter((e) => inPeriod(e, weekStartStr, weekEndStr)).length;
    const thisMonthStart = `${thisYear}-${String(thisMonth).padStart(2, '0')}-01`;
    const thisMonthEnd = new Date(thisYear, thisMonth, 0).toISOString().slice(0, 10);
    const thisMonthCount = activeEvents.filter((e) => inPeriod(e, thisMonthStart, thisMonthEnd)).length;
    const yearCount = activeEvents.filter((e) => inPeriod(e, `${thisYear}-01-01`, `${thisYear}-12-31`)).length;
    return { thisWeekCount, thisMonthCount, yearCount };
  }, [activeEvents]);

  const customMonthCount = useMemo(() => {
    if (!customAgendaMonth) return 0;
    const [y, m] = customAgendaMonth.split('-').map(Number);
    const start = `${y}-${String(m).padStart(2, '0')}-01`;
    const end = new Date(y, m, 0).toISOString().slice(0, 10);
    return activeEvents.filter((e) => {
      const ms = new Date(e.start_time).getTime();
      return ms >= new Date(start + 'T00:00:00').getTime() && ms <= new Date(end + 'T23:59:59').getTime();
    }).length;
  }, [activeEvents, customAgendaMonth]);

  const applyAgendaCardFilter = (type: 'this_week' | 'this_month' | 'year') => {
    const now = new Date();
    const thisYear = now.getFullYear();
    const thisMonth = now.getMonth() + 1;
    if (type === 'this_week') {
      const ws = startOfWeek(now);
      const we = addDays(ws, 6);
      setWeekStart(ws);
      setFilterReportStart(toLocalDateString(ws));
      setFilterReportEnd(toLocalDateString(we));
      setAgendaCardFilter('this_week');
      setCustomAgendaMonth('');
    } else if (type === 'this_month') {
      setFilterReportStart(`${thisYear}-${String(thisMonth).padStart(2, '0')}-01`);
      setFilterReportEnd(new Date(thisYear, thisMonth, 0).toISOString().slice(0, 10));
      setAgendaCardFilter('this_month');
      setCustomAgendaMonth('');
    } else if (type === 'year') {
      setFilterReportStart(`${thisYear}-01-01`);
      setFilterReportEnd(`${thisYear}-12-31`);
      setAgendaCardFilter('year');
      setCustomAgendaMonth('');
    }
  };

  const handleCustomAgendaMonthChange = (yyyyMm: string) => {
    setCustomAgendaMonth(yyyyMm);
    if (yyyyMm) {
      const [y, m] = yyyyMm.split('-').map(Number);
      setWeekStart(startOfWeek(new Date(y, m - 1, 1)));
      setFilterReportStart(`${y}-${String(m).padStart(2, '0')}-01`);
      setFilterReportEnd(new Date(y, m, 0).toISOString().slice(0, 10));
      setAgendaCardFilter('custom');
    } else {
      setAgendaCardFilter(null);
    }
  };

  const agendaMonthOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [];
    const y = new Date().getFullYear();
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    for (let year = y - 1; year <= y + 1; year++) {
      for (let m = 1; m <= 12; m++) {
        opts.push({ value: `${year}-${String(m).padStart(2, '0')}`, label: `${monthNames[m - 1]}/${year}` });
      }
    }
    return opts;
  }, []);

  /** Turmas do curso selecionado (ou todas se nenhum curso) — exportação / visão da agenda */
  const reportTurmasOptions = useMemo(() => {
    const list = turmas.filter((t) => t.status === 'ativa' || t.status === 'concluida');
    if (!filterReportCourse) return list;
    return list.filter((t) => t.course_id === filterReportCourse);
  }, [turmas, filterReportCourse]);

  /** Disciplinas: da turma (disciplina_ids) ou, sem turma, do curso */
  const reportDisciplinasOptions = useMemo(() => {
    if (filterReportTurma) {
      const t = turmas.find((x) => x.id === filterReportTurma);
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
              (d) =>
                !filterReportCourse || !d.course_id || d.course_id === filterReportCourse
            );
      if (filterReportCourse) {
        list = list.filter((d) => !d.course_id || d.course_id === filterReportCourse);
      }
      return list;
    }
    if (filterReportCourse) {
      return disciplinas.filter((d) => !d.course_id || d.course_id === filterReportCourse);
    }
    return disciplinas;
  }, [disciplinas, turmas, filterReportTurma, filterReportCourse]);

  /** Professores que já ministram a disciplina filtrada (agenda); senão todos ativos */
  const reportProfessorsOptions = useMemo(() => {
    const base = teachers.filter((t) => t.status === 'ativo');
    if (!filterReportDisciplina) return base;
    const ids = new Set<string>();
    for (const ev of events) {
      if (ev.status === 'cancelado') continue;
      if (ev.disciplina_id !== filterReportDisciplina) continue;
      if (filterReportTurma && ev.turma_id !== filterReportTurma) continue;
      if (filterReportCourse) {
        const tm = turmas.find((x) => x.id === ev.turma_id);
        const courseOk =
          tm?.course_id === filterReportCourse || ev.course_id === filterReportCourse;
        if (!courseOk) continue;
      }
      if (ev.teacher_id) ids.add(ev.teacher_id);
    }
    if (ids.size === 0) return base;
    return base.filter((t) => ids.has(t.id));
  }, [teachers, events, filterReportDisciplina, filterReportTurma, filterReportCourse, turmas]);

  // Relatório: eventos filtrados (cascata: curso → turma → disciplina → professor)
  const eventsForReport = events.filter((e) => {
    if (filterReportStart) {
      const startMs = new Date(e.start_time).getTime();
      const filterStartMs = new Date(filterReportStart + 'T00:00:00').getTime();
      if (startMs < filterStartMs) return false;
    }
    if (filterReportEnd) {
      const startMs = new Date(e.start_time).getTime();
      const filterEndMs = new Date(filterReportEnd + 'T23:59:59.999').getTime();
      if (startMs > filterEndMs) return false;
    }
    if (filterReportCourse) {
      const turma = turmas.find((t) => t.id === e.turma_id);
      const courseOk =
        turma?.course_id === filterReportCourse || e.course_id === filterReportCourse;
      if (!courseOk) return false;
    }
    if (filterReportTurma && e.turma_id !== filterReportTurma) return false;
    if (filterReportDisciplina && e.disciplina_id !== filterReportDisciplina) return false;
    if (filterReportProfessor && e.teacher_id !== filterReportProfessor) return false;
    return true;
  });

  const STATUS_AGENDA: Record<string, string> = agendaStatusOptions.reduce((acc, item) => {
    acc[item.value] = item.label;
    return acc;
  }, {} as Record<string, string>);
  const STATUS_AGENDA_COLORS: Record<string, string> = agendaStatusOptions.reduce((acc, item) => {
    acc[item.value] = item.color;
    return acc;
  }, {} as Record<string, string>);

  const exportAgendaReportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Título', 'Início', 'Fim', 'Disciplina', 'Turma', 'Professor', 'Tipo', 'Status'];
    const rows = eventsForReport.map((e) => {
      const titulo = e.title;
      const inicio = e.start_time ? new Date(e.start_time).toLocaleString('pt-BR') : '-';
      const fim = e.end_time ? new Date(e.end_time).toLocaleString('pt-BR') : '-';
      const disciplina = e.disciplina_id ? (disciplinas.find((d) => d.id === e.disciplina_id)?.name ?? '-') : '-';
      const turma = e.turma_id ? (turmas.find((t) => t.id === e.turma_id)?.name ?? '-') : '-';
      const professor = e.teacher_id ? (teachers.find((t) => t.id === e.teacher_id)?.name ?? '-') : '-';
      const tipo = e.modality === 'online' ? 'Online' : e.modality === 'hibrido' ? 'Híbrido' : 'Presencial';
      const status = STATUS_AGENDA[e.status] ?? e.status ?? '-';
      return [titulo, inicio, fim, disciplina, turma, professor, tipo, status];
    });
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `relatorio_agenda_${new Date().toISOString().slice(0, 10)}.csv`;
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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Agenda Escolar</h1>
          <p className="text-gray-600">
            Gerencie aulas e eventos da instituição
            {events.length > 0 && (
              <span className="text-gray-500">
                {' '}
                · {activeEvents.length} evento(s) ativo(s) carregado(s)
                {events.length !== activeEvents.length
                  ? ` (${events.length - activeEvents.length} cancelado(s) oculto(s) no calendário)`
                  : ''}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setOpen(true); }}
          className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-2 rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          + Novo Evento
        </button>
      </div>

      {/* Cards interativos - total de aulas */}
      {activeEvents.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => applyAgendaCardFilter('this_week')}
            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${agendaCardFilter === 'this_week' ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
          >
            <div className="text-2xl font-bold text-orange-600">{agendaStats.thisWeekCount}</div>
            <div className="text-xs text-gray-500">Aulas esta semana</div>
          </button>
          <button
            type="button"
            onClick={() => applyAgendaCardFilter('this_month')}
            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${agendaCardFilter === 'this_month' ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
          >
            <div className="text-2xl font-bold text-orange-600">{agendaStats.thisMonthCount}</div>
            <div className="text-xs text-gray-500">Aulas este mês</div>
          </button>
          <button
            type="button"
            onClick={() => applyAgendaCardFilter('year')}
            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${agendaCardFilter === 'year' ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
          >
            <div className="text-2xl font-bold text-orange-600">{agendaStats.yearCount}</div>
            <div className="text-xs text-gray-500">Aulas este ano</div>
          </button>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <label className="block text-xs text-gray-500 mb-1">Escolher mês</label>
            <select
              value={customAgendaMonth}
              onChange={(e) => handleCustomAgendaMonthChange(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
            >
              <option value="">Selecionar...</option>
              {agendaMonthOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {customAgendaMonth && (
              <div className="text-lg font-bold text-orange-600 mt-1">{customMonthCount}</div>
            )}
          </div>
        </div>
      )}

      {/* Exportar relatório da Agenda (filtros em cascata: curso → turma → disciplina → professor) */}
      <div className="bg-white rounded-xl shadow border border-gray-200 p-4">
        <h2 className="text-base font-semibold text-gray-900 mb-3">Exportar relatório da Agenda</h2>
        <p className="text-sm text-gray-500 mb-3">
          Filtros opcionais em cascata para o <strong>CSV</strong>: curso → turma → disciplina → professor.
          O <strong>calendário abaixo mostra todos os eventos ativos</strong>; use os cards &quot;esta semana / este mês&quot; só para pré-preencher datas do export.
        </p>
        {hasReportFilters && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-3">
            Filtros de exportação ativos ({eventsForReport.length} evento(s) no relatório). O calendário não é filtrado por eles.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-gray-600">Início:</label>
            <input
              type="date"
              value={filterReportStart}
              onChange={(e) => setFilterReportStart(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-gray-600">Término:</label>
            <input
              type="date"
              value={filterReportEnd}
              onChange={(e) => setFilterReportEnd(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>
          <select
            value={filterReportCourse}
            onChange={(e) => {
              setFilterReportCourse(e.target.value);
              setFilterReportTurma('');
              setFilterReportDisciplina('');
              setFilterReportProfessor('');
            }}
            className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            title="Curso"
          >
            <option value="">Curso: Todos</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={filterReportTurma}
            onChange={(e) => {
              setFilterReportTurma(e.target.value);
              setFilterReportDisciplina('');
              setFilterReportProfessor('');
            }}
            className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            title="Turma"
          >
            <option value="">Turma: Todas</option>
            {reportTurmasOptions.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <select
            value={filterReportDisciplina}
            onChange={(e) => {
              setFilterReportDisciplina(e.target.value);
              setFilterReportProfessor('');
            }}
            className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            title="Disciplina"
          >
            <option value="">Disciplina: Todas</option>
            {reportDisciplinasOptions.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            value={filterReportProfessor}
            onChange={(e) => setFilterReportProfessor(e.target.value)}
            className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            title="Professor"
          >
            <option value="">Professor: Todos</option>
            {reportProfessorsOptions.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={clearReportFilters}
            disabled={!hasReportFilters}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium disabled:opacity-40"
          >
            Limpar filtros de exportação
          </button>
          <button
            type="button"
            onClick={exportAgendaReportCSV}
            className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
          >
            📥 Exportar relatório (CSV)
          </button>
        </div>
      </div>

      <WeekCalendar 
        events={calendarEvents as any}
        weekStart={weekStart}
        startHour={agendaStartHour}
        endHour={agendaEndHour}
        onPrev={() => setWeekStart(prev => prev ? addDays(prev, -7) : startOfWeek(addDays(new Date(), -7)))}
        onNext={() => setWeekStart(prev => prev ? addDays(prev, 7) : startOfWeek(addDays(new Date(), 7)))}
        onJumpToDate={(date) => setWeekStart(startOfWeek(date))}
        onAdd={(day: Date) => {
          const localDate = toLocalDateString(day);
          flushSync(() => {
            setForm(f => ({
              ...f,
              startDate: localDate,
              endDate: localDate,
              status: 'pendente'
            }));
          });
          setOpen(true);
        }}
        onEdit={(ev: any) => edit(events.find(e => e.id === ev.id)!)}
        onDelete={(id: string) => openDeleteFlow(id)}
        onFrequencia={(ev) => void openFrequenciaModal(ev)}
        getEventStudentNames={(ev) =>
          getTurmaStudentNames(
            (ev as { turmaId?: string; turma_id?: string }).turmaId ??
              (ev as { turma_id?: string }).turma_id ??
              ''
          )
        }
        onEventDrop={handleEventDrop}
        statusLabels={STATUS_AGENDA}
        statusColors={STATUS_AGENDA_COLORS}
      />

      <Modal open={open} onClose={() => { setOpen(false); resetForm(); }} title={editing ? 'Editar Evento' : 'Novo Evento'}>
        <div>
          
          {/* Conflitos Warning */}
          {conflicts.hasConflicts && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center text-red-800 font-medium mb-2">
                <span className="mr-2">⚠️</span>
                Conflitos Detectados
              </div>
              {conflicts.teacherConflicts.length > 0 && (
                <div className="text-sm text-red-600 mb-2">
                  <strong>Professor ocupado:</strong>
                  {conflicts.teacherConflicts.map(conf => (
                    <div key={conf.id} className="ml-4">
                      • {conf.title} ({new Date(conf.start_time).toLocaleString('pt-BR')} – {new Date(conf.end_time).toLocaleString('pt-BR')})
                    </div>
                  ))}
                </div>
              )}
              {conflicts.roomConflicts.length > 0 && (
                <div className="text-sm text-red-600">
                  <strong>Sala ocupada:</strong>
                  {conflicts.roomConflicts.map(conf => (
                    <div key={conf.id} className="ml-4">
                      • {conf.title} ({new Date(conf.start_time).toLocaleString('pt-BR')} – {new Date(conf.end_time).toLocaleString('pt-BR')})
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                placeholder="Ex: Aula de Matemática, Prova de História"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Curso *</label>
              <select
                value={form.courseId}
                onChange={(e) => setForm((f) => ({
                  ...f,
                  courseId: e.target.value,
                  teacherId: '',
                  disciplinaId: '',
                  turmaId: ''
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                required
              >
                <option value="">Selecione um curso</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-0.5">Filtra disciplinas, professores e turmas pelo curso.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Professor *</label>
              <select
                value={form.teacherId}
                disabled={!form.courseId}
                onChange={(e) => {
                  const teacherId = e.target.value;
                  const teacher = teachers.find((t) => t.id === teacherId);
                  setForm((f) => ({
                    ...f,
                    teacherId,
                    disciplinaId: '',
                    turmaId: '',
                    meetLink: (f.type === 'online' || f.type === 'hibrido') && teacher?.meet_link
                      ? teacher.meet_link
                      : f.meetLink
                  }));
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              >
                <option value="">Selecione um professor</option>
                {teachersForModal.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                ))}
              </select>
              {form.courseId ? (
                <p className="text-xs text-gray-500 mt-0.5">Apenas professores com disciplinas deste curso.</p>
              ) : (
                <p className="text-xs text-gray-500 mt-0.5">Selecione um curso acima para habilitar.</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina *</label>
              <select
                value={form.disciplinaId}
                disabled={!form.courseId}
                onChange={(e) => setForm((f) => ({ ...f, disciplinaId: e.target.value, turmaId: '' }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              >
                <option value="">Selecione uma disciplina</option>
                {disciplinasForModal.map((disciplina) => (
                  <option key={disciplina.id} value={disciplina.id}>{disciplina.name}</option>
                ))}
              </select>
              {form.courseId && disciplinasForModal.length === 0 && (
                <p className="text-xs text-amber-600 mt-0.5">Nenhuma disciplina vinculada a este curso. Cadastre em Cursos/Disciplinas.</p>
              )}
              {!form.courseId && (
                <p className="text-xs text-gray-500 mt-0.5">Selecione um curso para habilitar.</p>
              )}
              {form.teacherId && !form.courseId && disciplinasForModal.length === 0 && (
                <p className="text-xs text-amber-600 mt-0.5">Nenhuma disciplina vinculada a este professor. Vincule em Gestão → Professores.</p>
              )}
              {form.teacherId && form.turmaId && (
                <p className="text-xs text-gray-500 mt-0.5">Apenas disciplinas do professor que estão nesta turma.</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Turma *</label>
              <select
                value={form.turmaId}
                onChange={(e) => {
                  const newTurmaId = e.target.value;
                  const newTurma = turmas.find((t) => t.id === newTurmaId);
                  const ids = newTurma?.disciplina_ids ?? (newTurma?.disciplina_id ? [newTurma.disciplina_id] : []);
                  const keepDisciplina = !form.disciplinaId || ids.includes(form.disciplinaId);
                  setForm((f) => ({ ...f, turmaId: newTurmaId, disciplinaId: keepDisciplina ? f.disciplinaId : '' }));
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                disabled={!form.disciplinaId && !form.teacherId}
              >
                <option value="">Selecione uma turma</option>
                {filteredTurmas.map((turma) => (
                  <option key={turma.id} value={turma.id}>{turma.name}</option>
                ))}
              </select>
              {!form.disciplinaId && !form.teacherId && (
                <p className="text-xs text-gray-500 mt-0.5">Selecione um professor ou uma disciplina para escolher a turma.</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
              <select
                value={form.type}
                onChange={(e) => {
                  const type = e.target.value;
                  const teacher = form.teacherId ? teachers.find(t => t.id === form.teacherId) : undefined;
                  setForm(f => ({
                    ...f,
                    type,
                    meetLink: (type === 'online' || type === 'hibrido') && teacher?.meet_link
                      ? teacher.meet_link
                      : f.meetLink
                  }));
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              >
                {eventTypes.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status da aula</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              >
                {agendaStatusOptions.map((statusOpt) => (
                  <option key={statusOpt.value} value={statusOpt.value}>{statusOpt.label}</option>
                ))}
              </select>
              {(() => {
                const selected = agendaStatusOptions.find((s) => s.value === form.status);
                if (!selected) return null;
                return (
                  <span
                    className="inline-flex mt-2 items-center rounded-full px-2 py-0.5 text-xs font-medium"
                    style={{ backgroundColor: `${selected.color}22`, color: selected.color }}
                  >
                    {selected.label}
                  </span>
                );
              })()}
              <p className="text-xs text-gray-500 mt-1">Defina manualmente quando a aula foi dada ou cancelada. O status não muda automaticamente pela data.</p>
            </div>

            {eventTypes.some(t => t.value === form.type && (t.hasRoom !== false)) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sala</label>
                <select
                  value={form.roomId || ''}
                  onChange={(e) => setForm(f => ({ ...f, roomId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                >
                  <option value="">Selecione uma sala</option>
                  {availableRooms.map(room => (
                    <option key={room.id} value={room.id}>
                      {room.name} ({room.capacity} pessoas)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data de Início * (dia/mês/ano)</label>
              <DatePickerPtBr
                value={form.startDate || ''}
                onChange={(iso) => setForm(f => ({ ...f, startDate: iso }))}
                placeholder="dd/mm/aaaa"
                className="w-full"
              />
              {form.startDate && (() => {
                const [y, m, d] = form.startDate.split('-').map(Number);
                const dataObj = new Date(y, (m ?? 1) - 1, d ?? 1);
                return (
                  <p className="text-xs text-gray-600 mt-1" aria-hidden="true">
                    Data do evento: <strong>{dataObj.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
                  </p>
                );
              })()}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hora Início *</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm(f => ({ ...f, startTime: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hora Fim *</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm(f => ({ ...f, endTime: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />
            </div>

            {/* Seção de Recorrência */}
            <div className="md:col-span-2 border-t pt-4">
              <div className="flex items-center mb-4">
                <input
                  type="checkbox"
                  id="hasRecurrence"
                  checked={form.hasRecurrence}
                  onChange={(e) => setForm(f => ({ ...f, hasRecurrence: e.target.checked }))}
                  className="w-4 h-4 text-orange-600 bg-gray-100 border-gray-300 rounded focus:ring-orange-500"
                />
                <label htmlFor="hasRecurrence" className="ml-2 text-sm font-medium text-gray-700">
                  Aula recorrente (múltiplas aulas)
                </label>
              </div>

              {form.hasRecurrence && (
                <div className="space-y-4 bg-orange-50 p-4 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Número de aulas (total) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="52"
                        value={form.repetitions}
                        onChange={(e) => setForm(f => ({ ...f, repetitions: parseInt(e.target.value) || 1 }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tipo de Recorrência
                      </label>
                      <select
                        value={form.recurrenceType}
                        onChange={(e) => setForm(f => ({ 
                          ...f, 
                          recurrenceType: e.target.value as 'weekly' | 'weekend',
                          weekDays: e.target.value === 'weekend' ? [6, 0] : []
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      >
                        <option value="weekly">Semanal</option>
                        <option value="weekend">Final de Semana</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Dias da Semana *
                    </label>
                    <div className="grid grid-cols-7 gap-2">
                      {[
                        { label: 'Dom', value: 0 },
                        { label: 'Seg', value: 1 },
                        { label: 'Ter', value: 2 },
                        { label: 'Qua', value: 3 },
                        { label: 'Qui', value: 4 },
                        { label: 'Sex', value: 5 },
                        { label: 'Sáb', value: 6 }
                      ].map(day => (
                        <label key={day.value} className="flex flex-col items-center">
                          <input
                            type="checkbox"
                            checked={form.weekDays.includes(day.value)}
                            disabled={form.recurrenceType === 'weekend' && ![0, 6].includes(day.value)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setForm(f => ({ ...f, weekDays: [...f.weekDays, day.value].sort() }));
                              } else {
                                setForm(f => ({ ...f, weekDays: f.weekDays.filter(d => d !== day.value) }));
                              }
                            }}
                            className="w-4 h-4 text-orange-600 bg-gray-100 border-gray-300 rounded focus:ring-orange-500"
                          />
                          <span className="text-xs mt-1 text-gray-600">{day.label}</span>
                        </label>
                      ))}
                    </div>
                    
                    {form.recurrenceType === 'weekend' && (
                      <p className="text-xs text-gray-500 mt-2">
                        💡 Sábado e domingo: cada aula conta separadamente. O total acima é quantas aulas serão criadas (ex.: 8 = oito encontros).
                      </p>
                    )}
                    
                    {form.recurrenceType === 'weekly' && form.weekDays.length > 0 && (
                      <p className="text-xs text-gray-500 mt-2">
                        💡 Total de <strong>{form.repetitions}</strong> aula(s), distribuídas nos dias marcados (até {form.weekDays.length} por semana).
                      </p>
                    )}
                  </div>

                  {/* Data da última recorrência (somente leitura) */}
                  {(() => {
                    const lastRec = getLastRecurrenceDate();
                    return lastRec ? (
                      <div className="pt-2 border-t border-orange-200 mt-2">
                        <span className="text-sm font-medium text-gray-700">Data da última recorrência: </span>
                        <span className="text-sm text-gray-800">
                          {lastRec.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </span>
                        <p className="text-xs text-gray-500 mt-0.5">Somente exibição; calculada pelo total de aulas e pelos dias da semana (feriados na criação podem empurrar a última data).</p>
                      </div>
                    ) : null;
                  })()}
                </div>
              )}
            </div>

            {eventTypes.some(t => t.value === form.type && t.hasLink) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Link da Reunião</label>
                <input
                  type="url"
                  value={form.meetLink || ''}
                  onChange={(e) => setForm(f => ({ ...f, meetLink: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  placeholder="https://meet.google.com/..."
                />
                <p className="text-xs text-gray-500 mt-1">Ao selecionar professor e tipo Online/Híbrido, o link do professor é preenchido automaticamente (se cadastrado em Gestão → Professores).</p>
              </div>
            )}

            {eventTypes.some(t => t.value === form.type && t.hasLink) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Link Gravação da Aula</label>
                <input
                  type="url"
                  value={form.recordingLink || ''}
                  onChange={(e) => setForm(f => ({ ...f, recordingLink: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  placeholder="https://..."
                />
                <p className="text-xs text-gray-500 mt-1">Link da gravação da aula (YouTube, Drive, etc.). Exibido no portal do aluno para acesso quando quiser.</p>
              </div>
            )}

            {eventTypes.some(t => t.value === form.type && (t.hasRoom !== false)) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Local</label>
                <input
                  type="text"
                  value={form.location || ''}
                  onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Ex: Bloco A - Sala 101"
                />
              </div>
            )}

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
              <textarea
                value={form.description || ''}
                onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                placeholder="Informações adicionais sobre o evento"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-6">
            {editing && form.id && (
              <button
                type="button"
                onClick={() => openDeleteFlow()}
                className="px-4 py-2 text-red-700 bg-red-100 rounded-lg hover:bg-red-200 transition-colors duration-200"
              >
                Excluir
              </button>
            )}
            <button
              type="button"
              onClick={() => { setOpen(false); resetForm(); }}
              className="flex-1 min-w-[100px] px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={submit}
              className={`flex-1 min-w-[100px] px-4 py-2 text-white rounded-lg transition-all duration-200 ${
                conflicts.hasConflicts 
                  ? 'bg-red-500 hover:bg-red-600' 
                  : 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700'
              }`}
            >
              {conflicts.hasConflicts ? 'Corrija o horário ou professor/sala' : editing ? 'Atualizar' : 'Criar'} Evento
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal: Alunos da turma e frequência */}
      {(() => {
        const isFrequenciaModalFrozen = !!eventForFrequencia && isLessonCancelled(eventForFrequencia);
        return (
      <Modal
        open={!!eventForFrequencia}
        onClose={() => setEventForFrequencia(null)}
        title={eventForFrequencia ? `Alunos e frequência — ${eventForFrequencia.title}` : 'Alunos e frequência'}
        footer={
          <div className="flex justify-between items-center w-full flex-wrap gap-2">
            <div className="flex gap-2">
              <button type="button" disabled={isFrequenciaModalFrozen} onClick={markAllFrequenciaPresent} className="px-3 py-1.5 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-green-100">
                ✓ Todos presentes
              </button>
              <button type="button" disabled={isFrequenciaModalFrozen} onClick={markAllFrequenciaAbsent} className="px-3 py-1.5 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-red-100">
                ✗ Todos ausentes
              </button>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEventForFrequencia(null)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                Fechar
              </button>
              <button type="button" onClick={saveFrequencia} disabled={savingFrequencia || isFrequenciaModalFrozen} className="px-6 py-2 btn-primary-dynamic rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
                {savingFrequencia ? 'Salvando...' : 'Salvar frequência'}
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {isFrequenciaModalFrozen && (
            <div className="rounded-lg border border-gray-400 bg-gray-100 px-3 py-2 text-sm text-gray-800">
              <strong>Aula cancelada.</strong> Não é possível lançar nem alterar frequência.
            </div>
          )}
          {eventForFrequencia && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-gray-500">Data:</span> {new Date(eventForFrequencia.start_time).toLocaleDateString('pt-BR')}</div>
                <div><span className="text-gray-500">Horário:</span> {new Date(eventForFrequencia.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
                <div><span className="text-gray-500">Turma:</span> {eventForFrequencia.turma_id ? turmas.find(t => t.id === eventForFrequencia.turma_id)?.name ?? '—' : '—'}</div>
                <div><span className="text-gray-500">Disciplina:</span> {eventForFrequencia.disciplina_id ? disciplinas.find(d => d.id === eventForFrequencia.disciplina_id)?.name ?? '—' : '—'}</div>
              </div>
              {frequenciaLaunchDisplay ? (
                <div className="mt-3 pt-3 border-t border-orange-200/80 text-xs text-gray-600 space-y-1">
                  <div>
                    <span className="text-gray-500">Último lançamento:</span>{' '}
                    <span className="text-gray-900 font-medium">{frequenciaLaunchDisplay.atText}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Lançado por:</span>{' '}
                    <span className="text-gray-900 font-medium">{frequenciaLaunchDisplay.byText}</span>
                  </div>
                </div>
              ) : (
                <p className="mt-3 pt-3 border-t border-orange-200/80 text-xs text-gray-500">
                  Ainda não há frequência salva para esta aula.
                </p>
              )}
            </div>
          )}
          {studentAttendances.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">👥</div>
              <p className="font-medium">Nenhum aluno nesta turma.</p>
              <p className="text-sm mt-1">Vincule alunos à turma em <strong>Gestão → Turmas</strong> e cadastre em <strong>Gestão → Alunos</strong>.</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-600">Lista de alunos da turma. Altere o status e clique em <strong>Salvar frequência</strong>. Status: P = Presente, F = Falta, J = Justificado, A = Atrasado.</p>
              <div className={`border border-gray-200 rounded-lg divide-y max-h-[320px] overflow-y-auto ${isFrequenciaModalFrozen ? 'bg-gray-50' : ''}`}>
                {studentAttendances.map((sa, idx) => (
                  <div key={sa.studentId}>
                    <div className="p-3 hover:bg-gray-50 flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="text-sm text-gray-400 w-6 shrink-0">{idx + 1}.</span>
                        <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-sm shrink-0">
                          {sa.studentName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 truncate">{sa.studentName}</div>
                          {sa.enrollmentFormatLabel ? (
                            <div className="text-xs text-gray-500 mt-0.5">{sa.enrollmentFormatLabel}</div>
                          ) : null}
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          sa.status === 'presente' ? 'bg-green-100 text-green-800' :
                          sa.status === 'ausente' ? 'bg-red-100 text-red-800' :
                          sa.status === 'justificado' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {sa.status === 'presente' ? 'Presente' : sa.status === 'ausente' ? 'Ausente' : sa.status === 'justificado' ? 'Justificado' : 'Atrasado'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" disabled={isFrequenciaModalFrozen} onClick={() => updateFrequenciaStatus(sa.studentId, 'presente')} className={`px-2.5 py-1 rounded text-sm disabled:opacity-40 disabled:cursor-not-allowed ${sa.status === 'presente' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-green-100'}`}>P</button>
                        <button type="button" disabled={isFrequenciaModalFrozen} onClick={() => updateFrequenciaStatus(sa.studentId, 'ausente')} className={`px-2.5 py-1 rounded text-sm disabled:opacity-40 disabled:cursor-not-allowed ${sa.status === 'ausente' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-red-100'}`}>F</button>
                        <button type="button" disabled={isFrequenciaModalFrozen} onClick={() => updateFrequenciaStatus(sa.studentId, 'justificado')} className={`px-2.5 py-1 rounded text-sm disabled:opacity-40 disabled:cursor-not-allowed ${sa.status === 'justificado' ? 'bg-yellow-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-yellow-100'}`}>J</button>
                        <button type="button" disabled={isFrequenciaModalFrozen} onClick={() => updateFrequenciaStatus(sa.studentId, 'atrasado')} className={`px-2.5 py-1 rounded text-sm disabled:opacity-40 disabled:cursor-not-allowed ${sa.status === 'atrasado' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-blue-100'}`}>A</button>
                      </div>
                    </div>
                    {(sa.status === 'justificado' || sa.status === 'atrasado') && (
                      <div className="pl-14 pr-3 pb-2">
                        <input type="text" disabled={isFrequenciaModalFrozen} placeholder="Justificativa (opcional)" value={sa.justification || ''} onChange={(e) => updateFrequenciaJustification(sa.studentId, e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1 text-sm disabled:bg-gray-100 disabled:cursor-not-allowed" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex gap-4 text-xs text-gray-500 pt-1">
                <span><span className="text-green-600">P</span> Presente</span>
                <span><span className="text-red-600">F</span> Falta</span>
                <span><span className="text-yellow-600">J</span> Justificado</span>
                <span><span className="text-blue-600">A</span> Atrasado</span>
              </div>
            </>
          )}
        </div>
      </Modal>
      );
      })()}

      {/* Modal: escopo da edição (evento recorrente) — apenas este / todos / deste em diante */}
      {showEditScopeModal && form.id && (() => {
        const ev = events.find(e => e.id === form.id);
        if (!ev) return null;
        const editSiblings = getSiblingEvents(ev);
        const fromCount = editSiblings.filter(s => new Date(s.start_time).getTime() >= new Date(ev.start_time).getTime()).length;
        return (
          <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowEditScopeModal(false)} />
            <div className="relative bg-white w-full max-w-md rounded-xl shadow-xl border border-gray-200 p-6">
              <h3 className="font-semibold text-lg text-gray-900 mb-2">Alterar evento recorrente</h3>
              <p className="text-sm text-gray-600 mb-4">
                Este evento faz parte de uma série com <strong>{editSiblings.length} agendamento(s)</strong>. O que deseja alterar?
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => { setPendingEditScope('only'); setShowEditScopeModal(false); setShowEditConfirmModal(true); }}
                  className="w-full px-4 py-2 btn-primary-dynamic rounded-lg"
                >
                  Alterar apenas este evento
                </button>
                <button
                  type="button"
                  onClick={() => { setPendingEditScope('all'); setShowEditScopeModal(false); setShowEditConfirmModal(true); }}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Alterar todos os agendamentos ({editSiblings.length})
                </button>
                <button
                  type="button"
                  onClick={() => { setPendingEditScope('from'); setShowEditScopeModal(false); setShowEditConfirmModal(true); }}
                  className="w-full px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700"
                >
                  Alterar este evento e os próximos ({fromCount})
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditScopeModal(false)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: escopo da EXCLUSÃO (evento recorrente) — apenas este / todos / deste em diante */}
      {showDeleteScopeModal && (deleteScopeEventId ?? form.id) && (() => {
        const eventId = deleteScopeEventId ?? form.id;
        const ev = events.find(e => e.id === eventId);
        if (!ev) return null;
        const deleteSiblings = getSiblingEvents(ev);
        const fromCount = deleteSiblings.filter(s => new Date(s.start_time).getTime() >= new Date(ev.start_time).getTime()).length;
        const closeModal = () => {
          setShowDeleteScopeModal(false);
          setDeleteScopeEventId(null);
        };
        return (
          <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeModal} />
            <div className="relative bg-white w-full max-w-md rounded-xl shadow-xl border border-gray-200 p-6">
              <h3 className="font-semibold text-lg text-gray-900 mb-2">Excluir evento recorrente</h3>
              <p className="text-sm text-gray-600 mb-4">
                Este evento faz parte de uma série com <strong>{deleteSiblings.length} agendamento(s)</strong>. O que deseja excluir?
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Deseja realmente excluir apenas este evento? Esta ação não pode ser desfeita.')) {
                      applyDeleteWithScope('only');
                    }
                  }}
                  className="w-full px-4 py-2 btn-primary-dynamic rounded-lg"
                >
                  Excluir apenas este evento
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Deseja realmente excluir todos os ${deleteSiblings.length} agendamentos? Esta ação não pode ser desfeita.`)) {
                      applyDeleteWithScope('all');
                    }
                  }}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Excluir todos os agendamentos ({deleteSiblings.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Deseja realmente excluir este evento e os próximos (${fromCount})? Esta ação não pode ser desfeita.`)) {
                      applyDeleteWithScope('from');
                    }
                  }}
                  className="w-full px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700"
                >
                  Excluir este evento e os próximos ({fromCount})
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: confirmação antes de aplicar edição em lote (mesma mensagem em todo o sistema) */}
      <ConfirmActionModal
        open={showEditConfirmModal}
        onClose={() => { setShowEditConfirmModal(false); setPendingEditScope(null); }}
        title="Confirmar alteração"
        message={DEFAULT_CONFIRM_MESSAGE}
        confirmLabel="Continuar"
        loading={editConfirmLoading}
        onConfirm={async () => {
          if (!pendingEditScope) return;
          setEditConfirmLoading(true);
          await applyEditWithScope(pendingEditScope);
          setEditConfirmLoading(false);
          await loadData();
          setOpen(false);
          resetForm();
          setPendingEditScope(null);
          alert('Evento(s) atualizado(s) com sucesso!');
        }}
      />

      {/* Modal: ao soltar evento em outro dia — apenas este ou toda a recorrência */}
      {showDropModal && dropTargetDay && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Mover evento</h3>
            <p className="text-sm text-gray-600 mb-4">
              Este evento faz parte de uma recorrência ({dropSiblings.length} evento(s)). Deseja mover apenas este evento ou toda a recorrência para <strong>{dropTargetDay.toLocaleDateString('pt-BR')}</strong>?
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => { setDropConfirmAction('only'); }}
                disabled={dropSaving}
                className="w-full px-4 py-2 btn-primary-dynamic rounded-lg disabled:opacity-50"
              >
                Alterar apenas este evento
              </button>
              <button
                type="button"
                onClick={() => { setDropConfirmAction('all'); }}
                disabled={dropSaving}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Alterar toda a recorrência ({dropSiblings.length} eventos)
              </button>
              <button
                type="button"
                onClick={() => { setShowDropModal(false); setDropEventId(null); setDropTargetDay(null); setDropSiblings([]); }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmação antes de aplicar o movimento (drop) — mesma modal de ação irreversível */}
      <ConfirmActionModal
        open={dropConfirmAction !== null}
        onClose={() => setDropConfirmAction(null)}
        title="Confirmar alteração"
        message={DEFAULT_CONFIRM_MESSAGE}
        confirmLabel="Continuar"
        loading={dropSaving}
        onConfirm={async () => {
          if (dropConfirmAction === 'only') await handleDropOnlyThis();
          else if (dropConfirmAction === 'all') await handleDropRecurrence();
          setDropConfirmAction(null);
        }}
      />
    </div>
  );
}
