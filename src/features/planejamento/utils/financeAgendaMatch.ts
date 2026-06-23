import type { EventItem } from '../../../lib/supabaseService';
import type { PlanningLesson } from '../types';
import { getRecurrenceOccurrences, occurrenceDayKey } from './recurrenceOccurrences';

export const LESSON_MODALITIES = new Set(['presencial', 'online', 'hibrido', 'híbrido']);

export interface ClassOccurrenceStatus {
  date: number;
  dateLabel: string;
  status: string;
  statusLabel: string;
  isGiven: boolean;
  eventId?: string;
  isTransferred?: boolean;
  transferredToProfessorId?: string;
  transferredToProfessorName?: string;
}

export interface TransferredEventGroup {
  lesson: PlanningLesson;
  substituteTeacherId: string;
  events: EventItem[];
}

export function entityIdsEqual(a: unknown, b: unknown): boolean {
  if (a == null || b == null) return false;
  const norm = (x: unknown) => String(x).replace(/-/g, '').toLowerCase();
  return norm(a) === norm(b);
}

export function isAgendaLessonGiven(status: string | undefined | null): boolean {
  if (!status) return false;
  const s = String(status).toLowerCase();
  return s === 'concluido' || s === 'completed';
}

export function buildEventIdsWithAttendance(attendance: { event_id?: string | null }[]): Set<string> {
  const set = new Set<string>();
  for (const row of attendance) {
    if (row.event_id) set.add(String(row.event_id));
  }
  return set;
}

export function eventHasAttendance(
  eventId: string | undefined,
  eventIdsWithAttendance?: Set<string>
): boolean {
  if (!eventId || !eventIdsWithAttendance?.size) return false;
  if (eventIdsWithAttendance.has(eventId)) return true;
  const norm = String(eventId).replace(/-/g, '').toLowerCase();
  for (const id of eventIdsWithAttendance) {
    if (String(id).replace(/-/g, '').toLowerCase() === norm) return true;
  }
  return false;
}

function resolveLessonGivenState(
  status: string,
  eventId: string | undefined,
  statusOptions?: { value: string; label: string }[],
  eventIdsWithAttendance?: Set<string>
): { isGiven: boolean; statusLabel: string } {
  const givenByStatus = isAgendaLessonGiven(status);
  const givenByAttendance = eventHasAttendance(eventId, eventIdsWithAttendance);
  const isGiven = givenByStatus || givenByAttendance;
  let statusLabel = getAgendaStatusLabel(status, statusOptions);
  if (isGiven && !givenByStatus && givenByAttendance) {
    statusLabel = 'Aula dada (frequência lançada)';
  }
  return { isGiven, statusLabel };
}

export function isPayableAgendaEvent(event: EventItem): boolean {
  if (!event.teacher_id) return false;
  const mod = String(event.modality || event.type || '').toLowerCase().replace(/[íi]/g, 'i');
  return LESSON_MODALITIES.has(mod);
}

export function getAgendaStatusLabel(
  status: string | undefined | null,
  options?: { value: string; label: string }[]
): string {
  if (!status) return 'Sem status';
  const s = String(status).toLowerCase();
  const found = (options || []).find((o) => o.value.toLowerCase() === s);
  if (found) return found.label;
  if (s === 'transferida') return 'Transferida para outro professor';
  if (s === 'concluido' || s === 'completed') return 'Aula dada';
  if (s === 'agendado' || s === 'scheduled') return 'Agendada';
  if (s === 'cancelado' || s === 'cancelled') return 'Cancelada';
  if (s === 'pendente' || s === 'pending') return 'Não definido';
  return status;
}

function formatOccurrenceDate(ms: number): string {
  return new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Corresponde ao slot do planejamento (data + turma/disciplina), independente do professor. */
export function eventMatchesPlanningSlot(event: EventItem, lesson: PlanningLesson, dayKey: number): boolean {
  const eventDay = occurrenceDayKey(new Date(event.start_time));
  if (eventDay !== dayKey) return false;
  if (lesson.turmaId && event.turma_id && !entityIdsEqual(event.turma_id, lesson.turmaId)) return false;
  if (lesson.disciplinaId && event.disciplina_id && !entityIdsEqual(event.disciplina_id, lesson.disciplinaId)) {
    return false;
  }
  return true;
}

function eventMatchesPlanningLesson(event: EventItem, lesson: PlanningLesson, dayKey: number): boolean {
  if (!lesson.professorSelecionadoId || !entityIdsEqual(event.teacher_id, lesson.professorSelecionadoId)) {
    return false;
  }
  return eventMatchesPlanningSlot(event, lesson, dayKey);
}

function findEventForPlanningSlot(
  lesson: PlanningLesson,
  dayKey: number,
  events: EventItem[]
): EventItem | undefined {
  return events.find((ev) => eventMatchesPlanningSlot(ev, lesson, dayKey));
}

export function buildPlanningOccurrenceStatuses(
  lesson: PlanningLesson,
  events: EventItem[],
  statusOptions?: { value: string; label: string }[],
  teacherNameById?: Record<string, string>,
  eventIdsWithAttendance?: Set<string>
): ClassOccurrenceStatus[] {
  const { occurrences } = getRecurrenceOccurrences(lesson);
  const plannedCount = lesson.repetitions ?? 1;
  const slice = occurrences.slice(0, plannedCount);

  return slice.map(({ start }) => {
    const dayKey = occurrenceDayKey(start);
    const slotEvent = findEventForPlanningSlot(lesson, dayKey, events);

    if (!slotEvent) {
      return {
        date: dayKey,
        dateLabel: formatOccurrenceDate(dayKey),
        status: 'sem_registro',
        statusLabel: 'Sem registro na agenda',
        isGiven: false,
      };
    }

    const isTransfer =
      !!lesson.professorSelecionadoId &&
      !!slotEvent.teacher_id &&
      !entityIdsEqual(slotEvent.teacher_id, lesson.professorSelecionadoId);

    if (isTransfer) {
      const substituteId = slotEvent.teacher_id!;
      const substituteName = teacherNameById?.[substituteId] || 'outro professor';
      return {
        date: dayKey,
        dateLabel: formatOccurrenceDate(dayKey),
        status: 'transferida',
        statusLabel: `Transferida para ${substituteName}`,
        isGiven: false,
        isTransferred: true,
        transferredToProfessorId: substituteId,
        transferredToProfessorName: substituteName,
        eventId: slotEvent.id,
      };
    }

    const status = slotEvent.status || 'pendente';
    const given = resolveLessonGivenState(status, slotEvent.id, statusOptions, eventIdsWithAttendance);
    return {
      date: dayKey,
      dateLabel: formatOccurrenceDate(dayKey),
      status,
      statusLabel: given.statusLabel,
      isGiven: given.isGiven,
      eventId: slotEvent.id,
    };
  });
}

/** Planejamento cujo slot (data/turma/disciplina) contém o evento, mesmo com professor diferente. */
export function findPlanningLessonSlotForEvent(
  event: EventItem,
  lessons: PlanningLesson[]
): PlanningLesson | null {
  const eventDay = occurrenceDayKey(new Date(event.start_time));
  for (const lesson of lessons) {
    if (!lesson.professorSelecionadoId) continue;
    const { occurrences } = getRecurrenceOccurrences(lesson);
    const plannedCount = lesson.repetitions ?? 1;
    const plannedDays = new Set(
      occurrences.slice(0, plannedCount).map(({ start }) => occurrenceDayKey(start))
    );
    if (!plannedDays.has(eventDay)) continue;
    if (eventMatchesPlanningSlot(event, lesson, eventDay)) return lesson;
  }
  return null;
}

/** Planejamento com o mesmo professor do evento no slot (exclui transferências). */
export function findPlanningLessonForEvent(
  event: EventItem,
  lessons: PlanningLesson[]
): PlanningLesson | null {
  const eventDay = occurrenceDayKey(new Date(event.start_time));
  for (const lesson of lessons) {
    if (!lesson.professorSelecionadoId) continue;
    const { occurrences } = getRecurrenceOccurrences(lesson);
    const plannedCount = lesson.repetitions ?? 1;
    const plannedDays = new Set(
      occurrences.slice(0, plannedCount).map(({ start }) => occurrenceDayKey(start))
    );
    if (!plannedDays.has(eventDay)) continue;
    if (eventMatchesPlanningLesson(event, lesson, eventDay)) return lesson;
  }
  return null;
}

export function collectTransferredEventGroups(
  lessons: PlanningLesson[],
  events: EventItem[]
): TransferredEventGroup[] {
  const groupMap = new Map<string, TransferredEventGroup>();

  for (const lesson of lessons) {
    if (!lesson.professorSelecionadoId) continue;
    const { occurrences } = getRecurrenceOccurrences(lesson);
    const plannedCount = lesson.repetitions ?? 1;

    for (const { start } of occurrences.slice(0, plannedCount)) {
      const dayKey = occurrenceDayKey(start);
      const slotEvent = findEventForPlanningSlot(lesson, dayKey, events);
      if (!slotEvent?.teacher_id) continue;
      if (entityIdsEqual(slotEvent.teacher_id, lesson.professorSelecionadoId)) continue;

      const key = `${lesson.id}::${slotEvent.teacher_id}`;
      const existing = groupMap.get(key);
      if (existing) {
        existing.events.push(slotEvent);
      } else {
        groupMap.set(key, {
          lesson,
          substituteTeacherId: slotEvent.teacher_id,
          events: [slotEvent],
        });
      }
    }
  }

  return Array.from(groupMap.values()).map((g) => ({
    ...g,
    events: [...g.events].sort(
      (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
    ),
  }));
}

export function transferFinanceOverrideKey(lessonId: string, substituteTeacherId: string): string {
  return `transfer:${lessonId}:${substituteTeacherId}`;
}

export function groupAgendaOnlyEvents(events: EventItem[]): EventItem[][] {
  const groups = new Map<string, EventItem[]>();
  for (const ev of events) {
    const key = ev.recurrence_series_id ? `series:${ev.recurrence_series_id}` : `event:${ev.id}`;
    const list = groups.get(key) || [];
    list.push(ev);
    groups.set(key, list);
  }
  return Array.from(groups.values()).map((list) =>
    [...list].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
  );
}

export function buildAgendaOccurrenceStatuses(
  events: EventItem[],
  statusOptions?: { value: string; label: string }[],
  options?: { isTransfer?: boolean; eventIdsWithAttendance?: Set<string> }
): ClassOccurrenceStatus[] {
  return events.map((ev) => {
    const dayKey = occurrenceDayKey(new Date(ev.start_time));
    const status = ev.status || 'pendente';
    const given = resolveLessonGivenState(status, ev.id, statusOptions, options?.eventIdsWithAttendance);
    const baseLabel = given.statusLabel;
    return {
      date: dayKey,
      dateLabel: formatOccurrenceDate(dayKey),
      status: options?.isTransfer ? 'transferida_recebida' : status,
      statusLabel: options?.isTransfer ? `Aula transferida · ${baseLabel}` : baseLabel,
      isGiven: given.isGiven,
      eventId: ev.id,
      isTransferred: options?.isTransfer,
    };
  });
}

export function agendaFinanceOverrideKey(events: EventItem[]): string {
  const seriesId = events[0]?.recurrence_series_id;
  if (seriesId && events.length > 1) return `agenda-series:${seriesId}`;
  return `agenda:${events[0].id}`;
}
