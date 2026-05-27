/**
 * POST /api/financeiro/enviar-recibo
 * Envia e-mails financeiros via Resend (uma única função Vercel — limite Hobby).
 * Body.type:
 *   - "recibo" (padrão): recibo de pagamento
 *   - "pix": cobrança PIX (qrCodeText obrigatório)
 *   - "boleto": cobrança boleto (digitableLine obrigatório)
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getAuthPayload, jsonResponse } from '../../server/lib/requireAuth.js';
import { buildBoletoEmailHtml, buildPixEmailHtml } from '../../server/lib/financeEmailTemplates.js';

const RESEND_API_URL = 'https://api.resend.com/emails';

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

function formatDate(s: string) {
  if (!s) return '-';
  return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');
}

function buildReciboHtml(data: {
  schoolName: string;
  schoolLogo?: string;
  studentName: string;
  studentCpf?: string;
  courseName?: string;
  parcelaNumero: number;
  valorParcela: number;
  valorPago: number;
  dataPagamento: string;
  dataVencimento: string;
  responsavel?: string;
}) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 2px solid #333; border-radius: 8px;">
      <div style="text-align: center; margin-bottom: 24px; border-bottom: 2px solid #333; padding-bottom: 16px;">
        ${data.schoolLogo ? `<img src="${data.schoolLogo}" style="max-height: 60px; margin-bottom: 8px;" alt="" />` : ''}
        <h2 style="margin: 0; font-size: 18px; color: #333;">${data.schoolName}</h2>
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
          <span style="font-size: 12px; color: #666;">${data.schoolName}</span>
          ${data.responsavel ? `<br/><span style="font-size: 11px; color: #555; margin-top: 4px; display: block;">Responsável: ${data.responsavel}</span>` : ''}
        </div>
      </div>

      <div style="margin-top: 24px; text-align: center; font-size: 10px; color: #999;">
        Documento gerado em ${new Date().toLocaleString('pt-BR')}
      </div>
    </div>
  `;
}

type EmailType = 'recibo' | 'pix' | 'boleto';

async function loadSchoolAndSender(supabase: SupabaseClient) {
  const { data: schoolRow } = await supabase
    .from('school_settings')
    .select('name, logo_url')
    .limit(1)
    .maybeSingle();
  const schoolName = (schoolRow as { name?: string } | null)?.name || 'Instituição de Ensino';
  const schoolLogo = (schoolRow as { logo_url?: string } | null)?.logo_url || '';
  const { data: senderRow } = await supabase
    .from('notification_config')
    .select('value')
    .eq('key', 'sender_email')
    .maybeSingle();
  const configuredSender = (senderRow?.value as string) || '';
  const fromEmail = configuredSender || 'onboarding@resend.dev';
  const senderIsSandbox = !configuredSender || /onboarding@resend\.dev/i.test(fromEmail);
  return { schoolName, schoolLogo, fromEmail, senderIsSandbox };
}

async function sendResendEmail(
  resendKey: string,
  fromEmail: string,
  toEmail: string,
  subject: string,
  html: string,
  senderIsSandbox: boolean,
  successMessage: string
): Promise<Response> {
  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${resendKey}`,
    },
    body: JSON.stringify({ from: fromEmail, to: toEmail, subject, html }),
  });
  if (!res.ok) {
    const errText = await res.text();
    return jsonResponse({ error: `Erro ao enviar e-mail: ${errText}` }, 502);
  }
  const resendJson = await res.json().catch(() => ({} as Record<string, unknown>));
  const emailId = (resendJson as { id?: string }).id || null;
  const warning = senderIsSandbox
    ? 'Atenção: remetente "onboarding@resend.dev" (modo sandbox do Resend) só entrega para o e-mail dono da chave Resend. Configure um domínio verificado em Gestão → Notificadores.'
    : null;
  return jsonResponse({
    ok: true,
    message: successMessage,
    emailId,
    sender: fromEmail,
    senderIsSandbox,
    warning,
  });
}

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido' }, 405);
  }

  const auth = getAuthPayload(req);
  if (!auth) {
    return jsonResponse({ error: 'Token inválido ou ausente' }, 401);
  }
  const isStaff = ['admin', 'funcionario', 'coordenador', 'secretaria', 'professor'].includes(
    String(auth.role || '').toLowerCase()
  );

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return jsonResponse({ error: 'RESEND_API_KEY não configurada. Configure em Vercel → Settings → Environment Variables.' }, 500);
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return jsonResponse({ error: 'Supabase não configurado' }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }

  const emailType = String(body.type || 'recibo').toLowerCase() as EmailType;
  if (!['recibo', 'pix', 'boleto'].includes(emailType)) {
    return jsonResponse({ error: 'type inválido. Use: recibo, pix ou boleto.' }, 400);
  }

  const toEmail = String(body.toEmail || '')
    .trim()
    .toLowerCase();
  if (!toEmail || !toEmail.includes('@')) {
    return jsonResponse({ error: 'toEmail obrigatório e deve ser um e-mail válido' }, 400);
  }
  if (!isStaff) {
    const userEmail = (auth.email || '').trim().toLowerCase();
    if (userEmail !== toEmail) {
      return jsonResponse({ error: 'Alunos só podem enviar para o próprio e-mail' }, 403);
    }
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { schoolName, schoolLogo, fromEmail, senderIsSandbox } = await loadSchoolAndSender(supabase);

  if (emailType === 'pix') {
    const studentName = String(body.studentName || '');
    const parcelaNumero = Number(body.parcelaNumero);
    const valor = Number(body.valor);
    const qrCodeText = String(body.qrCodeText || '').trim();
    if (!studentName || !Number.isFinite(parcelaNumero) || !Number.isFinite(valor) || !qrCodeText) {
      return jsonResponse(
        { error: 'Campos obrigatórios (type=pix): studentName, parcelaNumero, valor, qrCodeText' },
        400
      );
    }
    if (!/^000201/.test(qrCodeText) || qrCodeText.length < 80) {
      return jsonResponse({ error: 'qrCodeText inválido (EMV esperado iniciando em 000201).' }, 400);
    }
    const html = buildPixEmailHtml({
      schoolName,
      schoolLogo,
      studentName,
      courseName: body.courseName ? String(body.courseName) : undefined,
      parcelaNumero,
      valor,
      dataVencimento: body.dataVencimento ? String(body.dataVencimento) : undefined,
      expiresAt: body.expiresAt ? String(body.expiresAt) : undefined,
      qrCode: body.qrCode ? String(body.qrCode) : undefined,
      qrCodeText,
      txid: body.txid ? String(body.txid) : undefined,
    });
    return sendResendEmail(
      resendKey,
      fromEmail,
      toEmail,
      `PIX para pagamento - Parcela #${parcelaNumero} - ${schoolName}`,
      html,
      senderIsSandbox,
      'Cobrança PIX enviada por e-mail com sucesso.'
    );
  }

  if (emailType === 'boleto') {
    const studentName = String(body.studentName || '');
    const parcelaNumero = Number(body.parcelaNumero);
    const valor = Number(body.valor);
    const digitableLine = String(body.digitableLine || '').trim();
    if (!studentName || !Number.isFinite(parcelaNumero) || !Number.isFinite(valor) || !digitableLine) {
      return jsonResponse(
        { error: 'Campos obrigatórios (type=boleto): studentName, parcelaNumero, valor, digitableLine' },
        400
      );
    }
    const html = buildBoletoEmailHtml({
      schoolName,
      schoolLogo,
      studentName,
      courseName: body.courseName ? String(body.courseName) : undefined,
      parcelaNumero,
      valor,
      dataVencimento: body.dataVencimento ? String(body.dataVencimento) : undefined,
      digitableLine,
      pdfUrl: body.pdfUrl ? String(body.pdfUrl) : undefined,
      txid: body.txid ? String(body.txid) : undefined,
    });
    return sendResendEmail(
      resendKey,
      fromEmail,
      toEmail,
      `Boleto para pagamento - Parcela #${parcelaNumero} - ${schoolName}`,
      html,
      senderIsSandbox,
      'Boleto enviado por e-mail com sucesso.'
    );
  }

  const studentName = String(body.studentName || '');
  const parcelaNumero = Number(body.parcelaNumero);
  const valorParcela = Number(body.valorParcela);
  const valorPago = Number(body.valorPago);
  const dataPagamento = String(body.dataPagamento || '');
  const dataVencimento = String(body.dataVencimento || '');
  if (
    !studentName ||
    !Number.isFinite(parcelaNumero) ||
    !Number.isFinite(valorParcela) ||
    !Number.isFinite(valorPago) ||
    !dataPagamento ||
    !dataVencimento
  ) {
    return jsonResponse(
      {
        error:
          'Campos obrigatórios (type=recibo): studentName, parcelaNumero, valorParcela, valorPago, dataPagamento, dataVencimento',
      },
      400
    );
  }

  const html = buildReciboHtml({
    schoolName,
    schoolLogo,
    studentName,
    studentCpf: body.studentCpf ? String(body.studentCpf) : undefined,
    courseName: body.courseName ? String(body.courseName) : undefined,
    parcelaNumero,
    valorParcela,
    valorPago,
    dataPagamento,
    dataVencimento,
    responsavel: body.responsavel ? String(body.responsavel) : undefined,
  });

  return sendResendEmail(
    resendKey,
    fromEmail,
    toEmail,
    `Recibo de Pagamento - Parcela #${parcelaNumero} - ${studentName}`,
    html,
    senderIsSandbox,
    'Recibo enviado por e-mail com sucesso.'
  );
}
