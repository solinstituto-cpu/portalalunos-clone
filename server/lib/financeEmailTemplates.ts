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
