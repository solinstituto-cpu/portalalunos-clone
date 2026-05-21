/**
 * Persistência em `bank_charges` e `bank_webhook_events` (service role).
 * Não chama APIs do Santander — só grava dados quando o fluxo já tiver resposta ou webhook bruto.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export type FinanceProviderId = 'mercado_pago' | 'santander' | string;
export type BankChargeType = 'pix' | 'boleto';
export type BankChargeStatus = 'pending' | 'paid' | 'expired' | 'canceled' | 'failed' | 'refunded';

export type InsertBankChargeInput = {
  provider: FinanceProviderId;
  charge_type: BankChargeType;
  student_id: string;
  enrollment_id?: string | null;
  parcela_numero: number;
  valor: number;
  data_vencimento?: string | null;
  status?: BankChargeStatus;
  provider_charge_id?: string | null;
  provider_txid?: string | null;
  nosso_numero?: string | null;
  barcode?: string | null;
  digitable_line?: string | null;
  pdf_url?: string | null;
  request_payload?: Record<string, unknown> | null;
  response_payload?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
};

export async function insertBankCharge(
  supabase: SupabaseClient,
  input: InsertBankChargeInput
): Promise<{ id: string | null; error: string | null }> {
  const row = {
    provider: input.provider,
    charge_type: input.charge_type,
    student_id: input.student_id,
    enrollment_id: input.enrollment_id ?? null,
    parcela_numero: input.parcela_numero,
    valor: input.valor,
    data_vencimento: input.data_vencimento ?? null,
    status: input.status ?? 'pending',
    provider_charge_id: input.provider_charge_id ?? null,
    provider_txid: input.provider_txid ?? null,
    nosso_numero: input.nosso_numero ?? null,
    barcode: input.barcode ?? null,
    digitable_line: input.digitable_line ?? null,
    pdf_url: input.pdf_url ?? null,
    request_payload: input.request_payload ?? null,
    response_payload: input.response_payload ?? null,
    metadata: input.metadata ?? null,
  };

  const { data, error } = await supabase.from('bank_charges').insert(row).select('id').single();
  if (error) {
    return { id: null, error: error.message };
  }
  return { id: data?.id ?? null, error: null };
}

export type InsertWebhookEventInput = {
  provider: FinanceProviderId;
  event_id?: string | null;
  event_type?: string | null;
  signature_valid?: boolean | null;
  payload: Record<string, unknown>;
  headers?: Record<string, unknown> | null;
};

/**
 * Insere evento bruto de webhook. Idempotente quando `event_id` vem preenchido
 * (índice único parcial em `bank_webhook_events`).
 */
export async function insertBankWebhookEvent(
  supabase: SupabaseClient,
  input: InsertWebhookEventInput
): Promise<{ id: string | null; duplicate: boolean; error: string | null }> {
  const row = {
    provider: input.provider,
    event_id: input.event_id ?? null,
    event_type: input.event_type ?? null,
    signature_valid: input.signature_valid ?? null,
    payload: input.payload,
    headers: input.headers ?? null,
    processed: false,
  };

  const { data, error } = await supabase.from('bank_webhook_events').insert(row).select('id').single();
  if (error) {
    const code = (error as { code?: string }).code;
    const msg = error.message || '';
    if (code === '23505' || msg.toLowerCase().includes('duplicate')) {
      return { id: null, duplicate: true, error: null };
    }
    return { id: null, duplicate: false, error: msg };
  }
  return { id: data?.id ?? null, duplicate: false, error: null };
}

function isMissingBankChargesTable(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes('bank_charges') && (m.includes('does not exist') || m.includes('não existe') || m.includes('schema cache'));
}

/**
 * Marca cobrança unificada como paga (webhook Mercado Pago).
 * Correlaciona por `provider_txid` ou `provider_charge_id` = id do pagamento no MP.
 */
export async function markSantanderBankChargePaid(
  supabase: SupabaseClient,
  txid: string,
  paidAtIso: string
): Promise<void> {
  const id = String(txid).trim();
  if (!id) return;
  const patch = { status: 'paid' as const, paid_at: paidAtIso };
  for (const col of ['provider_txid', 'provider_charge_id'] as const) {
    try {
      const { error } = await supabase
        .from('bank_charges')
        .update(patch)
        .eq('provider', 'santander')
        .eq('status', 'pending')
        .eq(col, id);
      if (error) {
        if (isMissingBankChargesTable(error.message)) return;
        console.error('[bank_charges] Santander mark paid:', error.message);
      }
    } catch (e) {
      console.error('[bank_charges] Santander mark paid (exceção):', e);
    }
  }
}

export async function markMercadoPagoBankChargePaid(
  supabase: SupabaseClient,
  mercadoPagoPaymentId: string,
  paidAtIso: string
): Promise<void> {
  const pid = String(mercadoPagoPaymentId).trim();
  if (!pid) return;

  const patch = { status: 'paid' as const, paid_at: paidAtIso };

  for (const col of ['provider_txid', 'provider_charge_id'] as const) {
    try {
      const { error } = await supabase
        .from('bank_charges')
        .update(patch)
        .eq('provider', 'mercado_pago')
        .eq('status', 'pending')
        .eq(col, pid);
      if (error) {
        if (isMissingBankChargesTable(error.message)) return;
        console.error('[bank_charges] mark paid:', error.message);
      }
    } catch (e) {
      console.error('[bank_charges] mark paid (exceção):', e);
    }
  }
}
