/**
 * POST /api/notifications/test-envio
 * Envia um e-mail de teste com o modelo do tipo de aviso (placeholders com dados fictícios).
 * Body: { notificationTypeId: string, toEmail: string }
 */
import { createClient } from '@supabase/supabase-js';
import { requireStaff } from '../../server/lib/requireAuth.js';
import { jsonResponseCors, optionsResponse } from '../../server/lib/cors.js';
import { formatResendError } from '../../server/lib/resendErrors.js';
import { normalizeResendFrom } from '../../server/lib/resendFrom.js';
import { DEFAULT_MATRICULA_HTML } from '../../server/lib/matriculaDefaultHtml.js';

const RESEND_API_URL = 'https://api.resend.com/emails';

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

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

function getBasePathFromEnv(): string {
  const raw = (process.env.VITE_BASE_PATH ?? '/portalsolalunos/').replace(/\/+$/, '') || '/';
  return raw === '/' ? '' : (raw.startsWith('/') ? raw : `/${raw}`);
}

function resolvePortalAlunoUrl(req: Request): string {
  const origin = (req.headers.get('origin') || '').trim().replace(/\/$/, '');
  const base = getBasePathFromEnv();
  const pathAluno = base ? `${base}/aluno` : '/aluno';
  if (origin) return `${origin}${pathAluno}`;
  const pub = (process.env.PORTAL_PUBLIC_URL || process.env.VITE_APP_URL || '').trim().replace(/\/$/, '');
  if (pub) return `${pub}${pathAluno}`;
  return 'https://exemplo.com/aluno';
}

/** Mesmos exemplos do painel Notificadores (pré-visualização). */
const TEST_PLACEHOLDERS: Record<string, string> = {
  nome_aluno: 'Maria Silva (teste)',
  nome_curso: 'Massagem terapêutica integrativa',
  nome_turma: 'Turma A — manhã',
  data_matricula: '09/05/2026',
  quantidade_faltas: '5',
  nome_evento: 'Recesso de julho',
  data_inicio: '01/07/2026',
  data_fim: '31/07/2026',
  descricao: 'Período de recesso escolar — e-mail de teste.',
  parcelas_em_atraso: '2',
  parcelas_vencendo: '1',
  total_devido: 'R$ 1.250,00',
  detalhes_parcelas:
    '<table style="border-collapse:collapse;width:100%;max-width:480px;font-size:13px"><thead><tr style="background:#f1f5f9"><th style="border:1px solid #e2e8f0;padding:8px;text-align:left">Parcela</th><th style="border:1px solid #e2e8f0;padding:8px">Vencimento</th><th style="border:1px solid #e2e8f0;padding:8px">Valor</th><th style="border:1px solid #e2e8f0;padding:8px">Status</th></tr></thead><tbody>' +
    '<tr><td style="border:1px solid #e2e8f0;padding:8px">3/12</td><td style="border:1px solid #e2e8f0;padding:8px">05/05/2026</td><td style="border:1px solid #e2e8f0;padding:8px">R$ 450,00</td><td style="border:1px solid #e2e8f0;padding:8px">Atraso</td></tr>' +
    '<tr><td style="border:1px solid #e2e8f0;padding:8px">4/12</td><td style="border:1px solid #e2e8f0;padding:8px">12/05/2026</td><td style="border:1px solid #e2e8f0;padding:8px">R$ 450,00</td><td style="border:1px solid #e2e8f0;padding:8px">A vencer</td></tr></tbody></table>',
};

export async function OPTIONS(req: Request): Promise<Response> {
  return optionsResponse(req);
}

export async function POST(req: Request): Promise<Response> {
  const auth = requireStaff(req);
  if (!auth.ok) {
    return jsonResponseCors(req, auth.body, auth.status);
  }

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
    notificationTypeId?: string;
    toEmail?: string;
    /** true = envio real de matrícula (sem prefixo [TESTE], dados do aluno) */
    producao?: boolean;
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

  const notificationTypeId = (body.notificationTypeId || '').trim();
  const toEmail = (body.toEmail || '').trim().toLowerCase();
  const isProducao = Boolean(body.producao);
  if (!notificationTypeId) {
    return jsonResponseCors(req, { error: 'notificationTypeId é obrigatório' }, 400);
  }
  if (!toEmail || !toEmail.includes('@')) {
    return jsonResponseCors(req, { error: 'Informe um e-mail válido' }, 400);
  }
  if (isProducao && !(body.nome_aluno || '').trim()) {
    return jsonResponseCors(req, { error: 'nome_aluno é obrigatório no envio de produção' }, 400);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: row, error: rowErr } = await supabase
    .from('notification_types')
    .select('id, name, type, subject_template, body_template, config')
    .eq('id', notificationTypeId)
    .maybeSingle();

  if (rowErr || !row) {
    return jsonResponseCors(req, { error: 'Tipo de aviso não encontrado.' }, 404);
  }

  const cfg = (row.config || {}) as { body_is_html?: boolean };
  const rawSubject = normalizeLegacyBracePlaceholders(String(row.subject_template || '(Sem assunto)'));
  let rawBody = normalizeLegacyBracePlaceholders(String(row.body_template || ''));

  const { data: schoolSettings } = await supabase
    .from('school_settings')
    .select('name, email, phone, coordinator_name')
    .maybeSingle();

  const emailContato = (schoolSettings?.email || '').trim();
  const linkEmailContato = emailContato ? `mailto:${emailContato}` : '#';
  const nomeRemetente = (schoolSettings?.coordinator_name || '').trim() || 'Secretaria Acadêmica';
  const schoolName = (schoolSettings?.name || '').trim() || 'Sol Instituto Terapêutico';

  const dataMatricula =
    (body.data_matricula || '').trim() ||
    new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const varsRaw: Record<string, string> = isProducao
    ? {
        nome_aluno: (body.nome_aluno || '').trim(),
        nome_curso: (body.nome_curso || '—').trim() || '—',
        nome_turma: (body.nome_turma || '—').trim() || '—',
        data_matricula: dataMatricula,
        nome_escola: schoolName || '—',
        email_contato: emailContato || '—',
        link_email_contato: linkEmailContato,
        telefone_contato: (schoolSettings?.phone || '').trim() || '—',
        nome_remetente: nomeRemetente,
        link_portal: resolvePortalAlunoUrl(req),
      }
    : {
        ...TEST_PLACEHOLDERS,
        nome_escola: schoolName || 'Escola (teste)',
        email_contato: emailContato || '—',
        link_email_contato: linkEmailContato,
        telefone_contato: (schoolSettings?.phone || '').trim() || '—',
        nome_remetente: nomeRemetente,
        link_portal: resolvePortalAlunoUrl(req),
      };

  if (!rawBody.trim()) {
    rawBody = isProducao && row.type === 'matricula'
      ? DEFAULT_MATRICULA_HTML
      : '<p>Este modelo não tem corpo definido. Edite o aviso em Notificadores e salve um texto ou HTML.</p>';
  }

  const templateLooksHtml = Boolean(cfg.body_is_html) || looksLikeHtml(rawBody) || (isProducao && row.type === 'matricula' && !String(row.body_template || '').trim());
  const subjectData = Object.fromEntries(Object.entries(varsRaw).map(([k, v]) => [k, subjectSafeValue(v)]));
  const subject = isProducao
    ? replacePlaceholders(rawSubject, subjectData)
    : `[TESTE] ${replacePlaceholders(rawSubject, subjectData)}`;
  const bodyData = templateLooksHtml ? applyEscapeForHtmlBody(varsRaw) : varsRaw;
  const bodyText = replacePlaceholders(rawBody, bodyData);
  const bodyIsHtml = templateLooksHtml || looksLikeHtml(bodyText);

  const { data: senderRow } = await supabase.from('notification_config').select('value').eq('key', 'sender_email').maybeSingle();
  const fromEmail = normalizeResendFrom(
    (senderRow?.value as string) || process.env.RESEND_FROM_EMAIL || '',
    schoolName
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

  return jsonResponseCors(req, {
    ok: true,
    message: isProducao
      ? `E-mail de matrícula enviado para ${toEmail}.`
      : `E-mail de teste enviado para ${toEmail} (modelo: ${row.name}). Remetente: ${fromEmail}`,
  });
}
