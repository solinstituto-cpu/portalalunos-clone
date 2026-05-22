/**
 * Apoio: listar/criar workspace de cobrança Santander (não aparece pronto no portal).
 * GET  /api/santander-workspaces — lista workspaces
 * POST /api/santander-workspaces — cria workspace (body: { covenantCode, description? })
 * Requer login staff + mesmas credenciais Santander do gerar-pix.
 */
import { getAuthPayload } from '../server/lib/requireAuth.js';
import { loadSantanderConfig } from '../server/lib/santander/config.js';
import { createSantanderWorkspace, listSantanderWorkspaces } from '../server/lib/santander/workspace.js';
import { corsHeaders, isOriginAllowed, optionsResponse } from '../server/lib/cors.js';

const STAFF_ROLES = ['admin', 'funcionario', 'coordenador', 'secretaria', 'professor'];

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

export async function GET(req: Request): Promise<Response> {
  if (!isOriginAllowed(req)) return json(req, { error: 'Origem não permitida' }, 403);
  const denied = requireStaff(req);
  if (denied) return denied;

  const cfg = loadSantanderConfig({ requireChargeFields: false });
  if (!cfg.ok) return json(req, { error: cfg.error }, 503);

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
  if (!cfg.ok) return json(req, { error: cfg.error }, 503);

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
