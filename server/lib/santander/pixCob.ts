import { randomBytes } from 'node:crypto';
import type { SantanderConfig } from './config.js';
import { getSantanderAccessToken } from './auth.js';
import { santanderJsonHeaders } from './apiHeaders.js';
import { formatSantanderApiError } from './errors.js';
import { santanderHttpsRequest } from './https.js';
function buildFinanceSystemRef(enrollmentId: string | null | undefined, parcelaNumero: number): string {
  const e = enrollmentId && String(enrollmentId).trim() ? String(enrollmentId).trim() : '_';
  return `${e}:${parcelaNumero}`;
}

export type CreateSantanderPixInput = {
  valor: number;
  descricao: string;
  studentName: string;
  studentEmail: string;
  cpf?: string;
  dataVencimento?: string | null;
  enrollmentId?: string | null;
  parcelaNumero: number;
  studentId: string;
  zipCode?: string | null;
  streetName?: string | null;
  streetNumber?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
};

export type CreateSantanderPixResult = {
  txid: string;
  qrCodeText: string;
  qrCodeBase64: string;
  expiresAt: string | null;
  raw: Record<string, unknown>;
};

/** txid BACEN: 26–35 caracteres alfanuméricos */
export function buildPixTxid(studentId: string, parcelaNumero: number): string {
  const stamp = Date.now().toString(36);
  const sid = studentId.replace(/-/g, '').slice(0, 10);
  const raw = `p${parcelaNumero}${sid}${stamp}`.replace(/[^a-zA-Z0-9]/g, '');
  if (raw.length >= 26) return raw.slice(0, 35);
  return (raw + randomBytes(8).toString('hex')).slice(0, 26);
}

function formatValorOriginal(amount: number): string {
  return amount.toFixed(2);
}

function expirationSeconds(dataVencimento?: string | null): number {
  if (!dataVencimento) return 86400 * 7;
  const end = new Date(`${dataVencimento.slice(0, 10)}T23:59:59`);
  const diff = Math.floor((end.getTime() - Date.now()) / 1000);
  if (diff > 3600) return diff;
  return 86400;
}

export async function createSantanderPixCob(
  config: SantanderConfig,
  input: CreateSantanderPixInput
): Promise<CreateSantanderPixResult> {
  const txid = buildPixTxid(input.studentId, input.parcelaNumero);
  const token = await getSantanderAccessToken(config);

  const cpf = (input.cpf || '').replace(/\D/g, '');
  const cobBody: Record<string, unknown> = {
    calendario: { expiracao: expirationSeconds(input.dataVencimento) },
    valor: { original: formatValorOriginal(input.valor) },
    chave: config.pixKey,
    solicitacaoPagador: input.descricao.slice(0, 140),
  };

  if (cpf.length >= 11) {
    cobBody.devedor = {
      cpf: cpf.slice(0, 11),
      nome: (input.studentName || 'Pagador').slice(0, 200),
    };
  }

  const systemRef = buildFinanceSystemRef(input.enrollmentId, input.parcelaNumero);
  cobBody.infoAdicionais = [
    { nome: 'student_id', valor: input.studentId.slice(0, 200) },
    { nome: 'parcela', valor: String(input.parcelaNumero) },
    { nome: 'system_ref', valor: systemRef.slice(0, 200) },
  ];

  const path = `${config.pixCobPathPrefix}/${encodeURIComponent(txid)}`;
  const url = `${config.baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;

  const res = await santanderHttpsRequest({
    method: 'PUT',
    url,
    headers: santanderJsonHeaders(config, token),
    body: JSON.stringify(cobBody),
    tls: config.tls,
  });

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(res.body) as Record<string, unknown>;
  } catch {
    throw new Error(`PIX Santander: resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 300)}`);
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(formatSantanderApiError(res.status, res.body, parsed));
  }

  const qrCodeText =
    (parsed.pixCopiaECola as string) ||
    (parsed.emv as string) ||
    (parsed.qrCode as string) ||
    '';

  if (!qrCodeText) {
    throw new Error(
      'PIX Santander criado, mas a API não retornou pixCopiaECola. Confira SANTANDER_PIX_COB_PATH ou a documentação da API.'
    );
  }

  const cal = parsed.calendario as { expiracao?: number; dataDeVencimento?: string } | undefined;
  let expiresAt: string | null = null;
  if (cal?.dataDeVencimento) {
    expiresAt = `${String(cal.dataDeVencimento).slice(0, 10)}T23:59:59.000Z`;
  } else if (cal?.expiracao) {
    expiresAt = new Date(Date.now() + Number(cal.expiracao) * 1000).toISOString();
  } else if (input.dataVencimento) {
    expiresAt = `${input.dataVencimento.slice(0, 10)}T23:59:59.000Z`;
  }

  return {
    txid: (parsed.txid as string) || txid,
    qrCodeText,
    qrCodeBase64: '',
    expiresAt,
    raw: parsed,
  };
}
