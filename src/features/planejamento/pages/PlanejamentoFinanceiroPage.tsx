import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { planningService } from '../services/planningService';
import {
  getTeachers,
  getEvents,
  getCourses,
  getTurmas,
  getDisciplinas,
  getPlanningLessonFinanceOverrides,
  setPlanningLessonFinanceOverride,
  clearPlanningLessonFinanceOverride,
  setAgendaFinanceOverride,
  clearAgendaFinanceOverride,
  getAgendaFinanceOverrides,
  getAttendance,
  type TeacherItem,
  type EventItem,
  type AttendanceItem,
} from '../../../lib/supabaseService';
import { getSchoolSettings } from '../../documentos/services/documentService';
import type { PlanningLesson } from '../types';
import {
  buildPlanningOccurrenceStatuses,
  buildAgendaOccurrenceStatuses,
  findPlanningLessonSlotForEvent,
  groupAgendaOnlyEvents,
  agendaFinanceOverrideKey,
  collectTransferredEventGroups,
  transferFinanceOverrideKey,
  isPayableAgendaEvent,
  buildEventIdsWithAttendance,
  type ClassOccurrenceStatus,
} from '../utils/financeAgendaMatch';
import jsPDF from 'jspdf';

const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const DEFAULT_AGENDA_STATUSES = [
  { value: 'pendente', label: 'Não definido' },
  { value: 'agendado', label: 'Agendada' },
  { value: 'concluido', label: 'Aula dada' },
  { value: 'cancelado', label: 'Cancelada' },
];

function getTeacherValorByModality(teacher: TeacherItem | undefined, modality: string): number | null {
  if (!teacher) return null;
  const m = (modality || 'presencial').toLowerCase().replace(/[íi]/g, 'i');
  if (m === 'presencial') return teacher.valor_aula_presencial ?? null;
  if (m === 'online') return teacher.valor_aula_online ?? null;
  if (m === 'hibrido' || m === 'híbrido') return teacher.valor_aula_hibrido ?? null;
  return teacher.valor_aula_presencial ?? null;
}

function modalityLabel(mod: string): string {
  const m = (mod || 'presencial').toLowerCase();
  if (m === 'online') return 'Online';
  if (m === 'hibrido' || m === 'híbrido') return 'Híbrido';
  return 'Presencial';
}

function formatDateNum(ts: number | undefined): string {
  if (ts == null) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

type FinanceRowSource = 'planning' | 'agenda' | 'transfer';

function originLabel(source: FinanceRowSource): string {
  if (source === 'agenda') return 'Agenda';
  if (source === 'transfer') return 'Aula transferida';
  return 'Planejamento';
}

function formatEventTime(ev: EventItem | undefined): string {
  if (!ev?.start_time) return '—';
  const start = new Date(ev.start_time);
  const end = ev.end_time ? new Date(ev.end_time) : null;
  const fmtTime = (d: Date) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (end && !Number.isNaN(end.getTime())) return `${fmtTime(start)} - ${fmtTime(end)}`;
  return fmtTime(start);
}

function findEventForOccurrence(
  row: FinanceRow,
  occ: ClassOccurrenceStatus,
  allEvents: EventItem[]
): EventItem | undefined {
  if (!occ.eventId) return undefined;
  const fromRow = row.agendaEvents?.find((e) => e.id === occ.eventId);
  if (fromRow) return fromRow;
  return allEvents.find((e) => e.id === occ.eventId);
}

interface FinanceExportDetailRow {
  origin: string;
  date: string;
  time: string;
  title: string;
  courseName: string;
  disciplinaName: string;
  turmaName: string;
  professorName: string;
  modality: string;
  status: string;
  valorUnit: number;
  valorCalculado: number;
  isGiven: boolean;
}

function getOccurrenceAgendaDateLabel(occ: ClassOccurrenceStatus, ev?: EventItem): string {
  if (ev?.start_time) {
    return new Date(ev.start_time).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }
  return occ.dateLabel;
}

function getOccurrenceAgendaDayBounds(occ: ClassOccurrenceStatus, ev?: EventItem): { start: number; end: number } {
  const base = ev?.start_time ? new Date(ev.start_time) : new Date(occ.date);
  const start = new Date(base);
  start.setHours(0, 0, 0, 0);
  const end = new Date(base);
  end.setHours(23, 59, 59, 999);
  return { start: start.getTime(), end: end.getTime() };
}

function buildFinanceExportDetailRows(
  rows: FinanceRow[],
  allEvents: EventItem[],
  options?: { dateFrom?: string; dateTo?: string }
): FinanceExportDetailRow[] {
  const filterStart = options?.dateFrom ? new Date(options.dateFrom + 'T00:00:00').getTime() : null;
  const filterEnd = options?.dateTo ? new Date(options.dateTo + 'T23:59:59.999').getTime() : null;

  const out: FinanceExportDetailRow[] = [];
  for (const row of rows) {
    for (const occ of row.occurrences) {
      const ev = findEventForOccurrence(row, occ, allEvents);

      if (filterStart != null || filterEnd != null) {
        const bounds = getOccurrenceAgendaDayBounds(occ, ev);
        if (filterStart != null && bounds.end < filterStart) continue;
        if (filterEnd != null && bounds.start > filterEnd) continue;
      }

      out.push({
        origin: originLabel(row.source),
        date: getOccurrenceAgendaDateLabel(occ, ev),
        time: formatEventTime(ev),
        title: row.title || '',
        courseName: row.courseName || '',
        disciplinaName: row.disciplinaName || '',
        turmaName: row.turmaName || '',
        professorName: row.professorName || '',
        modality: modalityLabel(row.modality),
        status: occ.statusLabel,
        valorUnit: row.valorUnitEffective,
        valorCalculado: occ.isGiven ? row.valorUnitEffective : 0,
        isGiven: occ.isGiven,
      });
    }
  }
  return out.sort((a, b) => {
    const [da, ma, ya] = a.date.split('/').map(Number);
    const [db, mb, yb] = b.date.split('/').map(Number);
    return new Date(ya, ma - 1, da).getTime() - new Date(yb, mb - 1, db).getTime();
  });
}

type FinanceStatusFilter =
  | ''
  | 'dada'
  | 'agendada'
  | 'cancelada'
  | 'pendente'
  | 'transferida'
  | 'sem_registro';

const STATUS_FILTER_OPTIONS: { value: FinanceStatusFilter; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'dada', label: 'Aula dada' },
  { value: 'agendada', label: 'Agendada' },
  { value: 'cancelada', label: 'Cancelada' },
  { value: 'pendente', label: 'Não definido' },
  { value: 'transferida', label: 'Transferida' },
  { value: 'sem_registro', label: 'Sem registro na agenda' },
];

function occurrenceStatusClassName(occ: ClassOccurrenceStatus): string {
  if (occ.isGiven) return 'text-green-700 font-medium';
  if (occ.isTransferred || occ.status === 'transferida') return 'text-purple-700 font-medium';
  if (occ.status === 'cancelado') return 'text-red-700';
  if (occ.status === 'agendado') return 'text-amber-700';
  return 'text-gray-600';
}

function FinanceOccurrenceList({
  occurrences,
  rowId,
  emptyLabel,
}: {
  occurrences: ClassOccurrenceStatus[];
  rowId: string;
  emptyLabel: string;
}) {
  if (occurrences.length === 0) {
    return <p className="mt-2 text-sm text-gray-500 italic">{emptyLabel}</p>;
  }
  return (
    <ul className="mt-2 space-y-1 list-disc list-inside">
      {occurrences.map((occ) => (
        <li key={`${rowId}-${occ.date}-${occ.eventId || 'none'}`}>
          <span className="font-medium">{occ.dateLabel}</span>
          {' — '}
          <span className={occurrenceStatusClassName(occ)}>{occ.statusLabel}</span>
        </li>
      ))}
    </ul>
  );
}

function occurrenceMatchesStatusFilter(occ: ClassOccurrenceStatus, filter: FinanceStatusFilter): boolean {
  if (!filter) return true;
  const s = String(occ.status || '').toLowerCase();
  switch (filter) {
    case 'dada':
      return occ.isGiven;
    case 'agendada':
      return !occ.isGiven && (s === 'agendado' || s === 'scheduled');
    case 'cancelada':
      return s === 'cancelado' || s === 'cancelled';
    case 'pendente':
      return !occ.isGiven && (s === 'pendente' || s === 'pending');
    case 'sem_registro':
      return s === 'sem_registro';
    case 'transferida':
      return !!(occ.isTransferred || s === 'transferida' || s === 'transferida_recebida');
    default:
      return true;
  }
}

function applyStatusFilterToRows(rows: FinanceRow[], filterStatus: FinanceStatusFilter): FinanceRow[] {
  if (!filterStatus) return rows;
  const out: FinanceRow[] = [];
  for (const row of rows) {
    const occurrences = row.occurrences.filter((o) => occurrenceMatchesStatusFilter(o, filterStatus));
    if (occurrences.length === 0) continue;
    const aulasDadas = occurrences.filter((o) => o.isGiven).length;
    const rep = occurrences.length;
    const valorUnit = row.valorUnitEffective;
    const dates = occurrences.map((o) => o.date);
    out.push({
      ...row,
      occurrences,
      repetitions: rep,
      aulasDadas,
      aulasNaoDadas: rep - aulasDadas,
      valorTotalPrevisto: valorUnit * rep,
      valorTotalCalculado: valorUnit * aulasDadas,
      date: Math.min(...dates),
      endDate: Math.max(...dates),
    });
  }
  return out;
}

interface FinanceRow {
  id: string;
  overrideKey: string;
  source: FinanceRowSource;
  lesson?: PlanningLesson;
  agendaEvents?: EventItem[];
  transferredFromLessonId?: string;
  transferredFromTitle?: string;
  originalProfessorName?: string;
  title: string;
  courseId: string;
  courseName: string;
  disciplinaId: string;
  disciplinaName: string;
  turmaId: string;
  turmaName: string;
  professorId: string;
  professorName: string;
  modality: string;
  date: number;
  endDate: number;
  repetitions: number;
  valorUnitDefault: number | null;
  valorOverride: number | null;
  valorUnitEffective: number;
  valorTotalPrevisto: number;
  valorTotalCalculado: number;
  aulasDadas: number;
  aulasNaoDadas: number;
  occurrences: ClassOccurrenceStatus[];
}

export default function PlanejamentoFinanceiroPage() {
  const [lessons, setLessons] = useState<PlanningLesson[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [attendance, setAttendance] = useState<AttendanceItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [courseMap, setCourseMap] = useState<Record<string, string>>({});
  const [turmaMap, setTurmaMap] = useState<Record<string, string>>({});
  const [disciplinaMap, setDisciplinaMap] = useState<Record<string, string>>({});
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [agendaStatusOptions, setAgendaStatusOptions] = useState(DEFAULT_AGENDA_STATUSES);
  const [loading, setLoading] = useState(true);
  const [editingOverrideId, setEditingOverrideId] = useState<string | null>(null);
  const [editingOverrideValue, setEditingOverrideValue] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const [filterDataInicial, setFilterDataInicial] = useState('');
  const [filterDataFinal, setFilterDataFinal] = useState('');
  const [filterCurso, setFilterCurso] = useState('');
  const [filterDisciplina, setFilterDisciplina] = useState('');
  const [filterProfessor, setFilterProfessor] = useState('');
  const [filterTurma, setFilterTurma] = useState('');
  const [filterModalidade, setFilterModalidade] = useState('');
  const [filterStatus, setFilterStatus] = useState<FinanceStatusFilter>('');
  const [filterOrigem, setFilterOrigem] = useState<'all' | 'planning' | 'agenda' | 'transfer'>('all');
  const [cardFilter, setCardFilter] = useState<'this_month' | 'next_month' | 'year' | 'custom' | null>(null);
  const [customMonth, setCustomMonth] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const [list, teachersList, eventsList, attendanceList, courses, turmas, disciplinas, schoolSettings] =
      await Promise.all([
        planningService.listLessons(),
        getTeachers(),
        getEvents(),
        getAttendance(),
        getCourses(),
        getTurmas(),
        getDisciplinas(),
        getSchoolSettings(),
      ]);
    const withProfessor = list.filter(
      (l) => l.professorSelecionadoId && (l.status === 'professor_selecionado' || l.status === 'concluido')
    );
    setLessons(withProfessor);
    setTeachers(teachersList);
    setEvents(eventsList);
    setAttendance(attendanceList);
    setCourseMap(Object.fromEntries(courses.map((c) => [c.id, c.name])));
    setTurmaMap(Object.fromEntries(turmas.map((t) => [t.id, t.name])));
    setDisciplinaMap(Object.fromEntries(disciplinas.map((d) => [d.id, d.name])));

    const statuses = schoolSettings?.agenda_event_statuses;
    if (Array.isArray(statuses) && statuses.length > 0) {
      setAgendaStatusOptions(
        statuses.map((s) => ({ value: s.value, label: s.label }))
      );
    }

    const planningIds = withProfessor.map((l) => l.id);
    const payableEvents = eventsList.filter(isPayableAgendaEvent);
    const agendaOnly = payableEvents.filter((ev) => !findPlanningLessonSlotForEvent(ev, withProfessor));
    const agendaKeys = groupAgendaOnlyEvents(agendaOnly).map((group) => agendaFinanceOverrideKey(group));
    const transferKeys = collectTransferredEventGroups(withProfessor, eventsList).map((g) =>
      transferFinanceOverrideKey(g.lesson.id, g.substituteTeacherId)
    );

    const [planningOv, agendaOv, transferOv] = await Promise.all([
      getPlanningLessonFinanceOverrides(planningIds),
      getAgendaFinanceOverrides(agendaKeys),
      getAgendaFinanceOverrides(transferKeys),
    ]);
    setOverrides({ ...planningOv, ...agendaOv, ...transferOv });
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const teacherMap = Object.fromEntries(teachers.map((t) => [t.id, t]));
  const teacherNameById = Object.fromEntries(teachers.map((t) => [t.id, t.name]));
  const eventIdsWithAttendance = useMemo(() => buildEventIdsWithAttendance(attendance), [attendance]);

  const rows: FinanceRow[] = useMemo(() => {
    const result: FinanceRow[] = [];

    for (const lesson of lessons) {
      const rep = lesson.repetitions ?? 1;
      const teacher = lesson.professorSelecionadoId ? teacherMap[lesson.professorSelecionadoId] : undefined;
      const valorDefault = getTeacherValorByModality(teacher, lesson.modality || 'presencial');
      const override = overrides[lesson.id] ?? null;
      const valorUnit = override != null ? override : (valorDefault ?? 0);
      const occurrences = buildPlanningOccurrenceStatuses(
        lesson,
        events,
        agendaStatusOptions,
        teacherNameById,
        eventIdsWithAttendance
      );
      const aulasDadas = occurrences.filter((o) => o.isGiven).length;
      const aulasNaoDadas = rep - aulasDadas;

      result.push({
        id: lesson.id,
        overrideKey: lesson.id,
        source: 'planning',
        lesson,
        title: lesson.title,
        courseId: lesson.courseId,
        courseName: lesson.courseName || courseMap[lesson.courseId] || '—',
        disciplinaId: lesson.disciplinaId,
        disciplinaName: lesson.disciplinaName || disciplinaMap[lesson.disciplinaId] || '—',
        turmaId: lesson.turmaId,
        turmaName: lesson.turmaName || turmaMap[lesson.turmaId] || '—',
        professorId: lesson.professorSelecionadoId || '',
        professorName: lesson.professorSelecionadoName || teacher?.name || '—',
        modality: lesson.modality || 'presencial',
        date: lesson.date,
        endDate: lesson.endDate || lesson.date,
        repetitions: rep,
        valorUnitDefault: valorDefault,
        valorOverride: override,
        valorUnitEffective: valorUnit,
        valorTotalPrevisto: valorUnit * rep,
        valorTotalCalculado: valorUnit * aulasDadas,
        aulasDadas,
        aulasNaoDadas,
        occurrences,
      });
    }

    const transferGroups = collectTransferredEventGroups(lessons, events);
    for (const group of transferGroups) {
      const { lesson, substituteTeacherId, events: transferEvents } = group;
      const substitute = teacherMap[substituteTeacherId];
      const modality = lesson.modality || transferEvents[0]?.modality || transferEvents[0]?.type || 'presencial';
      const overrideKey = transferFinanceOverrideKey(lesson.id, substituteTeacherId);
      const valorDefault = getTeacherValorByModality(substitute, modality);
      const override = overrides[overrideKey] ?? null;
      const valorUnit = override != null ? override : (valorDefault ?? 0);
      const occurrences = buildAgendaOccurrenceStatuses(transferEvents, agendaStatusOptions, {
        isTransfer: true,
        eventIdsWithAttendance,
      });
      const rep = transferEvents.length;
      const aulasDadas = occurrences.filter((o) => o.isGiven).length;
      const dates = transferEvents.map((ev) => new Date(ev.start_time).getTime());
      const minDate = Math.min(...dates);
      const maxDate = Math.max(...dates);

      result.push({
        id: overrideKey,
        overrideKey,
        source: 'transfer',
        lesson,
        agendaEvents: transferEvents,
        transferredFromLessonId: lesson.id,
        transferredFromTitle: lesson.title,
        originalProfessorName: lesson.professorSelecionadoName || teacherMap[lesson.professorSelecionadoId || '']?.name,
        title: lesson.title,
        courseId: lesson.courseId,
        courseName: lesson.courseName || courseMap[lesson.courseId] || '—',
        disciplinaId: lesson.disciplinaId,
        disciplinaName: lesson.disciplinaName || disciplinaMap[lesson.disciplinaId] || '—',
        turmaId: lesson.turmaId,
        turmaName: lesson.turmaName || turmaMap[lesson.turmaId] || '—',
        professorId: substituteTeacherId,
        professorName: substitute?.name || '—',
        modality,
        date: minDate,
        endDate: maxDate,
        repetitions: rep,
        valorUnitDefault: valorDefault,
        valorOverride: override,
        valorUnitEffective: valorUnit,
        valorTotalPrevisto: valorUnit * rep,
        valorTotalCalculado: valorUnit * aulasDadas,
        aulasDadas,
        aulasNaoDadas: rep - aulasDadas,
        occurrences,
      });
    }

    const payableEvents = events.filter(isPayableAgendaEvent);
    const agendaOnly = payableEvents.filter((ev) => !findPlanningLessonSlotForEvent(ev, lessons));
    const groups = groupAgendaOnlyEvents(agendaOnly);

    for (const group of groups) {
      const first = group[0];
      const overrideKey = agendaFinanceOverrideKey(group);
      const teacher = first.teacher_id ? teacherMap[first.teacher_id] : undefined;
      const modality = first.modality || first.type || 'presencial';
      const valorDefault = getTeacherValorByModality(teacher, modality);
      const override = overrides[overrideKey] ?? null;
      const valorUnit = override != null ? override : (valorDefault ?? 0);
      const occurrences = buildAgendaOccurrenceStatuses(group, agendaStatusOptions, { eventIdsWithAttendance });
      const rep = group.length;
      const aulasDadas = occurrences.filter((o) => o.isGiven).length;
      const dates = group.map((ev) => new Date(ev.start_time).getTime());
      const minDate = Math.min(...dates);
      const maxDate = Math.max(...dates);

      result.push({
        id: overrideKey,
        overrideKey,
        source: 'agenda',
        agendaEvents: group,
        title: first.title,
        courseId: first.course_id || '',
        courseName: first.course_id ? courseMap[first.course_id] || '—' : '—',
        disciplinaId: first.disciplina_id || '',
        disciplinaName: first.disciplina_id ? disciplinaMap[first.disciplina_id] || '—' : '—',
        turmaId: first.turma_id || '',
        turmaName: first.turma_id ? turmaMap[first.turma_id] || '—' : '—',
        professorId: first.teacher_id || '',
        professorName: teacher?.name || '—',
        modality,
        date: minDate,
        endDate: maxDate,
        repetitions: rep,
        valorUnitDefault: valorDefault,
        valorOverride: override,
        valorUnitEffective: valorUnit,
        valorTotalPrevisto: valorUnit * rep,
        valorTotalCalculado: valorUnit * aulasDadas,
        aulasDadas,
        aulasNaoDadas: rep - aulasDadas,
        occurrences,
      });
    }

    return result.sort((a, b) => a.date - b.date);
  }, [
    lessons,
    events,
    teachers,
    overrides,
    courseMap,
    turmaMap,
    disciplinaMap,
    agendaStatusOptions,
    teacherMap,
    teacherNameById,
    eventIdsWithAttendance,
  ]);

  const baseFilteredRows = rows.filter((r) => {
    if (filterDataInicial) {
      const filterStart = new Date(filterDataInicial + 'T00:00:00').getTime();
      const rowEnd = r.endDate || r.date;
      if (rowEnd < filterStart) return false;
    }
    if (filterDataFinal) {
      const filterEnd = new Date(filterDataFinal + 'T23:59:59.999').getTime();
      if (r.date > filterEnd) return false;
    }
    if (filterCurso && r.courseId !== filterCurso) return false;
    if (filterDisciplina && r.disciplinaId !== filterDisciplina) return false;
    if (filterProfessor && r.professorId !== filterProfessor) return false;
    if (filterTurma && r.turmaId !== filterTurma) return false;
    if (filterOrigem === 'planning' && r.source !== 'planning') return false;
    if (filterOrigem === 'agenda' && r.source !== 'agenda') return false;
    if (filterOrigem === 'transfer' && r.source !== 'transfer') return false;
    if (filterModalidade) {
      const mod = (r.modality || 'presencial').toLowerCase().replace(/[íi]/g, 'i');
      if (filterModalidade === 'presencial' && mod !== 'presencial') return false;
      if (filterModalidade === 'online' && mod !== 'online') return false;
      if (filterModalidade === 'hibrido' && mod !== 'hibrido') return false;
    }
    return true;
  });

  const filteredRows = applyStatusFilterToRows(baseFilteredRows, filterStatus);

  const totalPrevisto = filteredRows
    .filter((r) => r.source !== 'transfer')
    .reduce((s, r) => s + r.valorTotalPrevisto, 0);
  const totalCalculado = filteredRows.reduce((s, r) => s + r.valorTotalCalculado, 0);

  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth() + 1;
  const nextMonth =
    now.getMonth() === 11
      ? { year: now.getFullYear() + 1, month: 1 }
      : { year: now.getFullYear(), month: now.getMonth() + 2 };

  const financeStats = useMemo(() => {
    const overlapsPeriod = (r: FinanceRow, startStr: string, endStr: string) => {
      const rowEnd = r.endDate || r.date;
      const start = new Date(startStr + 'T00:00:00').getTime();
      const end = new Date(endStr + 'T23:59:59').getTime();
      return rowEnd >= start && r.date <= end;
    };
    const sum = (list: FinanceRow[]) => ({
      previsto: list.filter((r) => r.source !== 'transfer').reduce((s, r) => s + r.valorTotalPrevisto, 0),
      calculado: list.reduce((s, r) => s + r.valorTotalCalculado, 0),
    });
    const thisMonthStart = `${thisYear}-${String(thisMonth).padStart(2, '0')}-01`;
    const thisMonthEnd = new Date(thisYear, thisMonth, 0).toISOString().slice(0, 10);
    const nextMonthStart = `${nextMonth.year}-${String(nextMonth.month).padStart(2, '0')}-01`;
    const nextMonthEnd = new Date(nextMonth.year, nextMonth.month, 0).toISOString().slice(0, 10);
    return {
      thisMonth: sum(rows.filter((r) => overlapsPeriod(r, thisMonthStart, thisMonthEnd))),
      nextMonth: sum(rows.filter((r) => overlapsPeriod(r, nextMonthStart, nextMonthEnd))),
      year: sum(rows.filter((r) => overlapsPeriod(r, `${thisYear}-01-01`, `${thisYear}-12-31`))),
    };
  }, [rows, thisYear, thisMonth, nextMonth.year, nextMonth.month]);

  const applyCardFilter = (type: 'this_month' | 'next_month' | 'year') => {
    if (type === 'this_month') {
      const start = `${thisYear}-${String(thisMonth).padStart(2, '0')}-01`;
      const end = new Date(thisYear, thisMonth, 0).toISOString().slice(0, 10);
      setFilterDataInicial(start);
      setFilterDataFinal(end);
      setCardFilter('this_month');
      setCustomMonth('');
    } else if (type === 'next_month') {
      const start = `${nextMonth.year}-${String(nextMonth.month).padStart(2, '0')}-01`;
      const end = new Date(nextMonth.year, nextMonth.month, 0).toISOString().slice(0, 10);
      setFilterDataInicial(start);
      setFilterDataFinal(end);
      setCardFilter('next_month');
      setCustomMonth('');
    } else if (type === 'year') {
      setFilterDataInicial(`${thisYear}-01-01`);
      setFilterDataFinal(`${thisYear}-12-31`);
      setCardFilter('year');
      setCustomMonth('');
    }
  };

  const handleCustomMonthChange = (yyyyMm: string) => {
    setCustomMonth(yyyyMm);
    if (yyyyMm) {
      const [y, m] = yyyyMm.split('-').map(Number);
      const start = `${y}-${String(m).padStart(2, '0')}-01`;
      const end = new Date(y, m, 0).toISOString().slice(0, 10);
      setFilterDataInicial(start);
      setFilterDataFinal(end);
      setCardFilter('custom');
    } else {
      setCardFilter(null);
    }
  };

  const uniqueCourses = Array.from(
    new Map(rows.map((r) => [r.courseId, { id: r.courseId, name: r.courseName || '—' }])).values()
  ).filter((c) => c.id);
  const uniqueDisciplinas = Array.from(
    new Map(rows.map((r) => [r.disciplinaId, { id: r.disciplinaId, name: r.disciplinaName || '—' }])).values()
  ).filter((d) => d.id);
  const uniqueTurmas = Array.from(
    new Map(rows.map((r) => [r.turmaId, { id: r.turmaId, name: r.turmaName || '—' }])).values()
  ).filter((t) => t.id);
  const uniqueProfessores = Array.from(
    new Map(
      rows
        .filter((r) => r.professorId)
        .map((r) => [r.professorId, { id: r.professorId, name: r.professorName || '—' }])
    ).values()
  );

  const handleSetOverride = async (row: FinanceRow, value: number) => {
    if (value <= 0) return handleClearOverride(row);
    setSavingId(row.id);
    const res =
      row.source === 'planning'
        ? await setPlanningLessonFinanceOverride(row.overrideKey, value)
        : await setAgendaFinanceOverride(row.overrideKey, value); // agenda e transferência
    setSavingId(null);
    if (res.ok) {
      setOverrides((prev) => ({ ...prev, [row.overrideKey]: value }));
      setEditingOverrideId(null);
      setEditingOverrideValue('');
    } else {
      alert('Erro ao salvar valor: ' + (res.error || 'Erro desconhecido'));
    }
  };

  const handleClearOverride = async (row: FinanceRow) => {
    setSavingId(row.id);
    const res =
      row.source === 'planning'
        ? await clearPlanningLessonFinanceOverride(row.overrideKey)
        : await clearAgendaFinanceOverride(row.overrideKey);
    setSavingId(null);
    if (res.ok) {
      setOverrides((prev) => {
        const next = { ...prev };
        delete next[row.overrideKey];
        return next;
      });
      setEditingOverrideId(null);
      setEditingOverrideValue('');
    } else {
      alert('Erro ao remover valor: ' + (res.error || 'Erro desconhecido'));
    }
  };

  const startEditOverride = (row: FinanceRow) => {
    setEditingOverrideId(row.id);
    setEditingOverrideValue(row.valorOverride != null ? String(row.valorOverride) : String(row.valorUnitDefault ?? ''));
  };

  const exportDateOptions = {
    dateFrom: filterDataInicial || undefined,
    dateTo: filterDataFinal || undefined,
  };
  const hasExportDateFilter = !!(exportDateOptions.dateFrom || exportDateOptions.dateTo);

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const detailRows = buildFinanceExportDetailRows(filteredRows, events, exportDateOptions);
    const exportPrevisto = hasExportDateFilter
      ? detailRows.reduce((s, r) => s + r.valorUnit, 0)
      : totalPrevisto;
    const exportCalculado = hasExportDateFilter
      ? detailRows.filter((r) => r.isGiven).reduce((s, r) => s + r.valorCalculado, 0)
      : totalCalculado;
    const headers = [
      'Origem',
      'Data',
      'Hora',
      'Título',
      'Curso',
      'Disciplina',
      'Turma',
      'Professor',
      'Tipo de aula',
      'Status (agenda)',
      'Valor unit. professor',
      'Valor calculado',
      'Conta no cálculo',
    ];
    const dataRows = detailRows.map((r) => [
      r.origin,
      r.date,
      r.time,
      r.title,
      r.courseName,
      r.disciplinaName,
      r.turmaName,
      r.professorName,
      r.modality,
      r.status,
      fmt.format(r.valorUnit),
      r.isGiven ? fmt.format(r.valorCalculado) : '0,00',
      r.isGiven ? 'Sim' : 'Não',
    ]);
    const summaryRows = [
      [],
      ['Resumo do período filtrado'],
      ['Total previsto', fmt.format(exportPrevisto)],
      ['Total calculado (aulas dadas)', fmt.format(exportCalculado)],
      ['Aulas exportadas', String(detailRows.length)],
      ['Aulas dadas', String(detailRows.filter((r) => r.isGiven).length)],
    ];
    const csv =
      BOM +
      [
        headers.join(';'),
        ...dataRows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')),
        ...summaryRows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')),
      ].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `planejamento_financeiro_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const pageW = doc.internal.pageSize.width;
    const pageH = doc.internal.pageSize.height;
    const margin = 10;
    let y = 18;
    const detailRows = buildFinanceExportDetailRows(filteredRows, events, exportDateOptions);
    const exportPrevisto = hasExportDateFilter
      ? detailRows.reduce((s, r) => s + r.valorUnit, 0)
      : totalPrevisto;
    const exportCalculado = hasExportDateFilter
      ? detailRows.filter((r) => r.isGiven).reduce((s, r) => s + r.valorCalculado, 0)
      : totalCalculado;

    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, pageW, 32, 'F');
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 32, pageW, 3, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Planejamento Financeiro', pageW / 2, 14, { align: 'center' });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Período: ${filterDataInicial || '—'} a ${filterDataFinal || '—'} · Previsto: R$ ${fmt.format(exportPrevisto)} · Calculado: R$ ${fmt.format(exportCalculado)}`,
      pageW / 2,
      22,
      { align: 'center' }
    );
    doc.setFontSize(7);
    doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, margin, 29);

    y = 42;
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total previsto: R$ ${fmt.format(exportPrevisto)}`, margin, y);
    doc.text(`Total calculado: R$ ${fmt.format(exportCalculado)}`, margin + 95, y);
    doc.text(`Aulas: ${detailRows.length} (${detailRows.filter((r) => r.isGiven).length} dadas)`, margin + 190, y);
    y += 8;

    const colWidths = [16, 18, 22, 34, 22, 22, 20, 26, 16, 28, 18, 18];
    const headers = [
      'Origem',
      'Data',
      'Hora',
      'Título',
      'Curso',
      'Disciplina',
      'Turma',
      'Professor',
      'Tipo',
      'Status',
      'Valor unit.',
      'Calc.',
    ];

    const drawTableHeader = () => {
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 3, pageW - 2 * margin, 7, 'F');
      let x = margin;
      headers.forEach((h, i) => {
        doc.text(h, x + 1, y + 1);
        x += colWidths[i];
      });
      y += 8;
      doc.setFont('helvetica', 'normal');
    };

    drawTableHeader();

    detailRows.forEach((r) => {
      if (y > pageH - 14) {
        doc.addPage();
        y = 14;
        drawTableHeader();
      }
      const cells = [
        r.origin.slice(0, 12),
        r.date,
        r.time.slice(0, 14),
        r.title.slice(0, 22),
        r.courseName.slice(0, 14),
        r.disciplinaName.slice(0, 14),
        r.turmaName.slice(0, 12),
        r.professorName.slice(0, 18),
        r.modality.slice(0, 8),
        r.status.slice(0, 20),
        fmt.format(r.valorUnit),
        r.isGiven ? fmt.format(r.valorCalculado) : '—',
      ];
      let x = margin;
      cells.forEach((cell, i) => {
        doc.text(cell, x + 1, y + 1);
        x += colWidths[i];
      });
      y += 6;
    });

    doc.save(`planejamento_financeiro_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const clearFilters = () => {
    setFilterDataInicial('');
    setFilterDataFinal('');
    setFilterCurso('');
    setFilterDisciplina('');
    setFilterProfessor('');
    setFilterTurma('');
    setFilterModalidade('');
    setFilterStatus('');
    setFilterOrigem('all');
    setCardFilter(null);
    setCustomMonth('');
  };

  const monthOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [];
    const start = new Date(thisYear - 1, 0, 1);
    const end = new Date(thisYear + 1, 11, 1);
    for (let d = new Date(start); d <= end; d.setMonth(d.getMonth() + 1)) {
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const val = `${y}-${String(m).padStart(2, '0')}`;
      const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      opts.push({ value: val, label: `${monthNames[m - 1]}/${y}` });
    }
    return opts;
  }, [thisYear]);

  const hasActiveFilters =
    filterDataInicial ||
    filterDataFinal ||
    filterCurso ||
    filterDisciplina ||
    filterProfessor ||
    filterTurma ||
    filterModalidade ||
    filterStatus ||
    filterOrigem !== 'all';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Planejamento Financeiro</h1>
        <p className="text-sm text-gray-600 max-w-2xl">
          Valores com base nos planejamentos, aulas da Agenda e transferências entre professores. O{' '}
          <strong>Total previsto</strong> considera todas as aulas planejadas; o{' '}
          <strong>Total calculado</strong> considera aulas com status &quot;Aula dada&quot; ou com frequência
          já lançada, inclusive transferidas para outro professor.
        </p>
      </div>

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => applyCardFilter('this_month')}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${cardFilter === 'this_month' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-gray-200 bg-white hover:border-amber-200'}`}
            >
              <div className="text-lg font-bold text-amber-700">{fmt.format(financeStats.thisMonth.calculado)}</div>
              <div className="text-xs text-gray-500">Calculado este mês</div>
              <div className="text-xs text-gray-400 mt-1">Previsto: {fmt.format(financeStats.thisMonth.previsto)}</div>
            </button>
            <button
              type="button"
              onClick={() => applyCardFilter('next_month')}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${cardFilter === 'next_month' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-gray-200 bg-white hover:border-amber-200'}`}
            >
              <div className="text-lg font-bold text-amber-700">{fmt.format(financeStats.nextMonth.calculado)}</div>
              <div className="text-xs text-gray-500">Calculado mês que vem</div>
              <div className="text-xs text-gray-400 mt-1">Previsto: {fmt.format(financeStats.nextMonth.previsto)}</div>
            </button>
            <button
              type="button"
              onClick={() => applyCardFilter('year')}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${cardFilter === 'year' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-gray-200 bg-white hover:border-amber-200'}`}
            >
              <div className="text-lg font-bold text-amber-700">{fmt.format(financeStats.year.calculado)}</div>
              <div className="text-xs text-gray-500">Calculado no ano</div>
              <div className="text-xs text-gray-400 mt-1">Previsto: {fmt.format(financeStats.year.previsto)}</div>
            </button>
            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <label className="block text-xs text-gray-500 mb-1">Escolher mês</label>
              <select
                value={customMonth}
                onChange={(e) => handleCustomMonthChange(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              >
                <option value="">Selecionar...</option>
                {monthOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Data inicial</label>
            <input
              type="date"
              value={filterDataInicial}
              onChange={(e) => setFilterDataInicial(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Data final</label>
            <input
              type="date"
              value={filterDataFinal}
              onChange={(e) => setFilterDataFinal(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Origem</label>
            <select
              value={filterOrigem}
              onChange={(e) => setFilterOrigem(e.target.value as 'all' | 'planning' | 'agenda' | 'transfer')}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
            >
              <option value="all">Todas</option>
              <option value="planning">Planejamento</option>
              <option value="agenda">Agenda</option>
              <option value="transfer">Aula transferida</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Curso</label>
            <select
              value={filterCurso}
              onChange={(e) => setFilterCurso(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            >
              <option value="">Todos</option>
              {uniqueCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Disciplina</label>
            <select
              value={filterDisciplina}
              onChange={(e) => setFilterDisciplina(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            >
              <option value="">Todas</option>
              {uniqueDisciplinas.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Professor</label>
            <select
              value={filterProfessor}
              onChange={(e) => setFilterProfessor(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            >
              <option value="">Todos</option>
              {uniqueProfessores.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Turma</label>
            <select
              value={filterTurma}
              onChange={(e) => setFilterTurma(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
            >
              <option value="">Todas</option>
              {uniqueTurmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Modalidade</label>
            <select
              value={filterModalidade}
              onChange={(e) => setFilterModalidade(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[100px]"
            >
              <option value="">Todas</option>
              <option value="presencial">Presencial</option>
              <option value="online">Online</option>
              <option value="hibrido">Híbrido</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Status da aula</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as FinanceStatusFilter)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-3 py-1.5 border border-gray-300 rounded text-sm hover:bg-gray-50"
            >
              Limpar filtros
            </button>
          )}
          {filteredRows.length > 0 && (
            <>
              <button
                type="button"
                onClick={exportCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar CSV
              </button>
              <button
                type="button"
                onClick={exportPDF}
                className="px-4 py-2 bg-blue-100 text-blue-800 rounded-lg hover:bg-blue-200 text-sm font-medium"
              >
                📄 Exportar PDF
              </button>
            </>
          )}
        </div>
        {hasActiveFilters && (
          <p className="text-xs text-gray-500 mt-2">
            Exibindo {filteredRows.length} de {rows.length} item(ns)
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <p className="text-sm text-gray-700">
            <strong>Total previsto{hasActiveFilters ? ' (filtrado)' : ''}:</strong>{' '}
            <span className="text-lg font-semibold text-gray-900">{fmt.format(totalPrevisto)}</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">Soma de todas as aulas previstas (dadas e não dadas).</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-sm text-gray-700">
            <strong>Total calculado{hasActiveFilters ? ' (filtrado)' : ''}:</strong>{' '}
            <span className="text-lg font-semibold text-green-800">{fmt.format(totalCalculado)}</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Aulas com status &quot;Aula dada&quot; ou frequência lançada, incluindo transferências.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase w-8" />
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Origem</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Data inicial</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Data final</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Título</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Curso</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Disciplina</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Turma</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Professor</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Modalidade</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 uppercase">Nº aulas</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 uppercase">Dadas</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 uppercase">Valor unit.</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 uppercase">Total previsto</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 uppercase">Total calculado</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase">Valor diferenciado</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={16} className="px-4 py-8 text-center text-gray-500">
                    {rows.length === 0
                      ? 'Nenhum item encontrado. Cadastre planejamentos com professor selecionado ou crie aulas na Agenda.'
                      : 'Nenhum item corresponde aos filtros. Tente alterar ou limpar os filtros.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const givenOccurrences = row.occurrences.filter((o) => o.isGiven);
                  const pendingOccurrences = row.occurrences.filter((o) => !o.isGiven);
                  const transferredOccurrences = row.occurrences.filter((o) => o.isTransferred);
                  const hasExpandable = row.occurrences.length > 0;
                  const isExpanded = expandedRowId === row.id;
                  const rowTint =
                    row.source === 'transfer'
                      ? 'bg-purple-50/40'
                      : transferredOccurrences.length > 0
                        ? 'bg-orange-50/30'
                        : row.aulasNaoDadas > 0
                          ? 'bg-red-50/30'
                          : '';
                  return (
                    <React.Fragment key={row.id}>
                      <tr className={`hover:bg-gray-50 ${rowTint}`}>
                        <td className="px-3 py-2 text-sm">
                          {hasExpandable && (
                            <button
                              type="button"
                              onClick={() => setExpandedRowId(isExpanded ? null : row.id)}
                              className="text-gray-500 hover:text-gray-800"
                              title="Ver detalhes das aulas"
                            >
                              {isExpanded ? '▼' : '▶'}
                            </button>
                          )}
                        </td>
                        <td className="px-3 py-2 text-sm">
                          {row.source === 'agenda' ? (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                              title="Criado diretamente na Agenda"
                            >
                              📅 Agenda
                            </span>
                          ) : row.source === 'transfer' ? (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                              title={`Transferida do planejamento de ${row.originalProfessorName || 'outro professor'}`}
                            >
                              ↔️ Transferida
                            </span>
                          ) : (
                            <span className="text-xs text-gray-500">Planejamento</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-700 whitespace-nowrap">{formatDateNum(row.date)}</td>
                        <td className="px-3 py-2 text-sm text-gray-700 whitespace-nowrap">{formatDateNum(row.endDate)}</td>
                        <td className="px-3 py-2 text-sm text-gray-900">
                          <div>{row.title}</div>
                          {row.source === 'transfer' && row.originalProfessorName && (
                            <div className="text-xs text-purple-700 mt-0.5">
                              Do planejamento de {row.originalProfessorName}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-700">{row.courseName || '—'}</td>
                        <td className="px-3 py-2 text-sm text-gray-700">{row.disciplinaName || '—'}</td>
                        <td className="px-3 py-2 text-sm text-gray-700">{row.turmaName || '—'}</td>
                        <td className="px-3 py-2 text-sm text-gray-700">{row.professorName || '—'}</td>
                        <td className="px-3 py-2 text-sm text-gray-700 capitalize">{modalityLabel(row.modality)}</td>
                        <td className="px-3 py-2 text-sm text-right text-gray-700">{row.repetitions}</td>
                        <td className="px-3 py-2 text-sm text-right">
                          <span className={row.aulasDadas === row.repetitions ? 'text-green-700 font-medium' : 'text-amber-700'}>
                            {row.aulasDadas}/{row.repetitions}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-sm text-right text-gray-700">
                          {row.valorOverride != null ? (
                            <span className="text-amber-700" title="Valor customizado">
                              {fmt.format(row.valorUnitEffective)}
                            </span>
                          ) : (
                            fmt.format(row.valorUnitEffective)
                          )}
                        </td>
                        <td className="px-3 py-2 text-sm text-right text-gray-700">{fmt.format(row.valorTotalPrevisto)}</td>
                        <td className="px-3 py-2 text-sm text-right font-medium text-green-800">
                          {fmt.format(row.valorTotalCalculado)}
                        </td>
                        <td className="px-3 py-2 text-sm">
                          {editingOverrideId === row.id ? (
                            <div className="flex items-center gap-2 flex-wrap">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editingOverrideValue}
                                onChange={(e) => setEditingOverrideValue(e.target.value)}
                                className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const v = parseFloat(editingOverrideValue.replace(',', '.'));
                                  if (!Number.isNaN(v) && v > 0) handleSetOverride(row, v);
                                }}
                                disabled={savingId === row.id}
                                className="px-2 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-50"
                              >
                                {savingId === row.id ? '...' : 'Salvar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleClearOverride(row)}
                                disabled={savingId === row.id}
                                className="px-2 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600"
                              >
                                Remover
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingOverrideId(null);
                                  setEditingOverrideValue('');
                                }}
                                className="px-2 py-1 border border-gray-300 rounded text-xs hover:bg-gray-100"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditOverride(row)}
                              className="text-orange-600 hover:text-orange-800 text-sm font-medium"
                            >
                              {row.valorOverride != null
                                ? `Editar (${fmt.format(row.valorOverride)})`
                                : 'Usar valor diferenciado'}
                            </button>
                          )}
                        </td>
                      </tr>
                      {isExpanded && hasExpandable && (
                        <tr
                          className={
                            row.source === 'transfer'
                              ? 'bg-purple-50/50'
                              : pendingOccurrences.length > 0
                                ? 'bg-amber-50/40'
                                : 'bg-green-50/40'
                          }
                        >
                          <td colSpan={16} className="px-6 py-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-700">
                              <div>
                                <strong
                                  className={
                                    row.source === 'transfer' ? 'text-purple-800' : 'text-amber-800'
                                  }
                                >
                                  {row.source === 'transfer'
                                    ? `Aulas transferidas pendentes (${pendingOccurrences.length})`
                                    : `Aulas não contabilizadas (${pendingOccurrences.length})`}
                                </strong>
                                <FinanceOccurrenceList
                                  occurrences={pendingOccurrences}
                                  rowId={row.id}
                                  emptyLabel="Nenhuma aula pendente."
                                />
                              </div>
                              <div>
                                <strong className="text-green-800">
                                  {row.source === 'transfer'
                                    ? `Aulas transferidas já dadas (${givenOccurrences.length})`
                                    : `Aulas já dadas (${givenOccurrences.length})`}
                                </strong>
                                <FinanceOccurrenceList
                                  occurrences={givenOccurrences}
                                  rowId={row.id}
                                  emptyLabel="Nenhuma aula contabilizada ainda."
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
