import type { SupabaseClient } from '@supabase/supabase-js';

export const FINANCE_CASH_CATEGORY = 'Mensalidades';

export type FinanceBaixaOrigem = 'manual' | 'pix' | 'boleto' | 'importacao';
export type FinancePaymentMethod = 'dinheiro' | 'pix' | 'cartao_credito' | 'cartao_debito';

const VALID_METHODS = new Set<string>(['dinheiro', 'pix', 'cartao_credito', 'cartao_debito', 'transferencia']);

export function normalizeFinancePaymentMethod(raw: string | null | undefined): FinancePaymentMethod | string {
  const v = String(raw || 'dinheiro')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');
  if (v === 'cartao' || v === 'credito' || v === 'cartao_credito') return 'cartao_credito';
  if (v === 'debito' || v === 'cartao_debito') return 'cartao_debito';
  if (VALID_METHODS.has(v)) return v;
  return 'dinheiro';
}

function parcelaLabel(numero: number): string {
  return numero === 0 ? 'Taxa de matrícula' : `Parcela ${numero}`;
}

async function getOpenSessionId(supabase: SupabaseClient): Promise<string | null> {
  const { data } = await supabase
    .from('secretaria_cash_sessions')
    .select('id')
    .is('closed_at', null)
    .order('opened_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as { id?: string } | null)?.id ?? null;
}

async function getUserName(supabase: SupabaseClient, userId: string | null | undefined): Promise<string> {
  const uid = String(userId || '').trim();
  if (!uid) return 'Sistema';
  const { data } = await supabase.from('users').select('name').eq('id', uid).maybeSingle();
  return String((data as { name?: string } | null)?.name || 'Sistema');
}

async function getStudentName(supabase: SupabaseClient, studentId: string): Promise<string> {
  const { data } = await supabase.from('students').select('name').eq('id', studentId).maybeSingle();
  return String((data as { name?: string } | null)?.name || 'Aluno');
}

function paymentDateToTimestamp(dataPagamento: string): number {
  const iso = String(dataPagamento || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return Date.now();
  const ts = new Date(iso + 'T12:00:00').getTime();
  return Number.isFinite(ts) ? ts : Date.now();
}

function origemLabel(origem: FinanceBaixaOrigem): string {
  if (origem === 'manual') return 'Baixa manual';
  if (origem === 'pix') return 'Pagamento PIX';
  if (origem === 'boleto') return 'Pagamento boleto';
  return 'Pagamento parcela';
}

/** Cria entrada no caixa da Secretaria para pagamento de parcela de aluno. */
export async function syncFinancePaymentToCashbox(
  supabase: SupabaseClient,
  opts: {
    paymentId: string;
    studentId: string;
    studentName?: string;
    parcelaNumero: number;
    valorPago: number;
    paymentMethod: string;
    baixaOrigem: FinanceBaixaOrigem;
    dataPagamento: string;
    requesterUserId?: string | null;
    enrollmentId?: string | null;
  }
): Promise<{ ok: boolean; error?: string }> {
  const studentName = opts.studentName?.trim() || (await getStudentName(supabase, opts.studentId));
  const sessionId = await getOpenSessionId(supabase);
  const userName = await getUserName(supabase, opts.requesterUserId);
  const method = normalizeFinancePaymentMethod(opts.paymentMethod);

  const description = `${origemLabel(opts.baixaOrigem)} — ${parcelaLabel(opts.parcelaNumero)} — ${studentName}`;
  const observations = [
    `finance_payment_id:${opts.paymentId}`,
    opts.enrollmentId ? `enrollment_id:${opts.enrollmentId}` : null,
    `origem:${opts.baixaOrigem}`,
  ]
    .filter(Boolean)
    .join(';');

  const row: Record<string, unknown> = {
    date: paymentDateToTimestamp(opts.dataPagamento),
    description,
    type: 'entrada',
    category: FINANCE_CASH_CATEGORY,
    amount: opts.valorPago,
    payment_method: method,
    user_id: opts.requesterUserId || 'system',
    user_name: userName,
    client_name: studentName,
    observations,
    created_at: Date.now(),
  };
  if (sessionId) row.session_id = sessionId;

  const { error } = await supabase.from('secretaria_cash_movements').insert(row);
  if (error) {
    console.error('[financeCashbox] entrada:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Cria saída no caixa ao estornar pagamento de parcela. */
export async function syncFinanceEstornoToCashbox(
  supabase: SupabaseClient,
  opts: {
    paymentId?: string | null;
    studentId: string;
    studentName?: string;
    parcelaNumero: number;
    valorPago?: number;
    paymentMethod?: string | null;
    dataPagamentoOriginal?: string | null;
    requesterUserId?: string | null;
    enrollmentId?: string | null;
  }
): Promise<{ ok: boolean; error?: string }> {
  let valor = opts.valorPago ?? 0;
  let method = opts.paymentMethod;
  let studentName = opts.studentName?.trim() || '';

  if (opts.paymentId) {
    const { data: payment } = await supabase
      .from('student_finance_payments')
      .select('valor_pago, payment_method, data_pagamento, student_id')
      .eq('id', opts.paymentId)
      .maybeSingle();
    if (payment) {
      valor = Number((payment as { valor_pago?: number }).valor_pago) || valor;
      method = (payment as { payment_method?: string }).payment_method || method;
      if (!opts.dataPagamentoOriginal) {
        opts.dataPagamentoOriginal = (payment as { data_pagamento?: string }).data_pagamento;
      }
    }
  }

  if (!studentName) {
    studentName = await getStudentName(supabase, opts.studentId);
  }

  const sessionId = await getOpenSessionId(supabase);
  const userName = await getUserName(supabase, opts.requesterUserId);
  const normalizedMethod = normalizeFinancePaymentMethod(method || 'dinheiro');
  const description = `Estorno — ${parcelaLabel(opts.parcelaNumero)} — ${studentName}`;
  const observations = [
    `estorno_finance_payment_id:${opts.paymentId || ''}`,
    opts.enrollmentId ? `enrollment_id:${opts.enrollmentId}` : null,
    opts.dataPagamentoOriginal ? `pagamento_original:${String(opts.dataPagamentoOriginal).slice(0, 10)}` : null,
  ]
    .filter(Boolean)
    .join(';');

  const row: Record<string, unknown> = {
    date: Date.now(),
    description,
    type: 'saida',
    category: FINANCE_CASH_CATEGORY,
    amount: valor > 0 ? valor : 0,
    payment_method: normalizedMethod,
    user_id: opts.requesterUserId || 'system',
    user_name: userName,
    client_name: studentName,
    observations,
    created_at: Date.now(),
  };
  if (sessionId) row.session_id = sessionId;

  const { error } = await supabase.from('secretaria_cash_movements').insert(row);
  if (error) {
    console.error('[financeCashbox] estorno:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
