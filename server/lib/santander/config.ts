import { loadSantanderTls, type SantanderTls } from './tls.js';

/**
 * Configuração Santander (sandbox/produção) via variáveis de ambiente.
 * Paths padrão alinhados à doc PIX no portal (PUT /pix/v2/cob/{txid}).
 */
export type SantanderConfig = {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  pixKey: string;
  tls: SantanderTls;
  oauthTokenPath: string;
  pixCobPathPrefix: string;
  webhookSecret: string | null;
};

export function loadSantanderConfig(): { ok: true; config: SantanderConfig } | { ok: false; error: string } {
  const clientId = (process.env.SANTANDER_CLIENT_ID || '').trim();
  const clientSecret = (process.env.SANTANDER_CLIENT_SECRET || '').trim();
  const pixKey = (process.env.SANTANDER_PIX_KEY || '').trim();

  if (!clientId || !clientSecret) {
    return { ok: false, error: 'SANTANDER_CLIENT_ID e SANTANDER_CLIENT_SECRET são obrigatórios.' };
  }
  if (!pixKey) {
    return { ok: false, error: 'SANTANDER_PIX_KEY é obrigatória (chave PIX da conta PJ).' };
  }

  const env = (process.env.SANTANDER_ENV || 'sandbox').trim().toLowerCase();
  const defaultBase =
    env === 'production' ? 'https://trust-open.api.santander.com.br' : 'https://trust-sandbox.api.santander.com.br';
  const baseUrl = (process.env.SANTANDER_API_BASE_URL || defaultBase).replace(/\/$/, '');

  const tlsLoad = loadSantanderTls();
  if (!tlsLoad.ok) {
    return { ok: false, error: tlsLoad.hint ? `${tlsLoad.error} ${tlsLoad.hint}` : tlsLoad.error };
  }

  return {
    ok: true,
    config: {
      baseUrl,
      clientId,
      clientSecret,
      pixKey,
      tls: tlsLoad.tls,
      oauthTokenPath: (process.env.SANTANDER_OAUTH_TOKEN_PATH || '/auth/oauth/v2/token').trim(),
      pixCobPathPrefix: (process.env.SANTANDER_PIX_COB_PATH || '/pix/v2/cob').replace(/\/$/, ''),
      webhookSecret: (process.env.SANTANDER_WEBHOOK_SECRET || '').trim() || null,
    },
  };
}

export function isSantanderFinanceEnabled(): boolean {
  const provider = (process.env.FINANCE_PROVIDER || 'santander').trim().toLowerCase();
  if (provider === 'mercado_pago') return false;
  if (process.env.SANTANDER_ENABLED === 'false') return false;
  return Boolean((process.env.SANTANDER_CLIENT_ID || '').trim());
}
