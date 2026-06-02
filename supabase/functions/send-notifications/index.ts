// Supabase Edge Function: send-notifications
// Envia e-mails dos Notificadores usando Resend.
// Secrets necessários: RESEND_API_KEY (criar em Supabase Dashboard → Edge Functions → Secrets)
// Opcional: NOTIFICATION_CRON_SECRET (para chamadas via cron externo)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_URL = "https://api.resend.com/emails";

interface NotificationType {
  id: string;
  name: string;
  type: string;
  description?: string;
  config: Record<string, unknown>;
  subject_template: string;
  body_template: string;
  is_active: boolean;
  is_system: boolean;
}

interface Student {
  id: string;
  name: string;
  email: string;
  birth_date?: string | null; // Postgres date pode vir como string "YYYY-MM-DD" ou ISO
}

/** Normaliza birth_date (string ou Date do banco) para "YYYY-MM-DD" para comparar mês-dia. */
function toYyyyMmDd(bd: string | Date | null | undefined): string {
  if (bd == null) return "";
  if (typeof bd === "string") {
    const trimmed = bd.trim();
    if (trimmed.length >= 10) return trimmed.slice(0, 10);
    return "";
  }
  try {
    return new Date(bd).toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

/** Retorna a data de "hoje" no fuso do Brasil (America/Sao_Paulo, UTC-3) para aniversários. */
function todayBrazil(): string {
  const d = new Date();
  const br = new Date(d.getTime() - 3 * 60 * 60 * 1000);
  const y = br.getUTCFullYear();
  const m = br.getUTCMonth() + 1;
  const day = br.getUTCDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

interface AttendanceRow {
  student_id: string;
  status: string;
}

interface Holiday {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  description?: string;
  type: string;
}

interface EnrollmentRow {
  id: string;
  student_id: string;
  course_id: string;
  num_parcelas?: number;
  data_vencimento?: string;
  data_inicio_prevista?: string;
  valor_com_desconto?: number;
  valor_sem_desconto?: number;
  valor_matricula?: number;
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + "T12:00:00");
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function formatCurrencyBr(v: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
}

function replacePlaceholders(text: string, data: Record<string, string>): string {
  let out = text;
  for (const [key, value] of Object.entries(data)) {
    out = out.replace(new RegExp(`\\{${key}\\}`, "g"), value ?? "");
  }
  return out;
}

/** Gera versão texto puro a partir de HTML (para fallback no e-mail). */
function htmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Monta o payload do corpo para a Resend: html e/ou text conforme config. */
function buildResendBody(body: string, bodyIsHtml: boolean): { text?: string; html?: string } {
  const useHtml = bodyIsHtml || looksLikeHtml(body);
  if (useHtml) {
    const html = unescapeHtmlEntities(body);
    return { html: html };
  }
  return { text: body };
}

/** Desfaz entidades HTML comuns (ex.: &lt; &gt; &amp;) para o corpo enviado como html. */
function unescapeHtmlEntities(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** Detecta se o conteúdo parece HTML (para enviar como html mesmo se body_is_html não foi salvo). */
function looksLikeHtml(s: string): boolean {
  if (!s || typeof s !== "string") return false;
  const t = s.trim();
  if (t.startsWith("<") || t.startsWith("&lt;")) return true;
  return /<\s*(table|tr|td|div|p|span|html|body|strong|br)/i.test(t) ||
    /&lt;\s*(table|tr|td|div|p)/i.test(t);
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, apikey, x-client-info, x-cron-secret, x-test-date, x-portal-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const STAFF_ROLES = ["admin", "funcionario", "coordenador", "secretaria", "professor"];

const DEFAULT_MATRICULA_HTML = `<p>Olá, <strong>{nome_aluno}</strong>!</p>
<p>Sua matrícula em <strong>{nome_curso}</strong> — turma <strong>{nome_turma}</strong> foi confirmada em {data_matricula}.</p>
<p>{nome_escola} — contato: {email_contato} | {telefone_contato}</p>
<p><a href="{link_portal}">Acessar o portal do aluno</a></p>`;

interface JwtPayload {
  userId?: string;
  role?: string;
  email?: string;
  exp?: number;
}

function jsonCors(body: object, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function base64UrlEncode(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function verifyPortalJwt(token: string, secret: string): Promise<JwtPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const signingInput = `${headerB64}.${payloadB64}`;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signingInput));
    if (sigB64 !== base64UrlEncode(new Uint8Array(sig))) return null;
    const payloadJson = atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(payloadJson) as JwtPayload;
    if (payload.exp != null && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function normalizeLegacyBracePlaceholders(text: string): string {
  return text.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (_, key: string) => `{${key.toLowerCase()}}`);
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolvePortalAlunoUrl(req: Request): string {
  const origin = (req.headers.get("origin") || "").trim().replace(/\/$/, "");
  const base = (Deno.env.get("VITE_BASE_PATH") ?? "/portalsolalunos/").replace(/\/+$/, "") || "/";
  const pathAluno = base === "/" ? "/aluno" : `${base.startsWith("/") ? base : `/${base}`}/aluno`;
  if (origin) return `${origin}${pathAluno}`;
  const pub = (Deno.env.get("PORTAL_PUBLIC_URL") || Deno.env.get("VITE_APP_URL") || "").trim().replace(/\/$/, "");
  if (pub) return `${pub}${pathAluno}`;
  return "https://solinstituto.com.br/portalsolalunos/aluno";
}

/** E-mail manual de matrícula (botão em Usuários). Usa a função já publicada como clever-worker. */
async function handleEnviarMatricula(req: Request, body: Record<string, unknown>, portalToken: string): Promise<Response> {
  const jwtSecret = Deno.env.get("JWT_SECRET") || "";
  if (!jwtSecret) {
    return jsonCors({ error: "JWT_SECRET não configurado na Edge Function (Secrets do Supabase)." }, 500);
  }
  const auth = await verifyPortalJwt(portalToken, jwtSecret);
  if (!auth) {
    return jsonCors({ error: "Sessão inválida ou expirada. Saia e entre de novo." }, 401);
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) {
    return jsonCors({ error: "RESEND_API_KEY não configurada." }, 500);
  }

  const toEmail = String(body.toEmail || "").trim().toLowerCase();
  if (!toEmail.includes("@")) {
    return jsonCors({ error: "toEmail inválido" }, 400);
  }

  const role = String(auth.role || "").toLowerCase();
  if (!STAFF_ROLES.includes(role)) {
    const userEmail = (auth.email || "").trim().toLowerCase();
    if (userEmail !== toEmail) {
      return jsonCors({ error: "Só é permitido enviar para o próprio e-mail." }, 403);
    }
  }

  const nomeAluno = String(body.nome_aluno || "").trim();
  if (!nomeAluno) {
    return jsonCors({ error: "nome_aluno é obrigatório" }, 400);
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: tpl, error: tplErr } = await supabase
    .from("notification_types")
    .select("subject_template, body_template, config, is_active")
    .eq("type", "matricula")
    .eq("is_active", true)
    .maybeSingle();

  if (tplErr || !tpl) {
    return jsonCors({
      ok: true,
      skipped: true,
      message: "Aviso de matrícula inativo. Ative em Gestão → Notificadores.",
    });
  }

  const cfg = (tpl.config || {}) as { body_is_html?: boolean };
  const dataMatricula =
    String(body.data_matricula || "").trim() ||
    new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

  const { data: school } = await supabase
    .from("school_settings")
    .select("name, email, phone, coordinator_name")
    .maybeSingle();

  const emailContato = (school?.email || "").trim();
  const varsRaw: Record<string, string> = {
    nome_aluno: nomeAluno,
    nome_curso: String(body.nome_curso || "—").trim() || "—",
    nome_turma: String(body.nome_turma || "—").trim() || "—",
    data_matricula: dataMatricula,
    nome_escola: (school?.name || "").trim() || "—",
    email_contato: emailContato || "—",
    link_email_contato: emailContato ? `mailto:${emailContato}` : "#",
    telefone_contato: (school?.phone || "").trim() || "—",
    nome_remetente: (school?.coordinator_name || "").trim() || "Secretaria Acadêmica",
    link_portal: resolvePortalAlunoUrl(req),
  };

  let rawBody = String(tpl.body_template || "").trim();
  const usedDefaultHtml = !rawBody;
  if (usedDefaultHtml) rawBody = DEFAULT_MATRICULA_HTML;

  const rawSubject = normalizeLegacyBracePlaceholders(
    String(tpl.subject_template || "Bem-vindo(a), {nome_aluno}! — Matrícula confirmada")
  );
  rawBody = normalizeLegacyBracePlaceholders(rawBody);
  const templateLooksHtml = usedDefaultHtml || Boolean(cfg.body_is_html) || looksLikeHtml(rawBody);

  const subject = replacePlaceholders(
    rawSubject,
    Object.fromEntries(Object.entries(varsRaw).map(([k, v]) => [k, v.replace(/\r?\n/g, " ").trim()]))
  );

  const bodyData = templateLooksHtml
    ? Object.fromEntries(
        Object.entries(varsRaw).map(([k, v]) => [
          k,
          k === "link_portal" || k === "link_email_contato" ? v : escapeHtml(v),
        ])
      )
    : varsRaw;
  const bodyText = replacePlaceholders(rawBody, bodyData);
  const bodyIsHtml = templateLooksHtml || looksLikeHtml(bodyText);

  const { data: senderRow } = await supabase
    .from("notification_config")
    .select("value")
    .eq("key", "sender_email")
    .maybeSingle();
  const fromEmail = (senderRow?.value as string) || "onboarding@resend.dev";

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
    body: JSON.stringify({
      from: fromEmail,
      to: toEmail,
      subject,
      ...buildResendBody(bodyText, bodyIsHtml),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    return jsonCors({ error: errText.slice(0, 300) || "Falha ao enviar e-mail (Resend)." }, 502);
  }

  return jsonCors({ ok: true, message: "E-mail de matrícula enviado." });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const portalToken = (req.headers.get("x-portal-token") || "").trim();
  let bodyJson: Record<string, unknown> = {};
  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      bodyJson = (await req.json()) as Record<string, unknown>;
    } catch {
      bodyJson = {};
    }
  }

  const isMatriculaRequest =
    portalToken &&
    (bodyJson.action === "enviar_matricula" ||
      (typeof bodyJson.toEmail === "string" && typeof bodyJson.nome_aluno === "string"));

  if (isMatriculaRequest) {
    return handleEnviarMatricula(req, bodyJson, portalToken);
  }

  const authHeader = req.headers.get("Authorization");
  const cronSecret = Deno.env.get("NOTIFICATION_CRON_SECRET");
  const hasAuth = authHeader?.startsWith("Bearer ");
  const hasCronSecret = cronSecret && req.headers.get("X-Cron-Secret") === cronSecret;
  if (!hasAuth && !hasCronSecret) {
    return jsonCors({ error: "Não autorizado" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) {
    return new Response(JSON.stringify({ error: "RESEND_API_KEY não configurada. Defina em Edge Function → Secrets." }), { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const results: { type: string; sent: number; errors: string[]; found?: number; today?: string }[] = [];

  // Data "hoje" para aniversários: pode ser sobrescrita por header de teste (YYYY-MM-DD)
  const testDateHeader = req.headers.get("X-Test-Date")?.trim();
  const effectiveToday = testDateHeader && /^\d{4}-\d{2}-\d{2}$/.test(testDateHeader)
    ? testDateHeader
    : todayBrazil();

  // Remetente
  const { data: configRow } = await supabase.from("notification_config").select("value").eq("key", "sender_email").maybeSingle();
  const fromEmail = (configRow?.value as string) || "onboarding@resend.dev";

  // Tipos ativos
  const { data: types, error: typesError } = await supabase
    .from("notification_types")
    .select("*")
    .eq("is_active", true)
    .order("type");
  if (typesError || !types?.length) {
    return new Response(JSON.stringify({ message: "Nenhum tipo de notificação ativo.", results: [] }), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } });
  }

  for (const row of types as unknown as NotificationType[]) {
    const item = {
      ...row,
      config: (row.config || {}) as Record<string, unknown>,
    };
    const errors: string[] = [];
    let sent = 0;

    if (item.type === "frequencia") {
      const faltasMin = Number(item.config.faltas_min ?? 3);
      const { data: attendance } = await supabase.from("attendance").select("student_id, user_id, status").eq("status", "ausente");
      const countByStudent: Record<string, number> = {};
      for (const a of attendance || []) {
        const id = (a as AttendanceRow & { user_id?: string }).student_id || (a as AttendanceRow & { user_id?: string }).user_id;
        if (id) countByStudent[id] = (countByStudent[id] || 0) + 1;
      }
      const toNotify = Object.entries(countByStudent).filter(([, n]) => n > faltasMin).map(([id]) => id);
      if (toNotify.length === 0) continue;
      const { data: students } = await supabase.from("students").select("id, name, email").in("id", toNotify);
      for (const s of students || []) {
        const st = s as Student;
        if (!st.email) continue;
        const subject = replacePlaceholders(item.subject_template, { nome_aluno: st.name, quantidade_faltas: String(countByStudent[st.id] || 0) });
        const body = replacePlaceholders(item.body_template, { nome_aluno: st.name, quantidade_faltas: String(countByStudent[st.id] || 0) });
        const bodyIsHtml = Boolean(item.config.body_is_html);
        const res = await fetch(RESEND_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
          body: JSON.stringify({ from: fromEmail, to: st.email, subject, ...buildResendBody(body, bodyIsHtml) }),
        });
        if (!res.ok) errors.push(`${st.email}: ${await res.text()}`);
        else sent++;
      }
      results.push({ type: item.name, sent, errors });
    } else if (item.type === "aniversario") {
      const today = effectiveToday;
      const mmdd = `${today.slice(5, 7)}-${today.slice(8, 10)}`;
      const byEmail = new Map<string, { name: string; email: string }>();

      // Alunos com birth_date hoje (tabela students)
      const { data: students } = await supabase.from("students").select("id, name, email, birth_date").not("email", "is", null);
      for (const s of students || []) {
        const st = s as Student;
        const bdStr = toYyyyMmDd(st.birth_date);
        if (!bdStr || !st.email) continue;
        const m = bdStr.slice(5, 7);
        const d = bdStr.slice(8, 10);
        if (`${m}-${d}` === mmdd) byEmail.set(st.email, { name: st.name, email: st.email });
      }

      // Usuários com birth_date hoje (tabela users) — todos os perfis
      const { data: usersRows } = await supabase.from("users").select("id, name, email, birth_date").not("email", "is", null);
      for (const u of usersRows || []) {
        const row = u as { id: string; name: string; email: string; birth_date?: string | null };
        const bdStr = toYyyyMmDd(row.birth_date);
        if (!bdStr || !row.email) continue;
        const m = bdStr.slice(5, 7);
        const d = bdStr.slice(8, 10);
        if (`${m}-${d}` === mmdd && !byEmail.has(row.email)) byEmail.set(row.email, { name: row.name, email: row.email });
      }

      const foundCount = byEmail.size;
      const bodyIsHtml = Boolean(item.config.body_is_html);
      for (const { name, email } of byEmail.values()) {
        const subject = replacePlaceholders(item.subject_template, { nome_aluno: name });
        const body = replacePlaceholders(item.body_template, { nome_aluno: name });
        const res = await fetch(RESEND_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
          body: JSON.stringify({ from: fromEmail, to: email, subject, ...buildResendBody(body, bodyIsHtml) }),
        });
        if (!res.ok) errors.push(`${email}: ${await res.text()}`);
        else sent++;
      }
      results.push({ type: item.name, sent, errors, found: foundCount, today });
    } else if (item.type === "feriados_ferias") {
      const diasAntes = Number(item.config.dias_antes ?? 7);
      const limitDate = new Date();
      limitDate.setDate(limitDate.getDate() + diasAntes);
      const limitStr = limitDate.toISOString().slice(0, 10);
      const { data: holidays } = await supabase
        .from("holidays")
        .select("id, name, start_date, end_date, description, type")
        .gte("start_date", new Date().toISOString().slice(0, 10))
        .lte("start_date", limitStr);
      if (!holidays?.length) continue;
      const { data: students } = await supabase.from("students").select("id, name, email").not("email", "is", null);
      for (const h of holidays as Holiday[]) {
        const dataInicio = h.start_date ? new Date(h.start_date).toLocaleDateString("pt-BR") : "";
        const dataFim = h.end_date ? new Date(h.end_date).toLocaleDateString("pt-BR") : "";
        const nomeEvento = h.name || "Feriado/Férias";
        const descricao = h.description || "";
        const bodyIsHtml = Boolean(item.config.body_is_html);
        for (const st of (students || []) as Student[]) {
          if (!st.email) continue;
          const subject = replacePlaceholders(item.subject_template, {
            nome_aluno: st.name,
            nome_evento: nomeEvento,
            data_inicio: dataInicio,
            data_fim: dataFim,
            descricao,
          });
          const body = replacePlaceholders(item.body_template, {
            nome_aluno: st.name,
            nome_evento: nomeEvento,
            data_inicio: dataInicio,
            data_fim: dataFim,
            descricao,
          });
          const res = await fetch(RESEND_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
            body: JSON.stringify({ from: fromEmail, to: st.email, subject, ...buildResendBody(body, bodyIsHtml) }),
          });
          if (!res.ok) errors.push(`${st.email}: ${await res.text()}`);
          else sent++;
        }
      }
      results.push({ type: item.name, sent, errors });
    } else if (item.type === "financeiro") {
      const diasAntesVencimento = Number(item.config.dias_antes_vencimento ?? 5);
      const hoje = effectiveToday;
      const emNdias = new Date(hoje + "T12:00:00");
      emNdias.setDate(emNdias.getDate() + diasAntesVencimento);
      const limiteProx = emNdias.toISOString().slice(0, 10);

      const { data: enrollments } = await supabase.from("student_enrollments").select("id, student_id, course_id, num_parcelas, data_vencimento, data_inicio_prevista, valor_com_desconto, valor_sem_desconto, valor_matricula").order("created_at");
      const { data: allPayments } = await supabase.from("student_finance_payments").select("student_id, parcela_numero, enrollment_id");

      const paySet = new Set<string>();
      for (const p of allPayments || []) {
        if (p.enrollment_id) paySet.add(`${p.enrollment_id}-${p.parcela_numero}`);
        else paySet.add(`${p.student_id}-${p.parcela_numero}`);
      }

      const { data: students } = await supabase.from("students").select("id, name, email");
      const studentMap = new Map((students || []).map((s: { id: string; name?: string; email?: string }) => [s.id, s]));
      const { data: courses } = await supabase.from("courses").select("id, name");
      const courseMap = new Map((courses || []).map((c: { id: string; name?: string }) => [c.id, c.name]));

      const alunosParaLembrete = new Map<string, { name: string; email: string; parcelas: { numero: number; vencimento: string; valor: number; emAtraso: boolean; diasAtraso?: number }[]; courseName: string }>();

      for (const enrollment of (enrollments || []) as EnrollmentRow[]) {
        const n = enrollment.num_parcelas ?? 0;
        const valorParcela = Number(enrollment.valor_com_desconto ?? enrollment.valor_sem_desconto ?? 0);
        const primeiraData = enrollment.data_vencimento?.slice(0, 10);
        const valorMatriculaCheck = Number(enrollment.valor_matricula ?? 0);
        const hasTaxa = Number.isFinite(valorMatriculaCheck) && valorMatriculaCheck > 0;
        const hasRegular = n > 0 && !!primeiraData;
        if (!hasTaxa && !hasRegular) continue;

        const student = studentMap.get(enrollment.student_id) as { name?: string; email?: string } | undefined;
        const email = student?.email?.trim();
        if (!email) continue;

        const courseName = (courseMap.get(enrollment.course_id || "") as string) || "Curso";

        const pushParcela = (info: { numero: number; vencimento: string; valor: number; emAtraso: boolean; diasAtraso?: number }) => {
          const existing = alunosParaLembrete.get(enrollment.student_id);
          if (existing) {
            existing.parcelas.push(info);
          } else {
            alunosParaLembrete.set(enrollment.student_id, {
              name: student?.name || "Aluno",
              email,
              parcelas: [info],
              courseName,
            });
          }
        };

        const valorMatricula = valorMatriculaCheck;
        if (hasTaxa) {
          const dataTaxa =
            enrollment.data_inicio_prevista?.slice(0, 10) ||
            enrollment.data_vencimento?.slice(0, 10) ||
            "";
          if (dataTaxa) {
            const paid0 =
              (enrollment.id && paySet.has(`${enrollment.id}-0`)) ||
              paySet.has(`${enrollment.student_id}-0`);
            if (!paid0) {
              const emAtraso = dataTaxa < hoje;
              const venceEmBreve = dataTaxa >= hoje && dataTaxa <= limiteProx;
              if (emAtraso || venceEmBreve) {
                const diasAtraso = emAtraso
                  ? Math.floor((new Date(hoje).getTime() - new Date(dataTaxa).getTime()) / 86400000)
                  : undefined;
                pushParcela({
                  numero: 0,
                  vencimento: dataTaxa,
                  valor: valorMatricula,
                  emAtraso: !!emAtraso,
                  diasAtraso,
                });
              }
            }
          }
        }

        if (hasRegular) {
        for (let i = 1; i <= n; i++) {
          const dataVenc = addMonths(primeiraData!, i - 1);
          const paidByEnrollment = enrollment.id && paySet.has(`${enrollment.id}-${i}`);
          const paidByStudent = paySet.has(`${enrollment.student_id}-${i}`);
          if (paidByEnrollment || paidByStudent) continue;

          const emAtraso = dataVenc < hoje;
          const venceEmBreve = dataVenc >= hoje && dataVenc <= limiteProx;
          if (!emAtraso && !venceEmBreve) continue;

          const diasAtraso = emAtraso ? Math.floor((new Date(hoje).getTime() - new Date(dataVenc).getTime()) / 86400000) : undefined;

          pushParcela({ numero: i, vencimento: dataVenc, valor: valorParcela, emAtraso: !!emAtraso, diasAtraso });
        }
        }
      }

      const bodyIsHtml = Boolean(item.config.body_is_html);
      for (const [, aluno] of alunosParaLembrete) {
        const emAtraso = aluno.parcelas.filter((x) => x.emAtraso);
        const totalDevido = aluno.parcelas.reduce((s, x) => s + x.valor, 0);
        const detalhes = aluno.parcelas
          .map((p) => {
            const status = p.emAtraso ? `Em atraso (${p.diasAtraso}d)` : "Vencendo em breve";
            return `${p.numero === 0 ? "Taxa matrícula" : `#${p.numero}`} - ${new Date(p.vencimento + "T12:00:00").toLocaleDateString("pt-BR")} - ${formatCurrencyBr(p.valor)} - ${status}`;
          })
          .join("\n");

        const subject = replacePlaceholders(item.subject_template, {
          nome_aluno: aluno.name,
          parcelas_em_atraso: String(emAtraso.length),
          total_devido: formatCurrencyBr(totalDevido),
          parcelas_vencendo: String(aluno.parcelas.length - emAtraso.length),
          detalhes_parcelas: detalhes,
        });
        const body = replacePlaceholders(item.body_template, {
          nome_aluno: aluno.name,
          parcelas_em_atraso: String(emAtraso.length),
          total_devido: formatCurrencyBr(totalDevido),
          parcelas_vencendo: String(aluno.parcelas.length - emAtraso.length),
          detalhes_parcelas: detalhes,
        });

        const res = await fetch(RESEND_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
          body: JSON.stringify({ from: fromEmail, to: aluno.email, subject, ...buildResendBody(body, bodyIsHtml) }),
        });
        if (!res.ok) errors.push(`${aluno.email}: ${await res.text()}`);
        else sent++;
      }
      results.push({ type: item.name, sent, errors });
    }
    // custom: pode ser ignorado ou tratado como "manual" depois
  }

  return new Response(JSON.stringify({ message: "Processamento concluído.", results }), {
    status: 200,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
});
