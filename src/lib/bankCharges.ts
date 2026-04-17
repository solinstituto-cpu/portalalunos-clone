/**
 * Camada unificada de cobranças / webhooks (Santander, Mercado Pago, etc.).
 * Tipos e helpers puros — sem chamadas ao banco (uso em front e em APIs).
 */

export type FinanceProviderId = 'mercado_pago' | 'santander' | string;

export type BankChargeType = 'pix' | 'boleto';

export type BankChargeStatus = 'pending' | 'paid' | 'expired' | 'canceled' | 'failed' | 'refunded';

/** Linha lógica de `bank_charges` (espelha colunas principais do SQL). */
export interface BankCharge {
  id?: string;
  provider: FinanceProviderId;
  charge_type: BankChargeType;
  provider_charge_id?: string | null;
  provider_txid?: string | null;
  nosso_numero?: string | null;
  barcode?: string | null;
  digitable_line?: string | null;
  pdf_url?: string | null;
  student_id: string;
  enrollment_id?: string | null;
  parcela_numero: number;
  valor: number;
  data_vencimento?: string | null;
  status: BankChargeStatus;
  paid_at?: string | null;
  request_payload?: Record<string, unknown> | null;
  response_payload?: Record<string, unknown> | null;
  metadata?: BankChargeMetadata | null;
  created_at?: string;
  updated_at?: string;
}

export interface BankChargeMetadata {
  student_id?: string;
  enrollment_id?: string;
  parcela_numero?: number;
  /** Correlação estável para conciliação (ex.: `${enrollmentId}:${parcelaNumero}`). */
  system_ref?: string;
  [key: string]: unknown;
}

export interface BankWebhookEvent {
  id?: string;
  provider: FinanceProviderId;
  event_id?: string | null;
  event_type?: string | null;
  signature_valid?: boolean | null;
  payload: Record<string, unknown>;
  headers?: Record<string, unknown> | null;
  processed?: boolean;
  processed_at?: string | null;
  processing_error?: string | null;
  created_at?: string;
}

/** Referência única sugerida no plano Santander para correlacionar webhook ↔ parcela. */
export function buildFinanceSystemRef(enrollmentId: string | null | undefined, parcelaNumero: number): string {
  const e = enrollmentId && String(enrollmentId).trim() ? String(enrollmentId).trim() : '_';
  return `${e}:${parcelaNumero}`;
}

export function parseFinanceSystemRef(ref: string): { enrollmentId: string | null; parcelaNumero: number } | null {
  if (!ref || typeof ref !== 'string' || !ref.includes(':')) return null;
  const idx = ref.lastIndexOf(':');
  const left = ref.slice(0, idx);
  const right = ref.slice(idx + 1);
  const n = parseInt(right, 10);
  if (Number.isNaN(n)) return null;
  return { enrollmentId: left === '_' ? null : left, parcelaNumero: n };
}
