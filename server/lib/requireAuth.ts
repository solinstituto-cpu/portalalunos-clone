/**
 * Helpers para APIs que exigem JWT.
 * Ler Authorization: Bearer <token> e validar com JWT_SECRET.
 */
import { verifyJwt, type JwtPayload } from './jwt.js';

const STAFF_ROLES = ['admin', 'administrador', 'funcionario', 'coordenador', 'secretaria', 'professor'];

export function getAuthPayload(req: Request): JwtPayload | null {
  const auth = req.headers.get('authorization');
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  return verifyJwt(token, secret);
}

export function requireAuth(req: Request): { ok: true; payload: JwtPayload } | { ok: false; status: number; body: { error: string } } {
  const payload = getAuthPayload(req);
  if (!payload) {
    return { ok: false, status: 401, body: { error: 'Token inválido ou ausente' } };
  }
  return { ok: true, payload };
}

export function requireStaff(req: Request): { ok: true; payload: JwtPayload } | { ok: false; status: number; body: { error: string } } {
  const result = requireAuth(req);
  if (!result.ok) return result;
  const role = (result.payload.role || '').toLowerCase();
  if (!STAFF_ROLES.includes(role)) {
    return { ok: false, status: 403, body: { error: 'Acesso restrito a staff' } };
  }
  return result;
}

export function jsonResponse(body: object, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
