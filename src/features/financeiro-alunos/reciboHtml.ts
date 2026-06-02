/** Cabeçalho da escola para recibos e e-mails financeiros. */
export type SchoolReciboInfo = {
  name: string;
  logoUrl?: string;
  cnpj?: string;
  address?: string;
  city?: string;
  state?: string;
  phone?: string;
  email?: string;
};

export function formatReciboCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

export function formatReciboDate(s: string) {
  if (!s) return '-';
  return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Monta o cabeçalho com logo e dados institucionais. */
export function buildReciboSchoolHeader(school: SchoolReciboInfo, documentTitle: string): string {
  const metaLines: string[] = [];
  if (school.cnpj?.trim()) metaLines.push(`CNPJ: ${escapeHtml(school.cnpj.trim())}`);
  const cidade = [school.city, school.state].filter(Boolean).join(' — ');
  const endereco = [school.address, cidade].filter(Boolean).join(' · ');
  if (endereco.trim()) metaLines.push(escapeHtml(endereco.trim()));
  const contato = [
    school.phone?.trim() ? `Tel: ${escapeHtml(school.phone.trim())}` : '',
    school.email?.trim() ? `E-mail: ${escapeHtml(school.email.trim())}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  if (contato) metaLines.push(contato);

  const logo = school.logoUrl?.trim()
    ? `<img src="${escapeHtml(school.logoUrl.trim())}" style="max-height: 72px; max-width: 240px; margin-bottom: 10px; object-fit: contain;" alt="" />`
    : '';

  return `
    <div style="text-align: center; margin-bottom: 24px; border-bottom: 2px solid #333; padding-bottom: 16px;">
      ${logo}
      <h2 style="margin: 0; font-size: 18px; color: #333; font-weight: bold;">${escapeHtml(school.name || 'Instituição de Ensino')}</h2>
      ${metaLines.map((line) => `<p style="margin: 3px 0 0; font-size: 11px; color: #666; line-height: 1.45;">${line}</p>`).join('')}
      <h3 style="margin: 14px 0 0; font-size: 16px; color: #555; font-weight: normal; letter-spacing: 0.02em;">${escapeHtml(documentTitle)}</h3>
    </div>
  `;
}

export function buildReciboHtml(
  school: SchoolReciboInfo,
  data: {
    studentName: string;
    studentCpf?: string;
    courseName?: string;
    parcelaNumero: number;
    valorParcela: number;
    valorPago: number;
    dataPagamento: string;
    dataVencimento: string;
    responsavel?: string;
  }
): string {
  const valorDiferente = Math.abs(data.valorPago - data.valorParcela) > 0.009;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 2px solid #333; border-radius: 8px;">
      ${buildReciboSchoolHeader(school, 'RECIBO DE PAGAMENTO')}
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; width: 40%; font-size: 13px;">Aluno</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${escapeHtml(data.studentName)}</td>
        </tr>
        ${data.studentCpf ? `<tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">CPF</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${escapeHtml(data.studentCpf)}</td>
        </tr>` : ''}
        ${data.courseName ? `<tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Curso</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${escapeHtml(data.courseName)}</td>
        </tr>` : ''}
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Parcela</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">#${data.parcelaNumero}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Vencimento</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatReciboDate(data.dataVencimento)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Valor da parcela</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatReciboCurrency(data.valorParcela)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Valor pago</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px; font-weight: bold; color: #16a34a;">${formatReciboCurrency(data.valorPago)}</td>
        </tr>
        ${valorDiferente ? `<tr>
          <td colspan="2" style="padding: 8px 12px; border: 1px solid #ddd; font-size: 11px; color: #6b7280; background: #fafafa;">
            O valor pago pode diferir do valor de referência da parcela (desconto, acordo ou valor da cobrança PIX/boleto).
          </td>
        </tr>` : ''}
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Data do pagamento</td>
          <td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatReciboDate(data.dataPagamento)}</td>
        </tr>
      </table>
      <div style="margin-top: 40px; text-align: center;">
        <div style="border-top: 1px solid #333; width: 280px; margin: 0 auto; padding-top: 8px;">
          <span style="font-size: 12px; color: #666;">${escapeHtml(school.name)}</span>
          ${data.responsavel ? `<br/><span style="font-size: 11px; color: #555; margin-top: 4px; display: block;">Responsável: ${escapeHtml(data.responsavel)}</span>` : ''}
        </div>
      </div>
      <div style="margin-top: 24px; text-align: center; font-size: 10px; color: #999;">
        Documento gerado em ${new Date().toLocaleString('pt-BR')}
      </div>
    </div>
  `;
}
