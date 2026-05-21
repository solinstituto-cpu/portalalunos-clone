/**
 * Edge Function: enviar-matricula
 * E-mail de matrícula (tipo `matricula` em notification_types).
 * Chamada do portal com Authorization: Bearer <JWT do login>.
 *
 * Secrets no Supabase (Edge Functions → Secrets):
 *   RESEND_API_KEY, JWT_SECRET (mesmo valor do Vercel)
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_URL = "https://api.resend.com/emails";
const STAFF_ROLES = ["admin", "funcionario", "coordenador", "secretaria", "professor"];

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info, x-portal-token",
};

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

function json(body: object, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function base64UrlEncode(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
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
    const expected = base64UrlEncode(new Uint8Array(sig));
    if (sigB64 !== expected) return null;
    const payloadJson = atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(payloadJson) as JwtPayload;
    if (payload.exp != null && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeLegacyBracePlaceholders(text: string): string {
  return text.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (_, key: string) => `{${key.toLowerCase()}}`);
}

function replacePlaceholders(text: string, data: Record<string, string>): string {
  let out = text;
  for (const [key, value] of Object.entries(data)) {
    const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`\\{${safeKey}\\}`, "g"), value ?? "");
  }
  return out;
}

function looksLikeHtml(s: string): boolean {
  if (!s || typeof s !== "string") return false;
  const t = s.trim();
  if (t.startsWith("<") || t.startsWith("&lt;")) return true;
  return /<\s*(table|tr|td|div|p|span|html|body|strong|br)/i.test(t);
}

function normalizeResendFrom(raw: string, displayName?: string): string {
  const fallback = "onboarding@resend.dev";
  const t = (raw || "").trim().replace(/\s+/g, " ");
  if (!t) return displayName ? `${displayName} <${fallback}>` : fallback;
  const angle = t.match(/^(.+?)\s*<([^>]+)>$/);
  if (angle) {
    const name = angle[1].trim().replace(/^["']|["']$/g, "");
    const email = angle[2].trim().toLowerCase();
    return name ? `${name} <${email}>` : email;
  }
  const emailOnly = t.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
  const email = (emailOnly ? emailOnly[0] : t).trim().toLowerCase();
  const name = (displayName || "").trim();
  return name ? `${name} <${email}>` : email;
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return json({ error: "Método não permitido" }, 405);
  }

  const portalToken = (req.headers.get("x-portal-token") || "").trim();
  const authHeader = req.headers.get("authorization") || "";
  const token =
    portalToken ||
    (authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "");
  const jwtSecret = Deno.env.get("JWT_SECRET") || "";
  if (!token || !jwtSecret) {
    return json({ error: "Token inválido ou JWT_SECRET não configurado na Edge Function." }, 401);
  }
  const auth = await verifyJwt(token, jwtSecret);
  if (!auth) {
    return json({ error: "Token inválido ou expirado." }, 401);
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) {
    return json({ error: "RESEND_API_KEY não configurada (Edge Functions → Secrets)." }, 500);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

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
    return json({ error: "Body JSON inválido" }, 400);
  }

  const toEmail = (body.toEmail || "").trim().toLowerCase();
  if (!toEmail || !toEmail.includes("@")) {
    return json({ error: "toEmail obrigatório" }, 400);
  }

  const role = String(auth.role || "").toLowerCase();
  const isStaff = STAFF_ROLES.includes(role);
  if (!isStaff) {
    const userEmail = (auth.email || "").trim().toLowerCase();
    if (userEmail !== toEmail) {
      return json({ error: "Só é permitido enviar para o próprio e-mail." }, 403);
    }
  }

  const nomeAluno = (body.nome_aluno || "").trim();
  if (!nomeAluno) {
    return json({ error: "nome_aluno é obrigatório" }, 400);
  }

  const { data: tpl, error: tplErr } = await supabase
    .from("notification_types")
    .select("subject_template, body_template, config, is_active")
    .eq("type", "matricula")
    .eq("is_active", true)
    .maybeSingle();

  if (tplErr || !tpl) {
    return json({
      ok: true,
      skipped: true,
      message: "Aviso de matrícula inativo. Ative em Gestão → Notificadores.",
    });
  }

  const cfg = (tpl.config || {}) as { body_is_html?: boolean };
  const dataMatricula =
    (body.data_matricula || "").trim() ||
    new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

  const { data: school } = await supabase
    .from("school_settings")
    .select("name, email, phone, coordinator_name")
    .maybeSingle();

  const emailContato = (school?.email || "").trim();
  const varsRaw: Record<string, string> = {
    nome_aluno: nomeAluno,
    nome_curso: (body.nome_curso || "—").trim() || "—",
    nome_turma: (body.nome_turma || "—").trim() || "—",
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
  const fromEmail = normalizeResendFrom(
    (senderRow?.value as string) || Deno.env.get("RESEND_FROM_EMAIL") || "",
    varsRaw.nome_escola
  );

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendKey}`,
    },
    body: JSON.stringify({
      from: fromEmail,
      to: toEmail,
      subject,
      ...(bodyIsHtml ? { html: bodyText } : { text: bodyText }),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    let msg = "Falha ao enviar e-mail (Resend).";
    try {
      const j = JSON.parse(errText);
      if (j?.message) msg = j.message;
    } catch {
      if (errText) msg = errText.slice(0, 200);
    }
    return json({ error: msg }, 502);
  }

  return json({ ok: true, message: "E-mail de matrícula enviado." });
});
