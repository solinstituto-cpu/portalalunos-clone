import { loadSantanderTls, type SantanderTls } from './tls.js';

export type SantanderPixApiMode = 'collection' | 'bacen';

/**
 * Configuração Santander (sandbox/produção).
 * Padrão: Hub de Cobrança (collection) — produto "Pix - Geração de QR Code" no portal.
 * Modo bacen: PUT /pix/v2/cob/{txid} (exige outro produto/API no portal).
 */
export type SantanderConfig = {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  pixKey: string;
  tls: SantanderTls;
  oauthTokenPath: string;
  pixApiMode: SantanderPixApiMode;
  pixCobPathPrefix: string;
  collectionBankSlipsPath: string;
  workspaceId: string;
  covenantCode: string;
  billingEnvironment: string;
  beneficiaryName: string;
  beneficiaryDocument: string;
  webhookSecret: string | null;
};

export type LoadSantanderConfigOptions = {
  /** Só exige workspace/convênio/beneficiário ao gerar cobrança PIX (não na API de workspace). */
  requireChargeFields?: boolean;
};

export function loadSantanderConfig(
  opts: LoadSantanderConfigOptions = {}
): { ok: true; config: SantanderConfig } | { ok: false; error: string } {
  const requireCharge = opts.requireChargeFields !== false;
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

  const rawMode = (process.env.SANTANDER_PIX_API_MODE || 'collection').trim().toLowerCase();
  const pixApiMode: SantanderPixApiMode = rawMode === 'bacen' ? 'bacen' : 'collection';

  const workspaceId = (process.env.SANTANDER_WORKSPACE_ID || '').trim();
  const covenantCode = (process.env.SANTANDER_COVENANT_CODE || '').trim();
  const beneficiaryName = (process.env.SANTANDER_BENEFICIARY_NAME || '').trim();
  const beneficiaryDocument = (process.env.SANTANDER_BENEFICIARY_DOCUMENT || '').trim();

  if (pixApiMode === 'collection' && requireCharge) {
    if (!beneficiaryName || !beneficiaryDocument) {
      return {
        ok: false,
        error:
          'Modo collection: configure SANTANDER_BENEFICIARY_NAME e SANTANDER_BENEFICIARY_DOCUMENT (CNPJ da escola).',
      };
    }
    if (!workspaceId || !covenantCode) {
      return {
        ok: false,
        error:
          'Modo collection: configure SANTANDER_COVENANT_CODE (gerente/contrato) e SANTANDER_WORKSPACE_ID (crie via POST /api/santander-workspaces ou GET para listar). Veja docs/SANTANDER_ONBOARDING_PJ.md §1.1.1.',
      };
    }
  }

  const tlsLoad = loadSantanderTls();
  if (!tlsLoad.ok) {
    return { ok: false, error: tlsLoad.hint ? `${tlsLoad.error} ${tlsLoad.hint}` : tlsLoad.error };
  }

  const billingEnvironment =
    (process.env.SANTANDER_BILLING_ENVIRONMENT || '').trim() ||
    (env === 'production' ? 'PRODUCAO' : 'sandbox');

  return {
    ok: true,
    config: {
      baseUrl,
      clientId,
      clientSecret,
      pixKey,
      tls: tlsLoad.tls,
      oauthTokenPath: (process.env.SANTANDER_OAUTH_TOKEN_PATH || '/auth/oauth/v2/token').trim(),
      pixApiMode,
      pixCobPathPrefix: (process.env.SANTANDER_PIX_COB_PATH || '/pix/v2/cob').replace(/\/$/, ''),
      collectionBankSlipsPath: (
        process.env.SANTANDER_COLLECTION_PATH || '/collection_bill_management/v2/workspaces'
      ).replace(/\/$/, ''),
      workspaceId,
      covenantCode,
      billingEnvironment,
      beneficiaryName,
      beneficiaryDocument,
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
