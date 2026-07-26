/**
 * Apoio: listar/criar workspace de cobrança Santander (não aparece pronto no portal).
 * GET  /api/santander-workspaces                — lista workspaces
 * GET  /api/santander-workspaces?action=status  — diagnóstico (env, OAuth, workspaces, checklist)
 * POST /api/santander-workspaces                — cria workspace (body: { covenantCode, description? })
 * Requer login staff + mesmas credenciais Santander do gerar-pix.
 */
import { getAuthPayload } from '../server/lib/requireAuth.js';
import { loadSantanderConfig } from '../server/lib/santander/config.js';
import { getSantanderAccessToken } from '../server/lib/santander/auth.js';
import { createSantanderWorkspace, listSantanderWorkspaces, updateSantanderWorkspace } from '../server/lib/santander/workspace.js';
import { corsHeaders, isOriginAllowed, optionsResponse } from '../server/lib/cors.js';

const STAFF_ROLES = ['admin', 'administrador', 'funcionario', 'coordenador', 'secretaria', 'professor'];

export const config = { maxDuration: 30 };

function json(req: Request, body: object, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

function requireStaff(req: Request): Response | null {
  const auth = getAuthPayload(req);
  const role = String(auth?.role || '').toLowerCase();
  if (!auth?.userId || !STAFF_ROLES.includes(role)) {
    return json(req, { error: 'Acesso restrito a usuários da equipe.' }, 403);
  }
  return null;
}

export async function OPTIONS(req: Request): Promise<Response> {
  return optionsResponse(req);
}

function describeEnv(name: string, masked = false): { name: string; set: boolean; preview?: string } {
  const raw = (process.env[name] || '').trim();
  if (!raw) return { name, set: false };
  if (masked) {
    return { name, set: true, preview: raw.length > 12 ? `${raw.slice(0, 4)}…${raw.slice(-3)}` : '***' };
  }
  return { name, set: true, preview: raw.length > 60 ? `${raw.slice(0, 60)}…` : raw };
}

async function checkSupabaseTables(): Promise<{
  bank_charges: boolean;
  bank_webhook_events: boolean;
  pix_charges: boolean;
  boleto_charges: boolean;
  student_finance_payments_unique_includes_enrollment: boolean | null;
  errors: string[];
}> {
  const errors: string[] = [];
  const result = {
    bank_charges: false,
    bank_webhook_events: false,
    pix_charges: false,
    boleto_charges: false,
    student_finance_payments_unique_includes_enrollment: null as boolean | null,
    errors,
  };
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !supabaseKey) {
    errors.push('SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausentes — não foi possível inspecionar tabelas.');
    return result;
  }
  const probe = async (table: string): Promise<boolean> => {
    try {
      const r = await fetch(`${supabaseUrl}/rest/v1/${table}?select=*&limit=1`, {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Accept-Profile': 'public',
        },
      });
      if (r.ok) return true;
      if (r.status === 404) return false;
      const txt = await r.text().catch(() => '');
      if (/relation .* does not exist|table .* not found/i.test(txt)) return false;
      errors.push(`Erro ao consultar ${table}: HTTP ${r.status} ${txt.slice(0, 120)}`);
      return false;
    } catch (e) {
      errors.push(`Falha de rede ao consultar ${table}: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  };
  result.bank_charges = await probe('bank_charges');
  result.bank_webhook_events = await probe('bank_webhook_events');
  result.pix_charges = await probe('pix_charges');
  result.boleto_charges = await probe('boleto_charges');
  return result;
}

async function handleStatus(req: Request): Promise<Response> {
  const env = {
    SANTANDER_ENV: describeEnv('SANTANDER_ENV'),
    SANTANDER_BILLING_ENVIRONMENT: describeEnv('SANTANDER_BILLING_ENVIRONMENT'),
    SANTANDER_API_BASE_URL: describeEnv('SANTANDER_API_BASE_URL'),
    SANTANDER_PIX_API_MODE: describeEnv('SANTANDER_PIX_API_MODE'),
    SANTANDER_CLIENT_ID: describeEnv('SANTANDER_CLIENT_ID', true),
    SANTANDER_CLIENT_SECRET: describeEnv('SANTANDER_CLIENT_SECRET', true),
    SANTANDER_CERT_PFX_BASE64: describeEnv('SANTANDER_CERT_PFX_BASE64', true),
    SANTANDER_CERT_PASSWORD: describeEnv('SANTANDER_CERT_PASSWORD', true),
    SANTANDER_PIX_KEY: describeEnv('SANTANDER_PIX_KEY'),
    SANTANDER_COVENANT_CODE: describeEnv('SANTANDER_COVENANT_CODE'),
    SANTANDER_WORKSPACE_ID: describeEnv('SANTANDER_WORKSPACE_ID'),
    SANTANDER_BENEFICIARY_NAME: describeEnv('SANTANDER_BENEFICIARY_NAME'),
    SANTANDER_BENEFICIARY_DOCUMENT: describeEnv('SANTANDER_BENEFICIARY_DOCUMENT', true),
    SANTANDER_ENABLED: describeEnv('SANTANDER_ENABLED'),
    FINANCE_PROVIDER: describeEnv('FINANCE_PROVIDER'),
  };

  const cfgResult = loadSantanderConfig({ requireChargeFields: false });
  const cfgError = cfgResult.ok ? null : cfgResult.error;
  const result: Record<string, unknown> = {
    env,
    config: cfgResult.ok
      ? {
          ok: true,
          baseUrl: cfgResult.config.baseUrl,
          billingEnvironment: cfgResult.config.billingEnvironment,
          pixApiMode: cfgResult.config.pixApiMode,
          workspaceId: cfgResult.config.workspaceId || null,
          covenantCode: cfgResult.config.covenantCode || null,
          beneficiaryName: cfgResult.config.beneficiaryName || null,
          beneficiaryDocumentSet: Boolean(cfgResult.config.beneficiaryDocument),
          tlsKind: cfgResult.config.tls.pfx ? 'pfx' : cfgResult.config.tls.certPem ? 'pem' : 'none',
        }
      : { ok: false, error: cfgError },
  };

  if (!cfgResult.ok) return json(req, result, 200);
  const cfg = cfgResult.config;

  try {
    const token = await getSantanderAccessToken(cfg);
    result.oauth = { ok: true, tokenLength: token.length };
  } catch (e) {
    result.oauth = { ok: false, error: e instanceof Error ? e.message : String(e) };
    return json(req, result, 200);
  }

  try {
    const workspaces = await listSantanderWorkspaces(cfg);
    result.workspaces = {
      ok: true,
      total: workspaces.length,
      ids: workspaces.map((w) => String(w.id || w.workspaceId || '')).filter(Boolean),
      currentConfigured: cfg.workspaceId,
      currentExists: cfg.workspaceId
        ? workspaces.some((w) => String(w.id || w.workspaceId) === cfg.workspaceId)
        : null,
    };
  } catch (e) {
    result.workspaces = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  const beneficiaryDigits = (cfg.beneficiaryDocument || '').replace(/\D/g, '');
  const tables = await checkSupabaseTables();
  result.tables = tables;
  result.checklist = {
    productionMode: cfg.billingEnvironment.toUpperCase() === 'PRODUCAO',
    sandboxMode: cfg.billingEnvironment.toLowerCase() === 'sandbox',
    workspaceConfigured: Boolean(cfg.workspaceId),
    covenantConfigured: Boolean(cfg.covenantCode),
    beneficiaryConfigured: Boolean(cfg.beneficiaryName) && beneficiaryDigits.length === 14,
    pixKeyConfigured: Boolean(cfg.pixKey),
    tlsConfigured: Boolean(cfg.tls.pfx || (cfg.tls.certPem && cfg.tls.keyPem)),
    bankChargesTable: tables.bank_charges,
    pixChargesTable: tables.pix_charges,
    boletoChargesTable: tables.boleto_charges,
  };

  return json(req, result, 200);
}

export async function GET(req: Request): Promise<Response> {
  if (!isOriginAllowed(req)) return json(req, { error: 'Origem não permitida' }, 403);
  const denied = requireStaff(req);
  if (denied) return denied;

  const url = new URL(req.url);
  if ((url.searchParams.get('action') || '').toLowerCase() === 'status') {
    return handleStatus(req);
  }

  const cfg = loadSantanderConfig({ requireChargeFields: false });
  if (!cfg.ok) {
    const err = cfg.error;
    return json(req, { error: err }, 503);
  }

  try {
    const workspaces = await listSantanderWorkspaces(cfg.config);
    const simplified = workspaces.map((w) => ({
      id: w.id ?? w.workspaceId,
      type: w.type,
      description: w.description,
      covenants: w.covenants,
      webhookURL: w.webhookURL,
    }));
    return json(req, {
      ok: true,
      hint: 'Copie o campo id para SANTANDER_WORKSPACE_ID no Vercel.',
      workspaces: simplified,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return json(req, { error: msg }, 502);
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!isOriginAllowed(req)) return json(req, { error: 'Origem não permitida' }, 403);
  const denied = requireStaff(req);
  if (denied) return denied;

  const cfg = loadSantanderConfig({ requireChargeFields: false });
  if (!cfg.ok) {
    const err = cfg.error;
    return json(req, { error: err }, 503);
  }

  let body: { covenantCode?: string; description?: string; webhookUrl?: string } = {};
  try {
    body = await req.json();
  } catch {
    return json(req, { error: 'Body JSON inválido' }, 400);
  }

  const covenantCode = (body.covenantCode || cfg.config.covenantCode || '').trim();
  if (!covenantCode) {
    return json(
      req,
      {
        error:
          'Informe covenantCode no body ou configure SANTANDER_COVENANT_CODE. O convênio não é gerado no portal — vem do gerente Santander / contrato de cobrança.',
      },
      400
    );
  }

  try {
    const created = await createSantanderWorkspace(cfg.config, {
      covenantCode,
      description: body.description,
      webhookUrl: body.webhookUrl,
    });
    const workspaceId = String(created.id ?? created.workspaceId ?? '');
    return json(req, {
      ok: true,
      workspaceId,
      covenantCode,
      hint: 'Defina no Vercel: SANTANDER_WORKSPACE_ID=' + workspaceId + ' e SANTANDER_COVENANT_CODE=' + covenantCode,
      workspace: created,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return json(req, { error: msg }, 502);
  }
}

/** PATCH /api/santander-workspaces — atualiza webhook URL do workspace existente. */
export async function PATCH(req: Request): Promise<Response> {
  if (!isOriginAllowed(req)) return json(req, { error: 'Origem não permitida' }, 403);
  const denied = requireStaff(req);
  if (denied) return denied;

  const cfg = loadSantanderConfig({ requireChargeFields: false });
  if (!cfg.ok) return json(req, { error: cfg.error }, 503);

  let body: { webhookUrl?: string; workspaceId?: string } = {};
  try {
    body = await req.json();
  } catch {
    return json(req, { error: 'Body JSON inválido' }, 400);
  }

  const workspaceId = (body.workspaceId || cfg.config.workspaceId || '').trim();
  if (!workspaceId) {
    return json(req, { error: 'workspaceId não informado e SANTANDER_WORKSPACE_ID não configurado.' }, 400);
  }

  const webhookUrl = (body.webhookUrl || '').trim();
  if (!webhookUrl) {
    return json(req, { error: 'webhookUrl é obrigatório.' }, 400);
  }

  try {
    const updated = await updateSantanderWorkspace(cfg.config, workspaceId, {
      webhookUrl,
      bankSlipBillingWebhookActive: true,
      pixBillingWebhookActive: true,
    });
    return json(req, {
      ok: true,
      workspaceId,
      webhookUrl,
      workspace: updated,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return json(req, { error: msg }, 502);
  }
}
