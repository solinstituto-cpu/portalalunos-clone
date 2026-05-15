import { postApiJson } from './apiBase';
import { logApiError, logApiInfo, logApiWarn } from './apiDebug';
import { setAuthToken } from './authToken';

type LoginResponse = {
  token?: string;
  user?: { id: string; role: string; name: string; email: string; permissions?: unknown };
  error?: string;
};

/**
 * Obtém JWT via `/api/auth/login`, tentando todas as bases de API (Vercel, mesma origem, etc.).
 */
export async function fetchAuthToken(email: string, password: string): Promise<{
  ok: boolean;
  token?: string;
  user?: LoginResponse['user'];
  error?: string;
  url?: string;
}> {
  logApiInfo('Solicitando JWT (login API)…', { email: email.trim() });

  const result = await postApiJson<LoginResponse>('/auth/login', {
    email: email.trim(),
    password,
  });

  if (!result.ok || !result.data.token) {
    const err =
      result.data.error ||
      (result.status === 403
        ? 'Origem não permitida no servidor (ALLOWED_ORIGINS / PORTAL_PUBLIC_URL).'
        : result.status === 401
          ? 'E-mail ou senha inválidos na API (senha pode diferir do login direto no Supabase).'
          : result.status === 0
            ? 'Não foi possível contactar a API (CORS ou rede). Confira deploy no Vercel.'
            : `Não foi possível obter token (HTTP ${result.status || '—'}).`);
    logApiError('JWT não obtido', { error: err, url: result.url, attempts: result.attempts });
    return { ok: false, error: err, url: result.url };
  }

  setAuthToken(result.data.token);
  logApiInfo('JWT gravado em localStorage (authToken)', { url: result.url });
  return { ok: true, token: result.data.token, user: result.data.user, url: result.url };
}

/** Diagnóstico rápido após login (chamar no F12 se o teste de e-mail falhar). */
export function logAuthTokenStatus(): void {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null;
  if (token) logApiInfo('authToken presente', { length: token.length });
  else logApiWarn('authToken ausente — saia e entre de novo; veja logs [Portal API] no login.');
}
