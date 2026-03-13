import { getSchoolSettings } from '../documentos/services/documentService';
import { getBasePath } from '../../lib/basePath';
import { getAuthToken } from '../../lib/authToken';

export interface ReciboData {
  studentName: string;
  studentCpf?: string;
  courseName?: string;
  parcelaNumero: number;
  valorParcela: number;
  valorPago: number;
  dataPagamento: string;
  dataVencimento: string;
  /** Nome de quem emitiu o recibo (staff) ou vazio se aluno gerando o próprio */
  responsavel?: string;
}

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

function formatDate(s: string) {
  if (!s) return '-';
  return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');
}

export async function gerarReciboPDF(data: ReciboData) {
  const school = await getSchoolSettings();
  const schoolName = school?.name || 'Instituição de Ensino';
  const schoolLogo = school?.logo || '';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 2px solid #333; border-radius: 8px;">
      <div style="text-align: center; margin-bottom: 24px; border-bottom: 2px solid #333; padding-bottom: 16px;">
        ${schoolLogo ? `<img src="${schoolLogo}" style="max-height: 60px; margin-bottom: 8px;" />` : ''}
        <h2 style="margin: 0; font-size: 18px; color: #333;">${schoolName}</h2>
        <h3 style="margin: 8px 0 0; font-size: 16px; color: #555; font-weight: normal;">RECIBO DE PAGAMENTO</h3>
      </div>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; width: 40%; font-size: 13px;">Aluno</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${data.studentName}</td>
        </tr>
        ${data.studentCpf ? `<tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">CPF</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${data.studentCpf}</td>
        </tr>` : ''}
        ${data.courseName ? `<tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Curso</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${data.courseName}</td>
        </tr>` : ''}
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Parcela</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">#${data.parcelaNumero}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Vencimento</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatDate(data.dataVencimento)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Valor da parcela</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatCurrency(data.valorParcela)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Valor pago</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px; font-weight: bold; color: #16a34a;">${formatCurrency(data.valorPago)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Data do pagamento</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatDate(data.dataPagamento)}</td>
        </tr>
      </table>

      <div style="margin-top: 40px; text-align: center;">
        <div style="border-top: 1px solid #333; width: 250px; margin: 0 auto; padding-top: 8px;">
          <span style="font-size: 12px; color: #666;">${schoolName}</span>
          ${data.responsavel ? `<br/><span style="font-size: 11px; color: #555; margin-top: 4px; display: block;">Responsável: ${data.responsavel}</span>` : ''}
        </div>
      </div>

      <div style="margin-top: 24px; text-align: center; font-size: 10px; color: #999;">
        Documento gerado em ${new Date().toLocaleString('pt-BR')}
      </div>
    </div>
  `;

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

function getApiUrl(path: string): string {
  const base = getBasePath();
  const prefix = typeof window !== 'undefined' ? window.location.origin + (base || '') : '';
  return `${prefix}/api${path}`;
}

/** Envia recibo por e-mail. Requer RESEND_API_KEY no backend. */
export async function enviarReciboPorEmail(data: ReciboData, toEmail: string): Promise<{ ok: boolean; error?: string }> {
  const email = (toEmail || '').trim();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'E-mail do destinatário inválido.' };
  }
  const token = getAuthToken();
  if (!token) {
    return { ok: false, error: 'Faça login novamente para enviar o recibo.' };
  }
  const url = getApiUrl('/financeiro/enviar-recibo');
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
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
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: json.error || `Erro ao enviar (${res.status})` };
  }
  return { ok: true };
}
