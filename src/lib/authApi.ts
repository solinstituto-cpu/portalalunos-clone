import { postApiJson } from './apiBase';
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
          ? 'E-mail ou senha inválidos na API.'
          : result.status === 0
            ? 'Não foi possível contactar a API (CORS ou rede). Publique o último deploy no Vercel.'
            : `Não foi possível obter token (HTTP ${result.status || '—'}).`);
    return { ok: false, error: err, url: result.url };
  }

  setAuthToken(result.data.token);
  return { ok: true, token: result.data.token, user: result.data.user, url: result.url };
}
