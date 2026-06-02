import { postApiJson } from '../../lib/apiBase';
import { getAuthToken } from '../../lib/authToken';

export type CreatePaymentLinkInput = {
  enrollmentId?: string | null;
  studentId: string;
  parcelaNumero: number;
  valor: number;
  valorCheio?: number | null;
  desconto?: number | null;
  dataVencimento?: string | null;
  studentName?: string;
  studentEmail: string;
  courseName?: string | null;
  expiresInDays?: number | null;
};

export async function criarLinkPagamento(input: CreatePaymentLinkInput): Promise<{
  ok: boolean;
  url?: string;
  error?: string;
  expiresAt?: string | null;
}> {
  const token = getAuthToken();
  if (!token) {
    return { ok: false, error: 'Faça login novamente para gerar o link de pagamento.' };
  }
  const res = await postApiJson<{ url?: string; error?: string; expiresAt?: string | null }>(
    '/financeiro/enviar-recibo',
    { type: 'payment_link_create', ...input },
    { Authorization: `Bearer ${token}` }
  );
  if (!res.ok) return { ok: false, error: res.data?.error || `Erro (${res.status})` };
  return { ok: true, url: res.data?.url, expiresAt: res.data?.expiresAt || null };
}

export async function getPublicPaymentLinkData(token: string) {
  return postApiJson<{
    error?: string;
    alreadyPaid?: boolean;
    schoolName?: string;
    schoolLogo?: string | null;
    studentName?: string;
    courseName?: string;
    parcelaNumero?: number;
    descricao?: string;
    valorCheio?: number;
    desconto?: number;
    valorTotal?: number;
    dataVencimento?: string | null;
  }>('/financeiro/enviar-recibo', { type: 'payment_link_info', token });
}

export async function gerarCobrancaViaLink(token: string, method: 'pix' | 'boleto') {
  if (method === 'pix') {
    return postApiJson<{
      error?: string;
      qrCode?: string;
      qrCodeText?: string;
      expiresAt?: string | null;
      txid?: string;
      digitableLine?: string;
      pdfUrl?: string | null;
    }>('/gerar-pix', { paymentLinkToken: token });
  }
  return postApiJson<{
    error?: string;
    qrCode?: string;
    qrCodeText?: string;
    expiresAt?: string | null;
    txid?: string;
    digitableLine?: string;
    pdfUrl?: string | null;
  }>('/gerar-boleto', { paymentLinkToken: token });
}
