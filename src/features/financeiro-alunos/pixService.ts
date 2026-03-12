/**
 * Serviço para gerar cobrança PIX (chama API serverless).
 */
import { getBasePath } from '../../lib/basePath';

export interface GerarPixParams {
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

function getApiUrl(path: string): string {
  const base = getBasePath();
  const prefix = typeof window !== 'undefined' ? window.location.origin + (base || '') : '';
  return `${prefix}/api${path}`;
}

export async function gerarCobrancaPix(params: GerarPixParams): Promise<GerarPixResult> {
  const url = getApiUrl('/gerar-pix');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      enrollmentId: params.enrollmentId || null,
      studentId: params.studentId,
      parcelaNumero: params.parcelaNumero,
      valor: params.valor,
      studentName: params.studentName,
      studentEmail: params.studentEmail,
      dataVencimento: params.dataVencimento || null,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro ao gerar PIX (${res.status})`);
  }
  return {
    qrCode: data.qrCode || '',
    qrCodeText: data.qrCodeText || '',
    expiresAt: data.expiresAt || null,
    txid: data.txid || '',
  };
}
