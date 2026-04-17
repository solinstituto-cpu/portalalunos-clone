/**
 * POST /api/auth/login
 * Body: { email, password }
 * Resposta: { token, user: { id, role, name, email } } ou { error }.
 * O token é JWT assinado com JWT_SECRET; use em Authorization: Bearer <token>.
 */
import { createClient } from '@supabase/supabase-js';
import { signJwt } from '../../server/lib/jwt.js';
import { verifyPassword } from '../../server/lib/password.js';

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://drmschool.com.br,https://portalalunos.vercel.app,http://localhost:5173,http://localhost:3000').split(',').map((o) => o.trim());

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.some((allowed) => origin === allowed || origin.startsWith(allowed.replace(/\/$/, '')));
}

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Método não permitido' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const origin = req.headers.get('origin') || req.headers.get('referer');
  if (!isAllowedOrigin(origin)) {
    return new Response(JSON.stringify({ error: 'Origem não permitida' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const jwtSecret = process.env.JWT_SECRET;

  if (!supabaseUrl || !supabaseKey) {
    return new Response(JSON.stringify({ error: 'Supabase não configurado' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!jwtSecret || jwtSecret.length < 16) {
    return new Response(JSON.stringify({ error: 'JWT não configurado (JWT_SECRET)' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Body JSON inválido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) {
    return new Response(JSON.stringify({ error: 'Email e senha obrigatórios' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { data: userRow, error } = await supabase
    .from('users')
    .select('id, email, password, name, role, status, permissions')
    .eq('email', email)
    .maybeSingle();

  if (error) {
    return new Response(JSON.stringify({ error: 'Erro ao consultar usuário' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!userRow || userRow.status !== 'active') {
    return new Response(JSON.stringify({ error: 'Email ou senha inválidos' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const storedPassword = userRow.password ?? '';
  if (!verifyPassword(storedPassword, password)) {
    return new Response(JSON.stringify({ error: 'Email ou senha inválidos' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const role = userRow.role === 'student' ? 'aluno' : userRow.role === 'teacher' ? 'professor' : userRow.role;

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

  const payload = {
    userId: userRow.id,
    role,
    email: userRow.email ?? undefined,
  };
  const token = signJwt(payload, jwtSecret, 86400);

  try {
    await supabase.from('users').update({ last_login: new Date().toISOString() }).eq('id', userRow.id);
  } catch (_) {
    /* ignora */
  }

  return new Response(
    JSON.stringify({
      token,
      user: {
        id: userRow.id,
        role,
        name: userRow.name ?? '',
        email: userRow.email ?? '',
        ...(permissionsOut && permissionsOut.length > 0 ? { permissions: permissionsOut } : {}),
      },
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
