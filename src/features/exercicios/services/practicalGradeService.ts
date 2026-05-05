// =============================================================================
// PRACTICAL GRADE SERVICE - Notas Práticas
// =============================================================================

import { supabase } from '../../../lib/supabase';
import { getProvaGradeForStudentDisciplina } from '../../../lib/supabaseService';
import type { GradeItem } from '../../../lib/supabaseService';

// =============================================================================
// TYPES
// =============================================================================

export interface PracticalGrade {
  id: string;
  student_id: string;
  disciplina_id: string;
  turma_id?: string;
  grade: number;
  observations?: string;
  graded_by?: string;
  graded_at?: string;
  created_at?: string;
  updated_at?: string;
  // Populated fields
  student_name?: string;
  student_email?: string;
  disciplina_name?: string;
  turma_name?: string;
  graded_by_name?: string;
}

export interface StudentGradeSummary {
  student_id: string;
  student_name: string;
  disciplina_id: string;
  disciplina_name: string;
  nota_prova: number;
  nota_pratica: number;
  total_bonus: number;
  media_final: number;
  grade_composition: string;
  bonus_details: { value: number; type: string; set_id?: string; exercise_id?: string }[];
}

// =============================================================================
// CRUD NOTAS PRÁTICAS
// =============================================================================

export async function getPracticalGrades(filters?: {
  student_id?: string;
  disciplina_id?: string;
  turma_id?: string;
}): Promise<PracticalGrade[]> {
  // Tentar usar a view primeiro
  let query = supabase.from('v_practical_grades').select('*');

  if (filters?.student_id) query = query.eq('student_id', filters.student_id);
  if (filters?.disciplina_id) query = query.eq('disciplina_id', filters.disciplina_id);
  if (filters?.turma_id) query = query.eq('turma_id', filters.turma_id);

  const { data, error } = await query;

  if (error) {
    console.error('Erro ao buscar notas práticas (view):', error);
    // Fallback sem view
    let fallbackQuery = supabase.from('practical_grades').select(`
      *,
      users:student_id (name, email),
      disciplinas:disciplina_id (name),
      turmas:turma_id (name),
      graders:graded_by (name)
    `);

    if (filters?.student_id) fallbackQuery = fallbackQuery.eq('student_id', filters.student_id);
    if (filters?.disciplina_id) fallbackQuery = fallbackQuery.eq('disciplina_id', filters.disciplina_id);
    if (filters?.turma_id) fallbackQuery = fallbackQuery.eq('turma_id', filters.turma_id);

    const { data: fallbackData, error: fallbackError } = await fallbackQuery;
    if (fallbackError) {
      console.error('Erro ao buscar notas práticas:', fallbackError);
      return [];
    }

    return (fallbackData || []).map((row: any) => ({
      ...row,
      student_name: row.users?.name,
      student_email: row.users?.email,
      disciplina_name: row.disciplinas?.name,
      turma_name: row.turmas?.name,
      graded_by_name: row.graders?.name,
      users: undefined,
      disciplinas: undefined,
      turmas: undefined,
      graders: undefined
    })) as PracticalGrade[];
  }

  return (data || []) as unknown as PracticalGrade[];
}

export async function getPracticalGrade(studentId: string, disciplinaId: string): Promise<PracticalGrade | null> {
  const { data, error } = await supabase
    .from('practical_grades')
    .select(`
      *,
      users:student_id (name, email),
      disciplinas:disciplina_id (name),
      turmas:turma_id (name)
    `)
    .eq('student_id', studentId)
    .eq('disciplina_id', disciplinaId)
    .order('updated_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('Erro ao buscar nota prática:', error);
    return null;
  }

  if (!data) return null;
  const row = data as any;
  return {
    ...row,
    student_name: row?.users?.name,
    student_email: row?.users?.email,
    disciplina_name: row?.disciplinas?.name,
    turma_name: row?.turmas?.name,
    users: undefined,
    disciplinas: undefined,
    turmas: undefined
  } as PracticalGrade;
}

export async function upsertPracticalGrade(grade: {
  student_id: string;
  disciplina_id: string;
  turma_id?: string;
  grade: number;
  observations?: string;
  graded_by?: string;
}): Promise<PracticalGrade | null> {
  // Limpeza preventiva: se já existirem duplicatas para aluno+disciplina,
  // preserva a mais recente e remove as demais antes do upsert.
  const { data: existingRows, error: existingRowsError } = await supabase
    .from('practical_grades')
    .select('id, updated_at, created_at')
    .eq('student_id', grade.student_id)
    .eq('disciplina_id', grade.disciplina_id)
    .order('updated_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (existingRowsError) {
    console.error('Erro ao listar notas práticas existentes:', existingRowsError);
  } else if ((existingRows || []).length > 1) {
    const duplicates = (existingRows || []).slice(1).map((r: { id: string }) => r.id);
    if (duplicates.length > 0) {
      const { error: dedupError } = await supabase.from('practical_grades').delete().in('id', duplicates);
      if (dedupError) console.error('Erro ao remover duplicatas de nota prática:', dedupError);
    }
  }

  // Verificar se já existe
  const existing = await getPracticalGrade(grade.student_id, grade.disciplina_id);

  if (existing) {
    // Atualizar
    const { data, error } = await supabase
      .from('practical_grades')
      .update({
        grade: grade.grade,
        turma_id: grade.turma_id,
        observations: grade.observations,
        graded_by: grade.graded_by,
        graded_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar nota prática:', error);
      return null;
    }
    return data as unknown as PracticalGrade;
  } else {
    // Inserir
    const { data, error } = await supabase
      .from('practical_grades')
      .insert({
        ...grade,
        graded_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Erro ao inserir nota prática:', error);
      return null;
    }
    return data as unknown as PracticalGrade;
  }
}

export async function deletePracticalGrade(id: string): Promise<boolean> {
  const { error } = await supabase.from('practical_grades').delete().eq('id', id);
  if (error) {
    console.error('Erro ao deletar nota prática:', error);
    return false;
  }
  return true;
}

// =============================================================================
// LANÇAMENTO EM LOTE (por turma)
// =============================================================================

export async function batchUpsertPracticalGrades(grades: {
  student_id: string;
  disciplina_id: string;
  turma_id?: string;
  grade: number;
  observations?: string;
  graded_by?: string;
}[]): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  for (const grade of grades) {
    const result = await upsertPracticalGrade(grade);
    if (result) {
      success++;
    } else {
      failed++;
    }
  }

  return { success, failed };
}

// =============================================================================
// CÁLCULO DE MÉDIA
// =============================================================================

/** Linhas de `grades` consideradas “nota de prova manual” (sem vínculo com prova do portal). */
export function filterManualProvaGradesForDisciplina(
  allGrades: GradeItem[] | null | undefined,
  disciplinaId: string
): GradeItem[] {
  return (allGrades || []).filter((g) => g.disciplina_id === disciplinaId && !g.exam_id);
}

/**
 * Escolhe a nota manual de prova mais recente a partir de um lote já carregado (ex.: `getGrades()`),
 * casando `student.id` / `student.user_id` e, opcionalmente, filtrando por curso da turma/aluno.
 * Mesma regra usada nas telas de Notas Práticas (gestão e professor).
 */
export function pickManualProvaScoreFromLoadedGrades(
  manualGradesForDiscipline: GradeItem[],
  student: { id?: string; user_id?: string; course_id?: string | null },
  context: { turmaCourseId?: string | null }
): number | null {
  const ids = new Set<string>();
  if (student.id) ids.add(student.id);
  if (student.user_id) ids.add(student.user_id);

  const expectedCourseId = context.turmaCourseId || student.course_id || null;

  const candidate = manualGradesForDiscipline
    .filter((g: GradeItem) => !!g.student_id && ids.has(g.student_id))
    .filter((g: GradeItem) => {
      if (!expectedCourseId) return true;
      return !g.course_id || g.course_id === expectedCourseId;
    })
    .sort((a: GradeItem, b: GradeItem) => {
      const ad = new Date(a.updated_at || a.created_at || 0).getTime();
      const bd = new Date(b.updated_at || b.created_at || 0).getTime();
      return bd - ad;
    })[0];

  if (!candidate || candidate.score == null) return null;
  const score = Number(candidate.score);
  return Number.isFinite(score) ? score : null;
}

/** Aplica nota manual de prova (quando existir) sobre o resumo calculado e recalcula média final. */
export function mergeStudentGradeSummaryWithManualProva(
  calculated: StudentGradeSummary,
  manualProva: number | null
): StudentGradeSummary {
  const notaProva = manualProva ?? calculated.nota_prova ?? 0;
  const notaPratica = calculated.nota_pratica ?? 0;
  const bonus = calculated.total_bonus ?? 0;
  const composition = calculated.grade_composition || 'prova_only';
  let mediaBase = notaProva;
  if (composition === 'pratica_only') mediaBase = notaPratica;
  if (composition === 'mixed') mediaBase = (notaProva + notaPratica) / 2;
  const mediaFinal = Math.min(mediaBase + bonus, 10);

  return {
    ...calculated,
    nota_prova: notaProva,
    media_final: mediaFinal,
  };
}

export async function calculateStudentGrade(studentId: string, disciplinaId: string): Promise<StudentGradeSummary | null> {
  // Tentar usar a função do banco
  const { data, error } = await supabase.rpc('calculate_student_grade', {
    p_student_id: studentId,
    p_disciplina_id: disciplinaId
  });

  if (error) {
    console.error('Erro ao calcular média (RPC):', error);
    // Fallback: calcular no frontend
    return calculateStudentGradeFallback(studentId, disciplinaId);
  }

  const resultArray = data as unknown as any[];
  if (!resultArray || resultArray.length === 0) return null;

  const result = resultArray[0];
  // Não confiar no nota_prova da RPC (pode vir 0 em cenários legados);
  // sempre resolver pela mesma fonte usada no fallback.
  const notaProvaRaw = await getProvaGradeForStudentDisciplina(studentId, disciplinaId);
  const notaProvaEfetiva = notaProvaRaw ?? 0;
  const { data: practicalRow } = await supabase
    .from('practical_grades')
    .select('id, grade')
    .eq('student_id', studentId)
    .eq('disciplina_id', disciplinaId)
    .maybeSingle();
  const notaPraticaEfetiva = Number((practicalRow as { grade?: number } | null)?.grade ?? 0);
  const bonusEfetivo = result.total_bonus || 0;
  const composition = result.grade_composition || 'prova_only';

  // Sem prova, sem prática e sem bônus: disciplina ainda não iniciada/sem lançamentos.
  const hasEvidence = notaProvaRaw != null || practicalRow != null || bonusEfetivo > 0;
  if (!hasEvidence) return null;

  let mediaBase = notaProvaEfetiva;
  if (composition === 'pratica_only') mediaBase = notaPraticaEfetiva;
  if (composition === 'mixed') mediaBase = (notaProvaEfetiva + notaPraticaEfetiva) / 2;
  const mediaFinalEfetiva = Math.min(mediaBase + bonusEfetivo, 10);
  
  // Buscar nomes
  const [{ data: student }, { data: disciplina }] = await Promise.all([
    supabase.from('users').select('name').eq('id', studentId).single(),
    supabase.from('disciplinas').select('name').eq('id', disciplinaId).single()
  ]);

  return {
    student_id: studentId,
    student_name: (student as any)?.name || '',
    disciplina_id: disciplinaId,
    disciplina_name: (disciplina as any)?.name || '',
    nota_prova: notaProvaEfetiva,
    nota_pratica: notaPraticaEfetiva,
    total_bonus: bonusEfetivo,
    media_final: mediaFinalEfetiva,
    grade_composition: composition,
    bonus_details: result.bonus_details || []
  };
}

// Fallback se a função RPC não existir
async function calculateStudentGradeFallback(studentId: string, disciplinaId: string): Promise<StudentGradeSummary | null> {
  // Buscar disciplina
  const { data: disciplina } = await supabase
    .from('disciplinas')
    .select('*')
    .eq('id', disciplinaId)
    .single();

  if (!disciplina) return null;

  // Nota da prova: provas respondidas no portal do aluno (turma_exams + student_exam_attempts)
  const notaProvaRaw = await getProvaGradeForStudentDisciplina(studentId, disciplinaId);
  const notaProva = notaProvaRaw ?? 0;

  // Buscar nota prática
  const { data: practicalGrade } = await supabase
    .from('practical_grades')
    .select('grade')
    .eq('student_id', studentId)
    .eq('disciplina_id', disciplinaId)
    .single();

  const notaPratica = (practicalGrade as any)?.grade || 0;

  // Buscar bônus
  const { data: bonuses } = await supabase
    .from('exercise_bonuses')
    .select('*')
    .eq('student_id', studentId)
    .eq('disciplina_id', disciplinaId);

  const totalBonus = (bonuses || []).reduce((sum: number, b: any) => sum + (b.bonus_value || 0), 0);
  const bonusDetails = (bonuses || []).map((b: any) => ({
    value: b.bonus_value,
    type: b.bonus_type,
    set_id: b.exercise_set_id,
    exercise_id: b.exercise_id
  }));

  // Sem evidência real de avaliação, não retornar resumo com zero (evita "reprovado" indevido).
  const hasEvidence = notaProvaRaw != null || practicalGrade != null || totalBonus > 0;
  if (!hasEvidence) return null;

  // Calcular média base
  const disc = disciplina as any;
  let mediaBase = 0;

  switch (disc.grade_composition) {
    case 'prova_only':
      mediaBase = notaProva;
      break;
    case 'pratica_only':
      mediaBase = notaPratica;
      break;
    case 'mixed':
      // Média simples: (prova + prática) / 2. Os pesos da disciplina (prova_weight/pratica_weight) são apenas informativos.
      mediaBase = (notaProva + notaPratica) / 2;
      break;
    default:
      mediaBase = notaProva;
  }

  // Buscar nome do aluno
  const { data: student } = await supabase.from('users').select('name').eq('id', studentId).single();

  return {
    student_id: studentId,
    student_name: (student as any)?.name || '',
    disciplina_id: disciplinaId,
    disciplina_name: disc.name || '',
    nota_prova: notaProva,
    nota_pratica: notaPratica,
    total_bonus: totalBonus,
    media_final: Math.min(mediaBase + totalBonus, 10),
    grade_composition: disc.grade_composition || 'prova_only',
    bonus_details: bonusDetails
  };
}

// =============================================================================
// RELATÓRIOS
// =============================================================================

export async function getClassGrades(turmaId: string, disciplinaId: string): Promise<StudentGradeSummary[]> {
  // Buscar alunos da turma
  const { data: enrollments } = await supabase
    .from('student_enrollments')
    .select('student_id')
    .eq('turma_id', turmaId)
    .eq('status', 'ativo');

  if (!enrollments || enrollments.length === 0) return [];

  const results: StudentGradeSummary[] = [];

  for (const enrollment of enrollments) {
    const grade = await calculateStudentGrade((enrollment as any).student_id, disciplinaId);
    if (grade) results.push(grade);
  }

  return results.sort((a, b) => a.student_name.localeCompare(b.student_name));
}

export async function getStudentAllGrades(studentId: string): Promise<StudentGradeSummary[]> {
  // Buscar disciplinas do aluno (via matrículas)
  const { data: enrollments } = await supabase
    .from('student_enrollments')
    .select('course_id')
    .eq('student_id', studentId)
    .eq('status', 'ativo');

  if (!enrollments || enrollments.length === 0) return [];

  const courseIds = [...new Set(enrollments.map((e: any) => e.course_id))];

  // Buscar disciplinas dos cursos
  const { data: disciplinas } = await supabase
    .from('disciplinas')
    .select('id')
    .in('course_id', courseIds);

  if (!disciplinas || disciplinas.length === 0) return [];

  const results: StudentGradeSummary[] = [];

  for (const disc of disciplinas) {
    const grade = await calculateStudentGrade(studentId, (disc as any).id);
    if (grade) results.push(grade);
  }

  return results.sort((a, b) => a.disciplina_name.localeCompare(b.disciplina_name));
}
