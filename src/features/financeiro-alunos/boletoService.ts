/**
 * Serviço para gerar boleto (chama API serverless).
 */
import { getBasePath } from '../../lib/basePath';

export interface GerarBoletoParams {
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

function getApiUrl(path: string): string {
  const base = getBasePath();
  const prefix = typeof window !== 'undefined' ? window.location.origin + (base || '') : '';
  return `${prefix}/api${path}`;
}

export async function gerarCobrancaBoleto(params: GerarBoletoParams): Promise<GerarBoletoResult> {
  const url = getApiUrl('/gerar-boleto');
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
      studentCpf: params.studentCpf || null,
      dataVencimento: params.dataVencimento || null,
      zipCode: params.zipCode || null,
      streetName: params.streetName || null,
      streetNumber: params.streetNumber || null,
      neighborhood: params.neighborhood || null,
      city: params.city || null,
      state: params.state || null,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro ao gerar boleto (${res.status})`);
  }
  return {
    txid: data.txid || '',
    digitableLine: data.digitableLine || '',
    pdfUrl: data.pdfUrl || null,
  };
}
