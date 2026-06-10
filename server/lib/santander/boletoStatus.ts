import type { SantanderConfig } from './config.js';
import { getSantanderAccessToken } from './auth.js';
import { santanderJsonHeaders } from './apiHeaders.js';
import { formatSantanderApiError } from './errors.js';
import { santanderHttpsRequest } from './https.js';

export type SantanderLiquidatedSlip = {
  bankNumber: string;
  clientNumber?: string;
  payedValue?: number;
  paymentDate?: string;
  status?: string;
  raw: Record<string, unknown>;
};

const PAID_STATUS = new Set(['LIQUIDADO', 'LIQUIDADA', 'PAGO', 'PAID', 'SETTLED', 'BAIXADO']);

export function isSantanderBoletoPaidStatus(status: unknown): boolean {
  const s = String(status || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return PAID_STATUS.has(s) || s.includes('LIQUID');
}

function parseSlipRow(row: Record<string, unknown>): SantanderLiquidatedSlip | null {
  const bankNumber = String(row.bankNumber || row.bank_number || row.nossoNumero || '').trim();
  if (!bankNumber) return null;
  const payedRaw = row.payedValue ?? row.paidValue ?? row.paymentValue ?? row.nominalValue;
  const payedValue = payedRaw != null ? Number(payedRaw) : undefined;
  return {
    bankNumber,
    clientNumber: String(row.clientNumber || row.client_number || '').trim() || undefined,
    payedValue: Number.isFinite(payedValue) ? payedValue : undefined,
    paymentDate: String(row.paymentDate || row.payment_date || row.settlementDate || '').trim() || undefined,
    status: String(row.status || row.situation || row.situacao || '').trim() || undefined,
    raw: row,
  };
}

function extractSlipList(parsed: unknown): Record<string, unknown>[] {
  if (Array.isArray(parsed)) return parsed as Record<string, unknown>[];
  if (!parsed || typeof parsed !== 'object') return [];
  const obj = parsed as Record<string, unknown>;
  const candidates = [obj.content, obj.items, obj.bankSlips, obj.bank_slips, obj.data, obj._embedded];
  for (const c of candidates) {
    if (Array.isArray(c)) return c as Record<string, unknown>[];
  }
  return [];
}

/** Lista boletos liquidados no workspace (consulta ativa / reconciliação). */
export async function listSantanderLiquidatedBankSlips(
  config: SantanderConfig,
  options: {
    paymentDateInitial?: string;
    paymentDateFinal?: string;
    bankNumber?: string;
    limit?: number;
  } = {}
): Promise<SantanderLiquidatedSlip[]> {
  if (!config.workspaceId) {
    throw new Error('SANTANDER_WORKSPACE_ID não configurado.');
  }

  const token = await getSantanderAccessToken(config);
  const params = new URLSearchParams();
  params.set('status', 'LIQUIDADO');
  if (options.paymentDateInitial) params.set('paymentDateInitial', options.paymentDateInitial);
  if (options.paymentDateFinal) params.set('paymentDateFinal', options.paymentDateFinal);
  if (options.bankNumber) params.set('bankNumber', options.bankNumber.replace(/\D/g, '').padStart(13, '0'));
  if (options.limit) params.set('_limit', String(options.limit));

  const path = `${config.collectionBankSlipsPath}/${encodeURIComponent(config.workspaceId)}/bank_slips`;
  const url = `${config.baseUrl}${path.startsWith('/') ? '' : '/'}${path}?${params.toString()}`;

  const res = await santanderHttpsRequest({
    method: 'GET',
    url,
    headers: santanderJsonHeaders(config, token),
    tls: config.tls,
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(res.body);
  } catch {
    throw new Error(`Consulta boletos liquidados: resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 300)}`);
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(formatSantanderApiError(res.status, res.body, parsed as Record<string, unknown> | undefined));
  }

  const rows = extractSlipList(parsed);
  const out: SantanderLiquidatedSlip[] = [];
  for (const row of rows) {
    const slip = parseSlipRow(row);
    if (slip) out.push(slip);
  }
  return out;
}

/** Consulta detalhe/liquidação de um boleto pelo nosso número. */
export async function getSantanderBankSlipDetail(
  config: SantanderConfig,
  bankNumber: string
): Promise<{ paid: boolean; slip: SantanderLiquidatedSlip | null }> {
  if (!config.covenantCode) {
    throw new Error('SANTANDER_COVENANT_CODE não configurado.');
  }

  const token = await getSantanderAccessToken(config);
  const bn = bankNumber.replace(/\D/g, '').padStart(13, '0');
  const params = new URLSearchParams({
    beneficiaryCode: config.covenantCode,
    bankNumber: bn,
  });
  const path = '/collection_bill_management/v2/bills';
  const url = `${config.baseUrl}${path}?${params.toString()}`;

  const res = await santanderHttpsRequest({
    method: 'GET',
    url,
    headers: santanderJsonHeaders(config, token),
    tls: config.tls,
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(res.body);
  } catch {
    return { paid: false, slip: null };
  }

  if (res.status < 200 || res.status >= 300) {
    return { paid: false, slip: null };
  }

  const rows = extractSlipList(parsed);
  const row = rows[0] || (parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null);
  if (!row) return { paid: false, slip: null };

  const slip = parseSlipRow(row);
  if (!slip) return { paid: false, slip: null };
  const paid = isSantanderBoletoPaidStatus(slip.status) || isSantanderBoletoPaidStatus((row as { situation?: string }).situation);
  return { paid, slip };
}
