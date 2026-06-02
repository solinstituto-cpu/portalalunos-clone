/**
 * POST /api/auth/refresh
 * Renova JWT expirado (assinatura válida, usuário ainda ativo).
 * Body opcional: { token }. Se omitido, usa Authorization: Bearer.
 */
import { createClient } from '@supabase/supabase-js';
import { isOriginAllowed, jsonResponseCors, optionsResponse } from '../../server/lib/cors.js';
import { JWT_SESSION_TTL_SECONDS, signJwt, verifyJwt } from '../../server/lib/jwt.js';

const REFRESH_GRACE_SECONDS = 90 * 86400;

function roleForJwt(dbRole: string): string {
  const r = (dbRole || '').trim().toLowerCase();
  if (r === 'student') return 'aluno';
  if (r === 'teacher') return 'professor';
  if (r === 'coordinator') return 'coordenador';
  if (r === 'staff') return 'funcionario';
  if (r === 'secretary') return 'secretaria';
  return r;
}

export async function OPTIONS(req: Request): Promise<Response> {
  return optionsResponse(req);
}

export async function POST(req: Request): Promise<Response> {
  if (!isOriginAllowed(req)) {
    return jsonResponseCors(req, { error: 'Origem não permitida' }, 403);
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 16) {
    return jsonResponseCors(req, { error: 'JWT não configurado (JWT_SECRET)' }, 500);
  }

  let token = '';
  const auth = req.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) {
    token = auth.slice(7).trim();
  }
  if (!token) {
    try {
      const body = (await req.json()) as { token?: string };
      token = typeof body.token === 'string' ? body.token.trim() : '';
    } catch {
      token = '';
    }
  }
  if (!token) {
    return jsonResponseCors(req, { error: 'Token ausente' }, 400);
  }

  const payload = verifyJwt(token, jwtSecret, {
    ignoreExpiration: true,
    maxExpiredAgeSeconds: REFRESH_GRACE_SECONDS,
  });
  if (!payload?.userId) {
    return jsonResponseCors(req, { error: 'Token inválido ou expirado há muito tempo. Faça login novamente.' }, 401);
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return jsonResponseCors(req, { error: 'Supabase não configurado' }, 500);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { data: userRow, error } = await supabase
    .from('users')
    .select('id, email, role, status')
    .eq('id', payload.userId)
    .maybeSingle();

  if (error || !userRow || userRow.status !== 'active') {
    return jsonResponseCors(req, { error: 'Usuário inativo ou não encontrado. Faça login novamente.' }, 401);
  }

  const role = roleForJwt(String(userRow.role ?? payload.role ?? ''));
  const newToken = signJwt(
    {
      userId: userRow.id,
      role,
      email: userRow.email ?? payload.email,
    },
    jwtSecret,
    JWT_SESSION_TTL_SECONDS
  );

  return jsonResponseCors(req, { token: newToken });
}
