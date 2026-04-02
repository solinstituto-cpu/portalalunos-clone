import { findHolidayBlockingDate, type HolidayItem } from '../../../lib/supabaseService';

/** yyyy-mm-dd → Date local (evita deslocamento de fuso). */
export function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function toLocalYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Converte timestamp da data inicial do planejamento para yyyy-mm-dd local. */
export function msToLocalYmd(ms: number): string {
  const d = new Date(ms);
  return toLocalYmd(d);
}

export type RecurrenceEndInput = {
  startDateIso: string;
  hasRecurrence: boolean;
  repetitions: number;
  weekDays: number[];
  recurrenceType: 'weekly' | 'weekend';
  holidays: HolidayItem[];
};

/**
 * Data (meia-noite local) da última aula da série, alinhada à Agenda:
 * mesma ordem de dias, pulando feriados/férias, mantendo o total de ocorrências.
 */
export function computeRecurrenceEndDateMs(input: RecurrenceEndInput): number {
  const { startDateIso, hasRecurrence, repetitions, weekDays, recurrenceType, holidays } = input;
  const startDate = parseLocalDate(startDateIso);
  const startAnchor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());

  if (!hasRecurrence || repetitions < 2) {
    return startAnchor.getTime();
  }

  const selectedDays =
    weekDays.length > 0 ? [...weekDays].sort((a, b) => a - b) : [startDate.getDay()];

  const isWeekend =
    recurrenceType === 'weekend' && selectedDays.includes(6) && selectedDays.includes(0);
  const candidateDays = isWeekend ? [6, 0] : selectedDays;
  const targetCount = isWeekend
    ? repetitions * 2
    : repetitions * Math.max(1, candidateDays.length);

  let currentWeek = new Date(startAnchor);
  currentWeek.setDate(currentWeek.getDate() - currentWeek.getDay());

  let last: Date | null = null;
  let count = 0;
  const maxWeeks = 200;

  for (let week = 0; week < maxWeeks && count < targetCount; week++) {
    for (const dayOfWeek of candidateDays) {
      if (count >= targetCount) break;
      const eventDate = new Date(currentWeek);
      eventDate.setDate(
        currentWeek.getDate() + (isWeekend && dayOfWeek === 0 ? 7 : dayOfWeek)
      );
      if (eventDate < startAnchor) continue;
      const ymd = toLocalYmd(eventDate);
      if (holidays.length > 0 && findHolidayBlockingDate(ymd, holidays)) continue;
      last = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
      count++;
    }
    currentWeek.setDate(currentWeek.getDate() + 7);
  }

  return (last ?? startAnchor).getTime();
}
