export function formatEmailCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

export function formatEmailDate(s?: string | null) {
  if (!s) return '-';
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(s);
  const d = new Date(isDateOnly ? `${s}T12:00:00` : s);
  if (isNaN(d.getTime())) return s;
  return isDateOnly ? d.toLocaleDateString('pt-BR') : d.toLocaleString('pt-BR');
}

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

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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
      <h3 style="margin: 14px 0 0; font-size: 16px; color: #555; font-weight: normal;">${escapeHtml(documentTitle)}</h3>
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
        ${data.studentCpf ? `<tr><td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">CPF</td><td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${escapeHtml(data.studentCpf)}</td></tr>` : ''}
        ${data.courseName ? `<tr><td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Curso</td><td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${escapeHtml(data.courseName)}</td></tr>` : ''}
        <tr><td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Parcela</td><td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">#${data.parcelaNumero}</td></tr>
        <tr><td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Vencimento</td><td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatEmailDate(data.dataVencimento)}</td></tr>
        <tr><td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Valor da parcela</td><td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatEmailCurrency(data.valorParcela)}</td></tr>
        <tr><td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Valor pago</td><td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px; font-weight: bold; color: #16a34a;">${formatEmailCurrency(data.valorPago)}</td></tr>
        ${valorDiferente ? `<tr><td colspan="2" style="padding: 8px 12px; border: 1px solid #ddd; font-size: 11px; color: #6b7280; background: #fafafa;">O valor pago pode diferir do valor de referência da parcela (desconto, acordo ou valor da cobrança PIX/boleto).</td></tr>` : ''}
        <tr><td style="padding: 8px 12px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; font-size: 13px;">Data do pagamento</td><td style="padding: 8px 12px; border: 1px solid #ddd; font-size: 13px;">${formatEmailDate(data.dataPagamento)}</td></tr>
      </table>
      <div style="margin-top: 40px; text-align: center;">
        <div style="border-top: 1px solid #333; width: 280px; margin: 0 auto; padding-top: 8px;">
          <span style="font-size: 12px; color: #666;">${escapeHtml(school.name)}</span>
          ${data.responsavel ? `<br/><span style="font-size: 11px; color: #555;">Responsável: ${escapeHtml(data.responsavel)}</span>` : ''}
        </div>
      </div>
      <div style="margin-top: 24px; text-align: center; font-size: 10px; color: #999;">
        Documento gerado em ${new Date().toLocaleString('pt-BR')}
      </div>
    </div>
  `;
}

export function buildPixEmailHtml(data: {
  schoolName: string;
  schoolLogo?: string;
  studentName: string;
  courseName?: string;
  parcelaNumero: number;
  valor: number;
  dataVencimento?: string;
  expiresAt?: string;
  qrCode?: string;
  qrCodeText: string;
  txid?: string;
}) {
  const hasQrImage = Boolean(data.qrCode && data.qrCode.length > 100);
  const qrSrc = hasQrImage
    ? data.qrCode!.startsWith('data:')
      ? data.qrCode!
      : `data:image/png;base64,${data.qrCode}`
    : '';
  return `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 30px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 24px; border-bottom: 1px solid #e5e7eb; padding-bottom: 16px;">
        ${data.schoolLogo ? `<img src="${data.schoolLogo}" style="max-height: 64px; margin-bottom: 8px;" alt="" />` : ''}
        <h2 style="margin: 0; font-size: 18px; color: #1f2937;">${data.schoolName}</h2>
        <h3 style="margin: 6px 0 0; font-size: 16px; color: #059669; font-weight: bold;">COBRANÇA PIX GERADA</h3>
      </div>
      <p style="font-size: 14px; color: #374151; margin: 0 0 16px;">
        Olá, <strong>${data.studentName}</strong>! Geramos uma cobrança PIX referente à sua mensalidade.
      </p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        ${data.courseName ? `<tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold; width: 40%; font-size: 13px;">Curso</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb; font-size: 13px;">${data.courseName}</td></tr>` : ''}
        <tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold; font-size: 13px;">Parcela</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb; font-size: 13px;">#${data.parcelaNumero}</td></tr>
        <tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold; font-size: 13px;">Valor a pagar</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb; font-size: 14px; font-weight: bold; color: #059669;">${formatEmailCurrency(data.valor)}</td></tr>
        ${data.dataVencimento ? `<tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold; font-size: 13px;">Vencimento</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb; font-size: 13px;">${formatEmailDate(data.dataVencimento)}</td></tr>` : ''}
        ${data.expiresAt ? `<tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold; font-size: 13px;">Validade do PIX</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb; font-size: 13px; color: #b45309;">${formatEmailDate(data.expiresAt)}</td></tr>` : ''}
      </table>
      ${hasQrImage ? `<div style="text-align: center; margin: 24px 0;"><img src="${qrSrc}" alt="QR Code PIX" style="width: 240px; height: 240px; border: 2px solid #059669; border-radius: 12px; padding: 8px;" /></div>` : ''}
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 16px;">
        <p style="font-size: 13px; color: #14532d; margin: 0 0 8px;"><strong>PIX Copia e Cola:</strong></p>
        <code style="display: block; word-break: break-all; font-family: monospace; font-size: 12px; background: #fff; border: 1px solid #d1fae5; border-radius: 6px; padding: 10px;">${data.qrCodeText}</code>
      </div>
      <p style="font-size: 12px; color: #6b7280; margin: 20px 0 0;">Após o pagamento, sua parcela será baixada automaticamente.</p>
    </div>
  `;
}

export function buildBoletoEmailHtml(data: {
  schoolName: string;
  schoolLogo?: string;
  studentName: string;
  courseName?: string;
  parcelaNumero: number;
  valor: number;
  dataVencimento?: string;
  digitableLine: string;
  pdfUrl?: string;
  txid?: string;
}) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 30px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 24px; border-bottom: 1px solid #e5e7eb; padding-bottom: 16px;">
        ${data.schoolLogo ? `<img src="${data.schoolLogo}" style="max-height: 64px; margin-bottom: 8px;" alt="" />` : ''}
        <h2 style="margin: 0; font-size: 18px; color: #1f2937;">${data.schoolName}</h2>
        <h3 style="margin: 6px 0 0; font-size: 16px; color: #d97706; font-weight: bold;">BOLETO GERADO</h3>
      </div>
      <p style="font-size: 14px; color: #374151; margin: 0 0 16px;">Olá, <strong>${data.studentName}</strong>! Segue o boleto da sua mensalidade.</p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        ${data.courseName ? `<tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold;">Curso</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${data.courseName}</td></tr>` : ''}
        <tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold;">Parcela</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb;">#${data.parcelaNumero}</td></tr>
        <tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold;">Valor</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb; font-weight: bold; color: #d97706;">${formatEmailCurrency(data.valor)}</td></tr>
        ${data.dataVencimento ? `<tr><td style="padding: 8px 12px; border: 1px solid #e5e7eb; background: #f9fafb; font-weight: bold;">Vencimento</td><td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${formatEmailDate(data.dataVencimento)}</td></tr>` : ''}
      </table>
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 16px;">
        <p style="font-size: 13px; color: #92400e; margin: 0 0 8px;"><strong>Linha digitável:</strong></p>
        <code style="display: block; word-break: break-all; font-family: monospace; font-size: 12px; background: #fff; border: 1px solid #fcd34d; border-radius: 6px; padding: 10px;">${data.digitableLine}</code>
      </div>
      ${data.pdfUrl ? `<div style="margin-top: 16px;"><a href="${data.pdfUrl}" style="display: inline-block; background: #2563eb; color: #fff; padding: 10px 14px; border-radius: 8px; text-decoration: none; font-size: 13px; font-weight: 600;">Abrir boleto em PDF</a></div>` : ''}
    </div>
  `;
}
