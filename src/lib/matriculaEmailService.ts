import { ensureAuthToken, refreshAuthToken } from './authApi';
import { postApiJson } from './apiBase';
import { logApiError, logApiInfo, logApiWarn } from './apiDebug';
import { getSupabaseConfig, supabase } from './supabase';

export type MatriculaEmailParams = {
  toEmail: string;
  nomeAluno: string;
  nomeCurso?: string;
  nomeTurma?: string;
  /** ID da matrícula em student_enrollments (permite buscar data_inicio_prevista no servidor). */
  enrollmentId?: string;
  /** Data da matrícula (dd/mm/aaaa ou ISO). Se omitida, o servidor usa a data corrente. */
  dataMatricula?: string;
  /** Data de início prevista do curso (campo da matrícula; ISO YYYY-MM-DD ou dd/mm/aaaa). */
  dataInicio?: string;
};

function formatIsoDatePtBr(iso?: string): string | undefined {
  const raw = (iso || '').trim();
  if (!raw) return undefined;
  const s = raw.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return raw;
  const [y, m, d] = s.split('-').map(Number);
  if (!y || !m || !d) return raw;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

function buildMatriculaApiPayload(params: MatriculaEmailParams) {
  return {
    toEmail: params.toEmail.trim(),
    nome_aluno: params.nomeAluno.trim(),
    nome_curso: params.nomeCurso,
    nome_turma: params.nomeTurma,
    data_matricula: params.dataMatricula,
    data_inicio: formatIsoDatePtBr(params.dataInicio),
    enrollment_id: params.enrollmentId,
  };
}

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
      producao: true,
      ...buildMatriculaApiPayload(params),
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
    buildMatriculaApiPayload(params),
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
        ...buildMatriculaApiPayload(params),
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
  const session = await ensureAuthToken();
  if (!session.ok) {
    return { ok: false, error: session.error };
  }
  let token = session.token;

  const errors: string[] = [];

  const retryWithFreshToken = async (): Promise<string | null> => {
    const refreshed = await refreshAuthToken(token);
    if (refreshed.ok && refreshed.token) {
      token = refreshed.token;
      return token;
    }
    return null;
  };

  const typeId = await getMatriculaNotificationTypeId();
  if (!typeId) {
    errors.push('Aviso "Matrícula" inativo ou ausente em Notificadores.');
  } else {
    logApiInfo('Tentando e-mail de matrícula via /notifications/test-envio (produção)');
    let viaTest = await sendViaTestEnvioApi(params, token, typeId);
    if (!viaTest.ok && /401|token|inválido|ausente|expirad/i.test(viaTest.error || '')) {
      const fresh = await retryWithFreshToken();
      if (fresh) viaTest = await sendViaTestEnvioApi(params, fresh, typeId);
    }
    if (viaTest.ok) return { ok: true, skipped: viaTest.skipped };
    errors.push(`test-envio: ${viaTest.error || 'falhou'}`);
    if (viaTest.attempts?.length) {
      errors.push(formatApiDebug(viaTest.attempts));
    }
  }

  logApiInfo('Tentando e-mail de matrícula via /notifications/enviar-matricula');
  let viaMatricula = await sendViaEnviarMatriculaApi(params, token);
  if (!viaMatricula.ok && /401|token|inválido|ausente|expirad/i.test(viaMatricula.error || '')) {
    const fresh = await retryWithFreshToken();
    if (fresh) viaMatricula = await sendViaEnviarMatriculaApi(params, fresh);
  }
  if (viaMatricula.ok) return { ok: true, skipped: viaMatricula.skipped };
  errors.push(`enviar-matricula: ${viaMatricula.error || 'falhou'}`);
  if (viaMatricula.attempts?.length) {
    errors.push(formatApiDebug(viaMatricula.attempts));
  }

  for (const fn of EDGE_FUNCTION_NAMES) {
    let edge = await sendViaEdgeFunctionDirect(fn, params, token);
    if (!edge.ok && /401|sessão|token|expirad/i.test(edge.error || '')) {
      const fresh = await retryWithFreshToken();
      if (fresh) edge = await sendViaEdgeFunctionDirect(fn, params, fresh);
    }
    if (edge.ok) return { ok: true, skipped: edge.skipped };
    errors.push(edge.error || `${fn}: falhou`);
  }

  logApiWarn('Todas as rotas de e-mail de matrícula falharam', errors);

  const sessionHint = errors.some((e) => /401|token|inválido|expirad/i.test(e))
    ? 'Sua sessão da API expirou ou está inválida. Saia do portal e entre de novo.'
    : 'Verifique RESEND_API_KEY e o aviso "Matrícula" em Gestão → Notificadores.';

  return {
    ok: false,
    error: `Não foi possível enviar o e-mail de matrícula.\n\n${sessionHint}`,
  };
}
