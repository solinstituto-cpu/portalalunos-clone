/**
 * Diagnóstico Santander: verifica variáveis, certificado e OAuth no Vercel.
 * GET /api/santander-status (staff-only).
 * v2 — força rebuild da função no Vercel.
 */
import { getAuthPayload } from '../server/lib/requireAuth.js';
import { loadSantanderConfig } from '../server/lib/santander/config.js';
import { getSantanderAccessToken } from '../server/lib/santander/auth.js';
import { listSantanderWorkspaces } from '../server/lib/santander/workspace.js';
import { corsHeaders, isOriginAllowed, optionsResponse } from '../server/lib/cors.js';

const STAFF_ROLES = ['admin', 'funcionario', 'coordenador', 'secretaria', 'professor'];

export const config = { maxDuration: 30 };

function json(req: Request, body: object, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

function describeEnv(name: string, masked = false): { name: string; set: boolean; preview?: string } {
  const raw = (process.env[name] || '').trim();
  if (!raw) return { name, set: false };
  if (masked) {
    return { name, set: true, preview: raw.length > 12 ? `${raw.slice(0, 4)}…${raw.slice(-3)}` : '***' };
  }
  return { name, set: true, preview: raw.length > 60 ? `${raw.slice(0, 60)}…` : raw };
}

export async function OPTIONS(req: Request): Promise<Response> {
  return optionsResponse(req);
}

export async function GET(req: Request): Promise<Response> {
  if (!isOriginAllowed(req)) return json(req, { error: 'Origem não permitida' }, 403);

  const auth = getAuthPayload(req);
  const role = String(auth?.role || '').toLowerCase();
  if (!auth?.userId || !STAFF_ROLES.includes(role)) {
    return json(req, { error: 'Acesso restrito a usuários da equipe.' }, 403);
  }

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
      : { ok: false, error: cfgResult.error },
  };

  if (!cfgResult.ok) {
    return json(req, result, 200);
  }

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
  result.checklist = {
    productionMode: cfg.billingEnvironment.toUpperCase() === 'PRODUCAO',
    sandboxMode: cfg.billingEnvironment.toLowerCase() === 'sandbox',
    workspaceConfigured: Boolean(cfg.workspaceId),
    covenantConfigured: Boolean(cfg.covenantCode),
    beneficiaryConfigured: Boolean(cfg.beneficiaryName) && beneficiaryDigits.length === 14,
    pixKeyConfigured: Boolean(cfg.pixKey),
    tlsConfigured: Boolean(cfg.tls.pfx || (cfg.tls.certPem && cfg.tls.keyPem)),
  };

  return json(req, result, 200);
}
