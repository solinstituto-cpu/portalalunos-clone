/**
 * Chama a API de definição de senha (hash) quando o staff altera/cria senha.
 * Só funciona com JWT de staff (login via API).
 */
import { getBasePath } from './basePath';
import { getAuthToken } from './authToken';

export async function setPasswordViaApi(userId: string, newPassword: string): Promise<boolean> {
  const base = getBasePath();
  const prefix = typeof window !== 'undefined' ? window.location.origin + (base || '') : '';
  const token = getAuthToken();
  if (!token || !newPassword.trim()) return false;
  try {
    const res = await fetch(`${prefix}/api/auth/set-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userId, newPassword: newPassword.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok && !!data.ok;
  } catch {
    return false;
  }
}
