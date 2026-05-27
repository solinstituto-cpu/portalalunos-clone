/**
 * Serviço para gerar cobrança PIX (chama API no Vercel via postApiJson).
 */
import { postApiJson } from '../../lib/apiBase';
import { getAuthToken } from '../../lib/authToken';

export interface GerarPixParams {
  userId: string;
  enrollmentId?: string;
  studentId: string;
  parcelaNumero: number;
  valor: number;
  studentName: string;
  studentEmail: string;
  dataVencimento?: string;
}

export interface GerarPixResult {
  qrCode: string;
  qrCodeText: string;
  expiresAt: string | null;
  txid: string;
}

export async function gerarCobrancaPix(params: GerarPixParams): Promise<GerarPixResult> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const result = await postApiJson<{
    qrCode?: string;
    qrCodeText?: string;
    expiresAt?: string | null;
    txid?: string;
    error?: string;
    details?: unknown;
  }>('/gerar-pix', {
    userId: params.userId,
    enrollmentId: params.enrollmentId || null,
    studentId: params.studentId,
    parcelaNumero: params.parcelaNumero,
    valor: params.valor,
    studentName: params.studentName,
    studentEmail: params.studentEmail,
    dataVencimento: params.dataVencimento || null,
  }, headers);

  if (!result.ok) {
    const msg = result.data.error || `Erro ao gerar PIX (HTTP ${result.status})`;
    throw new Error(msg);
  }

  const qrCodeText = (result.data.qrCodeText || '').trim();
  if (!qrCodeText) {
    throw new Error(
      'A API respondeu sem código PIX. Confira no Vercel: SANTANDER_CLIENT_ID, SANTANDER_CLIENT_SECRET, SANTANDER_PIX_KEY e certificado; depois faça Redeploy.'
    );
  }
  if (!qrCodeText.startsWith('000201') || qrCodeText.length < 80) {
    throw new Error(
      'Código PIX inválido para pagamento (não é EMV copia e cola). No Vercel use SANTANDER_BILLING_ENVIRONMENT=sandbox ou PRODUCAO, gere uma cobrança nova e, em sandbox, não teste pagamento em app real (Inter/Nubank).'
    );
  }

  return {
    qrCode: result.data.qrCode || '',
    qrCodeText,
    expiresAt: result.data.expiresAt ?? null,
    txid: result.data.txid || '',
  };
}

export interface EnviarPixEmailParams {
  studentName: string;
  courseName?: string;
  parcelaNumero: number;
  valor: number;
  dataVencimento?: string;
  expiresAt?: string | null;
  /** PNG base64 (sem prefixo data:image/png;base64,). Opcional — só vai no e-mail se vier. */
  qrCode?: string;
  /** EMV copia e cola (000201…). Obrigatório. */
  qrCodeText: string;
  txid?: string;
}

export interface EnviarPixEmailResult {
  ok: boolean;
  error?: string;
  emailId?: string | null;
  sender?: string;
  senderIsSandbox?: boolean;
  warning?: string | null;
}

/**
 * Envia ao aluno um e-mail bonito com a cobrança PIX gerada
 * (QR Code + copia e cola, com logo e nome da escola).
 */
export async function enviarPixPorEmail(
  data: EnviarPixEmailParams,
  toEmail: string
): Promise<EnviarPixEmailResult> {
  const email = (toEmail || '').trim();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'E-mail do destinatário inválido.' };
  }
  const token = getAuthToken();
  if (!token) {
    return { ok: false, error: 'Faça login novamente para enviar a cobrança PIX.' };
  }
  if (!data.qrCodeText) {
    return { ok: false, error: 'PIX inválido: código copia e cola ausente.' };
  }

  const result = await postApiJson<{
    error?: string;
    emailId?: string | null;
    sender?: string;
    senderIsSandbox?: boolean;
    warning?: string | null;
  }>(
    '/financeiro/enviar-recibo',
    {
      type: 'pix',
      toEmail: email,
      studentName: data.studentName,
      courseName: data.courseName,
      parcelaNumero: data.parcelaNumero,
      valor: data.valor,
      dataVencimento: data.dataVencimento || null,
      expiresAt: data.expiresAt || null,
      qrCode: data.qrCode || null,
      qrCodeText: data.qrCodeText,
      txid: data.txid,
    },
    { Authorization: `Bearer ${token}` }
  );

  if (!result.ok) {
    return {
      ok: false,
      error:
        result.data?.error ||
        (result.status === 0
          ? 'Não foi possível contatar a API de envio de PIX (sem resposta JSON). Verifique o deploy do Vercel e a variável VITE_API_BASE_URL.'
          : `Erro ao enviar (${result.status || 'sem status'})`),
    };
  }
  return {
    ok: true,
    emailId: result.data?.emailId ?? null,
    sender: result.data?.sender,
    senderIsSandbox: result.data?.senderIsSandbox,
    warning: result.data?.warning ?? null,
  };
}
