import type { SupabaseClient } from '@supabase/supabase-js';
import { markMercadoPagoBankChargePaid, markSantanderBankChargePaid } from './bankChargesDb.js';
import { syncFinancePaymentToCashbox, type FinanceBaixaOrigem } from './financeCashbox.js';

export type ChargeSettlementRow = {
  id: string;
  student_id: string;
  enrollment_id?: string | null;
  parcela_numero: number;
  valor: number;
  data_vencimento?: string | null;
  status?: string | null;
  txid?: string | null;
};

function normalizeBankRef(value: string): string[] {
  const raw = String(value || '').trim();
  if (!raw) return [];
  const digits = raw.replace(/\D/g, '');
  const set = new Set<string>([raw, digits]);
  if (digits) {
    set.add(digits.padStart(13, '0'));
    set.add(digits.replace(/^0+/, '') || '0');
  }
  return Array.from(set).filter(Boolean);
}

export function parseSantanderPaymentDate(value: unknown): string {
  const raw = String(value || '').trim();
  if (!raw) return new Date().toISOString().slice(0, 10);
  const iso = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  return new Date().toISOString().slice(0, 10);
}

/** Registra baixa da parcela em student_finance_payments (idempotente). */
export async function applyFinancePaymentBaixa(
  supabase: SupabaseClient,
  charge: Pick<ChargeSettlementRow, 'student_id' | 'enrollment_id' | 'parcela_numero' | 'valor' | 'data_vencimento'>,
  paidAtIso: string,
  valorPago?: number,
  opts?: { baixaOrigem?: FinanceBaixaOrigem; paymentMethod?: string }
): Promise<{ applied: boolean; alreadyPaid: boolean }> {
  let payQuery = supabase
    .from('student_finance_payments')
    .select('id')
    .eq('student_id', charge.student_id)
    .eq('parcela_numero', charge.parcela_numero);
  if (charge.enrollment_id) {
    payQuery = payQuery.eq('enrollment_id', charge.enrollment_id);
  } else {
    payQuery = payQuery.is('enrollment_id', null);
  }
  const { data: existing } = await payQuery.maybeSingle();
  if (existing) return { applied: false, alreadyPaid: true };

  const paidValue = valorPago != null && valorPago > 0 ? valorPago : Number(charge.valor);
  const baixaOrigem = opts?.baixaOrigem ?? 'pix';
  const paymentMethod = opts?.paymentMethod ?? (baixaOrigem === 'boleto' ? 'transferencia' : baixaOrigem);
  const { data: inserted, error } = await supabase
    .from('student_finance_payments')
    .insert({
      student_id: charge.student_id,
      enrollment_id: charge.enrollment_id ?? null,
      parcela_numero: charge.parcela_numero,
      valor_parcela: Number(charge.valor),
      valor_pago: paidValue,
      data_vencimento: String(charge.data_vencimento || '').slice(0, 10) || paidAtIso.slice(0, 10),
      data_pagamento: paidAtIso.slice(0, 10),
      payment_method: paymentMethod,
      baixa_origem: baixaOrigem,
    })
    .select('id, student_id, enrollment_id, parcela_numero, valor_pago, payment_method, data_pagamento')
    .single();
  if (error) {
    console.error('[financeSettlement] insert payment:', error.message);
    return { applied: false, alreadyPaid: false };
  }

  if (inserted?.id) {
    await syncFinancePaymentToCashbox(supabase, {
      paymentId: inserted.id,
      studentId: inserted.student_id,
      parcelaNumero: inserted.parcela_numero,
      valorPago: Number(inserted.valor_pago),
      paymentMethod: String(inserted.payment_method || paymentMethod),
      baixaOrigem,
      dataPagamento: String(inserted.data_pagamento || paidAtIso).slice(0, 10),
      enrollmentId: inserted.enrollment_id ?? charge.enrollment_id ?? null,
    });
  }

  return { applied: true, alreadyPaid: false };
}

export async function settleBoletoChargeRecord(
  supabase: SupabaseClient,
  charge: ChargeSettlementRow,
  paidAtIso: string,
  valorPago?: number,
  provider: 'santander' | 'mercado_pago' = 'santander'
): Promise<{ ok: boolean; alreadyPaid: boolean }> {
  if (charge.status === 'paid') return { ok: true, alreadyPaid: true };

  const now = paidAtIso || new Date().toISOString();
  await supabase.from('boleto_charges').update({ status: 'paid', paid_at: now }).eq('id', charge.id);

  if (charge.txid) {
    if (provider === 'santander') await markSantanderBankChargePaid(supabase, charge.txid, now);
    else await markMercadoPagoBankChargePaid(supabase, charge.txid, now);
  }

  const baixa = await applyFinancePaymentBaixa(supabase, charge, now, valorPago, {
    baixaOrigem: 'boleto',
    paymentMethod: 'transferencia',
  });
  return { ok: true, alreadyPaid: baixa.alreadyPaid };
}

export async function settlePixChargeRecord(
  supabase: SupabaseClient,
  charge: ChargeSettlementRow,
  paidAtIso: string,
  valorPago?: number
): Promise<{ ok: boolean; alreadyPaid: boolean }> {
  if (charge.status === 'paid') return { ok: true, alreadyPaid: true };

  const now = paidAtIso || new Date().toISOString();
  await supabase.from('pix_charges').update({ status: 'paid', paid_at: now }).eq('id', charge.id);

  if (charge.txid) {
    await markSantanderBankChargePaid(supabase, charge.txid, now);
    await markMercadoPagoBankChargePaid(supabase, charge.txid, now);
  }

  const baixa = await applyFinancePaymentBaixa(supabase, charge, now, valorPago, {
    baixaOrigem: 'pix',
    paymentMethod: 'pix',
  });
  return { ok: true, alreadyPaid: baixa.alreadyPaid };
}

export async function findPendingBoletoByRef(
  supabase: SupabaseClient,
  ref: string
): Promise<ChargeSettlementRow | null> {
  const variants = normalizeBankRef(ref);
  for (const v of variants) {
    const { data } = await supabase
      .from('boleto_charges')
      .select('id, student_id, enrollment_id, parcela_numero, valor, data_vencimento, status, txid')
      .eq('txid', v)
      .eq('status', 'pending')
      .maybeSingle();
    if (data) return data as ChargeSettlementRow;
  }
  return null;
}

export async function settleBoletoChargeByBankRef(
  supabase: SupabaseClient,
  bankRef: string,
  paidAtIso: string,
  valorPago?: number
): Promise<{ ok: boolean; chargeId?: string; alreadyPaid?: boolean }> {
  const charge = await findPendingBoletoByRef(supabase, bankRef);
  if (!charge) return { ok: false };
  const res = await settleBoletoChargeRecord(supabase, charge, paidAtIso, valorPago, 'santander');
  return { ok: res.ok, chargeId: charge.id, alreadyPaid: res.alreadyPaid };
}

export async function settlePixChargeByTxid(
  supabase: SupabaseClient,
  txid: string,
  paidAtIso: string,
  valorPago?: number
): Promise<{ ok: boolean; alreadyPaid?: boolean }> {
  const id = String(txid).trim();
  if (!id) return { ok: false };

  const { data: charge } = await supabase
    .from('pix_charges')
    .select('id, student_id, enrollment_id, parcela_numero, valor, data_vencimento, status, txid')
    .eq('txid', id)
    .maybeSingle();

  if (!charge || charge.status === 'paid') return { ok: false, alreadyPaid: charge?.status === 'paid' };

  const res = await settlePixChargeRecord(supabase, charge as ChargeSettlementRow, paidAtIso, valorPago);
  return { ok: res.ok, alreadyPaid: res.alreadyPaid };
}

/** Marca cobranças PIX pendentes da parcela como pagas após baixa manual. */
export async function syncPixChargesAfterManualBaixa(
  supabase: SupabaseClient,
  studentId: string,
  enrollmentId: string | null | undefined,
  parcelaNumero: number,
  paidAtIso: string,
  valorPago?: number
): Promise<void> {
  let query = supabase
    .from('pix_charges')
    .select('id, student_id, enrollment_id, parcela_numero, valor, data_vencimento, status, txid')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero)
    .eq('status', 'pending');
  if (enrollmentId) query = query.eq('enrollment_id', enrollmentId);
  else query = query.is('enrollment_id', null);

  const { data: rows } = await query;
  for (const row of rows || []) {
    const charge = row as ChargeSettlementRow;
    if (charge.status === 'paid') continue;
    const now = paidAtIso || new Date().toISOString();
    await supabase.from('pix_charges').update({ status: 'paid', paid_at: now }).eq('id', charge.id);
    if (charge.txid) {
      await markSantanderBankChargePaid(supabase, charge.txid, now);
      await markMercadoPagoBankChargePaid(supabase, charge.txid, now);
    }
    await applyFinancePaymentBaixa(supabase, charge, now, valorPago, {
      baixaOrigem: 'pix',
      paymentMethod: 'pix',
    });
  }
}

/** Marca boletos pendentes da parcela como pagos após baixa manual. */
export async function syncBoletoChargesAfterManualBaixa(
  supabase: SupabaseClient,
  studentId: string,
  enrollmentId: string | null | undefined,
  parcelaNumero: number,
  paidAtIso: string,
  valorPago?: number
): Promise<void> {
  let query = supabase
    .from('boleto_charges')
    .select('id, student_id, enrollment_id, parcela_numero, valor, data_vencimento, status, txid')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero)
    .eq('status', 'pending');
  if (enrollmentId) query = query.eq('enrollment_id', enrollmentId);
  else query = query.is('enrollment_id', null);

  const { data: rows } = await query;
  for (const row of rows || []) {
    await settleBoletoChargeRecord(supabase, row as ChargeSettlementRow, paidAtIso, valorPago, 'santander');
  }
}
