import { parseSantanderPaymentDate } from '../financeSettlement.js';

export type SantanderPaymentNotification = {
  bankNumber: string;
  txId: string;
  payedValue: number;
  paymentDate: string;
  paymentType: string;
  functionName: string;
};

function normalizeFn(value: unknown): string {
  return String(value || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function readPaymentNotification(obj: Record<string, unknown>): SantanderPaymentNotification | null {
  const fn = normalizeFn(obj.function);
  if (fn !== 'PAGAMENTO' && fn !== 'PAYMENT') return null;

  const bankNumber = String(obj.bankNumber || obj.bank_number || obj.nossoNumero || '').trim();
  const txId = String(obj.txId || obj.txid || obj.txID || '').trim();
  if (!bankNumber && !txId) return null;

  const payedRaw = obj.payedValue ?? obj.paidValue ?? obj.paymentValue ?? obj.valorPago;
  const payedValue = payedRaw != null ? Number(payedRaw) : 0;

  return {
    bankNumber,
    txId,
    payedValue: Number.isFinite(payedValue) ? payedValue : 0,
    paymentDate: parseSantanderPaymentDate(obj.paymentDate || obj.payment_date),
    paymentType: String(obj.paymentType || obj.payment_type || '').trim(),
    functionName: fn,
  };
}

/** Extrai notificações de pagamento (boleto/PIX) do payload do webhook Santander. */
export function extractSantanderPaymentNotifications(payload: Record<string, unknown>): SantanderPaymentNotification[] {
  const out: SantanderPaymentNotification[] = [];
  const seen = new Set<string>();

  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    const obj = node as Record<string, unknown>;
    const parsed = readPaymentNotification(obj);
    if (parsed) {
      const key = `${parsed.bankNumber}::${parsed.txId}::${parsed.paymentDate}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(parsed);
      }
    }
    for (const value of Object.values(obj)) walk(value);
  };

  walk(payload);
  return out;
}

/** Coleta txids PIX (cobrança imediata) em formatos legados do webhook. */
export function collectLegacyPixTxids(payload: Record<string, unknown>): string[] {
  const ids = new Set<string>();
  const push = (v: unknown) => {
    if (typeof v === 'string' && v.trim()) ids.add(v.trim());
  };

  push(payload.txid);
  push(payload.txId);

  const pix = payload.pix;
  if (Array.isArray(pix)) {
    for (const item of pix) {
      if (item && typeof item === 'object') push((item as { txid?: string }).txid);
    }
  }

  const data = payload.data;
  if (data && typeof data === 'object') push((data as { txid?: string }).txid);

  return [...ids];
}
