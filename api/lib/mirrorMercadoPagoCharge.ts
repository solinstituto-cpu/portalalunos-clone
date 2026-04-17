/**
 * Espelha cobrança Mercado Pago em `bank_charges` (camada unificada / futuro Santander).
 * Falhas aqui não devem quebrar a emissão de PIX ou boleto.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { insertBankCharge } from './bankChargesDb.js';

function buildSystemRef(enrollmentId: string | null | undefined, parcelaNumero: number): string {
  const e = enrollmentId && String(enrollmentId).trim() ? String(enrollmentId).trim() : '_';
  return `${e}:${parcelaNumero}`;
}

function isMissingBankChargesTable(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes('bank_charges') && (m.includes('does not exist') || m.includes('não existe') || m.includes('schema cache'));
}

function isDuplicatePending(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes('duplicate') || m.includes('unique') || m.includes('uq_bank_charges_pending');
}

export async function mirrorMercadoPagoBankCharge(opts: {
  supabase: SupabaseClient;
  charge_type: 'pix' | 'boleto';
  student_id: string;
  enrollment_id?: string | null;
  parcela_numero: number;
  valor: number;
  data_vencimento?: string | null;
  provider_charge_id?: string | null;
  provider_txid?: string | null;
  nosso_numero?: string | null;
  barcode?: string | null;
  digitable_line?: string | null;
  pdf_url?: string | null;
  request_payload?: Record<string, unknown> | null;
  response_payload?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    const metadata: Record<string, unknown> = {
      student_id: opts.student_id,
      enrollment_id: opts.enrollment_id ?? null,
      parcela_numero: opts.parcela_numero,
      system_ref: buildSystemRef(opts.enrollment_id ?? null, opts.parcela_numero),
      mirror_source: 'mercado_pago_api',
    };

    const { error } = await insertBankCharge(opts.supabase, {
      provider: 'mercado_pago',
      charge_type: opts.charge_type,
      student_id: opts.student_id,
      enrollment_id: opts.enrollment_id ?? null,
      parcela_numero: opts.parcela_numero,
      valor: opts.valor,
      data_vencimento: opts.data_vencimento ?? null,
      status: 'pending',
      provider_charge_id: opts.provider_charge_id ?? opts.provider_txid ?? null,
      provider_txid: opts.provider_txid ?? opts.provider_charge_id ?? null,
      nosso_numero: opts.nosso_numero ?? null,
      barcode: opts.barcode ?? null,
      digitable_line: opts.digitable_line ?? null,
      pdf_url: opts.pdf_url ?? null,
      request_payload: opts.request_payload ?? null,
      response_payload: opts.response_payload ?? null,
      metadata,
    });

    if (!error) return;
    if (isMissingBankChargesTable(error)) {
      console.warn('[bank_charges] Tabela ausente — execute supabase-santander-prep.sql. Espelho ignorado.');
      return;
    }
    if (isDuplicatePending(error)) {
      return;
    }
    console.error('[bank_charges] Espelho Mercado Pago:', error);
  } catch (e) {
    console.error('[bank_charges] Espelho Mercado Pago (exceção):', e);
  }
}
