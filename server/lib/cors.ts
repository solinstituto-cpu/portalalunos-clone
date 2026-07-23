/**
 * CORS para APIs chamadas do browser (ex.: solinstituto.com.br → portalalunos.vercel.app).
 */

function buildAllowedOriginsList(): string[] {
  const fromEnv = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const defaults = [
    'https://drmschool.com.br',
    'https://portal.solinstituto.com.br',
    'https://portalalunos.vercel.app',
    'https://portalsolinstituto.vercel.app',
    'https://solinstituto.com.br',
    'https://www.solinstituto.com.br',
    'http://localhost:5173',
    'http://localhost:3000',
  ];
  const merged = [...new Set([...fromEnv, ...defaults])];
  for (const key of ['PORTAL_PUBLIC_URL', 'VITE_APP_URL'] as const) {
    const raw = (process.env[key] || '').trim();
    if (!raw) continue;
    try {
      const o = new URL(raw).origin;
      if (!merged.includes(o)) merged.push(o);
    } catch {
      /* ignore */
    }
  }
  return merged;
}

const ALLOWED_ORIGINS = buildAllowedOriginsList();

export function resolveCorsOrigin(req: Request): string {
  const origin = req.headers.get('origin');
  if (!origin) return ALLOWED_ORIGINS[0] || '*';
  if (ALLOWED_ORIGINS.includes(origin)) return origin;
  try {
    const o = new URL(origin).origin;
    if (ALLOWED_ORIGINS.includes(o)) return o;
  } catch {
    /* ignore */
  }
  return ALLOWED_ORIGINS[0] || '*';
}

export function corsHeaders(req: Request): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': resolveCorsOrigin(req),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Portal-Token',
    Vary: 'Origin',
  };
}

export function jsonResponseCors(req: Request, body: object, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

export function optionsResponse(req: Request): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(req),
      'Access-Control-Max-Age': '86400',
    },
  });
}

/** Bloqueia origens desconhecidas em POST cross-origin. */
export function isOriginAllowed(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  return ALLOWED_ORIGINS.includes(origin);
}
