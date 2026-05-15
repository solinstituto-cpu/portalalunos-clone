import { postApiJson } from './apiBase';
import { getAuthToken } from './authToken';

export type MatriculaEmailParams = {
  toEmail: string;
  nomeAluno: string;
  nomeCurso?: string;
  nomeTurma?: string;
  /** Se omitido, a API usa a data de hoje no fuso do servidor */
  dataMatricula?: string;
};

/**
 * Envia o e-mail de congratulações (template `matricula` nos Notificadores).
 * Falha silenciosa se não houver token, e-mail inválido ou tipo inativo (skipped no JSON).
 */
export async function sendMatriculaCongratulationsEmail(params: MatriculaEmailParams): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const toEmail = (params.toEmail || '').trim();
  if (!toEmail.includes('@')) {
    return { ok: false, error: 'E-mail do aluno ausente ou inválido.' };
  }
  const token = getAuthToken();
  if (!token) {
    return { ok: false, error: 'Sem sessão para enviar e-mail.' };
  }
  try {
    const result = await postApiJson<{ ok?: boolean; skipped?: boolean; message?: string; error?: string }>(
      '/notifications/enviar-matricula',
      {
        toEmail,
        nome_aluno: params.nomeAluno.trim(),
        nome_curso: params.nomeCurso,
        nome_turma: params.nomeTurma,
        data_matricula: params.dataMatricula,
      },
      { Authorization: `Bearer ${token}` }
    );
    if (!result.ok) {
      return { ok: false, error: result.data.error || `Erro HTTP ${result.status}` };
    }
    if (result.data.skipped) {
      return { ok: true, skipped: true };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
