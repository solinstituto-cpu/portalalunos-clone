import type { SantanderConfig } from './config.js';
import { santanderHttpsRequest } from './https.js';

let tokenCache: { accessToken: string; expiresAtMs: number } | null = null;

export async function getSantanderAccessToken(config: SantanderConfig): Promise<string> {
  const now = Date.now();
  if (tokenCache && now < tokenCache.expiresAtMs - 60_000) {
    return tokenCache.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.clientId,
    client_secret: config.clientSecret,
  }).toString();

  const url = `${config.baseUrl}${config.oauthTokenPath.startsWith('/') ? '' : '/'}${config.oauthTokenPath}`;

  const res = await santanderHttpsRequest({
    method: 'POST',
    url,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    tls: config.tls,
  });

  let parsed: { access_token?: string; expires_in?: number; error?: string; message?: string };
  try {
    parsed = JSON.parse(res.body) as typeof parsed;
  } catch {
    throw new Error(`Token Santander: resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 200)}`);
  }

  if (res.status < 200 || res.status >= 300 || !parsed.access_token) {
    const msg = parsed.message || parsed.error || res.body.slice(0, 300);
    throw new Error(
      `Falha ao obter token Santander (HTTP ${res.status}): ${msg}. Verifique certificado (.pfx ou cert+key PEM) e credenciais sandbox.`
    );
  }

  const expiresIn = Number(parsed.expires_in) || 3600;
  tokenCache = {
    accessToken: parsed.access_token,
    expiresAtMs: now + expiresIn * 1000,
  };
  return tokenCache.accessToken;
}
