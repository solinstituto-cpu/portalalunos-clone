import { getApiUrl, getApiUrlCandidates, postApiJson } from './apiBase';
import { logApiError, logApiSessionContext, logApiWarn } from './apiDebug';
import { getAuthToken } from './authToken';

/**
 * Envia e-mail de teste do modelo (Gestão → Notificadores).
 * Requer sessão staff e RESEND no servidor.
 */
export async function sendNotificationTestEmail(
  notificationTypeId: string,
  toEmail: string
): Promise<{ ok: boolean; error?: string; message?: string; debug?: string }> {
  const email = (toEmail || '').trim();
  if (!email.includes('@')) {
    return { ok: false, error: 'E-mail inválido.' };
  }

  logApiSessionContext({ acao: 'teste-email', notificationTypeId });

  const token = getAuthToken();
  if (!token) {
    const urls = getApiUrlCandidates('/notifications/test-envio');
    const debug =
      `Sem authToken no navegador. URLs que seriam usadas: ${urls.join(' | ')}. ` +
      'Saia, entre de novo e veja no console [Portal API] se o JWT foi gravado.';
    logApiError('Teste de e-mail bloqueado', { debug, urls });
    return {
      ok: false,
      error:
        'Sessão sem token da API. Saia, entre de novo com e-mail e senha. ' +
        'Abra o console (F12) e procure por [Portal API].',
      debug,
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
      const err = result.data.error || `Erro HTTP ${result.status} (${result.url})`;
      const debug = JSON.stringify(result.attempts ?? [], null, 0);
      logApiError('Teste de e-mail falhou', { err, url: result.url, attempts: result.attempts });
      return { ok: false, error: err, debug };
    }
    return { ok: true, message: result.data.message };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    logApiError('Exceção no teste de e-mail', e);
    return { ok: false, error: err };
  }
}

export { getApiUrl };
