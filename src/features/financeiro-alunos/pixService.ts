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
