// 🔧 SERVIÇO UNIFICADO SUPABASE - Todas as entidades
import { supabase } from './supabase';
import {
  disciplinaIdsMatch,
  normalizeDisciplinaIds,
} from './enrollmentDisciplinaUtils';

/** Tamanho da página para evitar limite padrão de 1000 do PostgREST/Supabase */
const SUPABASE_PAGE_SIZE = 1000;
const SUPABASE_IN_BATCH_SIZE = 200;

/** Busca todos os registros de uma tabela com paginação (evita limite de 1000). */
async function fetchAllWithPagination<T>(
  table: string,
  select: string,
  orderBy: string,
  ascending: boolean = true
): Promise<T[]> {
  let from = 0;
  const all: T[] = [];
  while (true) {
    const to = from + SUPABASE_PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from(table)
      .select(select)
      .order(orderBy, { ascending })
      .range(from, to);
    if (error) {
      console.error(`Erro ao carregar ${table} (offset ${from}):`, error);
      return all;
    }
    const page = (data || []) as T[];
    all.push(...page);
    if (page.length < SUPABASE_PAGE_SIZE) break;
    from += SUPABASE_PAGE_SIZE;
  }
  return all;
}

async function getUsersByIdsInBatches(userIds: string[]): Promise<Array<{ id: string; cpf?: string | null; phone?: string | null }>> {
  if (!userIds.length) return [];
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  const allUsers: Array<{ id: string; cpf?: string | null; phone?: string | null }> = [];
  for (let i = 0; i < uniqueIds.length; i += SUPABASE_IN_BATCH_SIZE) {
    const batch = uniqueIds.slice(i, i + SUPABASE_IN_BATCH_SIZE);
    const { data, error } = await supabase
      .from('users')
      .select('id, cpf, phone')
      .in('id', batch);
    if (error) {
      console.error(`Erro ao carregar users em lote (offset ${i}):`, error);
      continue;
    }
    allUsers.push(...((data || []) as Array<{ id: string; cpf?: string | null; phone?: string | null }>));
  }
  return allUsers;
}

// =============================================================================
// TIPOS
// =============================================================================

export interface CourseItem {
  id: string;
  name: string;
  description?: string;
  duration_months?: number;
  /** Carga horária total do curso em horas */
  workload_hours?: number | null;
  status: 'active' | 'inactive';
  /** Cor em hex (ex: #6366f1) para identificar o curso na agenda */
  color?: string | null;
  created_at?: string;
}

export interface DisciplinaItem {
  id: string;
  name: string;
  description?: string;
  course_id?: string | null;
  hours?: number;
  semester?: number;
  status: 'ativa' | 'inativa';
  // Configuração de composição de notas
  has_practical_grade?: boolean;
  grade_composition?: 'prova_only' | 'pratica_only' | 'mixed';
  prova_weight?: number;
  pratica_weight?: number;
  created_at?: string;
}

export interface TurmaItem {
  id: string;
  name: string;
  course_id?: string;
  disciplina_id?: string; // Mantido para compatibilidade (primeira disciplina ou principal)
  disciplina_ids?: string[]; // Array de IDs das disciplinas da turma
  year?: number;
  semester?: number;
  shift?: 'manha' | 'tarde' | 'noite';
  max_students?: number;
  student_ids?: string[];
  /** Se true, alunos de turmas em `portal_inscricao_turma_origem_ids` podem se inscrever pelo portal. */
  portal_inscricao_ativa?: boolean;
  /** Turmas cujos alunos podem pedir inscrição nesta turma. */
  portal_inscricao_turma_origem_ids?: string[];
  status: 'ativa' | 'inativa' | 'concluida';
  start_date?: string | null; // Data de início da turma (YYYY-MM-DD)
  end_date?: string | null;   // Data de término da turma (YYYY-MM-DD)
  created_at?: string;
}

export interface TeacherItem {
  id: string;
  user_id?: string;
  name: string;
  email: string;
  phone?: string;
  specialties?: string[];
  status: 'ativo' | 'inativo';
  /** Link para aula online (Meet, Zoom, etc.) – usado em aulas online/híbridas no planejamento */
  meet_link?: string;
  /** Valores por aula (Planejamento Financeiro): Presencial, Online, Híbrido (R$) */
  valor_aula_presencial?: number | null;
  valor_aula_online?: number | null;
  valor_aula_hibrido?: number | null;
  created_at?: string;
}

export interface StudentItem {
  id: string;
  user_id?: string;
  name: string;
  email: string;
  phone?: string;
  cpf?: string;
  birth_date?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  course_id?: string;
  turma_id?: string;
  /** Múltiplas matrículas (fonte única em students) — mesma ordem em ambos */
  course_ids?: string[] | null;
  turma_ids?: string[] | null;
  /** Por matrícula: [{ disciplina_ids, enrollment_type, enrollment_program_type, enrollment_attendance_type }, ...] na mesma ordem que course_ids/turma_ids */
  enrollments_extra?: {
    disciplina_ids?: string[];
    enrollment_type?: 'complete' | 'by_disciplina';
    /** ID da modalidade (configurável em Configurações da Escola). */
    enrollment_program_type?: string;
    /** ID do formato de realização (Presencial/Online/Híbrido etc.). */
    enrollment_attendance_type?: string;
  }[] | null;
  enrollment_date?: string;
  status: 'ativo' | 'inativo' | 'trancado' | 'formado';
  materials_access?: boolean;
  materials_block_message?: string;
  /** Foto do perfil (base64 ou URL); usada em carteirinha e listagens */
  photo_url?: string | null;
  /** Valores do curso / contrato (vínculo com documento de contrato) */
  num_parcelas?: number | null;
  valor_sem_desconto?: number | null;
  valor_com_desconto?: number | null;
  data_vencimento?: string | null;
  vendido_por?: string | null;
  /** Quando o aluno tem mais de um curso: a qual curso esta informação financeira pertence */
  finance_course_id?: string | null;
  /** Responsável financeiro (quem paga o curso: pais, terceiros, etc.) */
  resp_financeiro_nome?: string | null;
  resp_financeiro_cpf?: string | null;
  resp_financeiro_phone?: string | null;
  resp_financeiro_email?: string | null;
  resp_financeiro_parentesco?: string | null;
  created_at?: string;
}

export interface RoomItem {
  id: string;
  name: string;
  capacity?: number;
  type?: 'sala' | 'laboratorio' | 'auditorio' | 'online';
  resources?: string[];
  status: 'ativo' | 'inativo' | 'manutencao';
  created_at?: string;
}

export interface EventItem {
  id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  teacher_id?: string;
  turma_id?: string;
  disciplina_id?: string;
  course_id?: string;
  room_id?: string;
  type?: 'aula' | 'prova' | 'evento' | 'feriado' | 'recesso';
  modality?: 'presencial' | 'online' | 'hibrido';
  online_link?: string;
  /** Link da gravação da aula (para aulas online/híbridas); exibido no portal do aluno. */
  recording_link?: string;
  location?: string;
  recurrence_rule?: string;
  recurrence_end?: string;
  /** Agrupa ocorrências da mesma recorrência (edição: apenas este / todos / deste em diante) */
  recurrence_series_id?: string | null;
  attendance_list?: { studentId: string; present: boolean }[];
  status: string;
  created_at?: string;
}

export interface PlanningLessonItem {
  id: string;
  title: string;
  description?: string;
  disciplina_id?: string;
  course_id?: string;
  turma_id?: string;
  hours?: number;
  order_index?: number;
  status: 'planejado' | 'aprovado' | 'agendado' | 'concluido';
  created_at?: string;
}

export interface MaterialItem {
  id: string;
  title: string;
  description?: string;
  type: 'documento' | 'video' | 'link' | 'arquivo' | 'pdf' | 'texto';
  url?: string;
  /** HTML/texto: obrigatório para tipo "texto"; opcional complemento para tipo "documento" (PDF), exibido antes do anexo no portal do aluno. */
  content?: string;
  files?: any[]; // JSONB no banco
  disciplina_id?: string;
  course_id?: string;
  turma_id?: string;
  teacher_id?: string;
  display_order?: number;
  is_active?: boolean;
  created_at?: string;
}

export interface HolidayItem {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  type: 'feriado' | 'recesso' | 'ferias';
  description?: string;
  created_at?: string;
}

export interface ExamItem {
  id: string;
  title: string;
  description?: string;
  disciplina_id?: string;
  course_id?: string;
  turma_id?: string;
  teacher_id?: string;
  exam_date?: string;
  duration_minutes?: number;
  total_points?: number;
  passing_score?: number;
  type: 'prova' | 'trabalho' | 'atividade' | 'simulado';
  status: 'agendada' | 'em_andamento' | 'finalizada' | 'cancelada';
  created_at?: string;
}

export interface GradeItem {
  id: string;
  student_id?: string;
  exam_id?: string;
  disciplina_id?: string;
  course_id?: string;
  score?: number;
  max_score?: number;
  percentage?: number;
  status: 'pendente' | 'corrigida' | 'revisao';
  feedback?: string;
  graded_at?: string;
  graded_by?: string;
  created_at?: string;
  updated_at?: string;
}

// =============================================================================
// CURSOS
// =============================================================================

export async function getCourses(): Promise<CourseItem[]> {
  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .order('name');
  
  if (error) {
    console.error('Erro ao carregar cursos:', error);
    return [];
  }
  return data || [];
}

export async function upsertCourse(course: Partial<CourseItem>): Promise<CourseItem | null> {
  if (course.id) {
    const { data, error } = await supabase
      .from('courses')
      .update(course)
      .eq('id', course.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar curso:', error); return null; }
    return data;
  } else {
    const { data, error } = await supabase
      .from('courses')
      .insert(course)
      .select()
      .single();
    if (error) { console.error('Erro ao criar curso:', error); return null; }
    return data;
  }
}

export async function deleteCourse(id: string): Promise<boolean> {
  const { error } = await supabase.from('courses').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar curso:', error); return false; }
  return true;
}

// =============================================================================
// DISCIPLINAS
// =============================================================================

export async function getDisciplinas(): Promise<DisciplinaItem[]> {
  const { data, error } = await supabase
    .from('disciplinas')
    .select('*')
    .order('name');
  
  if (error) {
    console.error('Erro ao carregar disciplinas:', error);
    return [];
  }
  return data || [];
}

export async function upsertDisciplina(disciplina: Partial<DisciplinaItem>): Promise<DisciplinaItem | null> {
  if (disciplina.id) {
    const { data, error } = await supabase
      .from('disciplinas')
      .update(disciplina)
      .eq('id', disciplina.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar disciplina:', error); return null; }
    return data;
  } else {
    const { data, error } = await supabase
      .from('disciplinas')
      .insert(disciplina)
      .select()
      .single();
    if (error) { console.error('Erro ao criar disciplina:', error); return null; }
    return data;
  }
}

/** Desvincular ou vincular disciplina ao curso (atualização só de course_id; garante envio de null no Vercel). */
export async function updateDisciplinaCourseId(disciplinaId: string, courseId: string | null): Promise<boolean> {
  const { error } = await supabase
    .from('disciplinas')
    .update({ course_id: courseId })
    .eq('id', disciplinaId);
  if (error) {
    console.error('Erro ao atualizar course_id da disciplina:', error);
    return false;
  }
  return true;
}

export async function deleteDisciplina(id: string): Promise<boolean> {
  const { error } = await supabase.from('disciplinas').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar disciplina:', error); return false; }
  return true;
}

// =============================================================================
// TURMAS
// =============================================================================

export async function getTurmas(): Promise<TurmaItem[]> {
  const { data, error } = await supabase
    .from('turmas')
    .select('*')
    .order('name');
  
  if (error) {
    console.error('Erro ao carregar turmas:', error);
    return [];
  }
  return (data || []).map((row: Record<string, unknown>) => ({
    ...row,
    disciplina_ids: Array.isArray(row.disciplina_ids) ? (row.disciplina_ids as string[]) :
                     (row.disciplina_id ? [String(row.disciplina_id)] : []),
    portal_inscricao_ativa: Boolean(row.portal_inscricao_ativa),
    portal_inscricao_turma_origem_ids: Array.isArray(row.portal_inscricao_turma_origem_ids)
      ? (row.portal_inscricao_turma_origem_ids as string[])
      : [],
  })) as TurmaItem[];
}

/** Monta o objeto só com campos aceitos pela tabela turmas, sem undefined/NaN. */
function buildTurmaRow(turma: Partial<TurmaItem>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  const normalizeToken = (v: unknown): string => {
    const base = String(v ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');
    if (base === 'final' || base === 'fim_de_semana' || base === 'final_semana') return 'final_de_semana';
    return base;
  };
  if (turma.name !== undefined) row.name = turma.name === '' ? null : turma.name;
  if (turma.course_id !== undefined) row.course_id = turma.course_id === '' ? null : turma.course_id;
  if (turma.disciplina_id !== undefined) row.disciplina_id = turma.disciplina_id === '' ? null : turma.disciplina_id;
  if (turma.disciplina_ids !== undefined && Array.isArray(turma.disciplina_ids)) row.disciplina_ids = turma.disciplina_ids.length ? turma.disciplina_ids : [];
  if (turma.year !== undefined) {
    const n = Number(turma.year);
    row.year = Number.isNaN(n) ? null : n;
  }
  if (turma.semester !== undefined) {
    const n = Number(turma.semester);
    row.semester = Number.isNaN(n) ? null : n;
  }
  if (turma.shift !== undefined) {
    const normalizedShift = turma.shift ? normalizeToken(turma.shift) : '';
    row.shift = normalizedShift || null;
  }
  if (turma.max_students !== undefined) {
    const n = Number(turma.max_students);
    row.max_students = Number.isNaN(n) ? null : n;
  }
  if (turma.status !== undefined) {
    const normalizedStatus = turma.status ? normalizeToken(turma.status) : '';
    row.status = normalizedStatus || null;
  }
  // Permite salvar e também limpar datas na edição.
  if (turma.start_date !== undefined) {
    row.start_date = turma.start_date && String(turma.start_date).trim() ? turma.start_date : null;
  }
  if (turma.end_date !== undefined) {
    row.end_date = turma.end_date && String(turma.end_date).trim() ? turma.end_date : null;
  }
  // IDs dos alunos matriculados na turma (lista gravada na própria turma)
  if (turma.student_ids !== undefined && Array.isArray(turma.student_ids)) row.student_ids = turma.student_ids;
  if (turma.portal_inscricao_ativa !== undefined) row.portal_inscricao_ativa = Boolean(turma.portal_inscricao_ativa);
  if (turma.portal_inscricao_turma_origem_ids !== undefined && Array.isArray(turma.portal_inscricao_turma_origem_ids)) {
    row.portal_inscricao_turma_origem_ids = turma.portal_inscricao_turma_origem_ids.length
      ? turma.portal_inscricao_turma_origem_ids
      : [];
  }
  return row;
}

export async function upsertTurma(turma: Partial<TurmaItem>): Promise<TurmaItem | null> {
  const forInsert = !turma.id;
  const row = buildTurmaRow(turma);
  if (forInsert) {
    if (!row.name) return null;
    const { data, error } = await supabase
      .from('turmas')
      .insert(row)
      .select()
      .single();
    if (error) { console.error('Erro ao criar turma:', error); return null; }
    return data;
  }
  const id = turma.id;
  if (!id) return null;
  const { data, error } = await supabase
    .from('turmas')
    .update(row)
    .eq('id', id)
    .select()
    .single();
  if (error) { console.error('Erro ao atualizar turma:', error); return null; }
  return data;
}

export async function deleteTurma(id: string): Promise<boolean> {
  await supabase.from('events').update({ turma_id: null }).eq('turma_id', id);
  await supabase.from('students').update({ turma_id: null }).eq('turma_id', id);
  const { data: studentsWithTurma } = await supabase.from('students').select('id, course_id, turma_id, course_ids, turma_ids, enrollments_extra').not('turma_ids', 'is', null);
  for (const s of studentsWithTurma || []) {
    const tids: string[] = Array.isArray(s.turma_ids) ? s.turma_ids : [];
    if (!tids.includes(id)) continue;
    const cids: string[] = Array.isArray(s.course_ids) ? s.course_ids : [];
    const extra: { disciplina_ids?: string[] }[] = Array.isArray(s.enrollments_extra) ? s.enrollments_extra : [];
    const newTids = tids.filter((t: string) => t !== id);
    const newCids = cids.filter((_: string, i: number) => tids[i] !== id);
    const newExtra = extra.filter((_: { disciplina_ids?: string[] }, i: number) => tids[i] !== id);
    await supabase.from('students').update({
      turma_ids: newTids,
      course_ids: newCids,
      enrollments_extra: newExtra,
      turma_id: s.turma_id === id ? (newTids[0] ?? null) : s.turma_id,
      course_id: s.turma_id === id ? (newCids[0] ?? null) : s.course_id
    }).eq('id', s.id);
  }
  const { data: usersWithTurma } = await supabase.from('users').select('id').eq('turma_id', id);
  if (usersWithTurma?.length) {
    await supabase.from('users').update({ turma_id: null, course_id: null }).eq('turma_id', id);
  }
  const { error } = await supabase.from('turmas').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar turma:', error); return false; }
  return true;
}

// =============================================================================
// PROFESSORES
// =============================================================================

/** Normaliza status do banco (active/inactive) para ativo/inativo e garante user_id. */
function mapTeacherRow(r: Record<string, unknown>): TeacherItem {
  const status = r.status as string;
  return {
    id: String(r.id ?? ''),
    user_id: r.user_id != null ? String(r.user_id) : undefined,
    name: String(r.name ?? ''),
    email: String(r.email ?? ''),
    phone: r.phone != null ? String(r.phone) : undefined,
    specialties: Array.isArray(r.specialties) ? (r.specialties as string[]) : undefined,
    status: (status === 'active' || status === 'ativo') ? 'ativo' : 'inativo',
    meet_link: r.meet_link != null ? String(r.meet_link) : undefined,
    valor_aula_presencial: r.valor_aula_presencial != null ? Number(r.valor_aula_presencial) : undefined,
    valor_aula_online: r.valor_aula_online != null ? Number(r.valor_aula_online) : undefined,
    valor_aula_hibrido: r.valor_aula_hibrido != null ? Number(r.valor_aula_hibrido) : undefined,
    created_at: r.created_at != null ? String(r.created_at) : undefined,
  };
}

export async function getTeachers(): Promise<TeacherItem[]> {
  const { data, error } = await supabase
    .from('teachers')
    .select('*')
    .order('name');
  
  if (error) {
    console.error('Erro ao carregar professores:', error);
    return [];
  }
  return ((data ?? []) as Record<string, unknown>[]).map(mapTeacherRow);
}

/** Busca o professor vinculado ao usuário logado (por user_id ou email). */
export async function getTeacherByCurrentUser(userId: string, email?: string): Promise<TeacherItem | null> {
  const teachers = await getTeachers();
  const emailNorm = (email || '').toLowerCase().trim();
  return teachers.find(t => {
    const tid = (t as TeacherItem & { userId?: string }).userId ?? t.user_id;
    if (userId && (tid === userId || t.user_id === userId)) return true;
    if (emailNorm && (t.email || '').toLowerCase().trim() === emailNorm) return true;
    return false;
  }) || null;
}

export async function upsertTeacher(teacher: Partial<TeacherItem>): Promise<{ data: TeacherItem | null; error: { message: string } | null }> {
  const row = { ...teacher };
  if (teacher.id) {
    const { data, error } = await supabase
      .from('teachers')
      .upsert(row, { onConflict: 'id' })
      .select()
      .single();
    if (error) {
      console.error('Erro ao upsert professor:', error);
      return { data: null, error: { message: error.message || String(error) } };
    }
    return { data: data as TeacherItem, error: null };
  }
  const { data, error } = await supabase
    .from('teachers')
    .insert(row)
    .select()
    .single();
  if (error) {
    console.error('Erro ao criar professor:', error);
    return { data: null, error: { message: error.message || String(error) } };
  }
  return { data: data as TeacherItem, error: null };
}

export async function deleteTeacher(id: string): Promise<boolean> {
  const { error } = await supabase.from('teachers').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar professor:', error); return false; }
  return true;
}

// =============================================================================
// ALUNOS
// =============================================================================

export async function getStudents(): Promise<StudentItem[]> {
  const { enrichStudentsWithCpf } = await import('./studentCpfLookup');
  const list = await fetchAllWithPagination<StudentItem>(
    'students',
    '*',
    'name',
    true
  );
  return enrichStudentsWithCpf(list);
}

/** Retorna um aluno por id (para edição de perfil/contrato). */
export async function getStudent(id: string): Promise<StudentItem | null> {
  const { enrichStudentWithCpf } = await import('./studentCpfLookup');
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('Erro ao carregar aluno:', error);
    return null;
  }
  if (!data) {
    const { data: byUser, error: errUser } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', id)
      .maybeSingle();
    if (errUser) {
      console.error('Erro ao carregar aluno por user_id:', errUser);
      return null;
    }
    return enrichStudentWithCpf(byUser as StudentItem | null);
  }
  return enrichStudentWithCpf(data as StudentItem);
}

/** Alunos — fonte única: tabela students (listagem, Ver como aluno, portal). */
export interface StudentUserItem {
  id: string;
  student_id?: string;
  name: string;
  email: string;
  phone?: string | null;
  cpf?: string | null;
  course_id?: string | null;
  turma_id?: string | null;
  course_ids?: string[] | null;
  turma_ids?: string[] | null;
  enrollments_extra?: Array<{
    disciplina_ids?: string[];
    enrollment_type?: 'complete' | 'by_disciplina';
    enrollment_program_type?: string;
    enrollment_attendance_type?: string;
  }> | null;
  status?: string;
}

/** Alunos da turma: tabela students com turma_id = turmaId OU turma_ids contendo turmaId. */
export async function getStudentUsersByTurma(turmaId: string): Promise<StudentUserItem[]> {
  const { data, error } = await supabase
    .from('students')
    .select('id, user_id, name, email, phone, cpf, course_id, turma_id, course_ids, turma_ids, enrollments_extra, status')
    .order('name');
  if (error) {
    console.error('Erro ao carregar alunos (students) por turma:', error);
    return [];
  }
  const list = (data || []) as (StudentItem & { user_id?: string; course_ids?: string[]; turma_ids?: string[] })[];
  const mapped = list.filter(
    (s) => (s as { turma_id?: string }).turma_id === turmaId || (Array.isArray(s.turma_ids) && s.turma_ids.includes(turmaId))
  ).map((s) => {
    const cids = Array.isArray(s.course_ids) ? s.course_ids : [];
    const tids = Array.isArray(s.turma_ids) ? s.turma_ids : [];
    const legacy = s as { course_id?: string; turma_id?: string };
    return {
      id: s.user_id || s.id,
      student_id: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone ?? null,
      cpf: s.cpf ?? null,
      course_id: legacy.course_id ?? cids[0] ?? null,
      turma_id: legacy.turma_id ?? tids[0] ?? null,
      course_ids: s.course_ids ?? null,
      turma_ids: s.turma_ids ?? null,
      enrollments_extra: Array.isArray((s as { enrollments_extra?: unknown }).enrollments_extra)
        ? ((s as { enrollments_extra?: StudentUserItem['enrollments_extra'] }).enrollments_extra ?? null)
        : null,
      status: s.status
    };
  });

  const userIds = mapped.map((m) => m.id).filter(Boolean);
  if (userIds.length === 0) return mapped;
  const usersData = await getUsersByIdsInBatches(userIds);
  const userById = new Map((usersData || []).map((u: { id: string; cpf?: string | null; phone?: string | null }) => [u.id, u]));
  return mapped.map((m) => {
    const u = userById.get(m.id);
    return {
      ...m,
      cpf: m.cpf ?? u?.cpf ?? null,
      phone: m.phone ?? u?.phone ?? null,
    };
  });
}

/** Todos os alunos — fonte única: tabela students. Busca com paginação para listar todos (acima de 1000). */
export async function getAllStudentUsers(): Promise<StudentUserItem[]> {
  const list = await fetchAllWithPagination<StudentItem & { user_id?: string; course_ids?: string[]; turma_ids?: string[] }>(
    'students',
    'id, user_id, name, email, phone, cpf, course_id, turma_id, course_ids, turma_ids, enrollments_extra, status',
    'name',
    true
  );
  const mapped = list.map((s) => {
    const cids = Array.isArray(s.course_ids) ? s.course_ids : [];
    const tids = Array.isArray(s.turma_ids) ? s.turma_ids : [];
    const legacy = s as { course_id?: string; turma_id?: string };
    return {
      id: s.user_id || s.id,
      student_id: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone ?? null,
      cpf: s.cpf ?? null,
      course_id: legacy.course_id ?? cids[0] ?? null,
      turma_id: legacy.turma_id ?? tids[0] ?? null,
      course_ids: s.course_ids ?? null,
      turma_ids: s.turma_ids ?? null,
      enrollments_extra: Array.isArray((s as { enrollments_extra?: unknown }).enrollments_extra)
        ? ((s as { enrollments_extra?: StudentUserItem['enrollments_extra'] }).enrollments_extra ?? null)
        : null,
      status: s.status
    };
  });

  const userIds = mapped.map((m) => m.id).filter(Boolean);
  if (userIds.length === 0) return mapped;
  const usersData = await getUsersByIdsInBatches(userIds);
  const userById = new Map((usersData || []).map((u: { id: string; cpf?: string | null; phone?: string | null }) => [u.id, u]));
  const { loadStudentExtraCpfByUserId } = await import('./studentCpfLookup');
  const extraCpfByUserId = await loadStudentExtraCpfByUserId();
  return mapped.map((m) => {
    const u = userById.get(m.id);
    return {
      ...m,
      cpf: m.cpf ?? u?.cpf ?? extraCpfByUserId.get(m.id) ?? null,
      phone: m.phone ?? u?.phone ?? null,
    };
  });
}

export async function upsertStudent(student: Partial<StudentItem>): Promise<StudentItem | null> {
  const row = { ...student };
  if (student.id) {
    const { data, error } = await supabase
      .from('students')
      .upsert(row, { onConflict: 'id' })
      .select()
      .single();
    if (error) { console.error('Erro ao upsert aluno:', error); return null; }
    return data;
  }
  const { data, error } = await supabase
    .from('students')
    .insert(row)
    .select()
    .single();
  if (error) { console.error('Erro ao criar aluno:', error); return null; }
  return data;
}

/** Atualiza apenas turma_id e course_id do aluno na tabela students. Use ao matricular/desmatricular. */
export async function updateStudentTurmaCourse(id: string, turma_id: string | null, course_id: string | null): Promise<void> {
  await supabase.from('students').update({ turma_id, course_id }).eq('id', id);
}

/** Atualiza turma_id e course_id (e opcionalmente enrolled_disciplinas) na tabela users. Fonte única para exibição de turma/curso do aluno. */
export async function updateUserTurmaCourse(
  userId: string,
  turma_id: string | null,
  course_id: string | null,
  enrolled_disciplinas?: string[] | null
): Promise<void> {
  const row: Record<string, unknown> = { turma_id, course_id };
  if (enrolled_disciplinas !== undefined) row.enrolled_disciplinas = enrolled_disciplinas ?? [];
  const { error } = await supabase.from('users').update(row).eq('id', userId);
  if (error) console.error('Erro ao atualizar users (turma_id/course_id):', error);
}

export async function deleteStudent(id: string): Promise<boolean> {
  const { error } = await supabase.from('students').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar aluno:', error); return false; }
  return true;
}

// =============================================================================
// FINANCEIRO ALUNOS (parcelas e baixas) — usado apenas na versão Vercel
// =============================================================================

export interface StudentFinancePaymentRow {
  id: string;
  student_id: string;
  enrollment_id?: string | null;  // Referência à matrícula (para alunos com múltiplos cursos)
  parcela_numero: number;
  valor_parcela: number;
  valor_pago: number;
  data_vencimento: string;
  data_pagamento: string;
  payment_method?: string | null;
  baixa_origem?: string | null;
  created_at?: string;
}

export async function getFinancePaymentsForStudent(studentId: string): Promise<StudentFinancePaymentRow[]> {
  const { data, error } = await supabase
    .from('student_finance_payments')
    .select('*')
    .eq('student_id', studentId)
    .order('parcela_numero', { ascending: true });
  if (error) {
    console.error('Erro ao carregar pagamentos do aluno:', error);
    return [];
  }
  return (data as StudentFinancePaymentRow[]) || [];
}

const FINANCE_PAYMENTS_STUDENT_CHUNK = 200;
const FINANCE_PAYMENTS_ROW_PAGE = 1000;

/** Busca pagamentos financeiros em lote por matrículas (enrollment_id). */
export async function getFinancePaymentsForEnrollments(enrollmentIds: string[]): Promise<StudentFinancePaymentRow[]> {
  if (!enrollmentIds || enrollmentIds.length === 0) return [];
  const unique = [...new Set(enrollmentIds.filter(Boolean))];
  const out: StudentFinancePaymentRow[] = [];
  for (let i = 0; i < unique.length; i += FINANCE_PAYMENTS_STUDENT_CHUNK) {
    const chunk = unique.slice(i, i + FINANCE_PAYMENTS_STUDENT_CHUNK);
    // Paginação obrigatória: o PostgREST/Supabase limita cada consulta a 1000 linhas.
    let from = 0;
    while (true) {
      const { data, error } = await supabase
        .from('student_finance_payments')
        .select('*')
        .in('enrollment_id', chunk)
        .order('enrollment_id', { ascending: true })
        .order('parcela_numero', { ascending: true })
        .range(from, from + FINANCE_PAYMENTS_ROW_PAGE - 1);
      if (error) {
        console.error('Erro ao carregar pagamentos por matrícula:', error);
        break;
      }
      const rows = (data as StudentFinancePaymentRow[]) || [];
      out.push(...rows);
      if (rows.length < FINANCE_PAYMENTS_ROW_PAGE) break;
      from += FINANCE_PAYMENTS_ROW_PAGE;
    }
  }
  return out;
}

/** Busca todos os pagamentos de vários alunos (inclui baixas legadas sem enrollment_id). */
export async function getFinancePaymentsForStudents(studentIds: string[]): Promise<StudentFinancePaymentRow[]> {
  if (!studentIds?.length) return [];
  const unique = [...new Set(studentIds.filter(Boolean))];
  const out: StudentFinancePaymentRow[] = [];
  for (let i = 0; i < unique.length; i += FINANCE_PAYMENTS_STUDENT_CHUNK) {
    const chunk = unique.slice(i, i + FINANCE_PAYMENTS_STUDENT_CHUNK);
    // Paginação obrigatória: o PostgREST/Supabase limita cada consulta a 1000 linhas.
    // Sem isso, lotes com muitas parcelas eram truncados e pagamentos "sumiam",
    // fazendo parcelas já pagas aparecerem como em atraso (inadimplência inflada).
    let from = 0;
    while (true) {
      const { data, error } = await supabase
        .from('student_finance_payments')
        .select('*')
        .in('student_id', chunk)
        .order('student_id', { ascending: true })
        .order('parcela_numero', { ascending: true })
        .range(from, from + FINANCE_PAYMENTS_ROW_PAGE - 1);
      if (error) {
        console.error('Erro ao carregar pagamentos dos alunos:', error);
        break;
      }
      const rows = (data as StudentFinancePaymentRow[]) || [];
      out.push(...rows);
      if (rows.length < FINANCE_PAYMENTS_ROW_PAGE) break;
      from += FINANCE_PAYMENTS_ROW_PAGE;
    }
  }
  return out;
}

export async function insertFinancePayment(payment: Omit<StudentFinancePaymentRow, 'id' | 'created_at'>): Promise<StudentFinancePaymentRow | null> {
  const { data, error } = await supabase
    .from('student_finance_payments')
    .upsert({
      student_id: payment.student_id,
      ...(payment.enrollment_id != null && { enrollment_id: payment.enrollment_id }),
      parcela_numero: payment.parcela_numero,
      valor_parcela: payment.valor_parcela,
      valor_pago: payment.valor_pago,
      data_vencimento: payment.data_vencimento,
      data_pagamento: payment.data_pagamento,
    }, { onConflict: 'student_id,enrollment_id,parcela_numero' })
    .select()
    .single();
  if (error) {
    console.error('Erro ao inserir pagamento:', error);
    return null;
  }
  return data as StudentFinancePaymentRow;
}

export async function updateStudentFinanceCourseId(studentId: string, courseId: string | null): Promise<boolean> {
  const { error } = await supabase
    .from('students')
    .update({ finance_course_id: courseId })
    .eq('id', studentId);
  if (error) {
    console.error('Erro ao atualizar finance_course_id:', error);
    return false;
  }
  return true;
}

/** Exclui um pagamento (baixa) de parcela do aluno. Preferir enrollmentId quando houver matrícula. */
export async function deleteFinancePayment(
  studentId: string,
  parcelaNumero: number,
  enrollmentId?: string | null
): Promise<boolean> {
  const { data: rows, error: selectError } = await supabase
    .from('student_finance_payments')
    .select('id, enrollment_id')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero);

  if (selectError) {
    console.error('Erro ao buscar pagamento para excluir:', selectError);
    return false;
  }
  if (!rows?.length) return false;

  let target = enrollmentId
    ? rows.find((r) => r.enrollment_id === enrollmentId)
    : undefined;
  if (!target) {
    target = rows.find((r) => !r.enrollment_id);
  }
  if (!target && rows.length === 1) {
    target = rows[0];
  }
  if (!target) {
    console.error('Pagamento ambíguo: informe enrollment_id para extornar.');
    return false;
  }

  const { data: deleted, error } = await supabase
    .from('student_finance_payments')
    .delete()
    .eq('id', target.id)
    .select('id');

  if (error) {
    console.error('Erro ao deletar pagamento:', error);
    return false;
  }
  return (deleted?.length ?? 0) > 0;
}

/** Remove todas as baixas financeiras vinculadas a uma matrícula. */
export async function deleteFinancePaymentsByEnrollment(enrollmentId: string): Promise<boolean> {
  const { error } = await supabase
    .from('student_finance_payments')
    .delete()
    .eq('enrollment_id', enrollmentId);
  if (error) {
    console.error('Erro ao excluir pagamentos da matrícula:', error);
    return false;
  }
  return true;
}

// =============================================================================
// SALAS
// =============================================================================

export async function getRooms(): Promise<RoomItem[]> {
  const { data, error } = await supabase
    .from('rooms')
    .select('*')
    .order('name');
  
  if (error) {
    console.error('Erro ao carregar salas:', error);
    return [];
  }
  return data || [];
}

export async function upsertRoom(room: Partial<RoomItem>): Promise<RoomItem | null> {
  if (room.id) {
    const payload: Record<string, unknown> = {};
    if (room.name != null) payload.name = room.name;
    if (room.capacity != null) payload.capacity = room.capacity;
    if (room.type != null) payload.type = room.type;
    if (room.resources != null) payload.resources = room.resources;
    if (room.status != null) payload.status = room.status;
    const { data, error } = await supabase
      .from('rooms')
      .update(payload)
      .eq('id', room.id)
      .select()
      .single();
    if (error) {
      console.error('Erro ao atualizar sala:', error?.message ?? error, error?.details);
      return null;
    }
    return data;
  } else {
    // Insert: só enviar campos definidos; id é gerado pelo banco
    const payload: Record<string, unknown> = {
      name: room.name ?? '',
      capacity: room.capacity ?? 0,
      type: room.type ?? 'sala',
      resources: room.resources ?? [],
      status: room.status ?? 'ativo',
    };
    const { data, error } = await supabase
      .from('rooms')
      .insert(payload)
      .select()
      .single();
    if (error) {
      console.error('Erro ao criar sala:', error?.message ?? error, error?.details);
      throw new Error(error?.message ?? 'Falha ao criar sala no banco.');
    }
    return data;
  }
}

export async function deleteRoom(id: string): Promise<boolean> {
  const { error } = await supabase.from('rooms').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar sala:', error); return false; }
  return true;
}

// =============================================================================
// EVENTOS/AGENDA
// =============================================================================

// Aceitar status em inglês ou português na leitura
const EVENT_STATUS_TO_FRONT: Record<string, EventItem['status']> = {
  scheduled: 'agendado',
  completed: 'concluido',
  cancelled: 'cancelado',
  pending: 'pendente',
  agendado: 'agendado',
  concluido: 'concluido',
  cancelado: 'cancelado',
  pendente: 'pendente',
};
// Enviar para o banco em PORTUGUÊS para os status-base; status customizado segue como está.
const EVENT_STATUS_TO_DB: Record<string, string> = {
  pendente: 'pendente',
  agendado: 'agendado',
  concluido: 'concluido',
  cancelado: 'cancelado',
};

function mapEventRow(row: Record<string, unknown>): EventItem {
  const statusRaw = row.status as string;
  return {
    ...(row as EventItem),
    modality: row.type as EventItem['modality'],
    online_link: row.meet_link as string | undefined,
    recording_link: (row.recording_link as string | undefined) ?? undefined,
    recurrence_series_id: (row.recurrence_series_id as string | null | undefined) ?? undefined,
    status: (EVENT_STATUS_TO_FRONT[statusRaw] ?? statusRaw) as EventItem['status'],
  };
}

/** Todos os eventos da agenda (paginação automática — PostgREST limita ~1000 por requisição). */
export async function getEvents(): Promise<EventItem[]> {
  const rows = await fetchAllWithPagination<Record<string, unknown>>(
    'events',
    '*',
    'start_time',
    true
  );
  return rows.map(mapEventRow);
}

/** Monta o payload para a tabela events: colunas type e meet_link (não modality/online_link); status em inglês. */
function eventToDbRow(event: Partial<EventItem>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (event.id != null) row.id = event.id;
  if (event.title != null) row.title = event.title;
  if (event.start_time != null) row.start_time = event.start_time;
  if (event.end_time != null) row.end_time = event.end_time;
  row.type = event.modality ?? event.type ?? 'presencial';
  if (event.teacher_id != null) row.teacher_id = event.teacher_id;
  if (event.course_id != null) row.course_id = event.course_id;
  if (event.turma_id != null) row.turma_id = event.turma_id;
  if (event.disciplina_id != null) row.disciplina_id = event.disciplina_id;
  if (event.room_id != null) row.room_id = event.room_id;
  row.meet_link = event.online_link ?? null;
  row.recording_link = event.recording_link ?? null;
  if (event.location != null) row.location = event.location;
  if (event.recurrence_series_id !== undefined) row.recurrence_series_id = event.recurrence_series_id ?? null;
  if (event.status != null && event.status !== '') {
    row.status = EVENT_STATUS_TO_DB[event.status] ?? event.status;
  } else if (!event.id) {
    row.status = 'pendente';
  }
  return row;
}

export async function upsertEvent(event: Partial<EventItem>): Promise<EventItem | null> {
  const row = eventToDbRow(event);
  if (event.id) {
    // Não enviar id no body do update (causa 400 no Supabase)
    const { id: _id, ...updatePayload } = row as Record<string, unknown> & { id?: unknown };
    const { data, error } = await supabase
      .from('events')
      .update(updatePayload)
      .eq('id', event.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar evento:', error); return null; }
    return data ? { ...data, modality: data.type, online_link: data.meet_link, recording_link: data.recording_link ?? undefined, status: (EVENT_STATUS_TO_FRONT[data.status] ?? data.status) as EventItem['status'] } : null;
  } else {
    let payload: Record<string, unknown> = { ...row };
    const { data, error } = await supabase
      .from('events')
      .insert(payload)
      .select()
      .single();
    if (error) {
      const msg = String((error as { message?: string }).message ?? '');
      if (msg.includes('recurrence_series_id') && payload.recurrence_series_id != null) {
        const { recurrence_series_id: _skip, ...rowWithoutSeries } = payload;
        const retry = await supabase.from('events').insert(rowWithoutSeries).select().single();
        if (retry.error) {
          console.error('Erro ao criar evento:', retry.error);
          return null;
        }
        const d = retry.data;
        return d ? { ...d, modality: d.type, online_link: d.meet_link, recording_link: d.recording_link ?? undefined, recurrence_series_id: event.recurrence_series_id ?? undefined, status: (EVENT_STATUS_TO_FRONT[d.status] ?? d.status) as EventItem['status'] } : null;
      }
      console.error('Erro ao criar evento:', error);
      return null;
    }
    return data ? { ...data, modality: data.type, online_link: data.meet_link, recording_link: data.recording_link ?? undefined, status: (EVENT_STATUS_TO_FRONT[data.status] ?? data.status) as EventItem['status'] } : null;
  }
}

export async function deleteEvent(id: string): Promise<boolean> {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar evento:', error); return false; }
  return true;
}

/** Busca evento existente por turma, disciplina e horário (evita criar duplicata). */
export async function findEventByTurmaDisciplinaDateTime(
  turmaId: string,
  disciplinaId: string,
  startTime: string
): Promise<EventItem | null> {
  const prefix = startTime.slice(0, 16); // YYYY-MM-DDTHH:MM
  const [datePart, timePart] = prefix.split('T');
  const [hh, mm] = (timePart || '00:00').split(':').map(Number);
  const nextMm = mm >= 59 ? 0 : mm + 1;
  const nextHh = mm >= 59 ? hh + 1 : hh;
  const endPrefix = `${datePart}T${String(nextHh).padStart(2, '0')}:${String(nextMm).padStart(2, '0')}`;
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('turma_id', turmaId)
    .eq('disciplina_id', disciplinaId)
    .gte('start_time', `${prefix}:00`)
    .lt('start_time', `${endPrefix}:00`);
  if (error) {
    console.error('Erro ao buscar evento existente:', error);
    return null;
  }
  const match = (data || []).find((r: { start_time?: string }) =>
    (r.start_time || '').slice(0, 16) === prefix
  );
  if (!match) return null;
  return {
    ...match,
    modality: match.type as EventItem['modality'],
    online_link: match.meet_link,
    recording_link: match.recording_link ?? undefined,
    status: (EVENT_STATUS_TO_FRONT[match.status] ?? match.status) as EventItem['status'],
  };
}

/**
 * Retorna os IDs das disciplinas onde o professor tem aulas agendadas FUTURAS
 * (a partir de hoje, não canceladas). Usado para filtrar materiais disponíveis.
 */
export async function getTeacherFutureDisciplinaIds(teacherId: string): Promise<string[]> {
  if (!teacherId) return [];
  
  // Início do dia de hoje (00:00:00)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayISO = today.toISOString();
  
  const { data, error } = await supabase
    .from('events')
    .select('disciplina_id')
    .eq('teacher_id', teacherId)
    .gte('start_time', todayISO)
    .neq('status', 'cancelado')
    .not('disciplina_id', 'is', null);
  
  if (error) {
    console.error('Erro ao buscar disciplinas do professor:', error);
    return [];
  }
  
  // Extrair IDs únicos
  const ids = new Set<string>();
  (data || []).forEach((row: { disciplina_id: string | null }) => {
    if (row.disciplina_id) ids.add(row.disciplina_id);
  });
  
  return Array.from(ids);
}

// =============================================================================
// PLANEJAMENTO
// =============================================================================

export async function getPlanningLessons(): Promise<PlanningLessonItem[]> {
  const { data, error } = await supabase
    .from('planning_lessons')
    .select('*')
    .order('order_index');
  
  if (error) {
    console.error('Erro ao carregar planejamento:', error);
    return [];
  }
  return data || [];
}

export async function upsertPlanningLesson(lesson: Partial<PlanningLessonItem>): Promise<PlanningLessonItem | null> {
  if (lesson.id) {
    const { data, error } = await supabase
      .from('planning_lessons')
      .update(lesson)
      .eq('id', lesson.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar planejamento:', error); return null; }
    return data;
  } else {
    const { data, error } = await supabase
      .from('planning_lessons')
      .insert(lesson)
      .select()
      .single();
    if (error) { console.error('Erro ao criar planejamento:', error); return null; }
    return data;
  }
}

export async function deletePlanningLesson(id: string): Promise<boolean> {
  const { error } = await supabase.from('planning_lessons').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar planejamento:', error); return false; }
  return true;
}

// -----------------------------------------------------------------------------
// Planejamento Financeiro: valor override por planejamento (valor diferenciado)
// -----------------------------------------------------------------------------

export interface PlanningLessonFinanceRow {
  planning_lesson_id: string;
  valor_override: number;
}

/** Retorna mapa planning_lesson_id -> valor_override para os itens que têm valor customizado. */
export async function getPlanningLessonFinanceOverrides(planningLessonIds: string[]): Promise<Record<string, number>> {
  if (planningLessonIds.length === 0) return {};
  const { data, error } = await supabase
    .from('planning_lesson_finance')
    .select('planning_lesson_id, valor_override')
    .in('planning_lesson_id', planningLessonIds);
  if (error) {
    console.error('Erro ao carregar overrides financeiros:', error);
    return {};
  }
  const out: Record<string, number> = {};
  for (const row of data || []) {
    const r = row as PlanningLessonFinanceRow;
    out[r.planning_lesson_id] = Number(r.valor_override);
  }
  return out;
}

/** Define ou atualiza o valor diferenciado para um planejamento. Não altera planning_lessons. */
export async function setPlanningLessonFinanceOverride(planningLessonId: string, valorOverride: number): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('planning_lesson_finance')
    .upsert({ planning_lesson_id: planningLessonId, valor_override: valorOverride }, { onConflict: 'planning_lesson_id' });
  if (error) {
    console.error('Erro ao salvar override financeiro:', error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Remove o valor diferenciado para um planejamento (volta a usar o cálculo pela modalidade). */
export async function clearPlanningLessonFinanceOverride(planningLessonId: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('planning_lesson_finance')
    .delete()
    .eq('planning_lesson_id', planningLessonId);
  if (error) {
    console.error('Erro ao remover override financeiro:', error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Chaves de override para itens vindos da Agenda (sem planejamento). */
export function agendaFinanceStorageKey(eventId: string): string {
  return `agenda:${eventId}`;
}

export function agendaSeriesFinanceStorageKey(seriesId: string): string {
  return `agenda-series:${seriesId}`;
}

export function transferFinanceStorageKey(lessonId: string, substituteTeacherId: string): string {
  return `transfer:${lessonId}:${substituteTeacherId}`;
}

/** Carrega overrides de agenda (chaves agenda:… ou agenda-series:…). */
export async function getAgendaFinanceOverrides(storageKeys: string[]): Promise<Record<string, number>> {
  if (storageKeys.length === 0) return {};
  const raw = await getPlanningLessonFinanceOverrides(storageKeys);
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw)) {
    out[key] = value;
  }
  return out;
}

export async function setAgendaFinanceOverride(
  storageKey: string,
  valorOverride: number
): Promise<{ ok: boolean; error?: string }> {
  return setPlanningLessonFinanceOverride(storageKey, valorOverride);
}

export async function clearAgendaFinanceOverride(storageKey: string): Promise<{ ok: boolean; error?: string }> {
  return clearPlanningLessonFinanceOverride(storageKey);
}

// =============================================================================
// MATERIAIS
// =============================================================================

export async function getMaterials(): Promise<MaterialItem[]> {
  let from = 0;
  const all: MaterialItem[] = [];

  while (true) {
    const to = from + SUPABASE_PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      console.error(`Erro ao carregar materiais (offset ${from}):`, error);
      return all;
    }

    const page = (data || []) as MaterialItem[];
    all.push(...page);

    if (page.length < SUPABASE_PAGE_SIZE) break;
    from += SUPABASE_PAGE_SIZE;
  }

  return all;
}

/** Conta materiais publicados (is_active !== false) sem limite de paginação. */
export async function getPublishedMaterialsCount(): Promise<number> {
  const { count, error } = await supabase
    .from('materials')
    .select('id', { count: 'exact', head: true })
    .neq('is_active', false);

  if (error) {
    console.error('Erro ao contar materiais publicados:', error);
    return 0;
  }
  return count || 0;
}

export async function upsertMaterial(material: Partial<MaterialItem>): Promise<MaterialItem | null> {
  if (material.id) {
    const { data, error } = await supabase
      .from('materials')
      .update(material)
      .eq('id', material.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar material:', error); return null; }
    return data;
  } else {
    const { data, error } = await supabase
      .from('materials')
      .insert(material)
      .select()
      .single();
    if (error) { console.error('Erro ao criar material:', error); return null; }
    return data;
  }
}

export async function deleteMaterial(id: string): Promise<boolean> {
  const { error } = await supabase.from('materials').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar material:', error); return false; }
  return true;
}

/** Visualização de material pelo aluno no portal (`owner_user_id` = `users.id` do login). */
export type StudentMaterialViewRow = {
  material_id: string;
  viewed_at: string;
  unviewed_at?: string | null;
};

const STUDENT_MATERIAL_VIEWS_TABLE = 'student_material_views';

/** IDs de materiais atualmente marcados como vistos/concluídos (unviewed_at nulo). */
export async function getStudentMaterialViews(ownerUserId: string): Promise<StudentMaterialViewRow[]> {
  if (!ownerUserId) return [];
  const { data, error } = await supabase
    .from(STUDENT_MATERIAL_VIEWS_TABLE)
    .select('material_id, viewed_at, unviewed_at')
    .eq('owner_user_id', ownerUserId)
    .is('unviewed_at', null);
  if (error) {
    console.error('Erro ao carregar progresso de materiais:', error);
    return [];
  }
  return (data || []) as StudentMaterialViewRow[];
}

/** Marca material como visto ou não visto; persiste no Supabase. */
export async function setStudentMaterialViewed(
  ownerUserId: string,
  materialId: string,
  viewed: boolean
): Promise<boolean> {
  if (!ownerUserId || !materialId) return false;
  const now = new Date().toISOString();
  const row = viewed
    ? { owner_user_id: ownerUserId, material_id: materialId, viewed_at: now, unviewed_at: null }
    : { owner_user_id: ownerUserId, material_id: materialId, unviewed_at: now };
  const { error } = await supabase
    .from(STUDENT_MATERIAL_VIEWS_TABLE)
    .upsert(row, { onConflict: 'owner_user_id,material_id' });
  if (error) {
    console.error('Erro ao salvar progresso de material:', error);
    return false;
  }
  return true;
}

/** Envia para o servidor visualizações que existiam só no navegador (migração única). */
export async function syncStudentMaterialViewsFromLocal(
  ownerUserId: string,
  materialIds: string[]
): Promise<void> {
  if (!ownerUserId || materialIds.length === 0) return;
  const now = new Date().toISOString();
  const rows = materialIds.map((material_id) => ({
    owner_user_id: ownerUserId,
    material_id,
    viewed_at: now,
    unviewed_at: null,
  }));
  const { error } = await supabase
    .from(STUDENT_MATERIAL_VIEWS_TABLE)
    .upsert(rows, { onConflict: 'owner_user_id,material_id' });
  if (error) {
    console.error('Erro ao sincronizar progresso local de materiais:', error);
  }
}

/** Nome do bucket de materiais no Supabase Storage (crie como público no painel) */
const MATERIALS_BUCKET = 'materiais';

/** Nome do bucket de fotos de perfil no Supabase Storage */
const PHOTOS_BUCKET = 'photos';

/** Tamanho máximo de foto de perfil em bytes (2MB) */
export const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024;
export const MAX_PHOTO_SIZE_MB = 2;

/**
 * Faz upload de uma foto de perfil para o Supabase Storage.
 * Crie o bucket "photos" no Supabase (Storage > New bucket > nome "photos", Public).
 * @param file Arquivo de imagem (máx 2MB)
 * @param userId ID do usuário para nomear o arquivo
 * @returns URL pública da foto
 */
export async function uploadProfilePhoto(file: File, userId: string): Promise<string> {
  // Validar tipo
  if (!file.type.startsWith('image/')) {
    throw new Error('O arquivo deve ser uma imagem (JPG, PNG, etc.).');
  }
  
  // Validar tamanho
  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    throw new Error(`A foto deve ter no máximo ${MAX_PHOTO_SIZE_MB}MB. Tamanho atual: ${(file.size / 1024 / 1024).toFixed(1)}MB.`);
  }
  
  // Gerar nome único para evitar cache issues
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const timestamp = Date.now();
  const path = `profiles/${userId}-${timestamp}.${ext}`;
  
  // Upload com upsert para substituir foto anterior
  const { data, error } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .upload(path, file, { 
      upsert: true,
      contentType: file.type
    });
    
  if (error) {
    console.error('Erro ao fazer upload da foto:', error);
    throw new Error(error.message || 'Falha no upload. Verifique se o bucket "photos" existe e é público.');
  }
  
  // Obter URL pública
  const { data: urlData } = supabase.storage.from(PHOTOS_BUCKET).getPublicUrl(data.path);
  return urlData.publicUrl;
}

/**
 * Atualiza a foto de perfil de um usuário no banco de dados.
 * @param userId ID do usuário
 * @param photoUrl URL da foto (pode ser null para remover)
 */
export async function updateUserProfilePhoto(userId: string, photoUrl: string | null): Promise<boolean> {
  const { error } = await supabase
    .from('users')
    .update({ photo_url: photoUrl })
    .eq('id', userId);
    
  if (error) {
    console.error('Erro ao atualizar foto do usuário:', error);
    return false;
  }
  return true;
}

/**
 * Faz upload de um arquivo para o Supabase Storage e retorna a URL pública.
 * Crie o bucket "materiais" no Supabase (Storage > New bucket > nome "materiais", Public).
 */
export async function uploadMaterialFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop() || 'bin';
  const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { data, error } = await supabase.storage
    .from(MATERIALS_BUCKET)
    .upload(path, file, { upsert: false });
  if (error) {
    console.error('Erro ao fazer upload do material:', error);
    throw new Error(error.message || 'Falha no upload. Verifique se o bucket "materiais" existe e é público.');
  }
  const { data: urlData } = supabase.storage.from(MATERIALS_BUCKET).getPublicUrl(data.path);
  return urlData.publicUrl;
}

// =============================================================================
// FERIADOS
// =============================================================================

export async function getHolidays(): Promise<HolidayItem[]> {
  const { data, error } = await supabase
    .from('holidays')
    .select('*')
    .order('start_date');
  
  if (error) {
    console.error('Erro ao carregar feriados:', error);
    return [];
  }
  return data || [];
}

/** Verifica se uma data (YYYY-MM-DD) está dentro de algum feriado/férias. */
export function findHolidayBlockingDate(dateStr: string, holidays: HolidayItem[]): HolidayItem | null {
  return holidays.find(h => dateStr >= h.start_date && dateStr <= h.end_date) || null;
}

export async function upsertHoliday(holiday: Partial<HolidayItem>): Promise<HolidayItem | null> {
  const row: Record<string, unknown> = {
    name: holiday.name,
    start_date: holiday.start_date,
    end_date: holiday.end_date,
    type: holiday.type ?? 'feriado',
  };
  if (holiday.description != null) row.description = holiday.description;
  if (holiday.id) {
    const { data, error } = await supabase
      .from('holidays')
      .update(row)
      .eq('id', holiday.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar feriado:', error); return null; }
    return data as HolidayItem;
  } else {
    const { data, error } = await supabase
      .from('holidays')
      .insert(row)
      .select()
      .single();
    if (error) { console.error('Erro ao criar feriado:', error); return null; }
    return data as HolidayItem;
  }
}

export async function deleteHoliday(id: string): Promise<boolean> {
  const { error } = await supabase.from('holidays').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar feriado:', error); return false; }
  return true;
}

// =============================================================================
// USUÁRIOS (mantido para consistência)
// =============================================================================

export async function getUsers() {
  const data = await fetchAllWithPagination<any>(
    'users',
    '*',
    'created_at',
    false
  );
  if (data.length === 0) return [];
  return data;
}

// =============================================================================
// PROVAS/AVALIAÇÕES
// =============================================================================

export async function getExams(): Promise<ExamItem[]> {
  const { data, error } = await supabase
    .from('exams')
    .select('*')
    .order('exam_date', { ascending: true });
  
  if (error) {
    console.error('Erro ao carregar provas:', error);
    return [];
  }
  return data || [];
}

export type TurmaExamRow = {
  id: string;
  turma_id: string;
  title: string;
  description?: string | null;
  disciplina_id: string;
  /** União de `disciplinas.id` para o banco de questões (ex.: homônimos em outros cursos). Null/vazio = só `disciplina_id`. */
  question_pool_disciplina_ids?: string[] | null;
  total_questions: number;
  duration_minutes: number;
  available_from: string;
  available_until: string;
  max_attempts?: number;
  passing_score?: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
};

export type TurmaExamAllowedStudentRow = {
  exam_id: string;
  student_id: string;
  created_at?: string;
};

/** Todas as provas por turma (Supabase) — para a gestão de provas */
export async function getAllTurmaExams(): Promise<TurmaExamRow[]> {
  const { data, error } = await supabase
    .from('turma_exams')
    .select('*')
    .order('available_from', { ascending: false });
  if (error) {
    console.error('Erro ao carregar provas por turma:', error);
    return [];
  }
  return (data || []) as TurmaExamRow[];
}

/** Provas por turma no Supabase — por turmas (portal do aluno) */
export async function getTurmaExamsFromSupabase(turmaIds: string[]): Promise<TurmaExamRow[]> {
  if (turmaIds.length === 0) return [];
  const { data, error } = await supabase
    .from('turma_exams')
    .select('*')
    .in('turma_id', turmaIds)
    .eq('is_active', true)
    .order('available_from', { ascending: true });
  if (error) {
    console.error('Erro ao carregar provas por turma (Supabase):', error);
    return [];
  }
  return (data || []) as TurmaExamRow[];
}

/** Criar ou atualizar prova por turma no Supabase */
export async function upsertTurmaExamSupabase(row: {
  id?: string;
  title: string;
  turma_id: string;
  disciplina_id: string;
  /** Pool estendido de disciplinas para o banco; omitir ou null = só disciplina_id. */
  question_pool_disciplina_ids?: string[] | null;
  total_questions: number;
  duration_minutes: number;
  available_from: string;
  available_until: string;
  max_attempts?: number;
  passing_score?: number;
  is_active?: boolean;
}): Promise<TurmaExamRow | null> {
  const poolRaw = row.question_pool_disciplina_ids;
  const poolDedup = poolRaw?.length
    ? [...new Set(poolRaw.filter(Boolean))]
    : null;
  const poolSingle =
    poolDedup &&
    poolDedup.length === 1 &&
    poolDedup[0] === row.disciplina_id;
  const poolPayload =
    poolDedup && poolDedup.length > 0 && !poolSingle ? poolDedup : null;

  const body: Record<string, unknown> = {
    title: row.title,
    turma_id: row.turma_id,
    disciplina_id: row.disciplina_id,
    total_questions: row.total_questions,
    duration_minutes: row.duration_minutes,
    available_from: row.available_from,
    available_until: row.available_until,
    max_attempts: row.max_attempts ?? 3,
    passing_score: row.passing_score ?? 60,
    is_active: row.is_active !== false
  };
  body.question_pool_disciplina_ids = poolPayload;
  if (row.id) {
    const { data, error } = await supabase.from('turma_exams').update(body).eq('id', row.id).select().single();
    if (error) { console.error('Erro ao atualizar prova por turma:', error); return null; }
    return data as TurmaExamRow;
  }
  const { data, error } = await supabase.from('turma_exams').insert(body).select().single();
  if (error) { console.error('Erro ao criar prova por turma:', error); return null; }
  return data as TurmaExamRow;
}

/** Excluir prova por turma no Supabase */
export async function deleteTurmaExamSupabase(id: string): Promise<boolean> {
  const { error } = await supabase.from('turma_exams').delete().eq('id', id);
  if (error) { console.error('Erro ao excluir prova por turma:', error); return false; }
  return true;
}

/** Buscar uma prova por turma por id */
export async function getTurmaExamById(id: string): Promise<TurmaExamRow | null> {
  const { data, error } = await supabase.from('turma_exams').select('*').eq('id', id).maybeSingle();
  if (error) { console.error('Erro ao buscar prova por turma:', error); return null; }
  return data as TurmaExamRow | null;
}

/** Alunos com liberação individual para a prova; vazio = prova liberada para toda a turma. */
export async function getTurmaExamAllowedStudentIds(examId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('turma_exam_allowed_students')
    .select('student_id')
    .eq('exam_id', examId);
  if (error) {
    console.error('Erro ao carregar liberações individuais da prova:', error);
    return [];
  }
  return (data || []).map((r: { student_id: string }) => r.student_id);
}

export type ReplaceTurmaExamAllowedStudentsResult = {
  ok: boolean;
  /** Tabela `turma_exam_allowed_students` ausente no Supabase — rode o script SQL do repositório. */
  missingTable?: boolean;
  errorMessage?: string;
};

function isMissingTurmaExamAllowedTable(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  if (err.code === 'PGRST205') return true;
  const m = (err.message || '').toLowerCase();
  return m.includes('turma_exam_allowed_students') && m.includes('could not find');
}

/** Substitui a lista de alunos liberados da prova. Lista vazia = liberar para turma toda. */
export async function replaceTurmaExamAllowedStudents(
  examId: string,
  studentIds: string[]
): Promise<ReplaceTurmaExamAllowedStudentsResult> {
  const unique = [...new Set(studentIds.filter(Boolean))];
  const del = await supabase.from('turma_exam_allowed_students').delete().eq('exam_id', examId);
  if (del.error) {
    console.error('Erro ao limpar liberações individuais da prova:', del.error);
    return {
      ok: false,
      missingTable: isMissingTurmaExamAllowedTable(del.error),
      errorMessage: del.error.message,
    };
  }
  if (unique.length === 0) return { ok: true };
  const payload = unique.map((student_id) => ({ exam_id: examId, student_id }));
  const ins = await supabase.from('turma_exam_allowed_students').insert(payload);
  if (ins.error) {
    console.error('Erro ao salvar liberações individuais da prova:', ins.error);
    return {
      ok: false,
      missingTable: isMissingTurmaExamAllowedTable(ins.error),
      errorMessage: ins.error.message,
    };
  }
  return { ok: true };
}

/** Busca liberações individuais para várias provas (uso no portal do aluno). */
export async function getTurmaExamAllowedStudentsForExams(examIds: string[]): Promise<TurmaExamAllowedStudentRow[]> {
  if (!examIds.length) return [];
  const { data, error } = await supabase
    .from('turma_exam_allowed_students')
    .select('exam_id, student_id')
    .in('exam_id', examIds);
  if (error) {
    console.error('Erro ao carregar liberações individuais por prova:', error);
    return [];
  }
  return (data || []) as TurmaExamAllowedStudentRow[];
}

/** Questões do banco (exam_questions) por disciplina */
export interface ExamQuestionRow {
  id: string;
  disciplina_id: string;
  question: string;
  options: string[];
  correct_answer: number;
  difficulty?: string;
  image_url?: string | null;
}
function mapExamQuestionDbRowOptions(r: { options?: unknown }): ExamQuestionRow {
  return {
    ...(r as ExamQuestionRow),
    options: Array.isArray(r.options) ? r.options : [],
  };
}

/** Carrega todas as linhas de exam_questions com paginação (evita teto ~1000 do PostgREST). */
async function fetchAllExamQuestionDbRows(options?: {
  disciplinaId?: string;
  disciplinaIds?: string[];
  orderAscending?: boolean;
}): Promise<ExamQuestionDbRow[]> {
  let from = 0;
  const all: ExamQuestionDbRow[] = [];
  const ascending = options?.orderAscending ?? false;

  while (true) {
    const to = from + SUPABASE_PAGE_SIZE - 1;
    let query = supabase
      .from('exam_questions')
      .select('*')
      .order('created_at', { ascending });
    if (options?.disciplinaId) {
      query = query.eq('disciplina_id', options.disciplinaId);
    } else if (options?.disciplinaIds?.length) {
      query = query.in('disciplina_id', options.disciplinaIds);
    }
    const { data, error } = await query.range(from, to);
    if (error) {
      console.error(`Erro ao carregar exam_questions (offset ${from}):`, error);
      return all;
    }
    const page = (data || []) as ExamQuestionDbRow[];
    all.push(...page);
    if (page.length < SUPABASE_PAGE_SIZE) break;
    from += SUPABASE_PAGE_SIZE;
  }
  return all;
}

export async function getQuestionsByDisciplina(disciplinaId: string): Promise<ExamQuestionRow[]> {
  const rows = await fetchAllExamQuestionDbRows({ disciplinaId, orderAscending: true });
  return rows.map(mapExamQuestionDbRowOptions);
}

/** Questões do banco para várias disciplinas (pool de prova por turma), sem duplicar por `id`. */
export async function getExamQuestionsForDisciplinaPool(disciplinaIds: string[]): Promise<ExamQuestionRow[]> {
  const uniq = [...new Set((disciplinaIds || []).filter(Boolean))];
  if (uniq.length === 0) return [];
  const rows = await fetchAllExamQuestionDbRows({
    disciplinaId: uniq.length === 1 ? uniq[0] : undefined,
    disciplinaIds: uniq.length > 1 ? uniq : undefined,
    orderAscending: true,
  });
  const mapped = rows.map(mapExamQuestionDbRowOptions);
  const seen = new Set<string>();
  return mapped.filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });
}

/** Mapear difficulty do Supabase (easy/medium/hard) para UI (facil/medio/dificil) */
function mapDifficultyFromDb(d?: string): 'facil' | 'medio' | 'dificil' {
  if (d === 'easy') return 'facil';
  if (d === 'hard') return 'dificil';
  return 'medio';
}
function mapDifficultyToDb(d: 'facil' | 'medio' | 'dificil'): string {
  if (d === 'facil') return 'easy';
  if (d === 'dificil') return 'hard';
  return 'medium';
}

/** Tipo usado na tela de Gestão de Provas (Banco de Questões) - compatível com QuestionItem do storage */
export interface QuestionItemForExam {
  id: string;
  disciplinaId: string;
  courseId: string;
  question: string;
  type: 'multiple' | 'essay' | 'truefalse';
  options?: string[];
  correctAnswer?: string | number;
  points: number;
  difficulty: 'facil' | 'medio' | 'dificil';
  createdAt: number;
  imageUrl?: string | null;
}

/** Linha bruta de exam_questions retornada pelo Supabase */
interface ExamQuestionDbRow {
  id: string;
  disciplina_id: string;
  question: string;
  options?: string[];
  correct_answer: number;
  difficulty?: string;
  created_at?: string;
  image_url?: string | null;
}

function mapExamQuestionRowToItem(r: ExamQuestionDbRow): QuestionItemForExam {
  return {
    id: r.id,
    disciplinaId: r.disciplina_id,
    courseId: '',
    question: r.question,
    type: 'multiple',
    options: Array.isArray(r.options) ? r.options : [],
    correctAnswer: r.correct_answer,
    points: 1,
    difficulty: mapDifficultyFromDb(r.difficulty),
    createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
    imageUrl: r.image_url ?? null
  };
}

/** Buscar todas as questões do banco (para a aba Banco de Questões na Gestão de Provas) */
export async function getAllExamQuestions(): Promise<QuestionItemForExam[]> {
  const rows = await fetchAllExamQuestionDbRows({ orderAscending: false });
  return rows.map((r) => mapExamQuestionRowToItem(r));
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Faz upload de imagem para uma questão de prova.
 * Reutiliza o bucket público "photos", em uma subpasta "exam-questions/".
 */
export const MAX_QUESTION_IMAGE_SIZE_MB = 4;
const MAX_QUESTION_IMAGE_SIZE_BYTES = MAX_QUESTION_IMAGE_SIZE_MB * 1024 * 1024;

export async function uploadExamQuestionImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('O arquivo deve ser uma imagem (JPG, PNG, WEBP, etc.).');
  }
  if (file.size > MAX_QUESTION_IMAGE_SIZE_BYTES) {
    throw new Error(`A imagem deve ter no máximo ${MAX_QUESTION_IMAGE_SIZE_MB}MB. Tamanho atual: ${(file.size / 1024 / 1024).toFixed(1)}MB.`);
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const path = `exam-questions/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { data, error } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type });
  if (error) {
    console.error('Erro ao fazer upload da imagem da questão:', error);
    throw new Error(error.message || 'Falha no upload. Verifique se o bucket "photos" existe e é público.');
  }
  const { data: urlData } = supabase.storage.from(PHOTOS_BUCKET).getPublicUrl(data.path);
  return urlData.publicUrl;
}

/** Salvar ou atualizar questão no Supabase (exam_questions) */
export async function upsertExamQuestion(question: QuestionItemForExam): Promise<QuestionItemForExam | null> {
  const correctAnswer = typeof question.correctAnswer === 'string' ? parseInt(question.correctAnswer, 10) : (question.correctAnswer ?? 0);
  const payload: Record<string, unknown> = {
    disciplina_id: question.disciplinaId,
    question: question.question,
    options: question.options && question.options.length > 0 ? question.options : ['', '', '', ''],
    correct_answer: Number.isNaN(correctAnswer) ? 0 : correctAnswer,
    difficulty: mapDifficultyToDb(question.difficulty),
    image_url: question.imageUrl ?? null
  };
  const isUuid = question.id && UUID_REGEX.test(question.id);
  let row: ExamQuestionDbRow | null = null;
  if (isUuid) {
    const res = await supabase.from('exam_questions').update(payload).eq('id', question.id).select().single();
    if (res.error) { console.error('Erro ao atualizar questão:', res.error); return null; }
    row = res.data as ExamQuestionDbRow | null;
  } else {
    const res = await supabase.from('exam_questions').insert(payload).select().single();
    if (res.error) { console.error('Erro ao inserir questão:', res.error); return null; }
    row = res.data as ExamQuestionDbRow | null;
  }
  if (!row) return null;
  return mapExamQuestionRowToItem(row);
}

/** Excluir questão do Supabase */
export async function deleteExamQuestion(id: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('exam_questions')
    .delete()
    .eq('id', id)
    .select('id');
  if (error) { console.error('Erro ao excluir questão:', error); return false; }
  if (!data || data.length === 0) {
    console.error('Exclusão da questão não afetou nenhuma linha (verifique RLS de exam_questions).');
    return false;
  }
  return true;
}

/** Tentativas do aluno em uma prova (turma_exam) */
export interface StudentAttemptRow {
  id: string;
  student_id: string;
  exam_id: string;
  answers: number[];
  score: number;
  completed_at: string;
  question_ids?: string[] | null;
}
export async function getStudentAttemptsForExam(studentId: string, examId: string): Promise<StudentAttemptRow[]> {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const validStudentIds = (await resolveStudentGradeIds(studentId)).filter((id) => uuidRegex.test(id));
  if (validStudentIds.length === 0) return [];
  const { data, error } = await supabase
    .from('student_exam_attempts')
    .select('*')
    .in('student_id', validStudentIds)
    .eq('exam_id', examId)
    .order('completed_at', { ascending: false });
  if (error) { console.error('Erro ao carregar tentativas:', error); return []; }
  return (data || []) as StudentAttemptRow[];
}

/** Todas as tentativas de uma prova por turma (para o professor ver notas) */
export async function getAttemptsForExam(examId: string): Promise<StudentAttemptRow[]> {
  const { data, error } = await supabase
    .from('student_exam_attempts')
    .select('*')
    .eq('exam_id', examId)
    .order('completed_at', { ascending: false });
  if (error) { console.error('Erro ao carregar tentativas da prova:', error); return []; }
  return (data || []) as StudentAttemptRow[];
}

/** Uma tentativa por id (para Ver Respostas / prova corrigida) */
export async function getAttemptById(attemptId: string): Promise<StudentAttemptRow | null> {
  const { data, error } = await supabase
    .from('student_exam_attempts')
    .select('*')
    .eq('id', attemptId)
    .maybeSingle();
  if (error) { console.error('Erro ao carregar tentativa:', error); return null; }
  return data as StudentAttemptRow | null;
}

/** Salvar tentativa (resposta da prova). question_ids opcional (ordem das questões para mostrar acerto/erro). */
export async function saveStudentExamAttempt(row: {
  student_id: string;
  exam_id: string;
  answers: number[];
  score: number;
  completed_at: string;
  question_ids?: string[] | null;
}): Promise<StudentAttemptRow | null> {
  // Regra de segurança: tentativa só pode ser salva dentro da janela da prova por turma.
  const examRes = await supabase
    .from('turma_exams')
    .select('id, available_from, available_until, is_active')
    .eq('id', row.exam_id)
    .maybeSingle();
  if (examRes.error) {
    console.error('Erro ao validar janela da prova:', examRes.error);
    return null;
  }
  if (examRes.data) {
    const exam = examRes.data as {
      available_from?: string | null;
      available_until?: string | null;
      is_active?: boolean | null;
    };
    const start = exam.available_from ? new Date(exam.available_from).getTime() : NaN;
    const end = exam.available_until ? new Date(exam.available_until).getTime() : NaN;
    const now = Date.now();
    const isOutsideWindow = Number.isNaN(start) || Number.isNaN(end) || now < start || now > end;
    if (exam.is_active === false || isOutsideWindow) {
      console.warn('Tentativa bloqueada fora da janela permitida da prova.', {
        exam_id: row.exam_id,
        now,
        start,
        end,
        is_active: exam.is_active
      });
      return null;
    }
  }

  // Se a prova possui liberações individuais, só os alunos listados podem responder.
  const allowedRes = await supabase
    .from('turma_exam_allowed_students')
    .select('student_id')
    .eq('exam_id', row.exam_id);
  if (allowedRes.error) {
    console.error('Erro ao validar liberação individual da prova:', allowedRes.error);
    return null;
  }
  const allowedRows = (allowedRes.data || []) as Array<{ student_id: string }>;
  if (allowedRows.length > 0 && !allowedRows.some((r) => r.student_id === row.student_id)) {
    console.warn('Tentativa bloqueada: aluno sem liberação individual para esta prova.', {
      exam_id: row.exam_id,
      student_id: row.student_id
    });
    return null;
  }

  const payload = { ...row };
  if (payload.question_ids && Array.isArray(payload.question_ids) && payload.question_ids.length === 0) {
    delete (payload as { question_ids?: string[] }).question_ids;
  }
  let { data, error } = await supabase
    .from('student_exam_attempts')
    .insert(payload)
    .select()
    .single();
  if (error && payload.question_ids && (error.message?.includes('column') || error.code === '42703')) {
    const { student_id, exam_id, answers, score, completed_at } = payload;
    const fallback = await supabase.from('student_exam_attempts').insert({ student_id, exam_id, answers, score, completed_at }).select().single();
    if (fallback.error) { console.error('Erro ao salvar tentativa:', fallback.error); return null; }
    return fallback.data as StudentAttemptRow;
  }
  if (error) { console.error('Erro ao salvar tentativa:', error); return null; }
  return data as StudentAttemptRow;
}

/** Buscar questões por lista de IDs (mesma ordem pode ser reconstruída no front) */
export async function getExamQuestionsByIds(ids: string[]): Promise<ExamQuestionRow[]> {
  if (!ids || ids.length === 0) return [];
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  const all: ExamQuestionRow[] = [];
  for (let i = 0; i < uniqueIds.length; i += SUPABASE_IN_BATCH_SIZE) {
    const batch = uniqueIds.slice(i, i + SUPABASE_IN_BATCH_SIZE);
    const { data, error } = await supabase.from('exam_questions').select('*').in('id', batch);
    if (error) {
      console.error('Erro ao carregar questões por ids:', error);
      continue;
    }
    all.push(...((data || []) as ExamQuestionRow[]).map(mapExamQuestionDbRowOptions));
  }
  const orderMap = new Map(ids.map((id, idx) => [id, idx]));
  return all.slice().sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
}

export async function upsertExam(exam: Partial<ExamItem>): Promise<ExamItem | null> {
  if (exam.id) {
    const { data, error } = await supabase
      .from('exams')
      .update(exam)
      .eq('id', exam.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar prova:', error); return null; }
    return data;
  } else {
    const { data, error } = await supabase
      .from('exams')
      .insert(exam)
      .select()
      .single();
    if (error) { console.error('Erro ao criar prova:', error); return null; }
    return data;
  }
}

export async function deleteExam(id: string): Promise<boolean> {
  const { error } = await supabase.from('exams').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar prova:', error); return false; }
  return true;
}

// =============================================================================
// NOTAS
// =============================================================================

export async function getGrades(): Promise<GradeItem[]> {
  const { data, error } = await supabase
    .from('grades')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    if (error.code !== 'PGRST205') console.error('Erro ao carregar notas:', error);
    return [];
  }
  return data || [];
}

export async function getGradesByStudent(studentId: string): Promise<GradeItem[]> {
  const { data, error } = await supabase
    .from('grades')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  
  if (error) {
    if (error.code !== 'PGRST205') console.error('Erro ao carregar notas do aluno:', error);
    return [];
  }
  return data || [];
}

export async function upsertGrade(grade: Partial<GradeItem>): Promise<GradeItem | null> {
  const payload: Partial<GradeItem> = {
    student_id: grade.student_id,
    exam_id: grade.exam_id,
    disciplina_id: grade.disciplina_id,
    course_id: grade.course_id,
    score: grade.score,
    max_score: grade.max_score,
    percentage: grade.percentage,
    status: grade.status,
    feedback: grade.feedback,
    graded_at: grade.graded_at,
    graded_by: grade.graded_by,
  };
  if (grade.id) {
    const { data, error } = await supabase
      .from('grades')
      .update(payload)
      .eq('id', grade.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar nota:', error); return null; }
    return data;
  } else {
    const { data, error } = await supabase
      .from('grades')
      .insert(payload)
      .select()
      .single();
    if (error) { console.error('Erro ao criar nota:', error); return null; }
    return data;
  }
}

async function getLatestManualGradeScore(validStudentIds: string[], disciplinaId: string, courseIds?: string[]): Promise<number | null> {
  const readScore = (rows: unknown[] | null | undefined): number | null => {
    const row = rows?.[0] as { score?: number | null } | undefined;
    if (row?.score == null) return null;
    const score = Number(row.score);
    return Number.isFinite(score) ? Math.round(score * 100) / 100 : null;
  };

  let query = supabase
    .from('grades')
    .select('score, created_at')
    .in('student_id', validStudentIds)
    .eq('disciplina_id', disciplinaId)
    .is('exam_id', null)
    .order('created_at', { ascending: false, nullsFirst: false })
    .limit(1);

  if (courseIds && courseIds.length > 0) {
    query = query.in('course_id', courseIds);
  }

  const { data, error } = await query;
  if (error) {
    console.warn('getLatestManualGradeScore:', error);
    return null;
  }
  return readScore(data as unknown[] | null | undefined);
}

export async function deleteGrade(id: string): Promise<boolean> {
  const { error } = await supabase.from('grades').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar nota:', error); return false; }
  return true;
}

async function resolveStudentGradeIds(studentId: string): Promise<string[]> {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const isUuid = (value?: string | null): value is string => !!value && uuidRegex.test(value);
  const ids = new Set<string>();
  if (isUuid(studentId)) ids.add(studentId);
  const { data } = await supabase
    .from('students')
    .select('id, user_id, email')
    .or(`id.eq.${studentId},user_id.eq.${studentId}`)
    .maybeSingle();
  const row = data as { id?: string; user_id?: string; email?: string } | null;
  if (isUuid(row?.id)) ids.add(row.id);
  if (isUuid(row?.user_id)) ids.add(row.user_id);

  // Legado: em algumas bases `grades.student_id` usa users.id, mas `students.user_id` pode estar vazio.
  // Nesse caso, tentamos mapear por e-mail para obter o id correspondente na tabela users.
  const email = row?.email?.trim().toLowerCase();
  if (email) {
    const { data: userByEmail } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();
    const uid = (userByEmail as { id?: string } | null)?.id;
    if (isUuid(uid)) ids.add(uid);
  } else if (isUuid(studentId)) {
    const { data: userRow } = await supabase
      .from('users')
      .select('id, email')
      .eq('id', studentId)
      .maybeSingle();
    const userEmail = (userRow as { email?: string } | null)?.email?.trim().toLowerCase();
    if (userEmail) {
      const { data: studentByEmail } = await supabase
        .from('students')
        .select('id, user_id')
        .eq('email', userEmail)
        .maybeSingle();
      const s = studentByEmail as { id?: string; user_id?: string } | null;
      if (isUuid(s?.id)) ids.add(s.id);
      if (isUuid(s?.user_id)) ids.add(s.user_id);
    }
  }
  return Array.from(ids);
}

/**
 * Última nota de prova lançada manualmente em `grades` (sem vínculo com prova do portal: exam_id nulo).
 * Não usar `.maybeSingle()` com `.limit(1)` — o cliente pode tratar a resposta como inválida.
 */
export async function getManualProvaGradeScore(studentId: string, disciplinaId: string): Promise<number | null> {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const isUuid = (value?: string | null): value is string => !!value && uuidRegex.test(value);
  const studentIds = await resolveStudentGradeIds(studentId);
  const validStudentIds = studentIds.filter((id) => isUuid(id));
  if (validStudentIds.length === 0 || !disciplinaId) return null;

  const { data: studentCtx } = await supabase
    .from('students')
    .select('id, user_id, course_id, course_ids')
    .or(`id.eq.${studentId},user_id.eq.${studentId}`)
    .maybeSingle();

  const ctx = studentCtx as { course_id?: string | null; course_ids?: string[] | null } | null;
  const courseIds = new Set<string>();
  if (ctx?.course_id && isUuid(ctx.course_id)) courseIds.add(ctx.course_id);
  if (Array.isArray(ctx?.course_ids)) {
    for (const cid of ctx.course_ids) {
      if (isUuid(cid)) courseIds.add(cid);
    }
  }

  if (courseIds.size > 0) {
    const scopedScore = await getLatestManualGradeScore(validStudentIds, disciplinaId, Array.from(courseIds));
    if (scopedScore != null) return scopedScore;
  }

  return getLatestManualGradeScore(validStudentIds, disciplinaId);
}

async function getBestProvaScoreFromExamAttempts(studentId: string, disciplinaId: string): Promise<number | null> {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const validStudentIds = (await resolveStudentGradeIds(studentId)).filter((id) => uuidRegex.test(id));
  if (validStudentIds.length === 0 || !disciplinaId) return null;

  const { data: examsData, error: examsError } = await supabase
    .from('turma_exams')
    .select('id, total_questions')
    .eq('disciplina_id', disciplinaId);
  if (examsError || !examsData?.length) return null;

  let best = 0;
  for (const exam of examsData) {
    const totalQ = Math.max(1, (exam as { total_questions?: number }).total_questions ?? 10);
    const { data: attempts } = await supabase
      .from('student_exam_attempts')
      .select('score')
      .eq('exam_id', exam.id)
      .in('student_id', validStudentIds);
    for (const a of attempts || []) {
      const score = (a as { score?: number }).score ?? 0;
      const grade = (score / totalQ) * 10;
      if (grade > best) best = grade;
    }
  }
  return best > 0 ? Math.round(best * 100) / 100 : null;
}

/** Nota de prova (0–10) do aluno na disciplina, a partir das tentativas em provas por turma. Retorna null se não houver tentativa. */
export async function getProvaGradeForStudentDisciplina(studentId: string, disciplinaId: string): Promise<number | null> {
  const fromAttempts = await getBestProvaScoreFromExamAttempts(studentId, disciplinaId);
  if (fromAttempts != null && fromAttempts > 0) return fromAttempts;

  const manual = await getManualProvaGradeScore(studentId, disciplinaId);
  if (manual != null) return manual;

  return null;
}

// =============================================================================
// ATUALIZAR FOTO DO USUÁRIO
// =============================================================================

export async function updateUserPhoto(userId: string, photoUrl: string | null): Promise<boolean> {
  const { error } = await supabase
    .from('users')
    .update({ photo_url: photoUrl && photoUrl.trim() ? photoUrl : null })
    .eq('id', userId);
  
  if (error) {
    console.error('Erro ao atualizar foto:', error);
    return false;
  }
  return true;
}

export async function updateStudentPhoto(studentId: string, photoUrl: string | null): Promise<boolean> {
  const { error } = await supabase
    .from('students')
    .update({ photo_url: photoUrl && photoUrl.trim() ? photoUrl.trim() : null })
    .eq('id', studentId);
  
  if (error) {
    console.error('Erro ao atualizar foto do aluno:', error);
    return false;
  }
  return true;
}

// =============================================================================
// FREQUÊNCIA / PRESENÇA
// =============================================================================

export interface AttendanceItem {
  id: string;
  event_id?: string;
  student_id?: string;
  user_id?: string;
  turma_id?: string;
  disciplina_id?: string;
  course_id?: string;
  date: string;
  status: 'presente' | 'ausente' | 'justificado' | 'atrasado';
  justification?: string;
  registered_by?: string;
  registered_at?: string;
  created_at?: string;
  updated_at?: string;
}

/** Busca TODAS as frequências com paginação (evita limite 1000 do Supabase). */
export async function getAttendance(): Promise<AttendanceItem[]> {
  return fetchAllWithPagination<AttendanceItem>(
    'attendance',
    '*',
    'date',
    false
  );
}

export async function getAttendanceByEvent(eventId: string): Promise<AttendanceItem[]> {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });
  
  if (error) {
    if (error.code !== 'PGRST205') console.error('Erro ao carregar frequência do evento:', error);
    return [];
  }
  return data || [];
}

/** Busca todas as frequências do aluno com paginação (evita limite 1000). */
export async function getAttendanceByStudent(studentId: string): Promise<AttendanceItem[]> {
  const all: AttendanceItem[] = [];
  let from = 0;
  while (true) {
    const to = from + SUPABASE_PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .or(`student_id.eq.${studentId},user_id.eq.${studentId}`)
      .order('date', { ascending: false })
      .range(from, to);
    if (error) {
      if (error.code !== 'PGRST205') console.error('Erro ao carregar frequência do aluno:', error);
      return all;
    }
    const page = (data || []) as AttendanceItem[];
    all.push(...page);
    if (page.length < SUPABASE_PAGE_SIZE) break;
    from += SUPABASE_PAGE_SIZE;
  }
  return all;
}

export async function getAttendanceByTurma(turmaId: string): Promise<AttendanceItem[]> {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('turma_id', turmaId)
    .order('date', { ascending: false });
  
  if (error) {
    if (error.code !== 'PGRST205') console.error('Erro ao carregar frequência da turma:', error);
    return [];
  }
  return data || [];
}

export async function getAttendanceByDateRange(startDate: string, endDate: string): Promise<AttendanceItem[]> {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .gte('date', startDate)
    .lte('date', endDate)
    .order('date', { ascending: false });
  
  if (error) {
    if (error.code !== 'PGRST205') console.error('Erro ao carregar frequência por período:', error);
    return [];
  }
  return data || [];
}

function newAttendanceId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)).replace('y', () => (Math.floor(Math.random() * 4) + 8).toString(16));
}

/** Marca evento como "Aula dada" após lançamento de frequência (não altera canceladas). */
export async function markEventAsLessonGivenOnAttendance(eventId: string): Promise<void> {
  if (!eventId) return;
  const { data: event, error } = await supabase
    .from('events')
    .select('status')
    .eq('id', eventId)
    .maybeSingle();
  if (error || !event) return;
  const s = String((event as { status?: string }).status || '').toLowerCase();
  if (s === 'cancelado' || s === 'cancelled' || s === 'concluido' || s === 'completed') return;
  const { error: updateError } = await supabase
    .from('events')
    .update({ status: 'concluido' })
    .eq('id', eventId);
  if (updateError) console.error('Erro ao marcar aula como dada:', updateError);
}

export async function markEventsAsLessonGivenOnAttendance(eventIds: string[]): Promise<void> {
  const ids = Array.from(new Set((eventIds || []).filter(Boolean)));
  await Promise.all(ids.map((id) => markEventAsLessonGivenOnAttendance(id)));
}

/** Reverte para "Agendada" quando não resta frequência e o status era "Aula dada". */
export async function revertEventLessonGivenIfNoAttendance(eventId: string): Promise<void> {
  if (!eventId) return;
  const { count, error: countError } = await supabase
    .from('attendance')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', eventId);
  if (countError) {
    console.error('Erro ao verificar frequência do evento:', countError);
    return;
  }
  if ((count ?? 0) > 0) return;

  const { data: event, error } = await supabase
    .from('events')
    .select('status')
    .eq('id', eventId)
    .maybeSingle();
  if (error || !event) return;
  const s = String((event as { status?: string }).status || '').toLowerCase();
  if (s !== 'concluido' && s !== 'completed') return;

  const { error: updateError } = await supabase
    .from('events')
    .update({ status: 'agendado' })
    .eq('id', eventId);
  if (updateError) console.error('Erro ao reverter status da aula:', updateError);
}

export async function revertEventsLessonGivenIfNoAttendance(eventIds: string[]): Promise<void> {
  const ids = Array.from(new Set((eventIds || []).filter(Boolean)));
  await Promise.all(ids.map((id) => revertEventLessonGivenIfNoAttendance(id)));
}

export async function upsertAttendance(attendance: Partial<AttendanceItem>): Promise<AttendanceItem | null> {
  if (attendance.id) {
    const { data, error } = await supabase
      .from('attendance')
      .update(attendance)
      .eq('id', attendance.id)
      .select()
      .single();
    if (error) { console.error('Erro ao atualizar frequência:', error); return null; }
    if (attendance.event_id) await markEventAsLessonGivenOnAttendance(attendance.event_id);
    return data;
  } else {
    const row = { ...attendance, id: attendance.id || newAttendanceId() };
    const { data, error } = await supabase
      .from('attendance')
      .insert(row)
      .select()
      .single();
    if (error) { console.error('Erro ao registrar frequência:', error); return null; }
    if (attendance.event_id) await markEventAsLessonGivenOnAttendance(attendance.event_id);
    return data;
  }
}

export async function upsertAttendanceBatch(attendances: Partial<AttendanceItem>[]): Promise<boolean> {
  let success = true;
  const savedEventIds = new Set<string>();

  for (const attendance of attendances) {
    // Se já tem id, é um update direto
    if (attendance.id) {
      const { error } = await supabase
        .from('attendance')
        .update(attendance)
        .eq('id', attendance.id);
      if (error) {
        console.error('Erro ao atualizar frequência:', error);
        success = false;
      } else if (attendance.event_id) {
        savedEventIds.add(attendance.event_id);
      }
      continue;
    }

    // Se não tem id, verificar se já existe registro para event_id + student_id
    if (attendance.event_id && attendance.student_id) {
      const { data: existing } = await supabase
        .from('attendance')
        .select('id')
        .eq('event_id', attendance.event_id)
        .eq('student_id', attendance.student_id)
        .maybeSingle();
      
      if (existing) {
        // Update no registro existente
        const { error } = await supabase
          .from('attendance')
          .update(attendance)
          .eq('id', existing.id);
        if (error) {
          console.error('Erro ao atualizar frequência existente:', error);
          success = false;
        } else if (attendance.event_id) {
          savedEventIds.add(attendance.event_id);
        }
      } else {
        // Insert novo registro
        const { error } = await supabase
          .from('attendance')
          .insert({ ...attendance, id: newAttendanceId() });
        if (error) {
          console.error('Erro ao inserir frequência:', error);
          success = false;
        } else if (attendance.event_id) {
          savedEventIds.add(attendance.event_id);
        }
      }
    } else {
      // Sem event_id/student_id, apenas inserir
      const { error } = await supabase
        .from('attendance')
        .insert({ ...attendance, id: attendance.id || newAttendanceId() });
      if (error) {
        console.error('Erro ao inserir frequência:', error);
        success = false;
      } else if (attendance.event_id) {
        savedEventIds.add(attendance.event_id);
      }
    }
  }

  if (savedEventIds.size > 0) {
    await markEventsAsLessonGivenOnAttendance(Array.from(savedEventIds));
  }

  return success;
}

export async function deleteAttendance(id: string): Promise<boolean> {
  const { data: row } = await supabase.from('attendance').select('event_id').eq('id', id).maybeSingle();
  const eventId = (row as { event_id?: string } | null)?.event_id;

  const { error } = await supabase.from('attendance').delete().eq('id', id);
  if (error) { console.error('Erro ao deletar frequência:', error); return false; }

  if (eventId) await revertEventLessonGivenIfNoAttendance(eventId);
  return true;
}

/** Remove todos os registros de frequência vinculados a um evento/aula (volta ao estado “sem registro”). */
export async function deleteAttendanceByEventId(eventId: string): Promise<boolean> {
  if (!eventId) return false;
  const { error } = await supabase.from('attendance').delete().eq('event_id', eventId);
  if (error) {
    console.error('Erro ao remover frequências do evento:', error);
    return false;
  }
  await revertEventLessonGivenIfNoAttendance(eventId);
  return true;
}

export async function deleteAttendanceByEventIds(eventIds: string[]): Promise<boolean> {
  const ids = Array.from(new Set((eventIds || []).filter(Boolean)));
  if (ids.length === 0) return true;
  const { error } = await supabase.from('attendance').delete().in('event_id', ids);
  if (error) {
    console.error('Erro ao remover frequências dos eventos:', error);
    return false;
  }
  await revertEventsLessonGivenIfNoAttendance(ids);
  return true;
}

export async function deleteEventsByIds(eventIds: string[]): Promise<boolean> {
  const ids = Array.from(new Set((eventIds || []).filter(Boolean)));
  if (ids.length === 0) return true;
  const { error } = await supabase.from('events').delete().in('id', ids);
  if (error) {
    console.error('Erro ao remover eventos em lote:', error);
    return false;
  }
  return true;
}

// Função para obter estatísticas de frequência de um aluno
export async function getStudentAttendanceStats(studentId: string): Promise<{
  total: number;
  presentes: number;
  ausentes: number;
  justificados: number;
  atrasados: number;
  percentual: number;
}> {
  const attendance = await getAttendanceByStudent(studentId);
  
  const total = attendance.length;
  const presentes = attendance.filter(a => a.status === 'presente').length;
  const ausentes = attendance.filter(a => a.status === 'ausente').length;
  const justificados = attendance.filter(a => a.status === 'justificado').length;
  const atrasados = attendance.filter(a => a.status === 'atrasado').length;
  
  // Presenças + justificados + atrasados contam como presença
  const percentual = total > 0 ? Math.round(((presentes + justificados + atrasados) / total) * 100) : 0;
  
  return { total, presentes, ausentes, justificados, atrasados, percentual };
}

// =============================================================================
// STUDENT ENROLLMENTS (Matrículas - múltiplos cursos/turmas e disciplinas por turma)
// =============================================================================

/** ID gravado em `enrollment_program_type` (modalidades configuráveis na escola). */
export function normalizeEnrollmentProgramTypeId(v: unknown): string {
  if (typeof v === 'string' && v.trim()) return v.trim();
  return 'curso_livre';
}

/** ID gravado em `enrollment_attendance_type` (Presencial/Online/Híbrido etc.). */
export function normalizeEnrollmentAttendanceTypeId(v: unknown): string {
  if (typeof v === 'string' && v.trim()) return v.trim();
  return 'presencial';
}

/** Alias legado do nome antigo da função. */
export const parseEnrollmentProgramType = normalizeEnrollmentProgramTypeId;

export interface StudentEnrollment {
  id: string;
  user_id?: string;
  student_id?: string;
  course_id: string;
  turma_id: string;
  disciplina_ids: string[];
  /** ID da modalidade (coluna `enrollment_program_type` no Supabase). */
  enrollment_program_type?: string | null;
  /** ID do formato de realização (coluna `enrollment_attendance_type` no Supabase). */
  enrollment_attendance_type?: string | null;
  // Campos de status
  status_id?: string | null;
  status_changed_at?: string | null;
  status_reason?: string | null;
  transferred_to_turma_id?: string | null;
  // Campos financeiros (contrato por matrícula)
  num_parcelas?: number | null;
  data_inicio_prevista?: string | null;
  data_vencimento?: string | null;
  dia_vencimento_parcelas?: number | null;
  valor_sem_desconto?: number | null;
  valor_com_desconto?: number | null;
  valor_matricula?: number | null;
  /** Número ou texto livre (ex.: "18 meses", "Exc 4"); coluna no banco como text. */
  duracao_meses?: number | string | null;
  numero_semestres?: number | null;
  quantidade_aulas?: number | null;
  vendido_por?: string | null;
  /** Texto livre para contratos (placeholder {{MATRICULA_CURSO}}); se vazio, usa nome do curso. */
  matricula_curso?: string | null;
  created_at?: string;
  updated_at?: string;
}

/**
 * Indica se um evento de agenda pertence às matrículas do aluno.
 * Não usa apenas `course_id`: o mesmo curso tem várias turmas; contar por curso somaria aulas de todas as turmas.
 * Regra: `turma_id` do evento deve coincidir com uma matrícula; se a matrícula tem `disciplina_ids`,
 * o evento precisa ter `disciplina_id` nessa lista (lista vazia = todas as disciplinas da turma).
 */
export function eventMatchesStudentEnrollments(
  event: Pick<EventItem, 'turma_id' | 'disciplina_id' | 'course_id'>,
  enrollments: StudentEnrollment[]
): boolean {
  if (!enrollments.length) return false;
  for (const e of enrollments) {
    if (!e.turma_id || event.turma_id !== e.turma_id) continue;
    const discIds = Array.isArray(e.disciplina_ids) ? e.disciplina_ids : [];
    if (discIds.length === 0) return true;
    if (event.disciplina_id && discIds.includes(event.disciplina_id)) return true;
  }
  return false;
}

/** Matrículas do aluno — fonte única: tabela students (course_ids, turma_ids, enrollments_extra). */
export async function getStudentEnrollments(userId?: string, studentId?: string): Promise<StudentEnrollment[]> {
  const id = userId || studentId;
  if (!id) return [];
  let student = await getStudent(id);
  if (!student) {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', id)
      .maybeSingle();
    if (error) console.error('Erro ao buscar aluno por user_id:', error);
    student = data ?? null;
  }
  if (!student) return [];
  const cids = Array.isArray(student.course_ids) ? student.course_ids : [];
  const tids = Array.isArray(student.turma_ids) ? student.turma_ids : [];
  const extra = Array.isArray(student.enrollments_extra) ? student.enrollments_extra : [];
  if (cids.length > 0 && tids.length > 0) {
    return cids.slice(0, tids.length).map((course_id, i) => ({
      id: `st-${student.id}-${i}`,
      user_id: student.user_id || student.id,
      student_id: student.id,
      course_id,
      turma_id: tids[i] || '',
      disciplina_ids: extra[i]?.disciplina_ids ?? [],
      enrollment_program_type: parseEnrollmentProgramType(extra[i]?.enrollment_program_type),
      enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(extra[i]?.enrollment_attendance_type),
    }));
  }
  if (student.course_id && student.turma_id) {
    return [{
      id: `st-${student.id}-0`,
      user_id: student.user_id || student.id,
      student_id: student.id,
      course_id: student.course_id,
      turma_id: student.turma_id,
      disciplina_ids: [],
      enrollment_program_type: 'curso_livre',
      enrollment_attendance_type: 'presencial',
    }];
  }
  return [];
}

/**
 * Matrículas para o portal do aluno: prioriza `student_enrollments` (mesma regra que Materiais);
 * senão monta a partir do cadastro em `students` (inclui resolução por user_id).
 */
export async function getPortalStudentEnrollments(userOrStudentId: string): Promise<StudentEnrollment[]> {
  if (!userOrStudentId) return [];
  const fromTable = await getEnrollmentsFromTable(userOrStudentId, userOrStudentId);
  if (fromTable.length > 0) return fromTable;
  return getStudentEnrollments(userOrStudentId);
}

async function findStudentEnrollmentRowId(
  turmaId: string,
  disciplinaIds: string[],
  studentId?: string | null,
  userId?: string | null
): Promise<string | null> {
  if (!turmaId || (!studentId && !userId)) return null;
  let query = supabase
    .from('student_enrollments')
    .select('id, disciplina_ids')
    .eq('turma_id', turmaId);
  if (studentId) query = query.eq('student_id', studentId);
  else query = query.eq('user_id', userId!);
  const { data, error } = await query;
  if (error) {
    console.error('Erro ao buscar matrícula existente:', error);
    return null;
  }
  const target = normalizeDisciplinaIds(disciplinaIds);
  for (const row of data || []) {
    if (disciplinaIdsMatch(row.disciplina_ids as string[] | null, target)) {
      return row.id as string;
    }
  }
  return null;
}

function studentEnrollmentCoversDisciplina(
  disciplinaIds: string[] | null | undefined,
  disciplinaId: string
): boolean {
  const ids = normalizeDisciplinaIds(disciplinaIds);
  if (ids.length === 0) return true;
  return ids.includes(disciplinaId);
}

export async function upsertStudentEnrollment(enrollment: Partial<StudentEnrollment>): Promise<StudentEnrollment | null> {
  const row: Record<string, unknown> = {
    course_id: enrollment.course_id,
    turma_id: enrollment.turma_id,
    disciplina_ids: enrollment.disciplina_ids || [],
    enrollment_program_type: parseEnrollmentProgramType(enrollment.enrollment_program_type),
    enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(enrollment.enrollment_attendance_type),
  };
  if (enrollment.user_id) row.user_id = enrollment.user_id;
  if (enrollment.student_id) row.student_id = enrollment.student_id;
  // Campo de status
  if (enrollment.status_id !== undefined) row.status_id = enrollment.status_id;
  // Campos financeiros
  if (enrollment.num_parcelas !== undefined) row.num_parcelas = enrollment.num_parcelas;
  if (enrollment.data_inicio_prevista !== undefined) row.data_inicio_prevista = enrollment.data_inicio_prevista;
  if (enrollment.data_vencimento !== undefined) row.data_vencimento = enrollment.data_vencimento;
  if (enrollment.dia_vencimento_parcelas !== undefined) row.dia_vencimento_parcelas = enrollment.dia_vencimento_parcelas;
  if (enrollment.valor_sem_desconto !== undefined) row.valor_sem_desconto = enrollment.valor_sem_desconto;
  if (enrollment.valor_com_desconto !== undefined) row.valor_com_desconto = enrollment.valor_com_desconto;
  if (enrollment.valor_matricula !== undefined) row.valor_matricula = enrollment.valor_matricula;
  if (enrollment.duracao_meses !== undefined) row.duracao_meses = enrollment.duracao_meses;
  if (enrollment.numero_semestres !== undefined) row.numero_semestres = enrollment.numero_semestres;
  if (enrollment.quantidade_aulas !== undefined) row.quantidade_aulas = enrollment.quantidade_aulas;
  if (enrollment.vendido_por !== undefined) row.vendido_por = enrollment.vendido_por;
  if (enrollment.matricula_curso !== undefined) row.matricula_curso = enrollment.matricula_curso;
  
  // Verificar se o ID é um UUID válido (não aceita IDs sintéticos como "st-uuid-1")
  const isValidUUID = enrollment.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(enrollment.id);
  
  if (isValidUUID) {
    const { data, error } = await supabase
      .from('student_enrollments')
      .update(row)
      .eq('id', enrollment.id)
      .select()
      .single();
    if (error) {
      console.error('Erro ao atualizar matrícula:', error);
      return null;
    }
    return data
      ? {
          ...data,
          disciplina_ids: Array.isArray(data.disciplina_ids) ? data.disciplina_ids : [],
          enrollment_program_type: parseEnrollmentProgramType(
            (data as { enrollment_program_type?: unknown }).enrollment_program_type
          ),
          enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
            (data as { enrollment_attendance_type?: unknown }).enrollment_attendance_type
          ),
        }
      : null;
  } else {
    const existingId = await findStudentEnrollmentRowId(
      enrollment.turma_id || '',
      enrollment.disciplina_ids || [],
      enrollment.student_id,
      enrollment.user_id
    );
    if (existingId) {
      return upsertStudentEnrollment({ ...enrollment, id: existingId });
    }
    const { data, error } = await supabase
      .from('student_enrollments')
      .insert(row)
      .select()
      .single();
    if (error) {
      console.error('Erro ao criar matrícula:', error);
      return null;
    }
    return data
      ? {
          ...data,
          disciplina_ids: Array.isArray(data.disciplina_ids) ? data.disciplina_ids : [],
          enrollment_program_type: parseEnrollmentProgramType(
            (data as { enrollment_program_type?: unknown }).enrollment_program_type
          ),
          enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
            (data as { enrollment_attendance_type?: unknown }).enrollment_attendance_type
          ),
        }
      : null;
  }
}

export async function deleteStudentEnrollment(id: string): Promise<boolean> {
  const { error } = await supabase.from('student_enrollments').delete().eq('id', id);
  if (error) {
    console.error('Erro ao deletar matrícula:', error);
    return false;
  }
  return true;
}

/**
 * Garante que o aluno está matriculado em Curso > Turma > Disciplina.
 * Cria/atualiza student_enrollments e atualiza students (course_ids, turma_ids, enrollments_extra, course_id, turma_id).
 */
export async function ensureStudentEnrolledInTurma(
  studentId: string,
  courseId: string,
  turmaId: string,
  disciplinaId: string,
  userId?: string,
  options?: { appendDisciplina?: boolean }
): Promise<boolean> {
  const appendDisciplina = options?.appendDisciplina !== false;
  const { data: student } = await supabase.from('students').select('id, user_id, course_ids, turma_ids, enrollments_extra, course_id, turma_id').eq('id', studentId).single();
  if (!student) return false;

  const legacy = student as { course_id?: string; turma_id?: string };
  const cids = Array.isArray(student.course_ids) ? [...student.course_ids] : (legacy.course_id ? [legacy.course_id] : []);
  const tids = Array.isArray(student.turma_ids) ? [...student.turma_ids] : (legacy.turma_id ? [legacy.turma_id] : []);
  const extra = Array.isArray(student.enrollments_extra)
    ? student.enrollments_extra.map((e) => ({
        ...(typeof e === 'object' && e ? (e as Record<string, unknown>) : {}),
        disciplina_ids: [...(e?.disciplina_ids || [])],
      }))
    : [];

  const { data: turmaEnrollments } = await supabase
    .from('student_enrollments')
    .select('id, disciplina_ids')
    .eq('student_id', studentId)
    .eq('turma_id', turmaId);

  const alreadyCovered = (turmaEnrollments || []).some((row) =>
    studentEnrollmentCoversDisciplina(row.disciplina_ids as string[] | null, disciplinaId)
  );

  let newCids = cids;
  let newTids = tids;
  let newExtra = extra;

  if (!alreadyCovered && appendDisciplina) {
    const newDiscIds = [disciplinaId];
    const templateIdx = tids.indexOf(turmaId);
    const templateExtra =
      templateIdx >= 0 && extra[templateIdx]
        ? extra[templateIdx]
        : { enrollment_program_type: 'curso_livre', enrollment_attendance_type: 'presencial' };

    newCids = [...cids, courseId];
    newTids = [...tids, turmaId];
    newExtra = [
      ...extra,
      {
        ...templateExtra,
        disciplina_ids: newDiscIds,
        enrollment_type: 'by_disciplina' as const,
      },
    ];

    const { error: insErr } = await supabase.from('student_enrollments').insert({
      student_id: studentId,
      user_id: userId || student.user_id,
      course_id: courseId,
      turma_id: turmaId,
      disciplina_ids: newDiscIds,
      enrollment_program_type: parseEnrollmentProgramType(
        (templateExtra as { enrollment_program_type?: unknown }).enrollment_program_type
      ),
      enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
        (templateExtra as { enrollment_attendance_type?: unknown }).enrollment_attendance_type
      ),
    });
    if (insErr) {
      console.error('Erro ao criar matrícula:', insErr);
      return false;
    }
  } else if (tids.indexOf(turmaId) < 0) {
    newCids = [...cids, courseId];
    newTids = [...tids, turmaId];
    newExtra = [
      ...extra,
      { disciplina_ids: appendDisciplina ? [disciplinaId] : [], enrollment_type: 'by_disciplina' as const },
    ];
    const { error: insErr } = await supabase.from('student_enrollments').insert({
      student_id: studentId,
      user_id: userId || student.user_id,
      course_id: courseId,
      turma_id: turmaId,
      disciplina_ids: appendDisciplina ? [disciplinaId] : [],
      enrollment_program_type: 'curso_livre',
      enrollment_attendance_type: 'presencial',
    });
    if (insErr) {
      console.error('Erro ao criar matrícula:', insErr);
      return false;
    }
  }

  await supabase.from('students').update({
    course_ids: newCids,
    turma_ids: newTids,
    enrollments_extra: newExtra,
    course_id: newCids[0] ?? student.course_id,
    turma_id: newTids[0] ?? student.turma_id,
  }).eq('id', studentId);

  if (student.user_id) {
    await supabase.from('users').update({
      course_id: newCids[0] ?? student.course_id,
      turma_id: newTids[0] ?? student.turma_id,
    }).eq('id', student.user_id);
  }
  return true;
}

export async function deleteStudentEnrollmentsByTurma(userOrStudentId: string, turmaId: string): Promise<boolean> {
  const { error } = await supabase
    .from('student_enrollments')
    .delete()
    .eq('turma_id', turmaId)
    .or(`user_id.eq.${userOrStudentId},student_id.eq.${userOrStudentId}`);
  if (error) {
    console.error('Erro ao deletar matrículas da turma:', error);
    return false;
  }
  return true;
}

/**
 * Atualiza em quais disciplinas da turma o aluno está matriculado.
 * Alinha `students` (course_ids, turma_ids, enrollments_extra), `student_enrollments` e,
 * se for a primeira matrícula do aluno (índice 0), `users.enrolled_disciplinas`.
 * Lista vazia = acesso a todas as disciplinas da turma (mesma regra da agenda/materiais).
 */
export async function updateStudentDisciplinasForTurma(
  studentRowId: string,
  turmaId: string,
  courseId: string,
  disciplinaIds: string[],
  options?: { newEnrollmentProgramType?: string; newEnrollmentAttendanceType?: string }
): Promise<{ ok: boolean; message?: string; newEnrollment?: boolean }> {
  try {
    let { data: student } = await supabase
      .from('students')
      .select('id, user_id, course_ids, turma_ids, enrollments_extra, course_id, turma_id')
      .eq('id', studentRowId)
      .maybeSingle();
    if (!student) {
      const r2 = await supabase
        .from('students')
        .select('id, user_id, course_ids, turma_ids, enrollments_extra, course_id, turma_id')
        .eq('user_id', studentRowId)
        .maybeSingle();
      student = r2.data;
    }
    if (!student) {
      return { ok: false, message: 'Aluno não encontrado na tabela students.' };
    }

    const row = student as {
      id: string;
      user_id?: string | null;
      course_ids?: string[] | null;
      turma_ids?: string[] | null;
      enrollments_extra?: { disciplina_ids?: string[]; enrollment_type?: 'complete' | 'by_disciplina'; enrollment_program_type?: string; enrollment_attendance_type?: string }[] | null;
      course_id?: string | null;
      turma_id?: string | null;
    };

    let cids =
      Array.isArray(row.course_ids) && row.course_ids.length > 0
        ? [...row.course_ids]
        : row.course_id
          ? [row.course_id]
          : [];
    let tids =
      Array.isArray(row.turma_ids) && row.turma_ids.length > 0
        ? [...row.turma_ids]
        : row.turma_id
          ? [row.turma_id]
          : [];
    const ex: {
      disciplina_ids: string[];
      enrollment_type?: 'complete' | 'by_disciplina';
      enrollment_program_type?: string;
      enrollment_attendance_type?: string;
    }[] = Array.isArray(row.enrollments_extra)
      ? row.enrollments_extra.map((e) => ({
          ...(typeof e === 'object' && e ? (e as Record<string, unknown>) : {}),
          disciplina_ids: [...(e?.disciplina_ids || [])],
        }))
      : [];
    while (ex.length < tids.length) {
      ex.push({ disciplina_ids: [], enrollment_program_type: 'curso_livre', enrollment_attendance_type: 'presencial' });
    }

    let idx = tids.indexOf(turmaId);
    if (idx < 0) {
      cids = [...cids, courseId];
      tids = [...tids, turmaId];
      ex.push({
        disciplina_ids: [...disciplinaIds],
        enrollment_program_type: options?.newEnrollmentProgramType || 'curso_livre',
        enrollment_attendance_type: options?.newEnrollmentAttendanceType || 'presencial',
      });
      idx = tids.length - 1;
    } else {
      ex[idx] = { ...ex[idx], disciplina_ids: [...disciplinaIds] };
    }

    const { error: upErr } = await supabase
      .from('students')
      .update({
        course_ids: cids,
        turma_ids: tids,
        enrollments_extra: ex,
        course_id: cids[0] ?? null,
        turma_id: tids[0] ?? null,
      })
      .eq('id', row.id);

    if (upErr) {
      console.error('Erro ao atualizar students (disciplinas):', upErr);
      return { ok: false, message: upErr.message };
    }

    const { data: enrRow } = await supabase
      .from('student_enrollments')
      .select('id')
      .eq('student_id', row.id)
      .eq('turma_id', turmaId)
      .maybeSingle();

    let newEnrollment = false;
    if (enrRow?.id) {
      const { error: e2 } = await supabase
        .from('student_enrollments')
        .update({ disciplina_ids: disciplinaIds })
        .eq('id', enrRow.id);
      if (e2) console.error('student_enrollments update:', e2);
    } else {
      const { error: e3 } = await supabase.from('student_enrollments').insert({
        student_id: row.id,
        user_id: row.user_id || row.id,
        course_id: courseId,
        turma_id: turmaId,
        disciplina_ids: disciplinaIds,
        enrollment_program_type: parseEnrollmentProgramType(
          (ex[idx] as { enrollment_program_type?: unknown } | undefined)?.enrollment_program_type
        ),
        enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
          (ex[idx] as { enrollment_attendance_type?: unknown } | undefined)?.enrollment_attendance_type
        ),
      });
      if (e3) {
        console.error('student_enrollments insert:', e3);
        return { ok: false, message: e3.message || 'Erro ao criar matrícula.' };
      }
      newEnrollment = true;
    }

    const uid = row.user_id || row.id;
    if (uid && idx === 0) {
      const { error: uErr } = await supabase
        .from('users')
        .update({ enrolled_disciplinas: disciplinaIds })
        .eq('id', uid);
      if (uErr) console.error('users enrolled_disciplinas:', uErr);
    }

    return { ok: true, newEnrollment };
  } catch (e) {
    console.error(e);
    return { ok: false, message: String(e) };
  }
}

/** Matrículas de uma turma — busca da tabela student_enrollments. */
export async function getEnrollmentsByTurma(turmaId: string): Promise<StudentEnrollment[]> {
  // Primeiro, buscar da tabela student_enrollments (fonte principal com status)
  const { data: enrollmentData, error: enrollmentError } = await supabase
    .from('student_enrollments')
    .select('*')
    .eq('turma_id', turmaId);
  
  if (enrollmentError) {
    console.error('Erro ao carregar matrículas (student_enrollments):', enrollmentError);
  }
  
  const out: StudentEnrollment[] = [];
  const seenIds = new Set<string>();
  
  // Processar matrículas da tabela student_enrollments
  for (const row of enrollmentData || []) {
    const key = row.student_id || row.user_id || row.id;
    seenIds.add(key);
    out.push({
      id: row.id,
      user_id: row.user_id,
      student_id: row.student_id,
      course_id: row.course_id,
      turma_id: row.turma_id,
      disciplina_ids: Array.isArray(row.disciplina_ids) ? row.disciplina_ids : [],
      enrollment_program_type: parseEnrollmentProgramType(
        (row as { enrollment_program_type?: unknown }).enrollment_program_type
      ),
      enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
        (row as { enrollment_attendance_type?: unknown }).enrollment_attendance_type
      ),
      status_id: row.status_id,
      status_changed_at: row.status_changed_at,
      status_reason: row.status_reason,
      transferred_to_turma_id: row.transferred_to_turma_id,
      num_parcelas: row.num_parcelas,
      data_inicio_prevista: row.data_inicio_prevista,
      data_vencimento: row.data_vencimento,
      dia_vencimento_parcelas: row.dia_vencimento_parcelas,
      valor_sem_desconto: row.valor_sem_desconto,
      valor_com_desconto: row.valor_com_desconto,
      vendido_por: row.vendido_por,
      created_at: row.created_at,
      updated_at: row.updated_at,
    });
  }
  
  // Fallback: também buscar da tabela students (legacy) para alunos que não têm enrollment formal
  const { data: studentsData, error: studentsError } = await supabase
    .from('students')
    .select('id, user_id, course_ids, turma_ids, enrollments_extra, course_id, turma_id')
    .order('name');
    
  if (studentsError) {
    console.error('Erro ao carregar alunos (students):', studentsError);
  }
  
  for (const s of studentsData || []) {
    // Já processado via student_enrollments?
    if (seenIds.has(s.id) || (s.user_id && seenIds.has(s.user_id))) continue;
    
    const cids = Array.isArray(s.course_ids) ? s.course_ids : [];
    const tids = Array.isArray(s.turma_ids) ? s.turma_ids : [];
    const extra = Array.isArray(s.enrollments_extra) ? s.enrollments_extra : [];
    const legacy = s as { course_id?: string; turma_id?: string };
    
    if (cids.length > 0 && tids.length > 0) {
      tids.forEach((tid: string, i: number) => {
        if (tid === turmaId) {
          out.push({
            id: `st-${s.id}-${i}`, // ID sintético para fallback
            user_id: s.user_id || s.id,
            student_id: s.id,
            course_id: cids[i] || '',
            turma_id: tid,
            disciplina_ids: extra[i]?.disciplina_ids ?? [],
            enrollment_program_type: parseEnrollmentProgramType(
              (extra[i] as { enrollment_program_type?: unknown } | undefined)?.enrollment_program_type
            ),
            enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
              (extra[i] as { enrollment_attendance_type?: unknown } | undefined)?.enrollment_attendance_type
            ),
          });
        }
      });
    } else if (legacy.turma_id === turmaId) {
      out.push({
        id: `st-${s.id}-0`, // ID sintético para fallback
        user_id: s.user_id || s.id,
        student_id: s.id,
        course_id: legacy.course_id || cids[0] || '',
        turma_id: legacy.turma_id || turmaId,
        disciplina_ids: [],
        enrollment_program_type: 'curso_livre',
        enrollment_attendance_type: 'presencial',
      });
    }
  }
  
  return out;
}

/** Quantidade de matrículas na turma (para limite de vagas no portal). */
export async function countMatriculadosNaTurma(turmaId: string): Promise<number> {
  const list = await getEnrollmentsByTurma(turmaId);
  return list.length;
}

/** `students.id` ou `users.id` vinculado em `students.user_id`. */
async function resolveStudentRowForPortal(idOrUserId: string): Promise<StudentItem | null> {
  let st = await getStudent(idOrUserId);
  if (st) return st;
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('user_id', idOrUserId)
    .maybeSingle();
  if (error) {
    console.error('resolveStudentRowForPortal:', error);
    return null;
  }
  return data as StudentItem | null;
}

/**
 * Turmas com inscrição pelo portal ativa, elegíveis para o aluno (turma de origem na lista) e com vaga.
 */
export async function getTurmasDisponiveisPortalInscricao(
  studentRowId: string,
  userAuthId: string
): Promise<TurmaItem[]> {
  const all = await getTurmas();
  const enrolled = await getPortalStudentEnrollments(userAuthId);
  const myTurmas = new Set<string>();
  for (const e of enrolled) {
    if (e.turma_id) myTurmas.add(e.turma_id);
  }
  const st = await resolveStudentRowForPortal(studentRowId);
  if (st?.turma_id) myTurmas.add(st.turma_id);
  for (const id of st?.turma_ids || []) myTurmas.add(id);

  const out: TurmaItem[] = [];
  for (const t of all) {
    if (!t.portal_inscricao_ativa || t.status !== 'ativa') continue;
    const origem = Array.isArray(t.portal_inscricao_turma_origem_ids) ? t.portal_inscricao_turma_origem_ids : [];
    if (origem.length === 0) continue;
    if (!origem.some((oid) => myTurmas.has(oid))) continue;
    if (myTurmas.has(t.id)) continue;
    const n = await countMatriculadosNaTurma(t.id);
    const max = t.max_students;
    if (max != null && max > 0 && n >= max) continue;
    if (!t.course_id) continue;
    out.push(t);
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/**
 * Matricula o aluno na turma destino via portal (modalidade `portal_inscricao`, sem fluxo financeiro automático).
 */
export async function enrollStudentViaPortalInscricao(
  studentRowId: string,
  userAuthId: string,
  turmaDestinoId: string
): Promise<{ ok: boolean; message?: string; newEnrollment?: boolean }> {
  const disponiveis = await getTurmasDisponiveisPortalInscricao(studentRowId, userAuthId);
  if (!disponiveis.some((t) => t.id === turmaDestinoId)) {
    return {
      ok: false,
      message: 'Esta turma não está disponível para sua inscrição, você já está nela ou não há vagas.',
    };
  }
  const turmas = await getTurmas();
  const dest = turmas.find((t) => t.id === turmaDestinoId);
  if (!dest?.course_id) return { ok: false, message: 'Turma sem curso vinculado.' };
  const discIds =
    Array.isArray(dest.disciplina_ids) && dest.disciplina_ids.length > 0
      ? [...dest.disciplina_ids]
      : dest.disciplina_id
        ? [dest.disciplina_id]
        : [];

  const r = await updateStudentDisciplinasForTurma(studentRowId, turmaDestinoId, dest.course_id, discIds, {
    newEnrollmentProgramType: 'portal_inscricao',
  });
  if (!r.ok) return r;
  const newEnrollment = Boolean(r.newEnrollment);

  const stRow = await resolveStudentRowForPortal(studentRowId);
  const studentPk = stRow?.id;
  if (!studentPk) {
    return { ok: false, message: 'Aluno não encontrado na base de alunos.' };
  }

  const sid = [...(dest.student_ids || [])];
  if (!sid.includes(studentPk)) {
    sid.push(studentPk);
    await upsertTurma({ id: dest.id, student_ids: sid });
  }
  return { ok: true, newEnrollment };
}

/** Busca matrículas da tabela student_enrollments (com campos financeiros). */
export async function getEnrollmentsFromTable(studentId?: string, userId?: string): Promise<StudentEnrollment[]> {
  const id = studentId || userId;
  if (!id) return [];
  
  const { data, error } = await supabase
    .from('student_enrollments')
    .select('*')
    .or(`student_id.eq.${id},user_id.eq.${id}`)
    .order('created_at', { ascending: true });
  
  if (error) {
    console.error('Erro ao carregar matrículas:', error);
    return [];
  }
  
  return (data || []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    student_id: row.student_id,
    course_id: row.course_id,
    turma_id: row.turma_id,
    disciplina_ids: Array.isArray(row.disciplina_ids) ? row.disciplina_ids : [],
    enrollment_program_type: parseEnrollmentProgramType(
      (row as { enrollment_program_type?: unknown }).enrollment_program_type
    ),
    enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
      (row as { enrollment_attendance_type?: unknown }).enrollment_attendance_type
    ),
    status_id: (row as { status_id?: string | null }).status_id,
    status_changed_at: (row as { status_changed_at?: string | null }).status_changed_at,
    status_reason: (row as { status_reason?: string | null }).status_reason,
    transferred_to_turma_id: (row as { transferred_to_turma_id?: string | null }).transferred_to_turma_id,
    num_parcelas: row.num_parcelas,
    data_inicio_prevista: row.data_inicio_prevista,
    data_vencimento: row.data_vencimento,
    dia_vencimento_parcelas: row.dia_vencimento_parcelas,
    valor_sem_desconto: row.valor_sem_desconto,
    valor_com_desconto: row.valor_com_desconto,
    valor_matricula: row.valor_matricula,
    duracao_meses: row.duracao_meses,
    numero_semestres: row.numero_semestres,
    quantidade_aulas: row.quantidade_aulas,
    vendido_por: row.vendido_por,
    matricula_curso: (row as { matricula_curso?: string | null }).matricula_curso ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}

/** Busca TODAS as matrículas (sem filtro por aluno). Usado em relatórios financeiros. */
export async function getAllEnrollments(): Promise<StudentEnrollment[]> {
  // Pagina para evitar o limite padrão de 1000 linhas do PostgREST/Supabase.
  type RawEnrollmentRow = Record<string, unknown>;
  const rows = await fetchAllWithPagination<RawEnrollmentRow>(
    'student_enrollments',
    '*',
    'created_at',
    true
  );

  return rows.map((raw) => {
    const row = raw as unknown as {
      id: string;
      user_id?: string;
      student_id?: string;
      course_id: string;
      turma_id: string;
      disciplina_ids?: string[];
      status_id?: string | null;
      status_changed_at?: string | null;
      status_reason?: string | null;
      transferred_to_turma_id?: string | null;
      num_parcelas?: number | null;
      data_inicio_prevista?: string | null;
      data_vencimento?: string | null;
      dia_vencimento_parcelas?: number | null;
      valor_sem_desconto?: number | null;
      valor_com_desconto?: number | null;
      valor_matricula?: number | null;
      duracao_meses?: number | string | null;
      numero_semestres?: number | null;
      quantidade_aulas?: number | null;
      vendido_por?: string | null;
      created_at?: string;
      updated_at?: string;
    };
    return ({
    id: row.id,
    user_id: row.user_id,
    student_id: row.student_id,
    course_id: row.course_id,
    turma_id: row.turma_id,
    disciplina_ids: Array.isArray(row.disciplina_ids) ? row.disciplina_ids : [],
    enrollment_program_type: parseEnrollmentProgramType(
      (row as { enrollment_program_type?: unknown }).enrollment_program_type
    ),
    enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
      (row as { enrollment_attendance_type?: unknown }).enrollment_attendance_type
    ),
    status_id: row.status_id,
    status_changed_at: row.status_changed_at,
    status_reason: row.status_reason,
    transferred_to_turma_id: row.transferred_to_turma_id,
    num_parcelas: row.num_parcelas,
    data_inicio_prevista: row.data_inicio_prevista,
    data_vencimento: row.data_vencimento,
    dia_vencimento_parcelas: row.dia_vencimento_parcelas,
    valor_sem_desconto: row.valor_sem_desconto,
    valor_com_desconto: row.valor_com_desconto,
    valor_matricula: row.valor_matricula,
    duracao_meses: row.duracao_meses,
    numero_semestres: row.numero_semestres,
    quantidade_aulas: row.quantidade_aulas,
    vendido_por: row.vendido_por,
    matricula_curso: (row as { matricula_curso?: string | null }).matricula_curso ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  });
  });
}

/** Busca uma matrícula específica por ID. */
export async function getEnrollmentById(enrollmentId: string): Promise<StudentEnrollment | null> {
  const { data, error } = await supabase
    .from('student_enrollments')
    .select('*')
    .eq('id', enrollmentId)
    .single();
  
  if (error) {
    console.error('Erro ao carregar matrícula:', error);
    return null;
  }
  
  if (!data) return null;
  
  return {
    id: data.id,
    user_id: data.user_id,
    student_id: data.student_id,
    course_id: data.course_id,
    turma_id: data.turma_id,
    disciplina_ids: Array.isArray(data.disciplina_ids) ? data.disciplina_ids : [],
    enrollment_program_type: parseEnrollmentProgramType(
      (data as { enrollment_program_type?: unknown }).enrollment_program_type
    ),
    enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
      (data as { enrollment_attendance_type?: unknown }).enrollment_attendance_type
    ),
    status_id: data.status_id,
    status_changed_at: data.status_changed_at,
    status_reason: data.status_reason,
    transferred_to_turma_id: data.transferred_to_turma_id,
    num_parcelas: data.num_parcelas,
    data_inicio_prevista: data.data_inicio_prevista,
    data_vencimento: data.data_vencimento,
    dia_vencimento_parcelas: data.dia_vencimento_parcelas,
    valor_sem_desconto: data.valor_sem_desconto,
    valor_com_desconto: data.valor_com_desconto,
    valor_matricula: data.valor_matricula,
    duracao_meses: data.duracao_meses,
    numero_semestres: data.numero_semestres,
    quantidade_aulas: data.quantidade_aulas,
    vendido_por: data.vendido_por,
    matricula_curso: (data as { matricula_curso?: string | null }).matricula_curso ?? null,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

// =============================================================================
// ENROLLMENT STATUSES (Status de Matrícula)
// =============================================================================

export interface EnrollmentStatus {
  id: string;
  name: string;
  color: string;
  is_system: boolean;
  order_index: number;
  requires_reason: boolean;
  requires_target_turma: boolean;
  created_at?: string;
}

export interface EnrollmentStatusHistory {
  id: string;
  enrollment_id?: string | null;
  student_id: string;
  turma_id: string;
  old_status_id?: string | null;
  new_status_id?: string | null;
  reason?: string | null;
  transferred_to_turma_id?: string | null;
  changed_by_name?: string | null;
  changed_at: string;
  course_id?: string | null;
  course_name?: string | null;
  turma_name?: string | null;
  // Dados expandidos para exibição
  old_status_name?: string;
  new_status_name?: string;
  old_status_color?: string;
  new_status_color?: string;
  transferred_to_turma_name?: string;
}

/** Buscar todos os status de matrícula */
export async function getEnrollmentStatuses(): Promise<EnrollmentStatus[]> {
  const { data, error } = await supabase
    .from('enrollment_statuses')
    .select('*')
    .order('order_index', { ascending: true });
  if (error) {
    console.error('Erro ao carregar status de matrícula:', error);
    return [];
  }
  return (data || []) as EnrollmentStatus[];
}

/** Criar ou atualizar status de matrícula */
export async function upsertEnrollmentStatus(status: Partial<EnrollmentStatus>): Promise<EnrollmentStatus | null> {
  const { data, error } = await supabase
    .from('enrollment_statuses')
    .upsert(status)
    .select()
    .single();
  if (error) {
    console.error('Erro ao salvar status de matrícula:', error);
    return null;
  }
  return data as EnrollmentStatus;
}

/** Excluir status de matrícula (apenas personalizados) */
export async function deleteEnrollmentStatus(statusId: string): Promise<boolean> {
  const { error } = await supabase
    .from('enrollment_statuses')
    .delete()
    .eq('id', statusId)
    .eq('is_system', false); // Previne exclusão de status do sistema
  if (error) {
    console.error('Erro ao excluir status:', error);
    return false;
  }
  return true;
}

/** Atualizar status de uma matrícula com histórico */
export async function updateEnrollmentStatus(
  enrollmentId: string,
  newStatusId: string,
  reason?: string,
  transferredToTurmaId?: string,
  changedByName?: string
): Promise<boolean> {
  // Verificar se é um ID sintético (fallback do students table)
  const isSyntheticId = enrollmentId.startsWith('st-');
  
  let enrollment: StudentEnrollment | null = null;
  let realEnrollmentId = enrollmentId;
  
  if (isSyntheticId) {
    // ID sintético: st-{studentId}-{index}
    // Precisamos criar um registro real em student_enrollments
    const parts = enrollmentId.split('-');
    // Format: st-{uuid parts}-index => st-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx-0
    // UUID has 5 parts separated by -, so synthetic ID has: st + 5 uuid parts + index
    const studentId = parts.slice(1, -1).join('-'); // Remove 'st-' prefix and index suffix
    const cleanStudentId = studentId;
    
    // Buscar dados do aluno
    const { data: studentData, error: studentError } = await supabase
      .from('students')
      .select('id, user_id, course_id, turma_id, course_ids, turma_ids')
      .eq('id', cleanStudentId)
      .single();
    
    if (studentError || !studentData) {
      console.error('Erro ao buscar aluno para criar enrollment:', studentError);
      return false;
    }
    
    // Determinar course_id e turma_id
    const courseIds = Array.isArray(studentData.course_ids) ? studentData.course_ids : [];
    const turmaIds = Array.isArray(studentData.turma_ids) ? studentData.turma_ids : [];
    const indexStr = parts[parts.length - 1];
    const index = parseInt(indexStr, 10) || 0;
    
    const courseId = courseIds[index] || studentData.course_id || '';
    const turmaId = turmaIds[index] || studentData.turma_id || '';
    
    if (!turmaId) {
      console.error('Não foi possível determinar turma_id para criar enrollment');
      return false;
    }
    
    // Criar registro real em student_enrollments
    const { data: newEnrollment, error: createError } = await supabase
      .from('student_enrollments')
      .insert({
        student_id: cleanStudentId,
        user_id: studentData.user_id,
        course_id: courseId,
        turma_id: turmaId,
        status_id: newStatusId,
        status_changed_at: new Date().toISOString(),
        status_reason: reason || null,
        transferred_to_turma_id: transferredToTurmaId || null,
        enrollment_program_type: 'curso_livre',
        enrollment_attendance_type: 'presencial',
      })
      .select()
      .single();
    
    if (createError || !newEnrollment) {
      console.error('Erro ao criar enrollment real:', createError);
      return false;
    }
    
    realEnrollmentId = newEnrollment.id;
    enrollment = {
      id: newEnrollment.id,
      student_id: cleanStudentId,
      user_id: studentData.user_id,
      course_id: courseId,
      turma_id: turmaId,
      disciplina_ids: [],
      enrollment_program_type: 'curso_livre',
      enrollment_attendance_type: 'presencial',
      status_id: null, // status anterior era null
    };
    
    // Registrar no histórico
    await supabase.from('enrollment_status_history').insert({
      enrollment_id: realEnrollmentId,
      student_id: cleanStudentId,
      turma_id: turmaId,
      old_status_id: null,
      new_status_id: newStatusId,
      reason: reason || null,
      transferred_to_turma_id: transferredToTurmaId || null,
      changed_by_name: changedByName || null,
    });
    
    return true;
  }
  
  // ID real: buscar e atualizar normalmente
  // 1. Buscar matrícula atual
  enrollment = await getEnrollmentById(enrollmentId);
  if (!enrollment) return false;

  // 2. Atualizar a matrícula
  const { error: updateError } = await supabase
    .from('student_enrollments')
    .update({
      status_id: newStatusId,
      status_changed_at: new Date().toISOString(),
      status_reason: reason || null,
      transferred_to_turma_id: transferredToTurmaId || null,
    })
    .eq('id', enrollmentId);

  if (updateError) {
    console.error('Erro ao atualizar status da matrícula:', updateError);
    return false;
  }

  // 3. Registrar no histórico
  const { error: historyError } = await supabase
    .from('enrollment_status_history')
    .insert({
      enrollment_id: enrollmentId,
      student_id: enrollment.student_id || enrollment.user_id,
      turma_id: enrollment.turma_id,
      old_status_id: enrollment.status_id || null,
      new_status_id: newStatusId,
      reason: reason || null,
      transferred_to_turma_id: transferredToTurmaId || null,
      changed_by_name: changedByName || null,
    });

  if (historyError) {
    console.error('Erro ao registrar histórico de status:', historyError);
    // Não retorna false pois a atualização principal funcionou
  }

  // 4. Se foi transferência, mover vínculo ativo para a turma destino
  if (transferredToTurmaId && enrollment?.student_id) {
    try {
      const { data: targetTurma, error: targetTurmaError } = await supabase
        .from('turmas')
        .select('id, course_id, disciplina_id, disciplina_ids')
        .eq('id', transferredToTurmaId)
        .maybeSingle();
      if (targetTurmaError || !targetTurma) {
        console.error('Erro ao buscar turma destino da transferência:', targetTurmaError);
        return false;
      }

      const targetCourseId = (targetTurma as { course_id?: string | null }).course_id || enrollment.course_id || null;
      const targetDisciplinaIdsRaw = (targetTurma as { disciplina_ids?: string[] | null }).disciplina_ids;
      const targetDisciplinaIdLegacy = (targetTurma as { disciplina_id?: string | null }).disciplina_id;
      const targetDisciplinaIds = Array.from(
        new Set([
          ...(Array.isArray(targetDisciplinaIdsRaw) ? targetDisciplinaIdsRaw : []),
          ...(targetDisciplinaIdLegacy ? [targetDisciplinaIdLegacy] : []),
        ].filter(Boolean))
      );

      // Garante matrícula na turma de destino (mantém a antiga para histórico)
      const { data: existingTargetEnrollment } = await supabase
        .from('student_enrollments')
        .select('id')
        .eq('student_id', enrollment.student_id)
        .eq('turma_id', transferredToTurmaId)
        .maybeSingle();

      if (existingTargetEnrollment?.id) {
        const { error: updateTargetEnrollmentError } = await supabase
          .from('student_enrollments')
          .update({
            course_id: targetCourseId,
            disciplina_ids: targetDisciplinaIds,
            // Ao transferir, a matrícula destino deve ficar ativa com status anterior do aluno.
            status_id: enrollment.status_id || null,
            status_changed_at: new Date().toISOString(),
            status_reason: null,
            transferred_to_turma_id: null,
            enrollment_program_type: parseEnrollmentProgramType(enrollment.enrollment_program_type),
            enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(enrollment.enrollment_attendance_type),
          })
          .eq('id', existingTargetEnrollment.id);
        if (updateTargetEnrollmentError) {
          console.error('Erro ao atualizar matrícula de destino:', updateTargetEnrollmentError);
          return false;
        }
      } else {
        const { error: insertTargetEnrollmentError } = await supabase
          .from('student_enrollments')
          .insert({
            student_id: enrollment.student_id,
            user_id: enrollment.user_id || null,
            course_id: targetCourseId,
            turma_id: transferredToTurmaId,
            disciplina_ids: targetDisciplinaIds,
            status_id: enrollment.status_id || null,
            status_changed_at: new Date().toISOString(),
            status_reason: null,
            transferred_to_turma_id: null,
            enrollment_program_type: parseEnrollmentProgramType(enrollment.enrollment_program_type),
            enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(enrollment.enrollment_attendance_type),
          });
        if (insertTargetEnrollmentError) {
          console.error('Erro ao inserir matrícula de destino:', insertTargetEnrollmentError);
          return false;
        }
      }

      // Sincroniza vínculo principal no cadastro do aluno para refletir no portal.
      const { data: studentRow, error: studentRowError } = await supabase
        .from('students')
        .select('id, user_id, course_ids, turma_ids, enrollments_extra, course_id, turma_id')
        .eq('id', enrollment.student_id)
        .maybeSingle();
      if (studentRowError || !studentRow) {
        console.error('Erro ao carregar aluno para sincronizar transferência:', studentRowError);
        return false;
      }

      const studentData = studentRow as {
        id: string;
        user_id?: string | null;
        course_ids?: string[] | null;
        turma_ids?: string[] | null;
        enrollments_extra?: Array<{
          disciplina_ids?: string[];
          enrollment_type?: 'complete' | 'by_disciplina';
          enrollment_program_type?: string;
          enrollment_attendance_type?: string;
        }> | null;
        course_id?: string | null;
        turma_id?: string | null;
      };

      let cids =
        Array.isArray(studentData.course_ids) && studentData.course_ids.length > 0
          ? [...studentData.course_ids]
          : studentData.course_id
            ? [studentData.course_id]
            : [];
      let tids =
        Array.isArray(studentData.turma_ids) && studentData.turma_ids.length > 0
          ? [...studentData.turma_ids]
          : studentData.turma_id
            ? [studentData.turma_id]
            : [];
      const ex =
        Array.isArray(studentData.enrollments_extra) && studentData.enrollments_extra.length > 0
          ? studentData.enrollments_extra.map((e) => ({
              ...(e || {}),
              disciplina_ids: Array.isArray(e?.disciplina_ids) ? [...e.disciplina_ids] : [],
            }))
          : [];
      while (ex.length < tids.length) {
        ex.push({ disciplina_ids: [] });
      }

      const targetIndex = tids.indexOf(transferredToTurmaId);
      if (targetIndex >= 0) {
        cids[targetIndex] = targetCourseId || cids[targetIndex] || '';
        ex[targetIndex] = {
          ...(ex[targetIndex] || {}),
          disciplina_ids: targetDisciplinaIds,
          enrollment_program_type: parseEnrollmentProgramType(
            (ex[targetIndex] as { enrollment_program_type?: unknown } | undefined)?.enrollment_program_type ||
            enrollment.enrollment_program_type
          ),
          enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(
            (ex[targetIndex] as { enrollment_attendance_type?: unknown } | undefined)?.enrollment_attendance_type ||
            enrollment.enrollment_attendance_type
          ),
        };
      } else {
        // Transferência cria NOVA matrícula no cadastro (mantém a antiga para histórico).
        cids.push(targetCourseId || '');
        tids.push(transferredToTurmaId);
        ex.push({
          disciplina_ids: targetDisciplinaIds,
          enrollment_program_type: parseEnrollmentProgramType(enrollment.enrollment_program_type),
          enrollment_attendance_type: normalizeEnrollmentAttendanceTypeId(enrollment.enrollment_attendance_type),
        });
      }

      // Remove entradas vazias de course_ids mantendo alinhamento com turma_ids.
      const zipped = tids.map((tid, i) => ({ tid, cid: cids[i] || '', ex: ex[i] || { disciplina_ids: [] } }));
      const normalized = zipped.filter((z) => !!z.tid);
      const newTids = normalized.map((z) => z.tid);
      const newCids = normalized.map((z) => z.cid);
      const newEx = normalized.map((z) => z.ex);

      const { error: updateStudentError } = await supabase
        .from('students')
        .update({
          turma_ids: newTids,
          course_ids: newCids,
          enrollments_extra: newEx,
          // Define a matrícula transferida como principal, sem apagar as anteriores.
          turma_id: transferredToTurmaId,
          course_id: targetCourseId || newCids[0] || null,
        })
        .eq('id', studentData.id);
      if (updateStudentError) {
        console.error('Erro ao sincronizar turma do aluno após transferência:', updateStudentError);
        return false;
      }

      const uid = studentData.user_id || enrollment.user_id || null;
      if (uid) {
        const { error: updateUserError } = await supabase
          .from('users')
          .update({
            turma_id: transferredToTurmaId,
            course_id: targetCourseId || newCids[0] || null,
            enrolled_disciplinas: targetDisciplinaIds,
          })
          .eq('id', uid);
        if (updateUserError) {
          console.error('Erro ao sincronizar users após transferência:', updateUserError);
          return false;
        }
      }
    } catch (transferError) {
      console.error('Erro inesperado ao aplicar transferência de turma:', transferError);
      return false;
    }
  }

  return true;
}

/** Buscar histórico de status de um aluno */
export async function getEnrollmentStatusHistoryByStudent(studentId?: string, userId?: string): Promise<EnrollmentStatusHistory[]> {
  let query = supabase
    .from('enrollment_status_history')
    .select('*')
    .order('changed_at', { ascending: false });

  // Filtrar por student_id que pode ser o userId (para users) ou studentId (para students table)
  if (studentId) {
    query = query.eq('student_id', studentId);
  } else if (userId) {
    query = query.eq('student_id', userId);
  } else {
    return [];
  }

  const { data, error } = await query;

  if (error) {
    console.error('Erro ao carregar histórico de status:', error);
    return [];
  }

  // Buscar dados relacionados para expandir
  const [statuses, turmas] = await Promise.all([
    getEnrollmentStatuses(),
    getTurmas()
  ]);

  return (data || []).map(h => {
    const oldStatus = statuses.find(s => s.id === h.old_status_id);
    const newStatus = statuses.find(s => s.id === h.new_status_id);
    const turma = turmas.find(t => t.id === h.turma_id);
    const transferredTurma = h.transferred_to_turma_id 
      ? turmas.find(t => t.id === h.transferred_to_turma_id) 
      : null;

    return {
      ...h,
      old_status_name: oldStatus?.name,
      new_status_name: newStatus?.name,
      old_status_color: oldStatus?.color,
      new_status_color: newStatus?.color,
      turma_name: h.turma_name || turma?.name,
      course_name: h.course_name || undefined,
      transferred_to_turma_name: transferredTurma?.name,
    } as EnrollmentStatusHistory;
  });
}

/** Registra no histórico a remoção definitiva da matrícula (antes de excluir o registro). */
export async function insertEnrollmentRemovalHistory(params: {
  enrollmentId: string;
  studentId: string;
  turmaId: string;
  courseId?: string | null;
  courseName?: string | null;
  turmaName?: string | null;
  oldStatusId?: string | null;
  removedByName?: string | null;
  reason?: string | null;
}): Promise<boolean> {
  const statuses = await getEnrollmentStatuses();
  const removedStatus = statuses.find((s) => s.name.trim().toLowerCase() === 'removida');
  if (!removedStatus) {
    console.error('Status "Removida" não encontrado. Execute supabase-enrollment-removal-history.sql');
    return false;
  }

  const { error } = await supabase.from('enrollment_status_history').insert({
    enrollment_id: params.enrollmentId,
    student_id: params.studentId,
    turma_id: params.turmaId,
    course_id: params.courseId ?? null,
    course_name: params.courseName ?? null,
    turma_name: params.turmaName ?? null,
    old_status_id: params.oldStatusId ?? null,
    new_status_id: removedStatus.id,
    reason:
      params.reason?.trim() ||
      'Matrícula removida do cadastro do aluno (sem parcelas pagas). Parcelas pendentes canceladas.',
    changed_by_name: params.removedByName ?? null,
  });

  if (error) {
    console.error('Erro ao registrar remoção no histórico:', error);
    return false;
  }
  return true;
}

/** Buscar histórico de status de uma matrícula específica */
export async function getEnrollmentStatusHistoryByEnrollment(enrollmentId: string): Promise<EnrollmentStatusHistory[]> {
  const { data, error } = await supabase
    .from('enrollment_status_history')
    .select('*')
    .eq('enrollment_id', enrollmentId)
    .order('changed_at', { ascending: false });

  if (error) {
    console.error('Erro ao carregar histórico de status:', error);
    return [];
  }

  return (data || []) as EnrollmentStatusHistory[];
}

// =============================================================================
// ACCESS LOGS (Últimos Acessos no painel de gestão)
// =============================================================================

export interface AccessLogRow {
  id: string;
  user_id: string;
  user_name: string;
  user_role: string;
  action: string;
  resource: string;
  created_at: string;
}

export async function insertAccessLog(
  userId: string,
  userName: string,
  userRole: string,
  action: string,
  resource: string
): Promise<void> {
  try {
    await supabase.from('access_logs').insert({
      user_id: userId,
      user_name: userName,
      user_role: userRole,
      action,
      resource,
    });
  } catch (e) {
    console.warn('[access_logs] insert failed:', e);
  }
}

export async function getRecentAccessLogsFromSupabase(limit: number = 20): Promise<AccessLogRow[]> {
  const { data, error } = await supabase
    .from('access_logs')
    .select('id, user_id, user_name, user_role, action, resource, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.warn('[access_logs] fetch failed:', error);
    return [];
  }
  return (data || []) as AccessLogRow[];
}

/** Retorna a quantidade de acessos registrados hoje (para o card "Acessos Hoje"). */
export async function getTodayAccessCountFromSupabase(): Promise<number> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const iso = today.toISOString();
  const { count, error } = await supabase
    .from('access_logs')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', iso);
  if (error) {
    console.warn('[access_logs] count today failed:', error);
    return 0;
  }
  return count ?? 0;
}

/** Heartbeat do aluno no portal (/aluno). Tabela: student_portal_presence (ver supabase-student-portal-presence.sql). */
export async function touchStudentPortalPresence(
  studentId: string,
  userId: string,
  lastPath: string
): Promise<void> {
  try {
    const path = lastPath.slice(0, 500);
    const { error } = await supabase.from('student_portal_presence').upsert(
      {
        student_id: studentId,
        user_id: userId,
        last_path: path,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'student_id' }
    );
    if (error) console.warn('[student_portal_presence]', error.message);
  } catch (e) {
    console.warn('[student_portal_presence]', e);
  }
}

/**
 * Janela (minutos) para considerar o aluno “online” no painel.
 * O portal envia heartbeat a cada ~1 min; a margem cobre rede, aba em segundo plano e atrasos.
 */
export const STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN = 12;

export type StudentPortalOnlineRow = {
  student_id: string;
  user_id: string | null;
  last_path: string | null;
  last_seen_at: string;
  /** Nome em `students`; fallback se não achar cadastro */
  student_name: string;
};

/** Mesmo texto que o portal grava em `access_logs.resource` (rotas /aluno/*). */
const PORTAL_ACCESS_RESOURCE_TO_PATH: Record<string, string> = {
  'Portal aluno — Início': '/aluno',
  'Portal aluno — Manual': '/aluno/manual',
  'Portal aluno — Materiais': '/aluno/materiais',
  'Portal aluno — Explorar cursos': '/aluno/explorar-cursos',
  'Portal aluno — Agenda': '/aluno/agenda',
  'Portal aluno — Frequência': '/aluno/frequencia',
  'Portal aluno — Parcelas': '/aluno/parcelas',
  'Portal aluno — Provas': '/aluno/provas',
  'Portal aluno — Exercícios': '/aluno/exercicios',
  'Portal aluno — Notas': '/aluno/notas',
  'Portal aluno — Recados': '/aluno/recados',
  'Portal aluno — Documentos': '/aluno/documentos',
  'Portal aluno — Contato': '/aluno/contato',
  'Portal aluno — Perfil': '/aluno/perfil',
};

function accessLogResourceToPortalPath(resource: string): string {
  const r = (resource || '').trim();
  if (PORTAL_ACCESS_RESOURCE_TO_PATH[r]) return PORTAL_ACCESS_RESOURCE_TO_PATH[r];
  const prefix = 'Portal aluno — ';
  if (r.startsWith(prefix)) {
    const rest = r.slice(prefix.length).trim();
    if (!rest) return '/aluno';
    const slug = rest
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return slug ? `/aluno/${slug}` : '/aluno';
  }
  return '/aluno';
}

function isStudentPortalAccessLogRole(role: string | null | undefined): boolean {
  const x = (role || '').toLowerCase();
  return x === 'aluno' || x === 'student';
}

async function getStudentPortalOnlineFromPresenceTable(
  windowMinutes: number
): Promise<StudentPortalOnlineRow[]> {
  try {
    const since = new Date(Date.now() - windowMinutes * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('student_portal_presence')
      .select('student_id, user_id, last_path, last_seen_at')
      .gte('last_seen_at', since)
      .order('last_seen_at', { ascending: false });
    if (error) {
      console.warn('[student_portal_presence] online list:', error.message);
      return [];
    }
    const rows = (data || []) as Array<{
      student_id: string;
      user_id: string | null;
      last_path: string | null;
      last_seen_at: string;
    }>;
    if (rows.length === 0) return [];
    const ids = [...new Set(rows.map((r) => r.student_id).filter(Boolean))];
    const { data: studs, error: e2 } = await supabase.from('students').select('id, name').in('id', ids);
    if (e2) console.warn('[student_portal_presence] student names:', e2.message);
    const nameById = new Map((studs || []).map((s: { id: string; name: string }) => [s.id, s.name as string]));
    return rows.map((r) => ({
      student_id: r.student_id,
      user_id: r.user_id,
      last_path: r.last_path,
      last_seen_at: r.last_seen_at,
      student_name: (nameById.get(r.student_id) || '').trim() || `Aluno (${r.student_id.slice(0, 8)}…)`,
    }));
  } catch (e) {
    console.warn('[student_portal_presence] online list', e);
    return [];
  }
}

/**
 * Atividade recente no portal a partir de `access_logs` (fallback quando a tabela de presença
 * está vazia ou bloqueada por RLS). Usa o mesmo intervalo de “online” que o painel.
 */
async function getStudentPortalOnlineFromAccessLogs(
  windowMinutes: number
): Promise<StudentPortalOnlineRow[]> {
  try {
    const since = new Date(Date.now() - windowMinutes * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('access_logs')
      .select('user_id, user_name, user_role, resource, created_at')
      .gte('created_at', since)
      .ilike('resource', '%Portal aluno%')
      .order('created_at', { ascending: false })
      .limit(600);
    if (error) {
      console.warn('[access_logs] online from logs:', error.message);
      return [];
    }
    const seen = new Set<string>();
    const out: StudentPortalOnlineRow[] = [];
    for (const row of data || []) {
      if (!isStudentPortalAccessLogRole(row.user_role as string)) continue;
      const uid = (row.user_id as string) || '';
      if (!uid || seen.has(uid)) continue;
      seen.add(uid);
      out.push({
        student_id: uid,
        user_id: uid,
        last_path: accessLogResourceToPortalPath(String(row.resource)),
        last_seen_at: row.created_at as string,
        student_name: ((row.user_name as string) || '').trim() || 'Aluno',
      });
    }
    return out;
  } catch (e) {
    console.warn('[access_logs] online from logs', e);
    return [];
  }
}

function normalizePortalPathLast(lastPath: string | null | undefined): string {
  const x = ((lastPath || '') as string).trim() || '/aluno';
  if (x.length > 1 && x.endsWith('/')) return x.replace(/\/+$/, '');
  return x;
}

/** 0 = só início (/aluno); maior = rota mais específica (ex.: /aluno/materiais). */
function portalPathSpecificityScore(lastPath: string | null | undefined): number {
  const p = normalizePortalPathLast(lastPath);
  if (p === '/aluno') return 0;
  return p.split('/').filter(Boolean).length;
}

/**
 * Une presença + access_log do mesmo aluno: o heartbeat atualiza `last_seen_at` com frequência,
 * mas `last_path` na tabela de presença pode ficar desatualizado; o log costuma trazer a tela certa.
 * Preferimos a rota mais específica quando os horários estão próximos.
 */
function mergeTwoOnlineRows(a: StudentPortalOnlineRow, b: StudentPortalOnlineRow): StudentPortalOnlineRow {
  const ta = new Date(a.last_seen_at).getTime();
  const tb = new Date(b.last_seen_at).getTime();
  const maxSeenIso = new Date(Math.max(ta, tb)).toISOString();
  const name = (a.student_name || '').trim() || (b.student_name || '').trim();
  const studentId = (a.student_id || b.student_id) as string;
  const userId = (a.user_id ?? b.user_id ?? null) as string | null;

  const syncMs = 8 * 60 * 1000;
  const withinSync = Math.abs(ta - tb) <= syncMs;
  const sa = portalPathSpecificityScore(a.last_path);
  const sb = portalPathSpecificityScore(b.last_path);

  let pathFrom: StudentPortalOnlineRow;
  if (withinSync && sa !== sb) {
    pathFrom = sa > sb ? a : b;
  } else {
    pathFrom = ta >= tb ? a : b;
  }

  return {
    student_id: studentId,
    user_id: userId,
    last_seen_at: maxSeenIso,
    last_path: pathFrom.last_path,
    student_name: name || pathFrom.student_name,
  };
}

function mergeOnlineRowsByUser(rows: StudentPortalOnlineRow[]): StudentPortalOnlineRow[] {
  const buckets = new Map<string, StudentPortalOnlineRow[]>();
  for (const row of rows) {
    const key = (row.user_id || row.student_id || '').trim();
    if (!key) continue;
    const arr = buckets.get(key);
    if (arr) arr.push(row);
    else buckets.set(key, [row]);
  }
  const merged: StudentPortalOnlineRow[] = [];
  for (const [, arr] of buckets) {
    let acc = arr[0];
    for (let i = 1; i < arr.length; i++) {
      acc = mergeTwoOnlineRows(acc, arr[i]!);
    }
    merged.push(acc);
  }
  return merged.sort(
    (a, b) => new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime()
  );
}

/**
 * Heartbeat (`student_portal_presence`) + fallback por `access_logs` (visualização no portal),
 * para o painel não ficar em 0 quando só os logs estão populando.
 */
export async function getStudentPortalOnlineWithNames(
  windowMinutes: number = STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN
): Promise<StudentPortalOnlineRow[]> {
  const [fromPresence, fromLogs] = await Promise.all([
    getStudentPortalOnlineFromPresenceTable(windowMinutes),
    getStudentPortalOnlineFromAccessLogs(windowMinutes),
  ]);
  return mergeOnlineRowsByUser([...fromPresence, ...fromLogs]);
}

/** Quantidade de alunos “online” (presença + logs, mesma janela). */
export async function getStudentPortalOnlineCount(windowMinutes: number): Promise<number> {
  const rows = await getStudentPortalOnlineWithNames(windowMinutes);
  return rows.length;
}

/** Visitantes distintos em 24h: união de presença e access_logs do portal do aluno. */
export async function getStudentPortalUniqueVisitors24h(): Promise<number> {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const ids = new Set<string>();

    const { data: pres, error: e1 } = await supabase
      .from('student_portal_presence')
      .select('student_id, user_id')
      .gte('last_seen_at', since);
    if (!e1) {
      for (const r of pres || []) {
        if (r.student_id) ids.add(String(r.student_id));
        if (r.user_id) ids.add(String(r.user_id));
      }
    }

    const { data: logs, error: e2 } = await supabase
      .from('access_logs')
      .select('user_id, user_role, resource, created_at')
      .gte('created_at', since)
      .ilike('resource', '%Portal aluno%')
      .limit(4000);
    if (!e2) {
      for (const row of logs || []) {
        if (!isStudentPortalAccessLogRole(row.user_role as string)) continue;
        const uid = row.user_id as string;
        if (uid) ids.add(uid);
      }
    }

    return ids.size;
  } catch {
    return 0;
  }
}

// =============================================================================
// NOTIFICADORES (avisos por e-mail)
// =============================================================================

export type NotificationTypeKind = 'frequencia' | 'aniversario' | 'feriados_ferias' | 'financeiro' | 'matricula' | 'custom';

export interface NotificationTypeItem {
  id: string;
  name: string;
  type: NotificationTypeKind;
  description?: string;
  config: Record<string, unknown>;
  subject_template: string;
  body_template: string;
  is_active: boolean;
  is_system: boolean;
  created_at?: string;
  updated_at?: string;
}

function mapNotificationTypeRow(r: Record<string, unknown>): NotificationTypeItem {
  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? ''),
    type: (r.type as NotificationTypeKind) || 'custom',
    description: r.description != null ? String(r.description) : undefined,
    config: (r.config as Record<string, unknown>) || {},
    subject_template: String(r.subject_template ?? ''),
    body_template: String(r.body_template ?? ''),
    is_active: Boolean(r.is_active ?? true),
    is_system: Boolean(r.is_system ?? false),
    created_at: r.created_at != null ? String(r.created_at) : undefined,
    updated_at: r.updated_at != null ? String(r.updated_at) : undefined,
  };
}

export async function getNotificationTypes(): Promise<NotificationTypeItem[]> {
  const { data, error } = await supabase
    .from('notification_types')
    .select('*')
    .order('type');
  if (error) {
    console.error('Erro ao carregar tipos de notificação:', error);
    return [];
  }
  return ((data ?? []) as Record<string, unknown>[]).map(mapNotificationTypeRow);
}

export async function upsertNotificationType(item: Partial<NotificationTypeItem>): Promise<NotificationTypeItem | null> {
  const payload: Record<string, unknown> = {
    name: item.name,
    type: item.type,
    description: item.description ?? null,
    config: item.config ?? {},
    subject_template: item.subject_template ?? '',
    body_template: item.body_template ?? '',
    is_active: item.is_active ?? true,
    updated_at: new Date().toISOString(),
  };
  if (item.id) {
    const { data, error } = await supabase
      .from('notification_types')
      .update(payload)
      .eq('id', item.id)
      .select()
      .single();
    if (error) {
      console.error('Erro ao atualizar tipo de notificação:', error);
      return null;
    }
    return data ? mapNotificationTypeRow(data as Record<string, unknown>) : null;
  } else {
    const { data, error } = await supabase
      .from('notification_types')
      .insert({ ...payload, is_system: false })
      .select()
      .single();
    if (error) {
      console.error('Erro ao criar tipo de notificação:', error);
      return null;
    }
    return data ? mapNotificationTypeRow(data as Record<string, unknown>) : null;
  }
}

export async function deleteNotificationType(id: string): Promise<boolean> {
  const { error } = await supabase.from('notification_types').delete().eq('id', id).eq('is_system', false);
  if (error) {
    console.error('Erro ao excluir tipo de notificação:', error);
    return false;
  }
  return true;
}

export async function getNotificationConfig(key: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('notification_config')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) {
    console.warn('Erro ao carregar config de notificação:', error);
    return null;
  }
  return data?.value ?? null;
}

export async function setNotificationConfig(key: string, value: string): Promise<boolean> {
  const { error } = await supabase.from('notification_config').upsert(
    { key, value, updated_at: new Date().toISOString() },
    { onConflict: 'key' }
  );
  if (error) {
    console.error('Erro ao salvar config de notificação:', error);
    return false;
  }
  return true;
}

/** Dispara o envio de notificações pela Edge Function. Exige secret igual ao NOTIFICATION_CRON_SECRET configurado na função.
 * testDate: opcional, formato YYYY-MM-DD — simula "hoje" para aniversários (para teste). */
export async function triggerSendNotifications(cronSecret: string, options?: { testDate?: string }): Promise<{ ok: boolean; message?: string; results?: unknown }> {
  const headers: Record<string, string> = { 'X-Cron-Secret': cronSecret };
  if (options?.testDate?.trim() && /^\d{4}-\d{2}-\d{2}$/.test(options.testDate.trim())) {
    headers['X-Test-Date'] = options.testDate.trim();
  }
  const { data, error } = await supabase.functions.invoke('clever-worker', {
    headers,
  });
  if (error) {
    return { ok: false, message: error.message || 'Erro ao chamar envio de notificações.' };
  }
  const body = data as { error?: string; message?: string; results?: unknown };
  if (body?.error) {
    return { ok: false, message: body.error };
  }
  return { ok: true, message: body?.message, results: body?.results };
}
