// =============================================================================
// EXERCISE SERVICE - Sistema de Exercícios
// =============================================================================

import { supabase } from '../../../lib/supabase';
import { pickExamQuestionsForStudent } from '../../../lib/examQuestionPicker';

// =============================================================================
// TYPES
// =============================================================================

export interface ExerciseQuestion {
  id: string;
  disciplina_id?: string;
  course_id?: string;
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | 'essay';
  options?: { text: string; isCorrect: boolean }[];
  correct_answer?: string;
  explanation?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  tags?: string[];
  is_active: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ExerciseSet {
  id: string;
  title: string;
  description?: string;
  disciplina_id?: string;
  course_id?: string;
  turma_id?: string;
  /** Turmas que podem acessar o conjunto; vazio/null = não liberado. */
  turma_ids?: string[] | null;
  bonus_value: number;
  bonus_type: 'add_to_lower' | 'add_to_prova' | 'add_to_pratica';
  requires_all_exercises: boolean;
  min_score_percent: number;
  available_from?: string;
  available_until?: string;
  is_active: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  // Populated fields
  disciplina_name?: string;
  course_name?: string;
  turma_name?: string;
  exercise_count?: number;
}

export interface Exercise {
  id: string;
  title: string;
  description?: string;
  instructions?: string;
  exercise_set_id?: string;
  disciplina_id?: string;
  course_id?: string;
  turma_id?: string;
  standalone_bonus_value: number;
  standalone_bonus_type: 'add_to_lower' | 'add_to_prova' | 'add_to_pratica';
  time_limit_minutes?: number;
  max_attempts: number;
  questions_per_attempt?: number; // Número de questões por tentativa (sorteia aleatoriamente)
  /** União de disciplinas.id para o banco de questões (homônimos em outros cursos). */
  question_pool_disciplina_ids?: string[] | null;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  show_correct_answers: boolean;
  show_explanation: boolean;
  available_from?: string;
  available_until?: string;
  order_index: number;
  is_active: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  // Populated fields
  set_title?: string;
  set_bonus_value?: number;
  set_bonus_type?: string;
  disciplina_name?: string;
  course_name?: string;
  turma_name?: string;
  question_count?: number;
  questions?: ExerciseQuestion[];
}

export interface ExerciseSubmission {
  id: string;
  exercise_id: string;
  student_id: string;
  attempt_number: number;
  answers: { questionId: string; answer: string | boolean; isCorrect?: boolean; points?: number }[];
  total_points: number;
  max_points: number;
  score_percent: number;
  status: 'in_progress' | 'submitted' | 'graded';
  started_at: string;
  submitted_at?: string;
  time_spent_seconds?: number;
  created_at?: string;
  // Populated fields
  exercise_title?: string;
  student_name?: string;
}

export interface ExerciseBonus {
  id: string;
  student_id: string;
  disciplina_id: string;
  exercise_set_id?: string;
  exercise_id?: string;
  bonus_value: number;
  bonus_type: 'add_to_lower' | 'add_to_prova' | 'add_to_pratica';
  applied_to?: 'prova' | 'pratica';
  earned_at: string;
  created_at?: string;
}

// =============================================================================
// EXERCISE QUESTIONS (Banco de Questões)
// =============================================================================

/** Questões do banco para várias disciplinas (pool), sem duplicar por id. */
export async function getExerciseQuestionsForDisciplinaPool(disciplinaIds: string[]): Promise<ExerciseQuestion[]> {
  const uniq = [...new Set((disciplinaIds || []).filter(Boolean))];
  if (uniq.length === 0) return [];
  let query = supabase.from('exercise_questions').select('*').eq('is_active', true);
  if (uniq.length === 1) {
    query = query.eq('disciplina_id', uniq[0]);
  } else {
    query = query.in('disciplina_id', uniq);
  }
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) {
    console.error('Erro ao carregar questões de exercícios (pool):', error);
    return [];
  }
  const seen = new Set<string>();
  return ((data || []) as unknown as ExerciseQuestion[]).filter((q) => {
    if (seen.has(q.id)) return false;
    seen.add(q.id);
    return true;
  });
}

export async function getExerciseQuestions(filters?: {
  disciplina_id?: string;
  disciplina_ids?: string[];
  course_id?: string;
  difficulty?: string;
  question_type?: string;
  is_active?: boolean;
}): Promise<ExerciseQuestion[]> {
  let query = supabase.from('exercise_questions').select('*').order('created_at', { ascending: false });

  if (filters?.disciplina_ids?.length) {
    const uniq = [...new Set(filters.disciplina_ids.filter(Boolean))];
    query = uniq.length === 1 ? query.eq('disciplina_id', uniq[0]) : query.in('disciplina_id', uniq);
  } else if (filters?.disciplina_id) {
    query = query.eq('disciplina_id', filters.disciplina_id);
  }
  if (filters?.course_id) query = query.eq('course_id', filters.course_id);
  if (filters?.difficulty) query = query.eq('difficulty', filters.difficulty);
  if (filters?.question_type) query = query.eq('question_type', filters.question_type);
  if (filters?.is_active !== undefined) query = query.eq('is_active', filters.is_active);

  const { data, error } = await query;
  if (error) {
    console.error('Erro ao buscar questões de exercícios:', error);
    return [];
  }
  return (data || []) as unknown as ExerciseQuestion[];
}

export async function getExerciseQuestionById(id: string): Promise<ExerciseQuestion | null> {
  const { data, error } = await supabase.from('exercise_questions').select('*').eq('id', id).single();
  if (error) {
    console.error('Erro ao buscar questão:', error);
    return null;
  }
  return data as unknown as ExerciseQuestion;
}

export async function createExerciseQuestion(question: Partial<ExerciseQuestion>): Promise<ExerciseQuestion | null> {
  const { data, error } = await supabase.from('exercise_questions').insert(question).select().single();
  if (error) {
    console.error('Erro ao criar questão:', error);
    return null;
  }
  return data as unknown as ExerciseQuestion;
}

export async function updateExerciseQuestion(id: string, question: Partial<ExerciseQuestion>): Promise<ExerciseQuestion | null> {
  const { data, error } = await supabase
    .from('exercise_questions')
    .update({ ...question, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) {
    console.error('Erro ao atualizar questão:', error);
    return null;
  }
  return data as unknown as ExerciseQuestion;
}

export async function deleteExerciseQuestion(id: string): Promise<boolean> {
  const { error } = await supabase.from('exercise_questions').delete().eq('id', id);
  if (error) {
    console.error('Erro ao deletar questão:', error);
    return false;
  }
  return true;
}

// =============================================================================
// EXERCISE SETS (Conjuntos de Exercícios)
// =============================================================================

/** Turmas vinculadas ao conjunto (turma_ids ou turma_id legado). Vazio = nenhuma (não liberado). */
export function resolveExerciseSetTurmaIds(set: {
  turma_id?: string | null;
  turma_ids?: string[] | null;
}): string[] {
  if (set.turma_ids?.length) return [...new Set(set.turma_ids.filter(Boolean))];
  if (set.turma_id) return [set.turma_id];
  return [];
}

/** Conjunto visível para o aluno: exige ao menos uma turma marcada e matrícula em uma delas. */
export function exerciseSetMatchesStudentTurmas(
  set: { turma_id?: string | null; turma_ids?: string[] | null },
  studentTurmaIds: Set<string>
): boolean {
  const allowed = resolveExerciseSetTurmaIds(set);
  if (allowed.length === 0) return false;
  if (studentTurmaIds.size === 0) return false;
  return allowed.some((id) => studentTurmaIds.has(id));
}

export async function getExerciseSets(filters?: {
  disciplina_id?: string;
  course_id?: string;
  turma_id?: string;
  is_active?: boolean;
}): Promise<ExerciseSet[]> {
  let query = supabase.from('exercise_sets').select(`
    *,
    disciplinas:disciplina_id (name),
    courses:course_id (name),
    turmas:turma_id (name)
  `).order('created_at', { ascending: false });

  if (filters?.disciplina_id) query = query.eq('disciplina_id', filters.disciplina_id);
  if (filters?.course_id) query = query.eq('course_id', filters.course_id);
  if (filters?.turma_id) query = query.eq('turma_id', filters.turma_id);
  if (filters?.is_active !== undefined) query = query.eq('is_active', filters.is_active);

  const { data, error } = await query;
  if (error) {
    console.error('Erro ao buscar conjuntos de exercícios:', error);
    return [];
  }

  // Contar exercícios por conjunto
  const sets = (data || []).map((row: any) => ({
    ...row,
    disciplina_name: row.disciplinas?.name,
    course_name: row.courses?.name,
    turma_name: row.turmas?.name,
    disciplinas: undefined,
    courses: undefined,
    turmas: undefined
  })) as ExerciseSet[];

  // Buscar contagem de exercícios
  for (const set of sets) {
    const { count } = await supabase
      .from('exercises')
      .select('*', { count: 'exact', head: true })
      .eq('exercise_set_id', set.id);
    set.exercise_count = count || 0;
  }

  return sets;
}

export async function getExerciseSetById(id: string): Promise<ExerciseSet | null> {
  const { data, error } = await supabase
    .from('exercise_sets')
    .select(`
      *,
      disciplinas:disciplina_id (name),
      courses:course_id (name),
      turmas:turma_id (name)
    `)
    .eq('id', id)
    .single();

  if (error) {
    console.error('Erro ao buscar conjunto:', error);
    return null;
  }

  const row = data as any;
  return {
    ...row,
    disciplina_name: row.disciplinas?.name,
    course_name: row.courses?.name,
    turma_name: row.turmas?.name,
    disciplinas: undefined,
    courses: undefined,
    turmas: undefined
  } as ExerciseSet;
}

export async function createExerciseSet(set: Partial<ExerciseSet>): Promise<ExerciseSet | null> {
  const { data, error } = await supabase.from('exercise_sets').insert(set).select().single();
  if (error) {
    console.error('Erro ao criar conjunto:', error);
    return null;
  }
  return data as unknown as ExerciseSet;
}

export async function updateExerciseSet(id: string, set: Partial<ExerciseSet>): Promise<ExerciseSet | null> {
  const { data, error } = await supabase
    .from('exercise_sets')
    .update({ ...set, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) {
    console.error('Erro ao atualizar conjunto:', error);
    return null;
  }
  return data as unknown as ExerciseSet;
}

export async function deleteExerciseSet(id: string): Promise<boolean> {
  const { error } = await supabase.from('exercise_sets').delete().eq('id', id);
  if (error) {
    console.error('Erro ao deletar conjunto:', error);
    return false;
  }
  return true;
}

// =============================================================================
// EXERCISES (Exercícios Individuais)
// =============================================================================

export async function getExercises(filters?: {
  exercise_set_id?: string;
  disciplina_id?: string;
  course_id?: string;
  turma_id?: string;
  is_active?: boolean;
}): Promise<Exercise[]> {
  const { data, error } = await supabase.from('v_exercises').select('*').order('order_index');

  if (error) {
    console.error('Erro ao buscar exercícios:', error);
    // Fallback sem view
    const { data: fallbackData, error: fallbackError } = await supabase
      .from('exercises')
      .select('*')
      .order('order_index');
    if (fallbackError) return [];
    return (fallbackData || []) as unknown as Exercise[];
  }

  let exercises = (data || []) as unknown as Exercise[];

  if (filters?.exercise_set_id) exercises = exercises.filter(e => e.exercise_set_id === filters.exercise_set_id);
  if (filters?.disciplina_id) exercises = exercises.filter(e => e.disciplina_id === filters.disciplina_id);
  if (filters?.course_id) exercises = exercises.filter(e => e.course_id === filters.course_id);
  if (filters?.turma_id) exercises = exercises.filter(e => e.turma_id === filters.turma_id);
  if (filters?.is_active !== undefined) exercises = exercises.filter(e => e.is_active === filters.is_active);

  return exercises;
}

export async function getExerciseById(id: string): Promise<Exercise | null> {
  const { data, error } = await supabase.from('exercises').select('*').eq('id', id).single();
  if (error) {
    console.error('Erro ao buscar exercício:', error);
    return null;
  }
  return data as unknown as Exercise;
}

async function getLinkedExerciseQuestions(exerciseId: string): Promise<ExerciseQuestion[]> {
  const { data: links, error } = await supabase
    .from('exercise_exercise_questions')
    .select(`
      *,
      exercise_questions:question_id (*)
    `)
    .eq('exercise_id', exerciseId)
    .order('order_index');

  if (error) {
    console.error('Erro ao buscar questões vinculadas do exercício:', error);
    return [];
  }

  return (links || [])
    .map((link: { exercise_questions?: ExerciseQuestion; points_override?: number; order_index?: number }) => ({
      ...link.exercise_questions,
      points: link.points_override || link.exercise_questions?.points,
      order_index: link.order_index
    }))
    .filter((q): q is ExerciseQuestion => Boolean(q?.id)) as ExerciseQuestion[];
}

function resolveExercisePoolDisciplinaIds(exercise: Exercise): string[] {
  const pool = exercise.question_pool_disciplina_ids;
  if (pool?.length) return [...new Set(pool.filter(Boolean))];
  if (exercise.disciplina_id) return [exercise.disciplina_id];
  return [];
}

/** Banco de questões do exercício: vinculadas manualmente ou, se vazio, pool de disciplinas. */
export async function getExerciseQuestionBank(exercise: Exercise): Promise<ExerciseQuestion[]> {
  const linked = await getLinkedExerciseQuestions(exercise.id);
  if (linked.length > 0) return linked;
  const poolIds = resolveExercisePoolDisciplinaIds(exercise);
  if (!poolIds.length) return [];
  return getExerciseQuestionsForDisciplinaPool(poolIds);
}

/**
 * Questões para uma tentativa do aluno (embaralha e limita conforme configuração).
 */
export async function getExerciseQuestionsForAttempt(
  exercise: Exercise,
  options?: { studentId?: string; attemptNumber?: number; isResumed?: boolean; resumedQuestionIds?: string[] }
): Promise<ExerciseQuestion[]> {
  const bank = await getExerciseQuestionBank(exercise);
  if (!bank.length) return [];

  if (options?.isResumed && options.resumedQuestionIds?.length) {
    const idSet = new Set(options.resumedQuestionIds);
    const resumed = bank.filter((q) => idSet.has(q.id));
    return resumed.length > 0 ? resumed : bank;
  }

  let questions = [...bank];
  if (exercise.shuffle_questions) {
    questions = questions.sort(() => Math.random() - 0.5);
  }

  const perAttempt = exercise.questions_per_attempt || 0;
  if (perAttempt > 0 && questions.length > perAttempt) {
    if (options?.studentId) {
      const seed = `${exercise.id}:${options.studentId}:${options.attemptNumber ?? 1}`;
      questions = pickExamQuestionsForStudent(questions, perAttempt, seed);
    } else {
      questions = questions.slice(0, perAttempt);
    }
  }

  return questions;
}

export async function getExerciseWithQuestions(id: string): Promise<Exercise | null> {
  const exercise = await getExerciseById(id);
  if (!exercise) return null;
  exercise.questions = await getExerciseQuestionBank(exercise);
  return exercise;
}

export async function createExercise(exercise: Partial<Exercise>): Promise<Exercise | null> {
  const { data, error } = await supabase.from('exercises').insert(exercise).select().single();
  if (error) {
    console.error('Erro ao criar exercício:', error);
    return null;
  }
  return data as unknown as Exercise;
}

export async function updateExercise(id: string, exercise: Partial<Exercise>): Promise<Exercise | null> {
  const { data, error } = await supabase
    .from('exercises')
    .update({ ...exercise, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) {
    console.error('Erro ao atualizar exercício:', error);
    return null;
  }
  return data as unknown as Exercise;
}

export async function deleteExercise(id: string): Promise<boolean> {
  const { error } = await supabase.from('exercises').delete().eq('id', id);
  if (error) {
    console.error('Erro ao deletar exercício:', error);
    return false;
  }
  return true;
}

// =============================================================================
// EXERCISE ALLOWED STUDENTS (Liberação individual)
// =============================================================================

export type ExerciseAllowedStudentRow = {
  exercise_id: string;
  student_id: string;
};

export type ReplaceExerciseAllowedStudentsResult = {
  ok: boolean;
  missingTable?: boolean;
  errorMessage?: string;
};

function isMissingExerciseAllowedTable(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  if (err.code === 'PGRST205') return true;
  const m = (err.message || '').toLowerCase();
  return m.includes('exercise_allowed_students') && m.includes('could not find');
}

export async function getExerciseAllowedStudentIds(exerciseId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('exercise_allowed_students')
    .select('student_id')
    .eq('exercise_id', exerciseId);
  if (error) {
    console.error('Erro ao carregar liberações individuais do exercício:', error);
    return [];
  }
  return (data || []).map((r: { student_id: string }) => r.student_id);
}

export async function replaceExerciseAllowedStudents(
  exerciseId: string,
  studentIds: string[]
): Promise<ReplaceExerciseAllowedStudentsResult> {
  const unique = [...new Set(studentIds.filter(Boolean))];
  const del = await supabase.from('exercise_allowed_students').delete().eq('exercise_id', exerciseId);
  if (del.error) {
    console.error('Erro ao limpar liberações individuais do exercício:', del.error);
    return {
      ok: false,
      missingTable: isMissingExerciseAllowedTable(del.error),
      errorMessage: del.error.message,
    };
  }
  if (unique.length === 0) return { ok: true };
  const payload = unique.map((student_id) => ({ exercise_id: exerciseId, student_id }));
  const ins = await supabase.from('exercise_allowed_students').insert(payload);
  if (ins.error) {
    console.error('Erro ao salvar liberações individuais do exercício:', ins.error);
    return {
      ok: false,
      missingTable: isMissingExerciseAllowedTable(ins.error),
      errorMessage: ins.error.message,
    };
  }
  return { ok: true };
}

export async function getExerciseAllowedStudentsForExercises(exerciseIds: string[]): Promise<ExerciseAllowedStudentRow[]> {
  if (!exerciseIds.length) return [];
  const { data, error } = await supabase
    .from('exercise_allowed_students')
    .select('exercise_id, student_id')
    .in('exercise_id', exerciseIds);
  if (error) {
    console.error('Erro ao carregar liberações individuais por exercício:', error);
    return [];
  }
  return (data || []) as ExerciseAllowedStudentRow[];
}

// =============================================================================
// EXERCISE SET ALLOWED STUDENTS (Liberação por conjunto)
// =============================================================================

export type ExerciseSetAllowedStudentRow = {
  exercise_set_id: string;
  student_id: string;
};

export type ReplaceExerciseSetAllowedStudentsResult = {
  ok: boolean;
  missingTable?: boolean;
  errorMessage?: string;
};

function isMissingExerciseSetAllowedTable(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  if (err.code === 'PGRST205') return true;
  const m = (err.message || '').toLowerCase();
  return m.includes('exercise_set_allowed_students') && m.includes('could not find');
}

export async function getExerciseSetAllowedStudentIds(exerciseSetId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('exercise_set_allowed_students')
    .select('student_id')
    .eq('exercise_set_id', exerciseSetId);
  if (error) {
    console.error('Erro ao carregar liberações do conjunto:', error);
    return [];
  }
  return (data || []).map((r: { student_id: string }) => r.student_id);
}

export async function replaceExerciseSetAllowedStudents(
  exerciseSetId: string,
  studentIds: string[]
): Promise<ReplaceExerciseSetAllowedStudentsResult> {
  const unique = [...new Set(studentIds.filter(Boolean))];
  const del = await supabase
    .from('exercise_set_allowed_students')
    .delete()
    .eq('exercise_set_id', exerciseSetId);
  if (del.error) {
    console.error('Erro ao limpar liberações do conjunto:', del.error);
    return {
      ok: false,
      missingTable: isMissingExerciseSetAllowedTable(del.error),
      errorMessage: del.error.message,
    };
  }
  if (unique.length === 0) return { ok: true };
  const payload = unique.map((student_id) => ({ exercise_set_id: exerciseSetId, student_id }));
  const ins = await supabase.from('exercise_set_allowed_students').insert(payload);
  if (ins.error) {
    console.error('Erro ao salvar liberações do conjunto:', ins.error);
    return {
      ok: false,
      missingTable: isMissingExerciseSetAllowedTable(ins.error),
      errorMessage: ins.error.message,
    };
  }
  return { ok: true };
}

export async function getExerciseSetAllowedStudentsForSets(
  exerciseSetIds: string[]
): Promise<ExerciseSetAllowedStudentRow[]> {
  if (!exerciseSetIds.length) return [];
  const { data, error } = await supabase
    .from('exercise_set_allowed_students')
    .select('exercise_set_id, student_id')
    .in('exercise_set_id', exerciseSetIds);
  if (error) {
    console.error('Erro ao carregar liberações por conjunto:', error);
    return [];
  }
  return (data || []) as ExerciseSetAllowedStudentRow[];
}

/** Payload de turmas do conjunto: limpa turma_id legado quando nenhuma ou várias turmas. */
export function normalizeExerciseSetTurmaPayload(turmaIds: string[]): {
  turma_ids: string[] | null;
  turma_id: string | null;
} {
  const ids = [...new Set(turmaIds.filter(Boolean))];
  if (ids.length === 0) return { turma_ids: null, turma_id: null };
  if (ids.length === 1) return { turma_ids: ids, turma_id: ids[0] };
  return { turma_ids: ids, turma_id: null };
}

// Adicionar/remover questões do exercício
export async function addQuestionToExercise(exerciseId: string, questionId: string, orderIndex?: number, pointsOverride?: number): Promise<boolean> {
  const { error } = await supabase.from('exercise_exercise_questions').insert({
    exercise_id: exerciseId,
    question_id: questionId,
    order_index: orderIndex || 0,
    points_override: pointsOverride
  });
  if (error) {
    console.error('Erro ao adicionar questão:', error);
    return false;
  }
  return true;
}

export async function removeQuestionFromExercise(exerciseId: string, questionId: string): Promise<boolean> {
  const { error } = await supabase
    .from('exercise_exercise_questions')
    .delete()
    .eq('exercise_id', exerciseId)
    .eq('question_id', questionId);
  if (error) {
    console.error('Erro ao remover questão:', error);
    return false;
  }
  return true;
}

export async function updateExerciseQuestions(exerciseId: string, questionIds: string[]): Promise<boolean> {
  // Remover todas as questões atuais
  await supabase.from('exercise_exercise_questions').delete().eq('exercise_id', exerciseId);

  // Adicionar novas
  if (questionIds.length > 0) {
    const links = questionIds.map((qId, idx) => ({
      exercise_id: exerciseId,
      question_id: qId,
      order_index: idx
    }));
    const { error } = await supabase.from('exercise_exercise_questions').insert(links);
    if (error) {
      console.error('Erro ao vincular questões:', error);
      return false;
    }
  }
  return true;
}

// =============================================================================
// EXERCISE SUBMISSIONS (Submissões/Tentativas)
// =============================================================================

export async function getExerciseSubmissions(filters?: {
  exercise_id?: string;
  student_id?: string;
  status?: string;
}): Promise<ExerciseSubmission[]> {
  let query = supabase.from('exercise_submissions').select(`
    *,
    exercises:exercise_id (title),
    users:student_id (name)
  `).order('created_at', { ascending: false });

  if (filters?.exercise_id) query = query.eq('exercise_id', filters.exercise_id);
  if (filters?.student_id) query = query.eq('student_id', filters.student_id);
  if (filters?.status) query = query.eq('status', filters.status);

  const { data, error } = await query;
  if (error) {
    console.error('Erro ao buscar submissões:', error);
    return [];
  }

  return (data || []).map((row: any) => ({
    ...row,
    exercise_title: row.exercises?.title,
    student_name: row.users?.name,
    exercises: undefined,
    users: undefined
  })) as ExerciseSubmission[];
}

export async function getStudentExerciseAttempts(exerciseId: string, studentId: string): Promise<ExerciseSubmission[]> {
  const { data, error } = await supabase
    .from('exercise_submissions')
    .select('*')
    .eq('exercise_id', exerciseId)
    .eq('student_id', studentId)
    .order('attempt_number');

  if (error) {
    console.error('Erro ao buscar tentativas:', error);
    return [];
  }
  return (data || []) as unknown as ExerciseSubmission[];
}

// Buscar tentativas COMPLETADAS para visualização
export async function getCompletedAttempts(exerciseId: string, studentId: string): Promise<ExerciseSubmission[]> {
  const { data, error } = await supabase
    .from('exercise_submissions')
    .select('*')
    .eq('exercise_id', exerciseId)
    .eq('student_id', studentId)
    .in('status', ['submitted', 'graded'])
    .order('attempt_number');

  if (error) {
    console.error('Erro ao buscar tentativas completadas:', error);
    return [];
  }
  return (data || []) as unknown as ExerciseSubmission[];
}

// Buscar tentativa EM ANDAMENTO para um exercício
export async function getInProgressAttempt(exerciseId: string, studentId: string): Promise<ExerciseSubmission | null> {
  const { data, error } = await supabase
    .from('exercise_submissions')
    .select('*')
    .eq('exercise_id', exerciseId)
    .eq('student_id', studentId)
    .eq('status', 'in_progress')
    .single();

  if (error || !data) {
    return null;
  }
  return data as unknown as ExerciseSubmission;
}

// Buscar todas as tentativas em andamento de um aluno
export async function getAllInProgressAttempts(studentId: string): Promise<Record<string, ExerciseSubmission>> {
  const { data, error } = await supabase
    .from('exercise_submissions')
    .select('*')
    .eq('student_id', studentId)
    .eq('status', 'in_progress');

  if (error || !data) {
    return {};
  }
  
  // Retornar como map de exercise_id -> submission
  const result: Record<string, ExerciseSubmission> = {};
  for (const submission of data) {
    const exerciseId = submission.exercise_id as string;
    result[exerciseId] = submission as unknown as ExerciseSubmission;
  }
  return result;
}

// Calcular tempo restante de uma tentativa em andamento
export function calculateTimeRemaining(submission: ExerciseSubmission, timeLimitMinutes: number): number {
  if (!timeLimitMinutes || timeLimitMinutes <= 0) return -1; // Sem limite
  
  const startedAt = new Date(submission.started_at).getTime();
  const now = Date.now();
  const elapsedSeconds = Math.floor((now - startedAt) / 1000);
  const totalSeconds = timeLimitMinutes * 60;
  const remaining = totalSeconds - elapsedSeconds;
  
  return Math.max(0, remaining);
}

export async function startExerciseAttempt(exerciseId: string, studentId: string): Promise<{ submission: ExerciseSubmission; isResumed: boolean; timeRemaining?: number } | null> {
  // Buscar exercício primeiro para saber o limite de tempo
  const exercise = await getExerciseById(exerciseId);
  
  // Verificar se existe tentativa em andamento (in_progress)
  const { data: inProgressData } = await supabase
    .from('exercise_submissions')
    .select('*')
    .eq('exercise_id', exerciseId)
    .eq('student_id', studentId)
    .eq('status', 'in_progress')
    .single();

  // Se existe tentativa em andamento
  if (inProgressData) {
    const submission = inProgressData as unknown as ExerciseSubmission;
    
    // Verificar se o tempo expirou (se tiver limite)
    if (exercise?.time_limit_minutes && exercise.time_limit_minutes > 0) {
      const timeRemaining = calculateTimeRemaining(submission, exercise.time_limit_minutes);
      
      if (timeRemaining <= 0) {
        // Tempo expirou - marcar como submetida automaticamente e criar nova
        await supabase
          .from('exercise_submissions')
          .update({
            status: 'submitted',
            submitted_at: new Date().toISOString(),
            total_points: 0,
            max_points: 0,
            score_percent: 0
          })
          .eq('id', submission.id);
        
        // Continuar para criar nova tentativa
      } else {
        // Tempo ainda válido - retornar tentativa existente
        return { submission, isResumed: true, timeRemaining };
      }
    } else {
      // Sem limite de tempo - retornar tentativa existente
      return { submission, isResumed: true };
    }
  }

  // Contar tentativas COMPLETADAS (submitted/graded) 
  const { data: completedData } = await supabase
    .from('exercise_submissions')
    .select('id')
    .eq('exercise_id', exerciseId)
    .eq('student_id', studentId)
    .in('status', ['submitted', 'graded']);

  const completedCount = completedData?.length || 0;

  // Verificar limite (exercise já foi buscado acima)
  if (exercise && exercise.max_attempts && completedCount >= exercise.max_attempts) {
    console.error('Limite de tentativas excedido');
    return null;
  }

  const nextAttempt = completedCount + 1;

  const { data, error } = await supabase.from('exercise_submissions').insert({
    exercise_id: exerciseId,
    student_id: studentId,
    attempt_number: nextAttempt,
    answers: [],
    status: 'in_progress',
    started_at: new Date().toISOString()
  }).select().single();

  if (error) {
    console.error('Erro ao iniciar tentativa:', error);
    return null;
  }
  
  const newSubmission = data as unknown as ExerciseSubmission;
  const timeRemaining = exercise?.time_limit_minutes ? exercise.time_limit_minutes * 60 : undefined;
  
  return { submission: newSubmission, isResumed: false, timeRemaining };
}

export async function submitExerciseAttempt(
  submissionId: string,
  answers: ExerciseSubmission['answers'],
  exerciseId: string,
  attemptQuestions?: ExerciseQuestion[]
): Promise<ExerciseSubmission | null> {
  const exercise = await getExerciseById(exerciseId);
  if (!exercise) return null;
  const questions =
    attemptQuestions?.length
      ? attemptQuestions
      : await getExerciseQuestionBank(exercise);
  if (!questions.length) return null;
  exercise.questions = questions;

  // Calcular pontuação
  let totalPoints = 0;
  let maxPoints = 0;

  const gradedAnswers = answers.map(answer => {
    const question = exercise.questions?.find(q => q.id === answer.questionId);
    if (!question) return answer;

    maxPoints += question.points;
    let isCorrect = false;

    if (question.question_type === 'multiple_choice') {
      const correctOption = question.options?.find(o => o.isCorrect);
      isCorrect = correctOption?.text === answer.answer;
    } else if (question.question_type === 'true_false') {
      isCorrect = String(question.correct_answer).toLowerCase() === String(answer.answer).toLowerCase();
    }
    // Essay não é corrigida automaticamente

    if (isCorrect) {
      totalPoints += question.points;
    }

    return { ...answer, isCorrect, points: isCorrect ? question.points : 0 };
  });

  const scorePercent = maxPoints > 0 ? (totalPoints / maxPoints) * 100 : 0;
  const startedAt = new Date(); // Buscar do registro real
  const timeSpent = Math.floor((Date.now() - startedAt.getTime()) / 1000);

  const { data, error } = await supabase
    .from('exercise_submissions')
    .update({
      answers: gradedAnswers,
      total_points: totalPoints,
      max_points: maxPoints,
      score_percent: scorePercent,
      status: 'graded',
      submitted_at: new Date().toISOString(),
      time_spent_seconds: timeSpent
    })
    .eq('id', submissionId)
    .select()
    .single();

  if (error) {
    console.error('Erro ao submeter exercício:', error);
    return null;
  }

  return data as unknown as ExerciseSubmission;
}

// =============================================================================
// EXERCISE BONUSES
// =============================================================================

export async function getStudentBonuses(studentId: string, disciplinaId?: string): Promise<ExerciseBonus[]> {
  let query = supabase.from('exercise_bonuses').select('*').eq('student_id', studentId);
  if (disciplinaId) query = query.eq('disciplina_id', disciplinaId);

  const { data, error } = await query;
  if (error) {
    console.error('Erro ao buscar bônus:', error);
    return [];
  }
  return (data || []) as unknown as ExerciseBonus[];
}

export async function grantBonus(bonus: Partial<ExerciseBonus>): Promise<ExerciseBonus | null> {
  const { data, error } = await supabase.from('exercise_bonuses').insert(bonus).select().single();
  if (error) {
    console.error('Erro ao conceder bônus:', error);
    return null;
  }
  return data as unknown as ExerciseBonus;
}

// Verificar e conceder bônus após completar exercícios
export async function checkAndGrantBonus(studentId: string, exerciseId: string): Promise<ExerciseBonus | null> {
  const exercise = await getExerciseById(exerciseId);
  if (!exercise) return null;

  // Buscar melhor resultado do aluno
  const attempts = await getStudentExerciseAttempts(exerciseId, studentId);
  const bestAttempt = attempts
    .filter(a => a.status === 'graded')
    .sort((a, b) => b.score_percent - a.score_percent)[0];

  if (!bestAttempt) return null;

  // Se for exercício avulso (sem conjunto)
  if (!exercise.exercise_set_id && exercise.standalone_bonus_value > 0) {
    // Verificar se já tem bônus
    const existing = await supabase
      .from('exercise_bonuses')
      .select('id')
      .eq('student_id', studentId)
      .eq('exercise_id', exerciseId)
      .single();

    if (existing.data) return null; // Já tem bônus

    // Conceder bônus se atingiu mínimo (considerar 60% como padrão)
    if (bestAttempt.score_percent >= 60) {
      return grantBonus({
        student_id: studentId,
        disciplina_id: exercise.disciplina_id,
        exercise_id: exerciseId,
        bonus_value: exercise.standalone_bonus_value,
        bonus_type: exercise.standalone_bonus_type,
        earned_at: new Date().toISOString()
      });
    }
  }

  // Se faz parte de um conjunto
  if (exercise.exercise_set_id) {
    const set = await getExerciseSetById(exercise.exercise_set_id);
    if (!set) return null;

    // Verificar se já tem bônus do conjunto
    const existingSetBonus = await supabase
      .from('exercise_bonuses')
      .select('id')
      .eq('student_id', studentId)
      .eq('exercise_set_id', set.id)
      .single();

    if (existingSetBonus.data) return null; // Já tem bônus do conjunto

    // Buscar todos exercícios do conjunto
    const setExercises = await getExercises({ exercise_set_id: set.id, is_active: true });

    // Verificar se completou todos (se necessário)
    if (set.requires_all_exercises) {
      for (const ex of setExercises) {
        const exAttempts = await getStudentExerciseAttempts(ex.id, studentId);
        const passed = exAttempts.some(a => a.status === 'graded' && a.score_percent >= set.min_score_percent);
        if (!passed) return null; // Não completou algum exercício
      }
    }

    // Conceder bônus do conjunto
    return grantBonus({
      student_id: studentId,
      disciplina_id: set.disciplina_id,
      exercise_set_id: set.id,
      bonus_value: set.bonus_value,
      bonus_type: set.bonus_type,
      earned_at: new Date().toISOString()
    });
  }

  return null;
}

// =============================================================================
// STUDENT VIEW - Exercícios disponíveis para o aluno
// =============================================================================

export interface ExerciseWithAttempts extends Exercise {
  attemptsUsed: number;
  bestScore: number;
  disciplinaName?: string;
}

export async function getAvailableExercisesForStudent(
  studentId: string,
  disciplinaIds: string[],
  studentTurmaIds?: string[]
): Promise<ExerciseWithAttempts[]> {
  const studentTurmaSet = new Set((studentTurmaIds || []).filter(Boolean));
  const now = new Date().toISOString();

  // 1. Buscar exercícios avulsos ativos das disciplinas do aluno
  const { data: directExercises, error: directError } = await supabase
    .from('exercises')
    .select(`
      *,
      disciplinas:disciplina_id (name)
    `)
    .in('disciplina_id', disciplinaIds)
    .is('exercise_set_id', null)
    .eq('is_active', true)
    .or(`available_from.is.null,available_from.lte.${now}`)
    .or(`available_until.is.null,available_until.gte.${now}`)
    .order('order_index');

  if (directError) {
    console.error('Erro ao buscar exercícios avulsos:', directError);
  }

  // 2. Buscar exercícios de conjuntos ativos das disciplinas do aluno
  const { data: setsData, error: setsError } = await supabase
    .from('exercise_sets')
    .select('id, disciplina_id, turma_id, turma_ids')
    .in('disciplina_id', disciplinaIds)
    .eq('is_active', true)
    .or(`available_from.is.null,available_from.lte.${now}`)
    .or(`available_until.is.null,available_until.gte.${now}`);

  if (setsError) {
    console.error('Erro ao buscar conjuntos:', setsError);
  }

  const setsVisibleByTurma = (setsData || []).filter((s) =>
    exerciseSetMatchesStudentTurmas(s as { turma_id?: string; turma_ids?: string[] | null }, studentTurmaSet)
  );

  const setIdsForAllow = setsVisibleByTurma.map((s) => (s as { id: string }).id);
  const setAllowedRows = await getExerciseSetAllowedStudentsForSets(setIdsForAllow);
  const allowedBySet = new Map<string, Set<string>>();
  for (const row of setAllowedRows) {
    const cur = allowedBySet.get(row.exercise_set_id) || new Set<string>();
    cur.add(row.student_id);
    allowedBySet.set(row.exercise_set_id, cur);
  }
  const setsVisible = setsVisibleByTurma.filter((s) => {
    const allowedSet = allowedBySet.get((s as { id: string }).id);
    if (!allowedSet || allowedSet.size === 0) return true;
    return allowedSet.has(studentId);
  });

  let setExercises: unknown[] = [];
  if (setsVisible.length > 0) {
    const setIds = setsVisible.map((s) => (s as { id: string }).id);
    const { data: setExData, error: setExError } = await supabase
      .from('exercises')
      .select(`
        *,
        exercise_sets:exercise_set_id (disciplina_id)
      `)
      .in('exercise_set_id', setIds)
      .eq('is_active', true)
      .or(`available_from.is.null,available_from.lte.${now}`)
      .or(`available_until.is.null,available_until.gte.${now}`)
      .order('order_index');

    if (setExError) {
      console.error('Erro ao buscar exercícios de conjuntos:', setExError);
    } else {
      setExercises = setExData || [];
    }
  }

  // 3. Combinar e remover duplicados
  const allExercises = [...(directExercises || []), ...setExercises];
  const uniqueExercises = allExercises.filter((ex, idx, arr) => 
    arr.findIndex(e => (e as {id: string}).id === (ex as {id: string}).id) === idx
  );

  // 4. Buscar tentativas do aluno para cada exercício
  const exerciseIds = uniqueExercises.map(ex => (ex as {id: string}).id);
  
  // Buscar apenas tentativas COMPLETADAS (submitted ou graded)
  const { data: submissionsData, error: submissionsError } = await supabase
    .from('exercise_submissions')
    .select('exercise_id, attempt_number, total_points, max_points, status')
    .eq('student_id', studentId)
    .in('exercise_id', exerciseIds)
    .in('status', ['submitted', 'graded']);

  if (submissionsError) {
    console.error('Erro ao buscar submissões:', submissionsError);
  }

  // 5. Mapear tentativas COMPLETADAS e melhor pontuação por exercício
  const attemptsMap: Record<string, { count: number; bestScore: number }> = {};
  ((submissionsData || []) as Array<{ exercise_id: string; attempt_number: number; total_points: number; max_points: number; status: string }>).forEach(sub => {
    if (!attemptsMap[sub.exercise_id]) {
      attemptsMap[sub.exercise_id] = { count: 0, bestScore: 0 };
    }
    attemptsMap[sub.exercise_id].count += 1; // Contar cada submissão completada
    const score = sub.max_points > 0 ? (sub.total_points / sub.max_points) * 100 : 0;
    attemptsMap[sub.exercise_id].bestScore = Math.max(attemptsMap[sub.exercise_id].bestScore, score);
  });

  // 6. Buscar nomes das disciplinas para exercícios de conjuntos
  const { data: disciplinasData } = await supabase
    .from('disciplinas')
    .select('id, name')
    .in('id', disciplinaIds);
  const discMap: Record<string, string> = {};
  ((disciplinasData || []) as Array<{ id: string; name: string }>).forEach(d => discMap[d.id] = d.name);

  // 6b. Filtrar por liberação individual (vazio = turma toda ou sem turma)
  const exerciseIdsForAllow = uniqueExercises.map((ex) => (ex as { id: string }).id);
  const allowedRows = await getExerciseAllowedStudentsForExercises(exerciseIdsForAllow);
  const allowedByExercise = new Map<string, Set<string>>();
  for (const row of allowedRows) {
    const cur = allowedByExercise.get(row.exercise_id) || new Set<string>();
    cur.add(row.student_id);
    allowedByExercise.set(row.exercise_id, cur);
  }
  const visibleExercises = uniqueExercises.filter((ex: unknown) => {
    const exercise = ex as Exercise;
    const allowedSet = allowedByExercise.get(exercise.id);
    if (!allowedSet || allowedSet.size === 0) return true;
    return allowedSet.has(studentId);
  });

  // 7. Construir resultado final
  return visibleExercises.map((ex: unknown) => {
    const exercise = ex as Exercise & { disciplinas?: { name: string }; exercise_sets?: { disciplina_id: string } };
    const attempts = attemptsMap[exercise.id] || { count: 0, bestScore: 0 };
    
    // Disciplina pode vir do exercício direto ou do conjunto
    let disciplinaName = exercise.disciplinas?.name;
    if (!disciplinaName && exercise.exercise_sets?.disciplina_id) {
      disciplinaName = discMap[exercise.exercise_sets.disciplina_id];
    }
    if (!disciplinaName && exercise.disciplina_id) {
      disciplinaName = discMap[exercise.disciplina_id];
    }

    return {
      ...exercise,
      attemptsUsed: attempts.count,
      bestScore: attempts.bestScore,
      disciplinaName: disciplinaName || 'Geral',
      disciplinas: undefined,
      exercise_sets: undefined
    } as ExerciseWithAttempts;
  });
}

// =============================================================================
// EXERCISE STATISTICS (Estatísticas)
// =============================================================================

export interface ExerciseStats {
  exerciseId: string;
  exerciseTitle: string;
  disciplinaName?: string;
  totalStudents: number;
  studentsCompleted: number;
  studentsInProgress: number;
  averageScore: number;
  completionRate: number;
}

export interface StudentExerciseStats {
  studentId: string;
  studentName: string;
  studentEmail?: string;
  totalExercises: number;
  completedExercises: number;
  totalBonusEarned: number;
  averageScore: number;
  completionRate: number;
}

export async function getExerciseStatistics(filters?: {
  disciplina_id?: string;
  turma_id?: string;
}): Promise<ExerciseStats[]> {
  // Buscar exercícios
  let exerciseQuery = supabase.from('exercises').select(`
    id, title, disciplina_id,
    disciplinas:disciplina_id (name)
  `).eq('is_active', true);

  if (filters?.disciplina_id) {
    exerciseQuery = exerciseQuery.eq('disciplina_id', filters.disciplina_id);
  }
  if (filters?.turma_id) {
    exerciseQuery = exerciseQuery.eq('turma_id', filters.turma_id);
  }

  const { data: exercisesData, error: exercisesError } = await exerciseQuery;
  if (exercisesError || !exercisesData?.length) {
    console.error('Erro ao buscar exercícios para estatísticas:', exercisesError);
    return [];
  }

  // Buscar todas as submissões
  const exerciseIds = exercisesData.map((e: any) => e.id);
  const { data: submissionsData, error: submissionsError } = await supabase
    .from('exercise_submissions')
    .select('exercise_id, student_id, status, score_percent')
    .in('exercise_id', exerciseIds);

  if (submissionsError) {
    console.error('Erro ao buscar submissões para estatísticas:', submissionsError);
    return [];
  }

  // Calcular estatísticas por exercício
  const stats: ExerciseStats[] = exercisesData.map((ex: any) => {
    const subs = (submissionsData || []).filter((s: any) => s.exercise_id === ex.id);
    const uniqueStudents = new Set(subs.map((s: any) => s.student_id));
    const completedSubs = subs.filter((s: any) => s.status === 'submitted' || s.status === 'graded');
    const uniqueCompleted = new Set(completedSubs.map((s: any) => s.student_id));
    const inProgressSubs = subs.filter((s: any) => s.status === 'in_progress');
    const uniqueInProgress = new Set(inProgressSubs.map((s: any) => s.student_id));
    
    const scores = completedSubs.map((s: any) => s.score_percent || 0);
    const avgScore = scores.length > 0 ? scores.reduce((a: number, b: number) => a + b, 0) / scores.length : 0;

    return {
      exerciseId: ex.id,
      exerciseTitle: ex.title,
      disciplinaName: (ex.disciplinas as any)?.name,
      totalStudents: uniqueStudents.size,
      studentsCompleted: uniqueCompleted.size,
      studentsInProgress: uniqueInProgress.size,
      averageScore: avgScore,
      completionRate: uniqueStudents.size > 0 ? (uniqueCompleted.size / uniqueStudents.size) * 100 : 0
    };
  });

  return stats;
}

export async function getStudentExerciseStatistics(filters?: {
  disciplina_id?: string;
  turma_id?: string;
}): Promise<StudentExerciseStats[]> {
  // Buscar submissões com dados do aluno
  let query = supabase.from('exercise_submissions').select(`
    student_id, exercise_id, status, score_percent,
    users:student_id (name, email),
    exercises:exercise_id (disciplina_id, turma_id)
  `);

  const { data: submissionsData, error: submissionsError } = await query;
  if (submissionsError) {
    console.error('Erro ao buscar submissões:', submissionsError);
    return [];
  }

  // Filtrar por disciplina/turma
  let filteredData = submissionsData || [];
  if (filters?.disciplina_id) {
    filteredData = filteredData.filter((s: any) => s.exercises?.disciplina_id === filters.disciplina_id);
  }
  if (filters?.turma_id) {
    filteredData = filteredData.filter((s: any) => s.exercises?.turma_id === filters.turma_id);
  }

  // Buscar bônus
  const { data: bonusesData } = await supabase.from('exercise_bonuses').select('student_id, bonus_value, disciplina_id');

  // Agrupar por aluno
  const studentMap = new Map<string, {
    name: string;
    email?: string;
    exercises: Set<string>;
    completed: Set<string>;
    scores: number[];
    bonus: number;
  }>();

  for (const sub of filteredData as any[]) {
    const studentId = sub.student_id;
    if (!studentMap.has(studentId)) {
      studentMap.set(studentId, {
        name: sub.users?.name || 'Aluno',
        email: sub.users?.email,
        exercises: new Set(),
        completed: new Set(),
        scores: [],
        bonus: 0
      });
    }
    const student = studentMap.get(studentId)!;
    student.exercises.add(sub.exercise_id);
    if (sub.status === 'submitted' || sub.status === 'graded') {
      student.completed.add(sub.exercise_id);
      student.scores.push(sub.score_percent || 0);
    }
  }

  // Adicionar bônus
  for (const bonus of (bonusesData || []) as any[]) {
    if (filters?.disciplina_id && bonus.disciplina_id !== filters.disciplina_id) continue;
    const student = studentMap.get(bonus.student_id);
    if (student) {
      student.bonus += bonus.bonus_value || 0;
    }
  }

  // Converter para array
  const stats: StudentExerciseStats[] = [];
  for (const [studentId, data] of studentMap) {
    stats.push({
      studentId,
      studentName: data.name,
      studentEmail: data.email,
      totalExercises: data.exercises.size,
      completedExercises: data.completed.size,
      totalBonusEarned: data.bonus,
      averageScore: data.scores.length > 0 ? data.scores.reduce((a, b) => a + b, 0) / data.scores.length : 0,
      completionRate: data.exercises.size > 0 ? (data.completed.size / data.exercises.size) * 100 : 0
    });
  }

  return stats.sort((a, b) => b.completionRate - a.completionRate);
}
