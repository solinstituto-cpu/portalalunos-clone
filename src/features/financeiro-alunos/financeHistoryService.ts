/**
 * Histórico financeiro por aluno (extornos, exclusões, baixas).
 */
import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../../lib/storage';

export type FinanceHistoryEventType =
  | 'extorno'
  | 'exclusao_parcela'
  | 'baixa_manual';

export interface FinanceHistoryRow {
  id: string;
  student_id: string;
  enrollment_id?: string | null;
  event_type: FinanceHistoryEventType | string;
  parcela_numero?: number | null;
  valor?: number | null;
  detalhes?: string | null;
  actor_user_id?: string | null;
  actor_name?: string | null;
  created_at?: string;
}

export interface LogFinanceHistoryParams {
  studentId: string;
  enrollmentId?: string | null;
  eventType: FinanceHistoryEventType;
  parcelaNumero?: number;
  valor?: number;
  detalhes: string;
}

export async function logFinanceHistory(params: LogFinanceHistoryParams): Promise<void> {
  const user = getCurrentUser();
  const actorName =
    (user?.name || (user as { username?: string })?.username || 'Sistema').trim() || 'Sistema';
  const { error } = await supabase.from('student_finance_history').insert({
    student_id: params.studentId,
    enrollment_id: params.enrollmentId ?? null,
    event_type: params.eventType,
    parcela_numero: params.parcelaNumero ?? null,
    valor: params.valor ?? null,
    detalhes: params.detalhes,
    actor_user_id: user?.id ?? null,
    actor_name: actorName,
  });
  if (error) {
    console.warn('student_finance_history:', error.message);
  }
}

export async function getFinanceHistoryEvents(options?: {
  studentId?: string;
  dateStart?: string;
  dateEnd?: string;
  limit?: number;
}): Promise<FinanceHistoryRow[]> {
  let query = supabase
    .from('student_finance_history')
    .select('*')
    .order('created_at', { ascending: false });

  if (options?.studentId) {
    query = query.eq('student_id', options.studentId);
  }
  if (options?.dateStart) {
    query = query.gte('created_at', `${options.dateStart}T00:00:00`);
  }
  if (options?.dateEnd) {
    query = query.lte('created_at', `${options.dateEnd}T23:59:59`);
  }
  const limit = options?.limit ?? 500;
  query = query.limit(limit);

  const { data, error } = await query;
  if (error) {
    console.warn('Erro ao carregar histórico financeiro:', error.message);
    return [];
  }
  return (data || []) as FinanceHistoryRow[];
}

/** Extornos e exclusões de parcelas do aluno (cadastro / auditoria). */
export async function getStudentFinanceAuditHistory(
  studentId: string,
  options?: { enrollmentId?: string; limit?: number }
): Promise<FinanceHistoryRow[]> {
  const rows = await getFinanceHistoryEvents({
    studentId,
    limit: options?.limit ?? 200,
  });
  const audit = rows.filter(
    (r) => r.event_type === 'extorno' || r.event_type === 'exclusao_parcela'
  );
  if (options?.enrollmentId) {
    return audit.filter(
      (r) => !r.enrollment_id || r.enrollment_id === options.enrollmentId
    );
  }
  return audit;
}

export const FINANCE_HISTORY_EVENT_LABELS: Record<string, string> = {
  extorno: 'Extorno',
  exclusao_parcela: 'Exclusão de parcela',
  baixa_manual: 'Baixa manual',
};
