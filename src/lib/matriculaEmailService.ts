import { postApiJson } from './apiBase';
import { logApiError, logApiInfo, logApiWarn } from './apiDebug';
import { getAuthToken } from './authToken';
import { getSupabaseConfig, supabase } from './supabase';

export type MatriculaEmailParams = {
  toEmail: string;
  nomeAluno: string;
  nomeCurso?: string;
  nomeTurma?: string;
  dataMatricula?: string;
};

type MatriculaApiResponse = {
  ok?: boolean;
  skipped?: boolean;
  message?: string;
  error?: string;
};

const EDGE_FUNCTION_NAMES = ['clever-worker', 'send-notifications'] as const;

function formatApiDebug(attempts?: { url: string; status: number; error?: string }[]): string {
  if (!attempts?.length) return '';
  return attempts.map((a) => `${a.url} → ${a.error || `HTTP ${a.status}`}`).join('\n');
}

async function getMatriculaNotificationTypeId(): Promise<string | null> {
  const { data, error } = await supabase
    .from('notification_types')
    .select('id')
    .eq('type', 'matricula')
    .eq('is_active', true)
    .maybeSingle();
  if (error || !data?.id) return null;
  return String(data.id);
}

/** Rota já publicada no Vercel (mesma do botão Testar em Notificadores). */
async function sendViaTestEnvioApi(
  params: MatriculaEmailParams,
  token: string,
  notificationTypeId: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string; attempts?: { url: string; status: number; error?: string }[] }> {
  const result = await postApiJson<MatriculaApiResponse>(
    '/notifications/test-envio',
    {
      notificationTypeId,
      toEmail: params.toEmail.trim(),
      producao: true,
      nome_aluno: params.nomeAluno.trim(),
      nome_curso: params.nomeCurso,
      nome_turma: params.nomeTurma,
      data_matricula: params.dataMatricula,
    },
    { Authorization: `Bearer ${token}` }
  );

  if (result.ok && !result.data.error) {
    return { ok: true };
  }
  return {
    ok: false,
    error: result.data.error || `HTTP ${result.status}`,
    attempts: result.attempts,
  };
}

async function sendViaEnviarMatriculaApi(
  params: MatriculaEmailParams,
  token: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string; attempts?: { url: string; status: number; error?: string }[] }> {
  const result = await postApiJson<MatriculaApiResponse>(
    '/notifications/enviar-matricula',
    {
      toEmail: params.toEmail.trim(),
      nome_aluno: params.nomeAluno.trim(),
      nome_curso: params.nomeCurso,
      nome_turma: params.nomeTurma,
      data_matricula: params.dataMatricula,
    },
    { Authorization: `Bearer ${token}` }
  );

  if (result.ok && !result.data.error) {
    if (result.data.skipped) return { ok: true, skipped: true };
    return { ok: true };
  }
  return {
    ok: false,
    error: result.data.error || `HTTP ${result.status}`,
    attempts: result.attempts,
  };
}

/** Fetch direto à Edge Function (evita problemas do supabase.functions.invoke). */
async function sendViaEdgeFunctionDirect(
  functionName: string,
  params: MatriculaEmailParams,
  token: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const { url, key } = getSupabaseConfig();
  const endpoint = `${url.replace(/\/$/, '')}/functions/v1/${functionName}`;

  logApiInfo(`Edge Function ${functionName}`, { endpoint });

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`,
        'X-Portal-Token': token,
      },
      body: JSON.stringify({
        action: 'enviar_matricula',
        toEmail: params.toEmail.trim(),
        nome_aluno: params.nomeAluno.trim(),
        nome_curso: params.nomeCurso,
        nome_turma: params.nomeTurma,
        data_matricula: params.dataMatricula,
      }),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: `${functionName}: ${msg}` };
  }

  const rawText = await res.text().catch(() => '');
  const contentType = (res.headers.get('content-type') || '').toLowerCase();

  if (!contentType.includes('application/json')) {
    if (res.status === 404) {
      return { ok: false, error: `${functionName} não existe no Supabase (404).` };
    }
    return {
      ok: false,
      error: `${functionName}: resposta não-JSON (HTTP ${res.status}). Faça deploy da função.`,
    };
  }

  let data: MatriculaApiResponse = {};
  try {
    data = JSON.parse(rawText) as MatriculaApiResponse;
  } catch {
    return { ok: false, error: `${functionName}: JSON inválido.` };
  }

  if (!res.ok || data.error) {
    return { ok: false, error: data.error || `${functionName}: HTTP ${res.status}` };
  }
  if (data.skipped) return { ok: true, skipped: true };
  if (data.ok) return { ok: true };
  return { ok: false, error: data.message || 'Resposta inválida da Edge Function.' };
}

/**
 * Envia e-mail de matrícula (template tipo `matricula` em Notificadores).
 * Ordem: API test-envio (Vercel) → enviar-matricula (Vercel) → Edge clever-worker / send-notifications.
 */
export async function sendMatriculaCongratulationsEmail(
  params: MatriculaEmailParams
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const toEmail = (params.toEmail || '').trim();
  if (!toEmail.includes('@')) {
    return { ok: false, error: 'E-mail do aluno ausente ou inválido.' };
  }
  const token = getAuthToken();
  if (!token) {
    return { ok: false, error: 'Sem sessão para enviar e-mail. Saia e entre de novo.' };
  }

  const errors: string[] = [];

  const typeId = await getMatriculaNotificationTypeId();
  if (!typeId) {
    errors.push('Aviso "Matrícula" inativo ou ausente em Notificadores.');
  } else {
    logApiInfo('Tentando e-mail de matrícula via /notifications/test-envio (produção)');
    const viaTest = await sendViaTestEnvioApi(params, token, typeId);
    if (viaTest.ok) return { ok: true, skipped: viaTest.skipped };
    errors.push(`test-envio: ${viaTest.error || 'falhou'}`);
    if (viaTest.attempts?.length) {
      errors.push(formatApiDebug(viaTest.attempts));
    }
  }

  logApiInfo('Tentando e-mail de matrícula via /notifications/enviar-matricula');
  const viaMatricula = await sendViaEnviarMatriculaApi(params, token);
  if (viaMatricula.ok) return { ok: true, skipped: viaMatricula.skipped };
  errors.push(`enviar-matricula: ${viaMatricula.error || 'falhou'}`);
  if (viaMatricula.attempts?.length) {
    errors.push(formatApiDebug(viaMatricula.attempts));
  }

  for (const fn of EDGE_FUNCTION_NAMES) {
    const edge = await sendViaEdgeFunctionDirect(fn, params, token);
    if (edge.ok) return { ok: true, skipped: edge.skipped };
    errors.push(edge.error || `${fn}: falhou`);
  }

  logApiWarn('Todas as rotas de e-mail de matrícula falharam', errors);
  return {
    ok: false,
    error: [
      'Não foi possível enviar o e-mail de matrícula.',
      '',
      ...errors,
      '',
      'Ações necessárias:',
      '1) Redeploy no Vercel (pasta api/) — npm run build e publicar no Vercel.',
      '2) Supabase → Edge Functions → publicar clever-worker com o código atualizado.',
      '3) Secret JWT_SECRET na Edge (igual ao Vercel) + RESEND_API_KEY.',
    ].join('\n'),
  };
}
