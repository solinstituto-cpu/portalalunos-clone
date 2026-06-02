/**
 * POST /api/auth/login
 * Body: { email, password }
 * Resposta: { token, user: { id, role, name, email } } ou { error }.
 */
import { createClient } from '@supabase/supabase-js';
import { JWT_SESSION_TTL_SECONDS, signJwt } from '../../server/lib/jwt.js';
import { verifyPassword } from '../../server/lib/password.js';
import { isOriginAllowed, jsonResponseCors, optionsResponse } from '../../server/lib/cors.js';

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

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const jwtSecret = process.env.JWT_SECRET;

  if (!supabaseUrl || !supabaseKey) {
    return jsonResponseCors(req, { error: 'Supabase não configurado' }, 500);
  }
  if (!jwtSecret || jwtSecret.length < 16) {
    return jsonResponseCors(req, { error: 'JWT não configurado (JWT_SECRET)' }, 500);
  }

  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponseCors(req, { error: 'Body JSON inválido' }, 400);
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) {
    return jsonResponseCors(req, { error: 'Email e senha obrigatórios' }, 400);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { data: userRow, error } = await supabase
    .from('users')
    .select('id, email, password, name, role, status, permissions, modules_access')
    .eq('email', email)
    .maybeSingle();

  if (error) {
    return jsonResponseCors(req, { error: 'Erro ao consultar usuário' }, 500);
  }

  if (!userRow || userRow.status !== 'active') {
    return jsonResponseCors(req, { error: 'Email ou senha inválidos' }, 401);
  }

  const storedPassword = userRow.password ?? '';
  if (!verifyPassword(storedPassword, password)) {
    return jsonResponseCors(req, { error: 'Email ou senha inválidos' }, 401);
  }

  const role = roleForJwt(String(userRow.role ?? ''));

  const rawPerms = (userRow as { permissions?: unknown }).permissions;
  let permissionsOut: string[] | undefined;
  if (Array.isArray(rawPerms)) {
    permissionsOut = rawPerms.filter((p): p is string => typeof p === 'string');
  } else if (typeof rawPerms === 'string' && rawPerms.trim()) {
    try {
      const parsed = JSON.parse(rawPerms);
      if (Array.isArray(parsed)) {
        permissionsOut = parsed.filter((p): p is string => typeof p === 'string');
      }
    } catch {
      /* ignore */
    }
  }

  const rawModules = (userRow as { modules_access?: unknown }).modules_access;
  let modulesAccessOut: string[] | null | undefined;
  if (Array.isArray(rawModules)) {
    modulesAccessOut = rawModules.filter((m): m is string => typeof m === 'string');
  } else if (typeof rawModules === 'string' && rawModules.trim()) {
    try {
      const parsed = JSON.parse(rawModules);
      if (Array.isArray(parsed)) {
        modulesAccessOut = parsed.filter((m): m is string => typeof m === 'string');
      }
    } catch {
      /* ignore */
    }
  } else if (rawModules === null) {
    modulesAccessOut = null;
  }

  const payload = {
    userId: userRow.id,
    role,
    email: userRow.email ?? undefined,
  };
  const token = signJwt(payload, jwtSecret, JWT_SESSION_TTL_SECONDS);

  try {
    await supabase.from('users').update({ last_login: new Date().toISOString() }).eq('id', userRow.id);
  } catch (_) {
    /* ignora */
  }

  return jsonResponseCors(req, {
    token,
    user: {
      id: userRow.id,
      role,
      name: userRow.name ?? '',
      email: userRow.email ?? '',
      ...(permissionsOut && permissionsOut.length > 0 ? { permissions: permissionsOut } : {}),
      ...(modulesAccessOut !== undefined ? { modules_access: modulesAccessOut } : {}),
    },
  });
}
