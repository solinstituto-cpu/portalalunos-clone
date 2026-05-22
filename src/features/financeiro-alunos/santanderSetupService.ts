import { postApiJson } from '../../lib/apiBase';
import { getAuthToken } from '../../lib/authToken';

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const h: Record<string, string> = {};
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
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
    return { workspaces: [], error: result.data.error || `Erro HTTP ${result.status}` };
  }
  return {
    workspaces: result.data.workspaces || [],
    hint: result.data.hint,
  };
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
    return { error: result.data.error || `Erro HTTP ${result.status}` };
  }
  return {
    workspaceId: result.data.workspaceId,
    covenantCode: result.data.covenantCode,
    hint: result.data.hint,
  };
}
