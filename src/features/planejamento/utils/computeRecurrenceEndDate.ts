import { findHolidayBlockingDate, type HolidayItem } from '../../../lib/supabaseService';

const YMD_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Valor DATE do Postgres ou string yyyy-mm-dd → timestamp de meia-noite **local**.
 * Evita `new Date('2026-03-15')` (UTC), que em BR vira 14/03 ao formatar.
 */
export function planningDateFromDb(value: unknown): number {
  if (value == null || value === '') return Date.now();
  const s = String(value);
  const m = s.match(YMD_PREFIX);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    return new Date(y, mo - 1, d).getTime();
  }
  return new Date(s).getTime();
}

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

export type RecurrenceBuildResult = {
  /** Datas locais (meia-noite) de cada aula, já deslocadas para fora de feriados/férias. */
  dates: Date[];
  /** Datas originais que caíram em feriado/férias e foram puladas. */
  skippedBlockedDates: string[];
};

function formatBlockedLabel(ymd: string, blocked: HolidayItem): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const reason = `${blocked.type === 'feriado' ? 'Feriado' : 'Período de Férias'}: ${blocked.name}`;
  return `${date.toLocaleDateString('pt-BR')} (${reason})`;
}

function pushSkipped(skipped: string[], label: string): void {
  if (!skipped.includes(label)) skipped.push(label);
}

/**
 * Gera a lista de datas de cada aula da série, pulando feriados/férias e
 * continuando nas próximas datas válidas até atingir `repetitions` aulas.
 */
export function buildRecurrenceOccurrenceLocalDates(input: RecurrenceEndInput): RecurrenceBuildResult {
  const { startDateIso, hasRecurrence, repetitions, weekDays, recurrenceType, holidays } = input;
  const startDate = parseLocalDate(startDateIso);
  const startAnchor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const skippedBlockedDates: string[] = [];
  const dates: Date[] = [];

  const resolveSingleDate = (anchor: Date): Date | null => {
    const cursor = new Date(anchor);
    for (let i = 0; i < 366; i++) {
      const ymd = toLocalYmd(cursor);
      const blocked = holidays.length > 0 ? findHolidayBlockingDate(ymd, holidays) : null;
      if (blocked) {
        pushSkipped(skippedBlockedDates, formatBlockedLabel(ymd, blocked));
        cursor.setDate(cursor.getDate() + 1);
        continue;
      }
      return new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    }
    return null;
  };

  if (!hasRecurrence || repetitions < 2) {
    const resolved = resolveSingleDate(startAnchor);
    if (resolved) dates.push(resolved);
    return { dates, skippedBlockedDates };
  }

  const selectedDays =
    weekDays.length > 0 ? [...weekDays].sort((a, b) => a - b) : [startDate.getDay()];

  const isWeekend =
    recurrenceType === 'weekend' && selectedDays.includes(6) && selectedDays.includes(0);
  const candidateDays = isWeekend ? [6, 0] : selectedDays;
  const targetCount = repetitions;

  let currentWeek = new Date(startAnchor);
  currentWeek.setDate(currentWeek.getDate() - currentWeek.getDay());

  const maxWeeks = Math.max(
    200,
    Math.ceil(targetCount / Math.max(1, candidateDays.length)) * 24
  );

  for (let week = 0; week < maxWeeks && dates.length < targetCount; week++) {
    for (const dayOfWeek of candidateDays) {
      if (dates.length >= targetCount) break;
      const eventDate = new Date(currentWeek);
      eventDate.setDate(
        currentWeek.getDate() + (isWeekend && dayOfWeek === 0 ? 7 : dayOfWeek)
      );
      if (eventDate < startAnchor) continue;
      const ymd = toLocalYmd(eventDate);
      const blocked = holidays.length > 0 ? findHolidayBlockingDate(ymd, holidays) : null;
      if (blocked) {
        pushSkipped(skippedBlockedDates, formatBlockedLabel(ymd, blocked));
        continue;
      }
      dates.push(new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate()));
    }
    currentWeek.setDate(currentWeek.getDate() + 7);
  }

  return { dates, skippedBlockedDates };
}

/**
 * Data (meia-noite local) da última aula da série, alinhada à Agenda:
 * mesma ordem de dias, pulando feriados/férias.
 * `repetitions` = número total de aulas (não multiplica pelos dias da semana).
 */
export function computeRecurrenceEndDateMs(input: RecurrenceEndInput): number {
  const { dates } = buildRecurrenceOccurrenceLocalDates(input);
  if (dates.length === 0) {
    return parseLocalDate(input.startDateIso).getTime();
  }
  return dates[dates.length - 1].getTime();
}
