/**
 * Chama a API de definição de senha (hash) quando o staff altera/cria senha.
 * Só funciona com JWT de staff (login via API).
 */
import { postApiJson } from './apiBase';
import { getAuthToken } from './authToken';

export async function setPasswordViaApi(userId: string, newPassword: string): Promise<boolean> {
  const token = getAuthToken();
  if (!token || !newPassword.trim()) return false;
  try {
    const result = await postApiJson<{ ok?: boolean }>(
      '/auth/set-password',
      { userId, newPassword: newPassword.trim() },
      { Authorization: `Bearer ${token}` }
    );
    return result.ok && !!result.data.ok;
  } catch {
    return false;
  }
}
