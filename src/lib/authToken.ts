/**
 * Token JWT retornado pela API de login.
 * Usado em Authorization: Bearer para APIs do financeiro e notificações.
 */
const AUTH_TOKEN_KEY = 'authToken';

export type AuthTokenPayload = {
  userId?: string;
  role?: string;
  email?: string;
  exp?: number;
  iat?: number;
};

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

/** Limpa token + sessão (currentUser, role, etc.). Use no logout. */
export function clearSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem('currentUser');
  localStorage.removeItem('role');
  localStorage.removeItem('userId');
  localStorage.removeItem('username');
}

export function decodeAuthTokenPayload(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as AuthTokenPayload;
  } catch {
    return null;
  }
}

/** true se expirado ou inválido; skewSeconds renova alguns minutos antes do vencimento. */
export function isAuthTokenExpired(token: string | null, skewSeconds = 120): boolean {
  if (!token) return true;
  const payload = decodeAuthTokenPayload(token);
  if (!payload?.exp) return false;
  return payload.exp <= Math.floor(Date.now() / 1000) + skewSeconds;
}
