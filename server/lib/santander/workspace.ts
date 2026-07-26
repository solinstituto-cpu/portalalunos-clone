import type { SantanderConfig } from './config.js';
import { getSantanderAccessToken } from './auth.js';
import { santanderJsonHeaders } from './apiHeaders.js';
import { formatSantanderApiError } from './errors.js';
import { santanderHttpsRequest } from './https.js';

function workspacesBasePath(config: SantanderConfig): string {
  return config.collectionBankSlipsPath.replace(/\/workspaces\/?$/, '') + '/workspaces';
}

export async function listSantanderWorkspaces(config: SantanderConfig): Promise<Record<string, unknown>[]> {
  const token = await getSantanderAccessToken(config);
  const url = `${config.baseUrl}${workspacesBasePath(config)}`;

  const res = await santanderHttpsRequest({
    method: 'GET',
    url,
    headers: santanderJsonHeaders(config, token),
    tls: config.tls,
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(res.body);
  } catch {
    throw new Error(`Listar workspaces: resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 300)}`);
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(
      formatSantanderApiError(res.status, res.body, parsed as Record<string, unknown> | undefined)
    );
  }

  if (Array.isArray(parsed)) return parsed as Record<string, unknown>[];
  const content = (parsed as { content?: unknown })?.content;
  if (Array.isArray(content)) return content as Record<string, unknown>[];
  return [];
}

export type CreateWorkspaceInput = {
  covenantCode: string;
  description?: string;
  webhookUrl?: string;
};

const DEFAULT_WEBHOOK_URL = 'https://portal.solinstituto.com.br/api/webhook-santander';

function resolveWebhookUrl(input?: string): string {
  return (input || process.env.SANTANDER_WEBHOOK_URL || '').trim() || DEFAULT_WEBHOOK_URL;
}

export async function createSantanderWorkspace(
  config: SantanderConfig,
  input: CreateWorkspaceInput
): Promise<Record<string, unknown>> {
  const covenantCode = input.covenantCode.trim();
  if (!covenantCode) {
    throw new Error('covenantCode é obrigatório para criar workspace.');
  }

  const token = await getSantanderAccessToken(config);
  const url = `${config.baseUrl}${workspacesBasePath(config)}`;
  const webhookURL = resolveWebhookUrl(input.webhookUrl);

  const body = {
    type: 'BILLING',
    description: (input.description || 'Portal Sol — cobranças').slice(0, 30),
    covenants: [{ code: covenantCode }],
    webhookURL,
    bankSlipBillingWebhookActive: true,
    pixBillingWebhookActive: true,
  };

  const res = await santanderHttpsRequest({
    method: 'POST',
    url,
    headers: santanderJsonHeaders(config, token),
    body: JSON.stringify(body),
    tls: config.tls,
  });

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(res.body) as Record<string, unknown>;
  } catch {
    throw new Error(`Criar workspace: resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 300)}`);
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(formatSantanderApiError(res.status, res.body, parsed));
  }

  return parsed;
}

export type UpdateWorkspaceInput = {
  webhookUrl?: string;
  description?: string;
  bankSlipBillingWebhookActive?: boolean;
  pixBillingWebhookActive?: boolean;
};

/** Atualiza um workspace existente (PATCH) — usado para corrigir webhookURL. */
export async function updateSantanderWorkspace(
  config: SantanderConfig,
  workspaceId: string,
  input: UpdateWorkspaceInput
): Promise<Record<string, unknown>> {
  const id = (workspaceId || '').trim();
  if (!id) throw new Error('workspaceId é obrigatório para atualizar workspace.');

  const token = await getSantanderAccessToken(config);
  const url = `${config.baseUrl}${workspacesBasePath(config)}/${id}`;

  const body: Record<string, unknown> = {};
  if (input.webhookUrl) body.webhookURL = input.webhookUrl;
  if (input.description) body.description = input.description.slice(0, 30);
  if (input.bankSlipBillingWebhookActive != null) body.bankSlipBillingWebhookActive = input.bankSlipBillingWebhookActive;
  if (input.pixBillingWebhookActive != null) body.pixBillingWebhookActive = input.pixBillingWebhookActive;

  const res = await santanderHttpsRequest({
    method: 'PATCH',
    url,
    headers: santanderJsonHeaders(config, token),
    body: JSON.stringify(body),
    tls: config.tls,
  });

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(res.body) as Record<string, unknown>;
  } catch {
    throw new Error(`Atualizar workspace: resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 300)}`);
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(formatSantanderApiError(res.status, res.body, parsed));
  }

  return parsed;
}
