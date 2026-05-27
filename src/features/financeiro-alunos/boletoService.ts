/**
 * Serviço para gerar e enviar boleto (API Vercel).
 */
import { postApiJson } from '../../lib/apiBase';
import { getAuthToken } from '../../lib/authToken';

export interface GerarBoletoParams {
  userId: string;
  enrollmentId?: string;
  studentId: string;
  parcelaNumero: number;
  valor: number;
  studentName: string;
  studentEmail: string;
  studentCpf?: string;
  dataVencimento?: string;
  zipCode?: string;
  streetName?: string;
  streetNumber?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
}

export interface GerarBoletoResult {
  txid: string;
  digitableLine: string;
  pdfUrl: string | null;
}

export async function gerarCobrancaBoleto(params: GerarBoletoParams): Promise<GerarBoletoResult> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const result = await postApiJson<{
    txid?: string;
    digitableLine?: string;
    pdfUrl?: string | null;
    error?: string;
  }>(
    '/gerar-boleto',
    {
      userId: params.userId,
      enrollmentId: params.enrollmentId || null,
      studentId: params.studentId,
      parcelaNumero: params.parcelaNumero,
      valor: params.valor,
      studentName: params.studentName,
      studentEmail: params.studentEmail,
      studentCpf: params.studentCpf || null,
      dataVencimento: params.dataVencimento || null,
      zipCode: params.zipCode || null,
      streetName: params.streetName || null,
      streetNumber: params.streetNumber || null,
      neighborhood: params.neighborhood || null,
      city: params.city || null,
      state: params.state || null,
    },
    headers
  );
  if (!result.ok) {
    throw new Error(result.data.error || `Erro ao gerar boleto (HTTP ${result.status})`);
  }

  return {
    txid: result.data.txid || '',
    digitableLine: result.data.digitableLine || '',
    pdfUrl: result.data.pdfUrl || null,
  };
}

export interface EnviarBoletoEmailParams {
  studentName: string;
  courseName?: string;
  parcelaNumero: number;
  valor: number;
  dataVencimento?: string;
  digitableLine: string;
  pdfUrl?: string | null;
  txid?: string;
}

export interface EnviarBoletoEmailResult {
  ok: boolean;
  error?: string;
  emailId?: string | null;
  sender?: string;
  senderIsSandbox?: boolean;
  warning?: string | null;
}

export async function enviarBoletoPorEmail(
  data: EnviarBoletoEmailParams,
  toEmail: string
): Promise<EnviarBoletoEmailResult> {
  const email = (toEmail || '').trim();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'E-mail do destinatário inválido.' };
  }
  const token = getAuthToken();
  if (!token) {
    return { ok: false, error: 'Faça login novamente para enviar o boleto.' };
  }
  if (!data.digitableLine) {
    return { ok: false, error: 'Linha digitável do boleto ausente.' };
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
      type: 'boleto',
      toEmail: email,
      studentName: data.studentName,
      courseName: data.courseName,
      parcelaNumero: data.parcelaNumero,
      valor: data.valor,
      dataVencimento: data.dataVencimento || null,
      digitableLine: data.digitableLine,
      pdfUrl: data.pdfUrl || null,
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
          ? 'Não foi possível contatar a API de envio de boleto. Verifique deploy do Vercel.'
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
