/**
 * Ações registradas no Radar de Riscos de Cancelamento.
 * Vincula uma ação (texto) ao aluno e ao usuário que realizou.
 */
import { supabase } from './supabase';

export interface RiskActionRow {
  id: string;
  student_id: string;
  performed_by_user_id: string | null;
  performed_by_name: string;
  action_text: string;
  result_status: string | null;
  result_notes: string | null;
  created_at: string;
}

export type ResultStatusValue =
  | 'em_andamento'
  | 'concluido'
  | 'sem_retorno'
  | 'nao_resolvido'
  | 'cancelamento_evitado'
  | 'outro';

/** Registra uma ação para um aluno (realizada pelo usuário logado), com resultado opcional. */
export async function saveRiskAction(
  studentId: string,
  performedByUserId: string | null,
  performedByName: string,
  actionText: string,
  resultStatus?: ResultStatusValue | null,
  resultNotes?: string | null
): Promise<RiskActionRow | null> {
  const text = actionText.trim();
  if (!text) return null;
  const { data, error } = await supabase
    .from('student_risk_actions')
    .insert({
      student_id: studentId,
      performed_by_user_id: performedByUserId,
      performed_by_name: performedByName,
      action_text: text,
      result_status: resultStatus || null,
      result_notes: resultNotes?.trim() || null,
    })
    .select()
    .single();
  if (error) {
    console.error('Erro ao salvar ação de risco:', error);
    return null;
  }
  return data as RiskActionRow;
}

/** Retorna a última ação registrada por aluno (mapa student_id -> ação com resultado). */
export async function getLatestRiskActionsByStudentIds(
  studentIds: string[]
): Promise<
  Map<
    string,
    {
      actionText: string;
      performedByName: string;
      createdAt: string;
      resultStatus: string | null;
      resultNotes: string | null;
    }
  >
> {
  if (studentIds.length === 0) return new Map();
  const { data, error } = await supabase
    .from('student_risk_actions')
    .select('student_id, action_text, performed_by_name, created_at, result_status, result_notes')
    .in('student_id', studentIds)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Erro ao carregar ações de risco:', error);
    return new Map();
  }
  const map = new Map<
    string,
    {
      actionText: string;
      performedByName: string;
      createdAt: string;
      resultStatus: string | null;
      resultNotes: string | null;
    }
  >();
  for (const row of data || []) {
    const r = row as {
      student_id: string;
      action_text: string;
      performed_by_name: string;
      created_at: string;
      result_status?: string | null;
      result_notes?: string | null;
    };
    if (!map.has(r.student_id)) {
      map.set(r.student_id, {
        actionText: r.action_text,
        performedByName: r.performed_by_name,
        createdAt: r.created_at,
        resultStatus: r.result_status ?? null,
        resultNotes: r.result_notes ?? null,
      });
    }
  }
  return map;
}

/** Retorna todas as ações de um aluno (timeline), da mais recente para a mais antiga. */
export async function getRiskActionsByStudentId(studentId: string): Promise<RiskActionRow[]> {
  const { data, error } = await supabase
    .from('student_risk_actions')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Erro ao carregar ações do aluno:', error);
    return [];
  }
  return (data || []) as RiskActionRow[];
}
