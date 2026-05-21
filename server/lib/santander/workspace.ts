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
  const webhookURL =
    (input.webhookUrl || process.env.SANTANDER_WEBHOOK_URL || '').trim() ||
    'https://portalalunos.vercel.app/api/webhook-santander';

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
