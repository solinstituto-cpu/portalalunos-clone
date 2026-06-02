import { getSchoolSettings } from '../documentos/services/documentService';
import type { SchoolSettings } from '../documentos/types';
import { getAuthToken } from '../../lib/authToken';
import { postApiJson } from '../../lib/apiBase';
import {
  buildReciboHtml,
  type SchoolReciboInfo,
} from './reciboHtml';
import type { ParcelaItem } from './financeService';

export interface ReciboData {
  studentName: string;
  studentCpf?: string;
  courseName?: string;
  parcelaNumero: number;
  /** Valor de referência da parcela (contrato ou cobrança PIX/boleto) — não o valor pago na baixa. */
  valorParcela: number;
  valorPago: number;
  dataPagamento: string;
  dataVencimento: string;
  /** Nome de quem emitiu o recibo (staff) ou vazio se aluno gerando o próprio */
  responsavel?: string;
}

function schoolToReciboInfo(school: SchoolSettings | null): SchoolReciboInfo {
  return {
    name: school?.name?.trim() || 'Instituição de Ensino',
    logoUrl: school?.logo_url?.trim() || undefined,
    cnpj: school?.cnpj?.trim() || undefined,
    address: school?.address?.trim() || undefined,
    city: school?.city?.trim() || undefined,
    state: school?.state?.trim() || undefined,
    phone: school?.phone?.trim() || undefined,
    email: school?.email?.trim() || undefined,
  };
}

/**
 * Define o "Valor da parcela" do recibo:
 * 1) Valor da cobrança PIX/boleto gerada (quando existir)
 * 2) Valor s/ desconto do contrato (valor_parcela_cheio)
 * 3) Valor contratual da parcela (com desconto, se houver)
 * Nunca usa valor_pago neste campo.
 */
export function resolveValorParcelaRecibo(params: {
  parcela: Pick<ParcelaItem, 'valor_parcela' | 'valor_pago'>;
  valorParcelaCheio?: number;
  valorCobrancaPixBoleto?: number | null;
}): number {
  const cobranca = Number(params.valorCobrancaPixBoleto ?? 0);
  if (cobranca > 0) return Math.round(cobranca * 100) / 100;

  const cheio = Number(params.valorParcelaCheio ?? 0);
  if (cheio > 0) return Math.round(cheio * 100) / 100;

  const contratual = Number(params.parcela.valor_parcela ?? 0);
  if (contratual > 0) return Math.round(contratual * 100) / 100;

  return 0;
}

/** Monta ReciboData com valores corretos para PDF/e-mail. */
export function buildReciboData(params: {
  parcela: ParcelaItem;
  studentName: string;
  studentCpf?: string;
  courseName?: string;
  valorParcelaCheio?: number;
  valorCobrancaPixBoleto?: number | null;
  responsavel?: string;
}): ReciboData {
  const valorParcela = resolveValorParcelaRecibo({
    parcela: params.parcela,
    valorParcelaCheio: params.valorParcelaCheio,
    valorCobrancaPixBoleto: params.valorCobrancaPixBoleto,
  });
  const valorPago = Number(params.parcela.valor_pago ?? params.parcela.valor_parcela ?? 0);
  return {
    studentName: params.studentName,
    studentCpf: params.studentCpf,
    courseName: params.courseName,
    parcelaNumero: params.parcela.numero,
    valorParcela,
    valorPago: Math.round(valorPago * 100) / 100,
    dataPagamento: params.parcela.data_pagamento || '',
    dataVencimento: params.parcela.data_vencimento,
    responsavel: params.responsavel,
  };
}

export async function gerarReciboPDF(data: ReciboData) {
  const school = schoolToReciboInfo(await getSchoolSettings());
  const html = buildReciboHtml(school, data);

  const container = document.createElement('div');
  container.innerHTML = html;
  document.body.appendChild(container);

  try {
    const html2pdf = (await import('html2pdf.js')).default;
    await html2pdf().set({
      margin: 10,
      filename: `recibo_parcela_${data.parcelaNumero}_${data.studentName.replace(/\s+/g, '_')}.pdf`,
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    }).from(container).save();
  } finally {
    document.body.removeChild(container);
  }
}

/** Envia recibo por e-mail. Requer RESEND_API_KEY no backend. */
export async function enviarReciboPorEmail(
  data: ReciboData,
  toEmail: string
): Promise<{ ok: boolean; error?: string; emailId?: string | null; sender?: string; senderIsSandbox?: boolean; warning?: string | null }> {
  const email = (toEmail || '').trim();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'E-mail do destinatário inválido.' };
  }
  const token = getAuthToken();
  if (!token) {
    return { ok: false, error: 'Faça login novamente para enviar o recibo.' };
  }
  const result = await postApiJson<{
    error?: string;
    emailId?: string | null;
    sender?: string;
    senderIsSandbox?: boolean;
    warning?: string | null;
  }>(
    '/api/financeiro/enviar-recibo',
    {
      type: 'recibo',
      toEmail: email,
      studentName: data.studentName,
      studentCpf: data.studentCpf,
      courseName: data.courseName,
      parcelaNumero: data.parcelaNumero,
      valorParcela: data.valorParcela,
      valorPago: data.valorPago,
      dataPagamento: data.dataPagamento,
      dataVencimento: data.dataVencimento,
      responsavel: data.responsavel,
    },
    { Authorization: `Bearer ${token}` }
  );

  if (!result.ok) {
    return {
      ok: false,
      error:
        result.data?.error ||
        (result.status === 0
          ? 'Não foi possível contatar a API de envio de recibos (sem resposta JSON). Verifique o deploy do Vercel e a variável VITE_API_BASE_URL.'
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
