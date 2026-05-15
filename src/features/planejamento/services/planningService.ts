import type { 
  PlanningLesson, 
  PlanningInterest, 
  PlanningFilters,
  PlanningStats,
  VoteEntry 
} from '../types';

function normalizeVotes(raw: unknown): PlanningLesson['votes'] {
  if (!raw || typeof raw !== 'object') return {};
  const out: { [userId: string]: VoteEntry } = {};
  for (const [userId, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val === 'string') {
      out[userId] = { professorId: val };
    } else if (val && typeof val === 'object' && 'professorId' in (val as VoteEntry)) {
      const v = val as VoteEntry;
      out[userId] = { professorId: v.professorId, comment: v.comment, voterName: v.voterName, votedAt: v.votedAt };
    }
  }
  return out;
}
import { supabase } from '../../../lib/supabase';
import { uid } from '../../../lib/storage';
import { getTeachers, getCourses, getTurmas, getDisciplinas, getRooms, getEvents, upsertEvent, deleteEvent, getHolidays, findHolidayBlockingDate } from '../../../lib/supabaseService';
import { msToLocalYmd, planningDateFromDb } from '../utils/computeRecurrenceEndDate';

/** UUID/texto: compara ignorando caixa e hífens (evita auto-conflito URL vs PostgREST). */
function entityIdsEqual(a: unknown, b: unknown): boolean {
  if (a == null || b == null) return false;
  const norm = (x: unknown) => String(x).replace(/-/g, '').toLowerCase();
  return norm(a) === norm(b);
}

export type ProfessorConflictItem = { type: 'agenda'; id: string; title: string; start: number; end: number } | { type: 'planejamento'; id: string; title: string; date: number; startTime: string; endTime: string };
type AgendaGenerationSummary = {
  firstId: string | null;
  createdCount: number;
  targetCount: number;
  skippedBlockedDates: string[];
};

// Verifica conflitos do professor na Agenda (Supabase) e em outras aulas do Planejamento já com professor selecionado
async function checkProfessorConflicts(
  professorId: string,
  date: number,
  startTime: string,
  endTime: string,
  excludeLessonId?: string,
  excludeAgendaEventIds?: string[]
): Promise<{ hasConflicts: boolean; conflicts: ProfessorConflictItem[] }> {
  try {
    const startDate = new Date(date);
    const [startHour, startMin] = startTime.split(':').map(Number);
    startDate.setHours(startHour, startMin, 0, 0);
    const endDate = new Date(date);
    const [endHour, endMin] = endTime.split(':').map(Number);
    endDate.setHours(endHour, endMin, 0, 0);
    const startMs = startDate.getTime();
    const endMs = endDate.getTime();

    const conflicts: ProfessorConflictItem[] = [];
    const skipAgendaIds = new Set(
      (excludeAgendaEventIds || []).filter(Boolean).map((x) => String(x).replace(/-/g, '').toLowerCase())
    );

    // 1) Eventos da Agenda (Supabase)
    const agendaEvents = await getEvents();
    for (const ev of agendaEvents) {
      if (ev.status === 'cancelado' || !entityIdsEqual(ev.teacher_id, professorId)) continue;
      if (skipAgendaIds.has(String(ev.id).replace(/-/g, '').toLowerCase())) continue;
      const evStart = new Date(ev.start_time).getTime();
      const evEnd = new Date(ev.end_time).getTime();
      if (startMs < evEnd && endMs > evStart) {
        conflicts.push({ type: 'agenda', id: ev.id, title: ev.title, start: evStart, end: evEnd });
      }
    }

    // 2) Outras aulas do Planejamento com o mesmo professor (mesma data/horário)
    const { data: lessonsData } = await supabase
      .from('planning_lessons')
      .select('id, title, date, start_time, end_time, professor_selecionado_id')
      .eq('professor_selecionado_id', professorId);
    const otherLessons = (lessonsData || []).filter((l: any) => !entityIdsEqual(l.id, excludeLessonId));
    for (const l of otherLessons) {
      const lessonDate = l.date ? planningDateFromDb(l.date) : 0;
      const d = new Date(lessonDate);
      const [sh, sm] = (l.start_time || '08:00').split(':').map(Number);
      const [eh, em] = (l.end_time || '09:00').split(':').map(Number);
      d.setHours(sh, sm, 0, 0);
      const otherStart = d.getTime();
      const dEnd = new Date(lessonDate);
      dEnd.setHours(eh, em, 0, 0);
      const otherEnd = dEnd.getTime();
      if (startMs < otherEnd && endMs > otherStart) {
        conflicts.push({
          type: 'planejamento',
          id: l.id,
          title: l.title || 'Aula',
          date: lessonDate,
          startTime: l.start_time || '08:00',
          endTime: l.end_time || '09:00'
        });
      }
    }

    return { hasConflicts: conflicts.length > 0, conflicts };
  } catch (error) {
    console.error('Erro ao verificar conflitos:', error);
    return { hasConflicts: false, conflicts: [] };
  }
}

// Gera as datas de cada ocorrência para aula recorrente (mesma lógica do Planejamento)
function getRecurrenceOccurrences(lesson: PlanningLesson): { start: Date; end: Date }[] {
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

  // Se não tiver dias selecionados, usa o dia da semana da data inicial (ex.: aula só às quartas)
  const selectedDays = (lesson.weekDays?.length)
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

// Cria um ou vários eventos na agenda (recorrência = várias ocorrências)
async function createAgendaEvents(lesson: PlanningLesson): Promise<AgendaGenerationSummary | null> {
  try {
    if (!lesson.professorSelecionadoId || !lesson.startTime || !lesson.endTime) {
      return null;
    }

    const modality = (lesson.modality ?? 'presencial') as 'presencial' | 'online' | 'hibrido';
    let online_link: string | undefined;
    if (modality === 'online' || modality === 'hibrido') {
      const teachers = await getTeachers();
      const professor = teachers.find(t => t.id === lesson.professorSelecionadoId);
      online_link = professor?.meet_link ?? undefined;
    }

    const occurrences = getRecurrenceOccurrences(lesson);
    const holidays = await getHolidays();
    const agendaEvents = await getEvents();
    for (const { start, end } of occurrences) {
      const dateStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      const blocked = findHolidayBlockingDate(dateStr, holidays);
      if (blocked) continue;
      const startMs = start.getTime();
      const endMs = end.getTime();
      const hasConflict = agendaEvents.some((ev) => {
        if (ev.status === 'cancelado' || ev.teacher_id !== lesson.professorSelecionadoId) return false;
        const evStart = new Date(ev.start_time).getTime();
        const evEnd = new Date(ev.end_time).getTime();
        return startMs < evEnd && endMs > evStart;
      });
      if (hasConflict) {
        throw new Error('O professor já está ocupado em um dos horários desta aula na Agenda. Corrija a data/horário ou escolha outro professor.');
      }
    }

    const skippedBlockedDates: string[] = [];
    let firstId: string | null = null;
    let createdCount = 0;
    for (const { start, end } of occurrences) {
      const dateStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      const blocked = findHolidayBlockingDate(dateStr, holidays);
      if (blocked) {
        const reason = `${blocked.type === 'feriado' ? 'Feriado' : 'Período de Férias'}: ${blocked.name}`;
        const label = `${start.toLocaleDateString('pt-BR')} (${reason})`;
        if (!skippedBlockedDates.includes(label)) skippedBlockedDates.push(label);
        continue;
      }
      const event = {
        title: lesson.title,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        modality,
        teacher_id: lesson.professorSelecionadoId,
        course_id: lesson.courseId,
        turma_id: lesson.turmaId,
        disciplina_id: lesson.disciplinaId,
        room_id: lesson.roomId,
        online_link,
        status: 'agendado' as const
      };
      const result = await upsertEvent(event);
      if (result?.id && !firstId) firstId = result.id;
      if (result?.id) createdCount++;
    }

    if (!firstId) return null;
    const targetCount = occurrences.length;
    return { firstId, createdCount, targetCount, skippedBlockedDates };
  } catch (error) {
    console.error('Erro ao criar eventos na agenda:', error);
    return null;
  }
}

// Função para obter professores elegíveis para uma disciplina (aceita status 'ativo' ou 'active' do banco)
async function getEligibleProfessors(disciplinaId: string): Promise<string[]> {
  const teachers = await getTeachers();
  const eligibleTeachers = teachers
    .filter(teacher => 
      (teacher.status === 'ativo' || (teacher as { status?: string }).status === 'active') &&
      teacher.specialties &&
      teacher.specialties.includes(disciplinaId)
    )
    .map(teacher => teacher.id);
  
  return eligibleTeachers;
}

// Serviços de Planejamento de Aulas
export const planningService = {
  checkProfessorConflicts,

  checkLessonConflicts: async (lessonId: string): Promise<{ hasConflicts: boolean; conflicts: ProfessorConflictItem[] }> => {
    try {
      const lesson = await planningService.getLesson(lessonId);
      if (!lesson || !lesson.professorSelecionadoId || !lesson.startTime || !lesson.endTime) {
        return { hasConflicts: false, conflicts: [] };
      }

      const occurrences = getRecurrenceOccurrences(lesson);
      const collected: ProfessorConflictItem[] = [];
      const seen = new Set<string>();

      for (const occ of occurrences) {
        const result = await checkProfessorConflicts(
          lesson.professorSelecionadoId,
          occ.start.getTime(),
          lesson.startTime,
          lesson.endTime,
          lesson.id,
          lesson.agendaEventId ? [lesson.agendaEventId] : undefined
        );
        for (const c of result.conflicts) {
          const key = `${c.type}:${c.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          collected.push(c);
        }
      }

      return { hasConflicts: collected.length > 0, conflicts: collected };
    } catch (error) {
      console.error('Erro ao verificar conflitos da aula:', error);
      return { hasConflicts: false, conflicts: [] };
    }
  },

  // Listar planejamentos
  listLessons: async (filters?: PlanningFilters): Promise<PlanningLesson[]> => {
    try {
      const { data, error } = await supabase
        .from('planning_lessons')
        .select('*')
        .order('date');
      
      if (error) throw error;
      
      const [courses, turmas, disciplinas, roomsList] = await Promise.all([getCourses(), getTurmas(), getDisciplinas(), getRooms()]);
      let lessons: PlanningLesson[] = (data || []).map((item: any) => {
        const courseId = item.course_id || '';
        const turmaId = item.turma_id || '';
        const disciplinaId = item.disciplina_id || '';
        const roomNameResolved = item.room_name || (item.room_id && roomsList?.find((r: { id: string }) => r.id === item.room_id)?.name) || '';
        return {
          id: item.id,
          title: item.title,
          description: item.description,
          disciplinaId,
          disciplinaName: item.disciplina_name || disciplinas.find((d: any) => d.id === disciplinaId)?.name || '',
          turmaId,
          turmaName: item.turma_name || turmas.find((t: any) => t.id === turmaId)?.name || '',
          courseId,
          courseName: item.course_name || courses.find((c: any) => c.id === courseId)?.name || '',
          date: item.date ? planningDateFromDb(item.date) : Date.now(),
          endDate: item.end_date ? planningDateFromDb(item.end_date) : Date.now(),
          duration: item.duration || 90,
          startTime: item.start_time,
          endTime: item.end_time,
      roomId: item.room_id,
      roomName: roomNameResolved,
      modality: (item.modality as PlanningLesson['modality']) || 'presencial',
      location: item.location,
      requirements: item.requirements,
      status: item.status || 'em_selecao',
          hasRecurrence: item.has_recurrence ?? false,
          repetitions: item.repetitions ?? 1,
          weekDays: Array.isArray(item.week_days) ? item.week_days : (item.week_days ? [item.week_days] : []),
          recurrenceType: item.recurrence_type === 'weekend' ? 'weekend' : 'weekly',
          eligibleProfessors: item.eligible_professors || [],
          professorSelecionadoId: item.professor_selecionado_id,
          professorSelecionadoName: item.professor_selecionado_name,
          createdBy: item.created_by,
          createdByName: item.created_by_name,
          createdAt: item.created_at ? new Date(item.created_at).getTime() : Date.now(),
          updatedAt: item.updated_at ? new Date(item.updated_at).getTime() : Date.now(),
          agendaEventId: item.agenda_event_id ?? undefined,
          interests: item.interests || [],
          votes: normalizeVotes(item.votes) || {},
          totalVagas: item.total_vagas != null ? Number(item.total_vagas) : undefined,
          vagasDisponiveis: item.vagas_disponiveis != null ? Number(item.vagas_disponiveis) : undefined
        };
      });
      
      // Aplicar filtros
      if (filters) {
        if (filters.disciplinaId) lessons = lessons.filter(l => l.disciplinaId === filters.disciplinaId);
        if (filters.turmaId) lessons = lessons.filter(l => l.turmaId === filters.turmaId);
        if (filters.courseId) lessons = lessons.filter(l => l.courseId === filters.courseId);
        if (filters.status) lessons = lessons.filter(l => l.status === filters.status);
        if (filters.startDate) lessons = lessons.filter(l => l.date >= filters.startDate!);
        if (filters.endDate) lessons = lessons.filter(l => l.date <= filters.endDate!);
        if (filters.professorId) lessons = lessons.filter(l => l.eligibleProfessors.includes(filters.professorId!));
      }
      
      return lessons.sort((a, b) => a.date - b.date);
    } catch (error) {
      console.error('Erro ao listar planejamentos:', error);
      return [];
    }
  },

  // Criar novo planejamento
  createLesson: async (lesson: Partial<PlanningLesson> & { disciplinaId: string; title: string; date: number }): Promise<PlanningLesson> => {
    let eligibleProfessors = lesson.eligibleProfessors || [];
    if (eligibleProfessors.length === 0) {
      eligibleProfessors = await getEligibleProfessors(lesson.disciplinaId);
    }
    
    const newId = lesson.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(lesson.id) ? lesson.id : (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : uid('planning'));
    const newLesson: PlanningLesson = {
      id: newId,
      title: lesson.title,
      description: lesson.description,
      disciplinaId: lesson.disciplinaId,
      disciplinaName: lesson.disciplinaName || '',
      turmaId: lesson.turmaId || '',
      turmaName: lesson.turmaName || '',
      courseId: lesson.courseId || '',
      courseName: lesson.courseName || '',
      date: lesson.date,
      endDate: lesson.endDate || lesson.date,
      duration: lesson.duration || 90,
      startTime: lesson.startTime,
      endTime: lesson.endTime,
      roomId: lesson.roomId,
      roomName: lesson.roomName,
      modality: lesson.modality ?? 'presencial',
      location: lesson.location || lesson.roomName || '',
      requirements: lesson.requirements,
      status: 'em_selecao',
      eligibleProfessors,
      professorSelecionadoId: undefined,
      professorSelecionadoName: undefined,
      createdBy: lesson.createdBy,
      createdByName: lesson.createdByName,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      hasRecurrence: lesson.hasRecurrence,
      repetitions: lesson.repetitions,
      weekDays: lesson.weekDays,
      recurrenceType: lesson.recurrenceType,
      interests: [],
      votes: {},
      totalVagas: lesson.totalVagas,
      vagasDisponiveis: lesson.vagasDisponiveis
    };
    
    // UUID inválido quebra o insert: turma_id/course_id devem ser null se vazios ou 'todas'
    const safeUuid = (v: string | undefined) => {
      if (!v || v === 'todas') return null;
      return /^[0-9a-f-]{36}$/i.test(v) ? v : null;
    };
    const payload: Record<string, unknown> = {
      id: newLesson.id,
      title: newLesson.title,
      disciplina_id: safeUuid(newLesson.disciplinaId) ?? null,
      turma_id: safeUuid(newLesson.turmaId) ?? null,
      course_id: safeUuid(newLesson.courseId) ?? null,
      date: msToLocalYmd(newLesson.date),
      end_date: msToLocalYmd(newLesson.endDate),
      duration: newLesson.duration ?? 90,
      start_time: newLesson.startTime ?? null,
      end_time: newLesson.endTime ?? null,
      room_id: safeUuid(newLesson.roomId) ?? null,
      modality: newLesson.modality ?? 'presencial',
      status: newLesson.status ?? 'em_selecao',
      has_recurrence: newLesson.hasRecurrence ?? false,
      repetitions: newLesson.repetitions ?? 1,
      week_days: newLesson.weekDays ?? [],
      recurrence_type: newLesson.recurrenceType ?? 'weekly',
      eligible_professors: newLesson.eligibleProfessors ?? [],
      interests: newLesson.interests ?? [],
      votes: newLesson.votes ?? {},
      total_vagas: newLesson.totalVagas != null ? newLesson.totalVagas : null,
      vagas_disponiveis: newLesson.vagasDisponiveis != null ? newLesson.vagasDisponiveis : null
    };
    const { error } = await supabase.from('planning_lessons').insert(payload);

    if (error) {
      console.error('Erro ao criar planejamento:', error?.message ?? error);
      console.error('Detalhe Supabase:', error?.code, error?.details);
      throw new Error(error?.message || 'Falha ao salvar planejamento.');
    }
    
    return newLesson;
  },

  // Obter planejamento por ID (se eligible_professors vazio, recalcula pela disciplina)
  getLesson: async (id: string): Promise<PlanningLesson | null> => {
    try {
      const { data, error } = await supabase
        .from('planning_lessons')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      if (!data) return null;

      const [courses, turmas, disciplinas, roomsList] = await Promise.all([getCourses(), getTurmas(), getDisciplinas(), getRooms()]);
      const courseId = data.course_id || '';
      const turmaId = data.turma_id || '';
      const disciplinaId = data.disciplina_id || '';
      const roomNameResolved = (data as { room_name?: string }).room_name || (data.room_id && roomsList?.find((r: { id: string }) => r.id === data.room_id)?.name) || '';
      let eligibleProfessors: string[] = Array.isArray(data.eligible_professors) ? data.eligible_professors : [];
      if (eligibleProfessors.length === 0 && disciplinaId) {
        eligibleProfessors = await getEligibleProfessors(disciplinaId);
        await supabase.from('planning_lessons').update({ eligible_professors: eligibleProfessors }).eq('id', id);
      }
      
      return {
        id: data.id,
        title: data.title,
        description: data.description,
        disciplinaId,
        disciplinaName: data.disciplina_name || disciplinas.find((d: any) => d.id === disciplinaId)?.name || '',
        turmaId,
        turmaName: data.turma_name || turmas.find((t: any) => t.id === turmaId)?.name || '',
        courseId,
        courseName: data.course_name || courses.find((c: any) => c.id === courseId)?.name || '',
        date: data.date ? planningDateFromDb(data.date) : Date.now(),
        endDate: data.end_date ? planningDateFromDb(data.end_date) : Date.now(),
        duration: data.duration || 90,
        startTime: data.start_time,
        endTime: data.end_time,
        roomId: data.room_id,
        roomName: roomNameResolved,
        modality: (data.modality as PlanningLesson['modality']) || 'presencial',
        location: data.location,
        requirements: data.requirements,
        status: data.status || 'em_selecao',
        eligibleProfessors,
        professorSelecionadoId: data.professor_selecionado_id,
        professorSelecionadoName: data.professor_selecionado_name,
        createdBy: data.created_by,
        createdByName: data.created_by_name,
        createdAt: data.created_at ? new Date(data.created_at).getTime() : Date.now(),
        updatedAt: data.updated_at ? new Date(data.updated_at).getTime() : Date.now(),
        agendaEventId: data.agenda_event_id ?? undefined,
        hasRecurrence: data.has_recurrence ?? false,
        repetitions: data.repetitions ?? 1,
        weekDays: Array.isArray(data.week_days) ? data.week_days : (data.week_days ? [data.week_days] : []),
        recurrenceType: data.recurrence_type === 'weekend' ? 'weekend' : 'weekly',
        interests: data.interests || [],
        votes: normalizeVotes(data.votes) || {},
        totalVagas: data.total_vagas != null ? Number(data.total_vagas) : undefined,
        vagasDisponiveis: data.vagas_disponiveis != null ? Number(data.vagas_disponiveis) : undefined
      };
    } catch (error) {
      console.error('Erro ao buscar planejamento:', error);
      return null;
    }
  },

  // Atualizar planejamento (editar dados da aula)
  updateLesson: async (id: string, data: Partial<PlanningLesson>): Promise<PlanningLesson | null> => {
    try {
      const safeUuid = (v: string | undefined) => {
        if (!v || v === 'todas') return null;
        return /^[0-9a-f-]{36}$/i.test(v) ? v : null;
      };
      const payload: Record<string, unknown> = {};
      if (data.title != null) payload.title = data.title;
      if (data.description != null) payload.description = data.description;
      if (data.date != null) payload.date = msToLocalYmd(data.date);
      if (data.endDate != null) payload.end_date = msToLocalYmd(data.endDate);
      if (data.startTime != null) payload.start_time = data.startTime;
      if (data.endTime != null) payload.end_time = data.endTime;
      if (data.roomId != null) payload.room_id = safeUuid(data.roomId);
      if (data.modality != null) payload.modality = data.modality;
      if (data.location != null) payload.location = data.location;
      if (data.requirements != null) payload.requirements = data.requirements;
      if (data.hasRecurrence != null) payload.has_recurrence = data.hasRecurrence;
      if (data.repetitions != null) payload.repetitions = data.repetitions;
      if (data.weekDays != null) payload.week_days = data.weekDays;
      if (data.recurrenceType != null) payload.recurrence_type = data.recurrenceType;
      if (data.duration != null) payload.duration = data.duration;
      if (data.totalVagas !== undefined) payload.total_vagas = data.totalVagas == null ? null : data.totalVagas;
      if (data.vagasDisponiveis !== undefined) payload.vagas_disponiveis = data.vagasDisponiveis == null ? null : data.vagasDisponiveis;
      if (data.courseId != null) payload.course_id = safeUuid(data.courseId);
      if (data.turmaId != null) payload.turma_id = safeUuid(data.turmaId);
      if (data.disciplinaId != null) {
        payload.disciplina_id = safeUuid(data.disciplinaId);
        payload.eligible_professors = []; // será recalculado no getLesson
      }
      payload.updated_at = new Date().toISOString();

      const { error } = await supabase.from('planning_lessons').update(payload).eq('id', id);
      if (error) throw error;
      return await planningService.getLesson(id);
    } catch (error) {
      console.error('Erro ao atualizar planejamento:', error);
      return null;
    }
  },

  // Atualizar status do planejamento (selecionar ou desmarcar professor)
  updateLessonStatus: async (id: string, status: PlanningLesson['status'], professorId?: string): Promise<PlanningLesson | null> => {
    try {
      const lesson = await planningService.getLesson(id);
      if (!lesson) return null;
      
      const updates: Record<string, unknown> = { status };
      
      if (professorId && status === 'professor_selecionado') {
        const teachers = await getTeachers();
        const professor = teachers.find(t => t.id === professorId);
        updates.professor_selecionado_id = professorId;
        updates.professor_selecionado_name = professor?.name || '';
        // Evento na agenda é criado apenas pelo botão "Enviar para Agenda"
      }
      
      if (status === 'em_selecao') {
        updates.professor_selecionado_id = null;
        updates.professor_selecionado_name = null;
        if (lesson.agendaEventId) {
          await deleteEvent(lesson.agendaEventId);
          updates.agenda_event_id = null;
        }
      }
      
      const { error } = await supabase
        .from('planning_lessons')
        .update(updates)
        .eq('id', id);
      
      if (error) throw error;
      
      return await planningService.getLesson(id);
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      return null;
    }
  },

  // Enviar aula para a Agenda (cria uma ou várias ocorrências se for recorrente; só quando professor já selecionado)
  sendToAgenda: async (lessonId: string): Promise<{ lesson: PlanningLesson; summary?: AgendaGenerationSummary } | null> => {
    try {
      const lesson = await planningService.getLesson(lessonId);
      if (!lesson?.professorSelecionadoId || !lesson.startTime || !lesson.endTime) return null;
      if (lesson.agendaEventId) return { lesson }; // já enviado
      const agendaResult = await createAgendaEvents(lesson);
      if (!agendaResult) return null;
      const { error } = await supabase
        .from('planning_lessons')
        .update({ agenda_event_id: agendaResult.firstId })
        .eq('id', lessonId);
      if (error) throw error;
      const updatedLesson = await planningService.getLesson(lessonId);
      if (!updatedLesson) return null;
      return { lesson: updatedLesson, summary: agendaResult };
    } catch (error) {
      console.error('Erro ao enviar para agenda:', error);
      return null;
    }
  },

  // Excluir planejamento (remove também o evento principal vinculado na Agenda, se existir)
  deleteLesson: async (id: string): Promise<boolean> => {
    try {
      const lesson = await planningService.getLesson(id);
      if (lesson?.agendaEventId) {
        await deleteEvent(lesson.agendaEventId);
      }
      const { error } = await supabase.from('planning_lessons').delete().eq('id', id);
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Erro ao excluir planejamento:', error);
      return false;
    }
  },

  // Registrar interesse de professor
  registerInterest: async (lessonId: string, professorId: string, professorName: string, available: boolean, message?: string): Promise<PlanningLesson | null> => {
    try {
      const lesson = await planningService.getLesson(lessonId);
      if (!lesson) return null;
      
      const interests = [...(lesson.interests || [])];
      const existingIndex = interests.findIndex(i => i.professorId === professorId);
      
      const newInterest: PlanningInterest = {
        professorId,
        professorName,
        available,
        message,
        timestamp: Date.now()
      };
      
      if (existingIndex >= 0) {
        interests[existingIndex] = newInterest;
      } else {
        interests.push(newInterest);
      }
      
      const { error } = await supabase
        .from('planning_lessons')
        .update({ interests })
        .eq('id', lessonId);
      
      if (error) throw error;
      
      return await planningService.getLesson(lessonId);
    } catch (error) {
      console.error('Erro ao registrar interesse:', error);
      return null;
    }
  },

  // Votar em professor (registra quem votou e comentário opcional; fica só no planejamento, não vai para agenda)
  voteForProfessor: async (
    lessonId: string,
    professorId: string,
    voterId: string,
    options?: { comment?: string; voterName?: string }
  ): Promise<PlanningLesson | null> => {
    try {
      const lesson = await planningService.getLesson(lessonId);
      if (!lesson) return null;

      const votes = { ...(lesson.votes || {}) };
      votes[voterId] = {
        professorId,
        comment: options?.comment?.trim() || undefined,
        voterName: options?.voterName?.trim() || undefined,
        votedAt: Date.now()
      };

      const { error } = await supabase
        .from('planning_lessons')
        .update({ votes })
        .eq('id', lessonId);

      if (error) throw error;

      return await planningService.getLesson(lessonId);
    } catch (error) {
      console.error('Erro ao votar:', error);
      return null;
    }
  },

  // Obter estatísticas
  getStats: async (): Promise<PlanningStats> => {
    const lessons = await planningService.listLessons();
    return {
      total: lessons.length,
      emSelecao: lessons.filter(l => l.status === 'em_selecao').length,
      professorSelecionado: lessons.filter(l => l.status === 'professor_selecionado').length,
      concluido: lessons.filter(l => l.status === 'concluido').length,
      cancelado: lessons.filter(l => l.status === 'cancelado').length
    };
  }
};
