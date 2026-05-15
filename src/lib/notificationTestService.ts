import { getApiUrl, postApiJson } from './apiBase';
import { getAuthToken } from './authToken';

/**
 * Envia e-mail de teste do modelo (Gestão → Notificadores).
 * Requer sessão staff e RESEND no servidor.
 */
export async function sendNotificationTestEmail(
  notificationTypeId: string,
  toEmail: string
): Promise<{ ok: boolean; error?: string; message?: string }> {
  const email = (toEmail || '').trim();
  if (!email.includes('@')) {
    return { ok: false, error: 'E-mail inválido.' };
  }
  const token = getAuthToken();
  if (!token) {
    return {
      ok: false,
      error:
        'Sessão sem token da API. Saia do sistema, entre de novo com e-mail e senha e tente outra vez. Se o problema continuar, abra o console (F12) após o login e veja se aparece "token API não obtido".',
    };
  }
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    const result = await postApiJson<{ ok?: boolean; message?: string; error?: string }>(
      '/notifications/test-envio',
      { notificationTypeId, toEmail: email },
      headers
    );
    if (!result.ok) {
      return {
        ok: false,
        error: result.data.error || `Erro HTTP ${result.status} (${result.url})`,
      };
    }
    return { ok: true, message: result.data.message };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** URL usada no último envio (debug). */
export { getApiUrl };
