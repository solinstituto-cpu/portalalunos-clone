import { postApiJson } from './apiBase';
import { logApiError, logApiInfo, logApiWarn } from './apiDebug';
import {
  getAuthToken,
  isAuthTokenExpired,
  setAuthToken,
} from './authToken';

type LoginResponse = {
  token?: string;
  user?: {
    id: string;
    role: string;
    name: string;
    email: string;
    permissions?: unknown;
    modules_access?: unknown;
    modulesAccess?: unknown;
  };
  error?: string;
};

type RefreshResponse = {
  token?: string;
  error?: string;
};

const STAFF_ROLES = ['admin', 'funcionario', 'coordenador', 'secretaria', 'professor'] as const;

export function roleNeedsApiToken(role: string): boolean {
  return STAFF_ROLES.includes(role.toLowerCase() as (typeof STAFF_ROLES)[number]);
}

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

/** Renova JWT expirado sem pedir senha de novo (até ~90 dias após expirar). */
export async function refreshAuthToken(existingToken?: string): Promise<{
  ok: boolean;
  token?: string;
  error?: string;
}> {
  const token = (existingToken || getAuthToken() || '').trim();
  if (!token) {
    return { ok: false, error: 'Sem token para renovar.' };
  }

  logApiInfo('Renovando JWT (refresh)…');

  const result = await postApiJson<RefreshResponse>(
    '/auth/refresh',
    { token },
    { Authorization: `Bearer ${token}` }
  );

  if (!result.ok || !result.data.token) {
    const err =
      result.data.error ||
      (result.status === 401
        ? 'Sessão expirada. Saia e entre novamente.'
        : `Não foi possível renovar o token (HTTP ${result.status || '—'}).`);
    logApiWarn('Refresh JWT falhou', { error: err, url: result.url });
    return { ok: false, error: err };
  }

  setAuthToken(result.data.token);
  logApiInfo('JWT renovado com sucesso');
  return { ok: true, token: result.data.token };
}

let refreshInFlight: Promise<{ ok: boolean; token?: string; error?: string }> | null = null;

/**
 * Garante JWT válido para chamadas à API (e-mail, financeiro, etc.).
 * Renova automaticamente se estiver expirado.
 */
export async function ensureAuthToken(): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  let token = getAuthToken();

  if (token && !isAuthTokenExpired(token)) {
    return { ok: true, token };
  }

  if (token && isAuthTokenExpired(token)) {
    if (!refreshInFlight) {
      refreshInFlight = refreshAuthToken(token).finally(() => {
        refreshInFlight = null;
      });
    }
    const refreshed = await refreshInFlight;
    if (refreshed.ok && refreshed.token) {
      return { ok: true, token: refreshed.token };
    }
    return {
      ok: false,
      error: refreshed.error || 'Sessão expirada. Saia e entre novamente.',
    };
  }

  return {
    ok: false,
    error: 'Sessão sem token da API. Saia e entre novamente com e-mail e senha.',
  };
}

/** Diagnóstico rápido após login (chamar no F12 se o teste de e-mail falhar). */
export function logAuthTokenStatus(): void {
  const token = getAuthToken();
  if (token) {
    const expired = isAuthTokenExpired(token, 0);
    logApiInfo('authToken presente', { length: token.length, expired });
  } else {
    logApiWarn('authToken ausente — saia e entre de novo; veja logs [Portal API] no login.');
  }
}
