/**
 * POST /api/auth/set-password
 * Body: { userId, newPassword }
 * Requer: Authorization Bearer (JWT) com role de staff.
 * Atualiza a senha do usuário para hash PBKDF2 (seguro).
 */
import { createClient } from '@supabase/supabase-js';
import { requireStaff, jsonResponse } from '../../server/lib/requireAuth.js';
import { hashPassword } from '../../server/lib/password.js';

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://drmschool.com.br,https://portalalunos.vercel.app,http://localhost:5173,http://localhost:3000').split(',').map((o) => o.trim());

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.some((allowed) => origin === allowed || origin.startsWith(allowed.replace(/\/$/, '')));
}

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido' }, 405);
  }

  const origin = req.headers.get('origin') || req.headers.get('referer');
  if (!isAllowedOrigin(origin)) {
    return jsonResponse({ error: 'Origem não permitida' }, 403);
  }

  const auth = requireStaff(req);
  if (!auth.ok) {
    const fail = auth as { ok: false; status: number; body: { error: string } };
    return jsonResponse(fail.body, fail.status);
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return jsonResponse({ error: 'Supabase não configurado' }, 500);
  }

  let body: { userId?: string; newPassword?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }

  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  if (!userId || !newPassword || newPassword.length < 4) {
    return jsonResponse({ error: 'userId e newPassword (mín. 4 caracteres) obrigatórios' }, 400);
  }

  const hashed = hashPassword(newPassword);
  const supabase = createClient(supabaseUrl, supabaseKey);
  const { error } = await supabase.from('users').update({ password: hashed }).eq('id', userId);

  if (error) {
    return jsonResponse({ error: error.message || 'Erro ao atualizar senha' }, 500);
  }
  return jsonResponse({ ok: true });
}
