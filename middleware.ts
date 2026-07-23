/**
 * CORS para /api/* no Vercel (front em solinstituto.com.br → API em portalalunos.vercel.app).
 * Trata OPTIONS (preflight) antes das serverless functions.
 */
const ALLOWED_ORIGINS = new Set([
  'https://solinstituto.com.br',
  'https://www.solinstituto.com.br',
  'https://drmschool.com.br',
  'https://www.drmschool.com.br',
  'https://portalalunos.vercel.app',
  'https://portalsolinstituto.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
]);

function pickAllowOrigin(origin: string | null): string {
  if (origin && ALLOWED_ORIGINS.has(origin)) return origin;
  return 'https://solinstituto.com.br';
}

function corsHeaders(origin: string | null): Headers {
  const allow = pickAllowOrigin(origin);
  const h = new Headers();
  h.set('Access-Control-Allow-Origin', allow);
  h.set('Access-Control-Allow-Methods', 'OPTIONS, POST, GET, PUT, DELETE, PATCH');
  h.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Portal-Token');
  h.set('Access-Control-Max-Age', '86400');
  h.set('Vary', 'Origin');
  return h;
}

export const config = {
  matcher: '/api/:path*',
};

export default function middleware(request: Request): Response | undefined {
  const origin = request.headers.get('origin');

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  return undefined;
}
