/**
 * JWT HS256 assinado com JWT_SECRET (servidor apenas).
 * Usado para login API e validação nas rotas do financeiro.
 */
import crypto from 'crypto';

const ALG = 'HS256';
const TYP = 'JWT';

function base64UrlEncode(input: string | Buffer): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Buffer {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4;
  if (pad) b64 += '='.repeat(4 - pad);
  return Buffer.from(b64, 'base64');
}

export interface JwtPayload {
  userId: string;
  role: string;
  email?: string;
  iat?: number;
  exp?: number;
}

export function signJwt(payload: JwtPayload, secret: string, expiresInSeconds = 86400): string {
  const header = { alg: ALG, typ: TYP };
  const now = Math.floor(Date.now() / 1000);
  const body = { ...payload, iat: now, exp: now + expiresInSeconds };
  const headerB64 = base64UrlEncode(JSON.stringify(header));
  const payloadB64 = base64UrlEncode(JSON.stringify(body));
  const signingInput = `${headerB64}.${payloadB64}`;
  const sig = crypto.createHmac('sha256', secret).update(signingInput).digest();
  const sigB64 = base64UrlEncode(sig);
  return `${signingInput}.${sigB64}`;
}

/** Valida assinatura; opcionalmente ignora expiração (renovação de sessão). */
export function verifyJwt(
  token: string,
  secret: string,
  options?: { ignoreExpiration?: boolean; maxExpiredAgeSeconds?: number }
): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const signingInput = `${headerB64}.${payloadB64}`;
    const expectedSig = crypto.createHmac('sha256', secret).update(signingInput).digest();
    const expectedB64 = base64UrlEncode(expectedSig);
    if (sigB64 !== expectedB64) return null;
    const payloadRaw = base64UrlDecode(payloadB64).toString('utf8');
    const payload = JSON.parse(payloadRaw) as JwtPayload & { exp?: number; iat?: number };
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp != null && payload.exp < now) {
      if (options?.ignoreExpiration) {
        const maxAge = options.maxExpiredAgeSeconds ?? 90 * 86400;
        if (now - payload.exp > maxAge) return null;
      } else {
        return null;
      }
    }
    return payload;
  } catch {
    return null;
  }
}

/** TTL padrão do JWT de login (30 dias). */
export const JWT_SESSION_TTL_SECONDS = 30 * 86400;
