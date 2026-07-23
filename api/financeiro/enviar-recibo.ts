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
import {
  buildBoletoEmailHtml,
  buildPixEmailHtml,
  buildReciboHtml,
  type SchoolReciboInfo,
} from '../../server/lib/financeEmailTemplates.js';
import {
  fetchPaymentLinkByToken,
  generatePaymentLinkToken,
  isParcelaAlreadyPaid,
  paymentLinkToPublicPayload,
} from '../../server/lib/paymentLink.js';

const RESEND_API_URL = 'https://api.resend.com/emails';

type EmailType =
  | 'recibo'
  | 'pix'
  | 'boleto'
  | 'payment_link_create'
  | 'payment_link_info';

async function loadSchoolAndSender(supabase: SupabaseClient) {
  const { data: schoolRow } = await supabase
    .from('school_settings')
    .select('name, logo_url, cnpj, address, city, state, phone, email')
    .limit(1)
    .maybeSingle();
  const row = schoolRow as {
    name?: string;
    logo_url?: string;
    cnpj?: string;
    address?: string;
    city?: string;
    state?: string;
    phone?: string;
    email?: string;
  } | null;
  const school: SchoolReciboInfo = {
    name: row?.name || 'Instituição de Ensino',
    logoUrl: row?.logo_url || '',
    cnpj: row?.cnpj || '',
    address: row?.address || '',
    city: row?.city || '',
    state: row?.state || '',
    phone: row?.phone || '',
    email: row?.email || '',
  };
  const { data: senderRow } = await supabase
    .from('notification_config')
    .select('value')
    .eq('key', 'sender_email')
    .maybeSingle();
  const configuredSender = (senderRow?.value as string) || '';
  const fromEmail = configuredSender || 'onboarding@resend.dev';
  const senderIsSandbox = !configuredSender || /onboarding@resend\.dev/i.test(fromEmail);
  return { school, fromEmail, senderIsSandbox };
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
  if (!['recibo', 'pix', 'boleto', 'payment_link_create', 'payment_link_info'].includes(emailType)) {
    return jsonResponse({ error: 'type inválido.' }, 400);
  }

  const auth = getAuthPayload(req);
  const isStaff = auth
    ? ['admin', 'administrador', 'funcionario', 'coordenador', 'secretaria', 'professor'].includes(String(auth.role || '').toLowerCase())
    : false;

  if (emailType === 'payment_link_info') {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const token = String(body.token || '').trim();
    const fetched = await fetchPaymentLinkByToken(supabase, token);
    if (!fetched.ok) return jsonResponse({ error: fetched.error }, fetched.status);
    const row = fetched.row;
    const alreadyPaid = await isParcelaAlreadyPaid(
      supabase,
      row.student_id,
      row.enrollment_id,
      row.parcela_numero
    );
    const { data: school } = await supabase
      .from('school_settings')
      .select('name, logo_url')
      .limit(1)
      .maybeSingle();
    return jsonResponse(paymentLinkToPublicPayload(row, school || {}, alreadyPaid), 200);
  }

  if (emailType === 'payment_link_create') {
    if (!auth || !isStaff) return jsonResponse({ error: 'Acesso restrito a staff' }, 403);
    const studentId = String(body.studentId || '').trim();
    const studentEmail = String(body.studentEmail || '').trim();
    const parcelaNumero = Number(body.parcelaNumero);
    const valor = Number(body.valor);
    if (!studentId || !studentEmail || !Number.isFinite(parcelaNumero) || !Number.isFinite(valor) || valor <= 0) {
      return jsonResponse(
        { error: 'Campos obrigatórios: studentId, studentEmail, parcelaNumero, valor' },
        400
      );
    }
    const enrollmentId = body.enrollmentId ? String(body.enrollmentId).trim() : null;
    const token = generatePaymentLinkToken();
    const expiresInDays = Number(body.expiresInDays ?? 30);
    const expiresAt = Number.isFinite(expiresInDays) && expiresInDays > 0
      ? new Date(Date.now() + expiresInDays * 86400000).toISOString()
      : null;
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { error } = await supabase.from('parcela_payment_links').insert({
      token,
      enrollment_id: enrollmentId,
      student_id: studentId,
      parcela_numero: parcelaNumero,
      valor_cobranca: Math.round(valor * 100) / 100,
      valor_cheio: body.valorCheio != null ? Math.round(Number(body.valorCheio) * 100) / 100 : null,
      desconto: body.desconto != null ? Math.round(Number(body.desconto) * 100) / 100 : null,
      data_vencimento: body.dataVencimento ? String(body.dataVencimento) : null,
      course_name: body.courseName ? String(body.courseName) : null,
      student_display_name: body.studentName ? String(body.studentName) : null,
      student_email: studentEmail,
      created_by: auth.userId || null,
      expires_at: expiresAt,
    });
    if (error) return jsonResponse({ error: `Erro ao criar link: ${error.message}` }, 500);
    let originAndBase = '';
    const referer = req.headers.get('referer');
    if (referer) {
      try {
        const refUrl = new URL(referer);
        if (refUrl.hostname === 'solinstituto.com.br' || refUrl.hostname === 'www.solinstituto.com.br') {
          if (refUrl.pathname.includes('/portalsolalunos')) {
            originAndBase = `https://${refUrl.hostname}/portalsolalunos`;
          } else {
            originAndBase = `https://${refUrl.hostname}`;
          }
        } else {
          originAndBase = refUrl.origin;
        }
      } catch {
        /* ignore */
      }
    }
    if (!originAndBase) {
      const appUrl = (process.env.PORTAL_PUBLIC_URL || process.env.VITE_APP_URL || 'https://solinstituto.com.br').replace(/\/+$/, '');
      const basePathRaw = (process.env.VITE_BASE_PATH || '/portalsolalunos/').trim();
      const basePath = basePathRaw.replace(/^\/+|\/+$/g, '');
      originAndBase = basePath ? `${appUrl}/${basePath}` : appUrl;
    }
    const payUrl = `${originAndBase}/?pagar=${encodeURIComponent(token)}`;
    return jsonResponse({ ok: true, token, url: payUrl, expiresAt }, 200);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { school, fromEmail, senderIsSandbox } = await loadSchoolAndSender(supabase);
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return jsonResponse({ error: 'RESEND_API_KEY não configurada. Configure em Vercel → Settings → Environment Variables.' }, 500);
  }
  if (!auth) return jsonResponse({ error: 'Token inválido ou ausente' }, 401);
  const toEmail = String(body.toEmail || '').trim().toLowerCase();
  if (!toEmail || !toEmail.includes('@')) {
    return jsonResponse({ error: 'toEmail obrigatório e deve ser um e-mail válido' }, 400);
  }
  if (!isStaff) {
    const userEmail = (auth.email || '').trim().toLowerCase();
    if (userEmail !== toEmail) return jsonResponse({ error: 'Alunos só podem enviar para o próprio e-mail' }, 403);
  }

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
      schoolName: school.name,
      schoolLogo: school.logoUrl,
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
      `PIX para pagamento - Parcela #${parcelaNumero} - ${school.name}`,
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
      schoolName: school.name,
      schoolLogo: school.logoUrl,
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
      `Boleto para pagamento - Parcela #${parcelaNumero} - ${school.name}`,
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

  const html = buildReciboHtml(school, {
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
