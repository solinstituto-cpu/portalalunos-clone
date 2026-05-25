/**
 * POST /api/notifications/enviar-matricula
 * E-mail de congratulações na matrícula (template tipo `matricula` em notification_types).
 * Staff: qualquer destinatário. Aluno: só para o próprio e-mail (igual recibo).
 */
import { createClient } from '@supabase/supabase-js';
import { getAuthPayload } from '../../server/lib/requireAuth.js';
import { isOriginAllowed, jsonResponseCors, optionsResponse } from '../../server/lib/cors.js';
import { formatResendError } from '../../server/lib/resendErrors.js';
import { normalizeResendFrom } from '../../server/lib/resendFrom.js';
import { DEFAULT_MATRICULA_HTML } from '../../server/lib/matriculaDefaultHtml.js';

const RESEND_API_URL = 'https://api.resend.com/emails';

const STAFF_ROLES = ['admin', 'funcionario', 'coordenador', 'secretaria', 'professor'];

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Aceita modelos antigos com {{CHAVE}} → {chave} (mesmo conjunto do painel Notificadores). */
function normalizeLegacyBracePlaceholders(text: string): string {
  return text.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (_, key: string) => `{${key.toLowerCase()}}`);
}

function replacePlaceholders(text: string, data: Record<string, string>): string {
  let out = text;
  for (const [key, value] of Object.entries(data)) {
    const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\{${safeKey}\\}`, 'g'), value ?? '');
  }
  return out;
}

function looksLikeHtml(s: string): boolean {
  if (!s || typeof s !== 'string') return false;
  const t = s.trim();
  if (t.startsWith('<') || t.startsWith('&lt;')) return true;
  return /<\s*(table|tr|td|div|p|span|html|body|strong|br)/i.test(t);
}

function buildResendBody(body: string, bodyIsHtml: boolean): { text?: string; html?: string } {
  const useHtml = bodyIsHtml || looksLikeHtml(body);
  if (useHtml) return { html: body };
  return { text: body };
}

function getBasePathFromEnv(): string {
  const raw = (process.env.VITE_BASE_PATH ?? '/portalsolalunos/').replace(/\/+$/, '') || '/';
  return raw === '/' ? '' : (raw.startsWith('/') ? raw : `/${raw}`);
}

/** Link absoluto para /aluno (Origin do browser no envio automático, ou PORTAL_PUBLIC_URL / VITE_APP_URL). */
function resolvePortalAlunoUrl(req: Request): string {
  const origin = (req.headers.get('origin') || '').trim().replace(/\/$/, '');
  const base = getBasePathFromEnv();
  const pathAluno = base ? `${base}/aluno` : '/aluno';
  if (origin) return `${origin}${pathAluno}`;
  const pub = (process.env.PORTAL_PUBLIC_URL || process.env.VITE_APP_URL || '').trim().replace(/\/$/, '');
  if (pub) return `${pub}${pathAluno}`;
  return '#';
}

function subjectSafeValue(v: string): string {
  return v.replace(/\r?\n/g, ' ').trim();
}

function applyEscapeForHtmlBody(data: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  const skipHref = new Set(['link_portal', 'link_email_contato']);
  for (const [k, v] of Object.entries(data)) {
    if (skipHref.has(k)) out[k] = v;
    else out[k] = escapeHtml(v);
  }
  return out;
}

export async function OPTIONS(req: Request): Promise<Response> {
  return optionsResponse(req);
}

export async function POST(req: Request): Promise<Response> {
  if (!isOriginAllowed(req)) {
    return jsonResponseCors(req, { error: 'Origem não permitida' }, 403);
  }

  const auth = getAuthPayload(req);
  if (!auth) {
    return jsonResponseCors(req, { error: 'Token inválido ou ausente' }, 401);
  }

  const role = String(auth.role || '').toLowerCase();
  const isStaff = STAFF_ROLES.includes(role);

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return jsonResponseCors(req, { error: 'RESEND_API_KEY não configurada no servidor.' }, 500);
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return jsonResponseCors(req, { error: 'Supabase não configurado' }, 500);
  }

  let body: {
    toEmail?: string;
    nome_aluno?: string;
    nome_curso?: string;
    nome_turma?: string;
    data_matricula?: string;
  };
  try {
    body = await req.json();
  } catch {
    return jsonResponseCors(req, { error: 'Body JSON inválido' }, 400);
  }

  const toEmail = (body.toEmail || '').trim().toLowerCase();
  if (!toEmail || !toEmail.includes('@')) {
    return jsonResponseCors(req, { error: 'toEmail obrigatório e deve ser um e-mail válido' }, 400);
  }

  if (!isStaff) {
    const userEmail = (auth.email || '').trim().toLowerCase();
    if (userEmail !== toEmail) {
      return jsonResponseCors(req, { error: 'Você só pode enviar este e-mail para o próprio endereço cadastrado.' }, 403);
    }
  }

  const nomeAluno = (body.nome_aluno || '').trim();
  if (!nomeAluno) {
    return jsonResponseCors(req, { error: 'nome_aluno é obrigatório' }, 400);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: tpl, error: tplErr } = await supabase
    .from('notification_types')
    .select('subject_template, body_template, config, is_active')
    .eq('type', 'matricula')
    .eq('is_active', true)
    .maybeSingle();

  if (tplErr || !tpl) {
    return jsonResponseCors(req, {
      ok: true,
      skipped: true,
      message:
        'Nenhum aviso ativo do tipo Matrícula. Ative o modelo em Gestão → Notificadores ou execute supabase-notification-type-matricula.sql.',
    });
  }

  const cfg = (tpl.config || {}) as { body_is_html?: boolean };
  const dataMatricula =
    (body.data_matricula || '').trim() ||
    new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const { data: school } = await supabase
    .from('school_settings')
    .select('name, email, phone, coordinator_name')
    .maybeSingle();

  const emailContato = (school?.email || '').trim();
  const linkEmailContato = emailContato ? `mailto:${emailContato}` : '#';
  const nomeRemetente =
    (school?.coordinator_name || '').trim() || 'Secretaria Acadêmica';

  const varsRaw: Record<string, string> = {
    nome_aluno: nomeAluno,
    nome_curso: (body.nome_curso || '—').trim() || '—',
    nome_turma: (body.nome_turma || '—').trim() || '—',
    data_matricula: dataMatricula,
    nome_escola: (school?.name || '').trim() || '—',
    email_contato: emailContato || '—',
    link_email_contato: linkEmailContato,
    telefone_contato: (school?.phone || '').trim() || '—',
    nome_remetente: nomeRemetente,
    link_portal: resolvePortalAlunoUrl(req),
  };

  let rawBody = String(tpl.body_template || '').trim();
  const usedDefaultHtml = !rawBody;
  if (usedDefaultHtml) {
    rawBody = DEFAULT_MATRICULA_HTML;
  }

  const rawSubject = normalizeLegacyBracePlaceholders(
    String(tpl.subject_template || 'Bem-vindo(a), {nome_aluno}! — Matrícula confirmada')
  );
  rawBody = normalizeLegacyBracePlaceholders(rawBody);

  const templateLooksHtml = usedDefaultHtml || Boolean(cfg.body_is_html) || looksLikeHtml(rawBody);

  const subjectData = Object.fromEntries(Object.entries(varsRaw).map(([k, v]) => [k, subjectSafeValue(v)]));
  const subject = replacePlaceholders(rawSubject, subjectData);

  const bodyData = templateLooksHtml ? applyEscapeForHtmlBody(varsRaw) : varsRaw;
  const bodyText = replacePlaceholders(rawBody, bodyData);
  const bodyIsHtml = templateLooksHtml || looksLikeHtml(bodyText);

  const { data: senderRow } = await supabase.from('notification_config').select('value').eq('key', 'sender_email').maybeSingle();
  const fromEmail = normalizeResendFrom(
    (senderRow?.value as string) || process.env.RESEND_FROM_EMAIL || '',
    (varsRaw.nome_escola || 'Sol Instituto Terapêutico').trim()
  );

  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${resendKey}`,
    },
    body: JSON.stringify({
      from: fromEmail,
      to: toEmail,
      subject,
      ...buildResendBody(bodyText, bodyIsHtml),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    return jsonResponseCors(req, { error: formatResendError(errText, { from: fromEmail }) }, 502);
  }

  return jsonResponseCors(req, { ok: true, message: 'E-mail de matrícula enviado.' });
}
