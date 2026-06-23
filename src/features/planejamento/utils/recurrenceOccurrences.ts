import type { HolidayItem } from '../../../lib/supabaseService';
import type { PlanningLesson } from '../types';
import {
  buildRecurrenceOccurrenceLocalDates,
  msToLocalYmd,
  type RecurrenceEndInput,
} from './computeRecurrenceEndDate';

export type RecurrenceOccurrencesResult = {
  occurrences: { start: Date; end: Date }[];
  skippedBlockedDates: string[];
};

function lessonToRecurrenceInput(lesson: PlanningLesson, holidays: HolidayItem[]): RecurrenceEndInput {
  return {
    startDateIso: msToLocalYmd(lesson.date),
    hasRecurrence: !!lesson.hasRecurrence,
    repetitions: lesson.repetitions ?? 1,
    weekDays: lesson.weekDays ?? [],
    recurrenceType: lesson.recurrenceType ?? 'weekly',
    holidays,
  };
}

/**
 * Gera as datas/horários de cada ocorrência, pulando feriados/férias e
 * remarcando nas próximas datas válidas (mesma lógica da data final estimada).
 */
export function getRecurrenceOccurrences(
  lesson: PlanningLesson,
  holidays: HolidayItem[] = []
): RecurrenceOccurrencesResult {
  const [startHour, startMin] = (lesson.startTime || '08:00').split(':').map(Number);
  const [endHour, endMin] = (lesson.endTime || '09:00').split(':').map(Number);

  const { dates, skippedBlockedDates } = buildRecurrenceOccurrenceLocalDates(
    lessonToRecurrenceInput(lesson, holidays)
  );

  const occurrences = dates.map((eventDate) => {
    const start = new Date(eventDate);
    start.setHours(startHour, startMin, 0, 0);
    const end = new Date(eventDate);
    end.setHours(endHour, endMin, 0, 0);
    return { start, end };
  });

  return { occurrences, skippedBlockedDates };
}

export function occurrenceDayKey(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
