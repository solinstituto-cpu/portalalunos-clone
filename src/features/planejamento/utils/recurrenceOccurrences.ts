import type { PlanningLesson } from '../types';

/** Gera as datas de cada ocorrência para aula recorrente (mesma lógica do Planejamento). */
export function getRecurrenceOccurrences(lesson: PlanningLesson): { start: Date; end: Date }[] {
  const startDate = new Date(lesson.date);
  const [startHour, startMin] = (lesson.startTime || '08:00').split(':').map(Number);
  const [endHour, endMin] = (lesson.endTime || '09:00').split(':').map(Number);
  const occurrences: { start: Date; end: Date }[] = [];

  const totalReps = lesson.repetitions ?? 1;
  if (!lesson.hasRecurrence || totalReps <= 1) {
    const start = new Date(startDate);
    start.setHours(startHour, startMin, 0, 0);
    const end = new Date(startDate);
    end.setHours(endHour, endMin, 0, 0);
    occurrences.push({ start, end });
    return occurrences;
  }

  const selectedDays = lesson.weekDays?.length
    ? [...lesson.weekDays].sort((a, b) => a - b)
    : [startDate.getDay()];
  let currentWeek = new Date(startDate);
  currentWeek.setDate(currentWeek.getDate() - currentWeek.getDay());

  const total = lesson.repetitions ?? 1;
  const recurrenceType = lesson.recurrenceType || 'weekly';

  if (recurrenceType === 'weekend' && selectedDays.includes(6) && selectedDays.includes(0)) {
    let count = 0;
    for (let rep = 0; rep < total + 160; rep++) {
      for (const dayOfWeek of [6, 0]) {
        const eventDate = new Date(currentWeek);
        eventDate.setDate(currentWeek.getDate() + (dayOfWeek === 6 ? 6 : 7));
        if (eventDate < new Date(startDate.toDateString())) continue;
        const start = new Date(eventDate);
        start.setHours(startHour, startMin, 0, 0);
        const end = new Date(eventDate);
        end.setHours(endHour, endMin, 0, 0);
        occurrences.push({ start, end });
        count++;
        if (count >= total) return occurrences;
      }
      currentWeek.setDate(currentWeek.getDate() + 7);
    }
    return occurrences;
  }

  let count = 0;
  for (let rep = 0; rep < total + 160; rep++) {
    for (const dayOfWeek of selectedDays) {
      const eventDate = new Date(currentWeek);
      eventDate.setDate(currentWeek.getDate() + dayOfWeek);
      if (eventDate < new Date(startDate.toDateString())) continue;
      const start = new Date(eventDate);
      start.setHours(startHour, startMin, 0, 0);
      const end = new Date(eventDate);
      end.setHours(endHour, endMin, 0, 0);
      occurrences.push({ start, end });
      count++;
      if (count >= total) return occurrences;
    }
    currentWeek.setDate(currentWeek.getDate() + 7);
  }
  return occurrences;
}

export function occurrenceDayKey(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
