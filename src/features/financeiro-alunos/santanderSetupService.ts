import { getApiJson, postApiJson } from '../../lib/apiBase';
import { getAuthToken } from '../../lib/authToken';

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const h: Record<string, string> = {};
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function authStatusError(status: number, error?: string): string {
  if (status === 401) {
    return (
      (error || 'Token inválido ou ausente') +
      ' — faça logout e login novamente no portal para renovar o JWT.'
    );
  }
  if (status === 403) {
    return (
      (error || 'Acesso negado') +
      ' — confira que o usuário tem papel admin / funcionário / coordenação / secretaria. Se sim, faça logout e login para renovar o JWT.'
    );
  }
  return error || `Erro HTTP ${status}`;
}

export type SantanderWorkspaceItem = {
  id?: string;
  type?: string;
  description?: string;
  covenants?: unknown;
  webhookURL?: string;
};

export async function listSantanderWorkspaces(): Promise<{
  workspaces: SantanderWorkspaceItem[];
  hint?: string;
  error?: string;
}> {
  const result = await postApiJson<{
    ok?: boolean;
    workspaces?: SantanderWorkspaceItem[];
    hint?: string;
    error?: string;
  }>('/santander-workspaces', {}, authHeaders());

  if (!result.ok) {
    return { workspaces: [], error: authStatusError(result.status, result.data.error) };
  }
  return {
    workspaces: result.data.workspaces || [],
    hint: result.data.hint,
  };
}

export type SantanderStatusResponse = {
  env: Record<string, { name: string; set: boolean; preview?: string }>;
  config:
    | { ok: true; baseUrl: string; billingEnvironment: string; pixApiMode: string; workspaceId: string | null; covenantCode: string | null; beneficiaryName: string | null; beneficiaryDocumentSet: boolean; tlsKind: string }
    | { ok: false; error: string };
  oauth?: { ok: boolean; error?: string; tokenLength?: number };
  workspaces?: {
    ok: boolean;
    total?: number;
    ids?: string[];
    currentConfigured?: string;
    currentExists?: boolean | null;
    error?: string;
  };
  tables?: {
    bank_charges: boolean;
    bank_webhook_events: boolean;
    pix_charges: boolean;
    boleto_charges: boolean;
    errors: string[];
  };
  checklist?: Record<string, boolean>;
  error?: string;
};

export async function getSantanderStatus(): Promise<{ data: SantanderStatusResponse | null; error?: string }> {
  const result = await getApiJson<SantanderStatusResponse>(
    '/santander-workspaces?action=status',
    authHeaders()
  );
  if (!result.ok) {
    return { data: null, error: authStatusError(result.status, result.data.error) };
  }
  return { data: result.data };
}

export async function createSantanderWorkspace(covenantCode: string, description?: string): Promise<{
  workspaceId?: string;
  covenantCode?: string;
  hint?: string;
  error?: string;
}> {
  const result = await postApiJson<{
    ok?: boolean;
    workspaceId?: string;
    covenantCode?: string;
    hint?: string;
    error?: string;
  }>(
    '/santander-workspaces',
    { covenantCode: covenantCode.trim(), description: description?.trim() || 'Portal Sol Alunos' },
    authHeaders()
  );

  if (!result.ok) {
    return { error: authStatusError(result.status, result.data.error) };
  }
  return {
    workspaceId: result.data.workspaceId,
    covenantCode: result.data.covenantCode,
    hint: result.data.hint,
  };
}
