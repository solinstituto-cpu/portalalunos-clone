import { useCallback, useEffect, useState } from 'react';
import { getCurrentUser } from '../lib/storage';
import { sendMatriculaCongratulationsEmail } from '../lib/matriculaEmailService';
import {
  countMatriculadosNaTurma,
  enrollStudentViaPortalInscricao,
  getCourses,
  getTurmasDisponiveisPortalInscricao,
  type CourseItem,
  type TurmaItem,
} from '../lib/supabaseService';
import { useCurrentStudent, useStudentPreview } from '../contexts/StudentPreviewContext';
import { useTheme } from '../contexts/ThemeContext';

/** Confirmações de inscrição pelo portal (só neste navegador; somem após ~7 dias). */
const PORTAL_INSCRICAO_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const STORAGE_KEY_PREFIX = 'portal_inscricao_confirmacoes_v1';

type ConfirmacaoInscricao = { turmaId: string; turmaName: string; at: number };

function storageKeyForUser(userId: string) {
  return `${STORAGE_KEY_PREFIX}:${userId}`;
}

function loadPruneConfirmacoes(userId: string): ConfirmacaoInscricao[] {
  try {
    const raw = localStorage.getItem(storageKeyForUser(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    const kept = parsed.filter(
      (x): x is ConfirmacaoInscricao =>
        Boolean(x) &&
        typeof (x as ConfirmacaoInscricao).turmaId === 'string' &&
        typeof (x as ConfirmacaoInscricao).turmaName === 'string' &&
        typeof (x as ConfirmacaoInscricao).at === 'number' &&
        now - (x as ConfirmacaoInscricao).at < PORTAL_INSCRICAO_TTL_MS
    );
    if (kept.length !== parsed.length) {
      localStorage.setItem(storageKeyForUser(userId), JSON.stringify(kept));
    }
    return kept.sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}

function appendConfirmacao(userId: string, turmaId: string, turmaName: string) {
  const kept = loadPruneConfirmacoes(userId);
  const without = kept.filter((x) => x.turmaId !== turmaId);
  const next: ConfirmacaoInscricao[] = [{ turmaId, turmaName, at: Date.now() }, ...without];
  localStorage.setItem(storageKeyForUser(userId), JSON.stringify(next));
}

function formatarDataHora(ts: number) {
  return new Date(ts).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function somaAteAproximadamente(ts: number) {
  return new Date(ts + PORTAL_INSCRICAO_TTL_MS).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function StudentInscricoes() {
  const { isPreviewMode } = useStudentPreview();
  const currentStudent = useCurrentStudent();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [loading, setLoading] = useState(true);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [matriculadosPorTurma, setMatriculadosPorTurma] = useState<Record<string, number>>({});
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmacoesRecentes, setConfirmacoesRecentes] = useState<ConfirmacaoInscricao[]>([]);

  const resolveIds = useCallback(() => {
    if (isPreviewMode && currentStudent) {
      return { studentKey: currentStudent.id, authKey: currentStudent.id };
    }
    const u = getCurrentUser();
    if (!u?.id) return null;
    return { studentKey: u.id, authKey: u.id };
  }, [isPreviewMode, currentStudent]);

  const refreshConfirmacoes = useCallback(() => {
    const ids = resolveIds();
    if (!ids) {
      setConfirmacoesRecentes([]);
      return;
    }
    setConfirmacoesRecentes(loadPruneConfirmacoes(ids.authKey));
  }, [resolveIds]);

  const load = useCallback(async () => {
    const ids = resolveIds();
    if (!ids) {
      setTurmas([]);
      setCourses([]);
      setMatriculadosPorTurma({});
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [list, coursesData] = await Promise.all([
        getTurmasDisponiveisPortalInscricao(ids.studentKey, ids.authKey),
        getCourses(),
      ]);
      setTurmas(list);
      setCourses(coursesData);
      const pairs = await Promise.all(
        list.map(async (t) => [t.id, await countMatriculadosNaTurma(t.id)] as const)
      );
      setMatriculadosPorTurma(Object.fromEntries(pairs));
    } catch (e) {
      console.error(e);
      setError('Não foi possível carregar as turmas disponíveis.');
      setTurmas([]);
    } finally {
      setLoading(false);
    }
  }, [resolveIds]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    refreshConfirmacoes();
  }, [refreshConfirmacoes]);

  const courseName = (id?: string | null) => {
    if (!id) return '—';
    return courses.find((c) => c.id === id)?.name || '—';
  };

  const handleEnroll = async (turmaId: string) => {
    const ids = resolveIds();
    if (!ids || enrollingId) return;
    if (!window.confirm('Confirmar inscrição nesta turma? A secretaria pode ajustar detalhes depois, se necessário.')) {
      return;
    }
    setEnrollingId(turmaId);
    setError(null);
    try {
      const r = await enrollStudentViaPortalInscricao(ids.studentKey, ids.authKey, turmaId);
      if (!r.ok) {
        setError(r.message || 'Não foi possível concluir a inscrição.');
        return;
      }
      const turmaRow = turmas.find((x) => x.id === turmaId);
      const turmaNome = turmaRow?.name?.trim() || 'Turma';
      if (r.newEnrollment && !isPreviewMode) {
        const u = getCurrentUser();
        const role = (u?.role || '').toLowerCase();
        const isAlunoPortal = role === 'aluno' || role === 'student';
        const toEmail = (u?.email || '').trim();
        if (isAlunoPortal && toEmail.includes('@')) {
          void sendMatriculaCongratulationsEmail({
            toEmail,
            nomeAluno: (u?.name || '').trim() || 'Aluno',
            nomeCurso: courseName(turmaRow?.course_id),
            nomeTurma: turmaNome,
          }).then((out) => {
            if (!out.ok && !out.skipped) console.warn('E-mail de matrícula (congratulações):', out.error);
          });
        }
      }
      appendConfirmacao(ids.authKey, turmaId, turmaNome);
      refreshConfirmacoes();
      await load();
    } catch (e) {
      console.error(e);
      setError('Erro ao processar a inscrição. Tente novamente.');
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div
        className={`rounded-2xl shadow-lg border p-6 ${
          isDark ? 'bg-white/10 border-white/10 backdrop-blur' : 'bg-white/90 border-orange-100'
        }`}
      >
        <h1
          className={`text-2xl font-bold mb-1 bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent`}
        >
          Inscrições em turmas
        </h1>
        <p className={`text-sm ${isDark ? 'text-blue-100/90' : 'text-gray-600'}`}>
          Aqui aparecem turmas que a escola disponibilizou para alunos da sua turma de origem. A matrícula é registrada no portal; não há cobrança automática no financeiro.
        </p>
      </div>

      {confirmacoesRecentes.length > 0 && (
        <div
          className={`rounded-2xl border p-5 space-y-3 ${
            isDark ? 'bg-emerald-950/40 border-emerald-700/50' : 'bg-emerald-50 border-emerald-200'
          }`}
        >
          <p className={`text-sm font-semibold ${isDark ? 'text-emerald-200' : 'text-emerald-900'}`}>
            Inscrições registradas recentemente
          </p>
          <p className={`text-xs ${isDark ? 'text-emerald-100/80' : 'text-emerald-800/90'}`}>
            Estes avisos ficam visíveis por cerca de uma semana neste aparelho, só para você ter certeza de que a solicitação foi enviada. Depois somem sozinhos.
          </p>
          <ul className="space-y-3">
            {confirmacoesRecentes.map((c) => (
              <li
                key={c.turmaId}
                className={`rounded-xl px-4 py-3 text-sm ${
                  isDark ? 'bg-black/20 text-emerald-50' : 'bg-white text-emerald-950 shadow-sm'
                }`}
              >
                <p className="font-medium">Inscrito na turma: {c.turmaName}</p>
                <p className={`text-xs mt-1 ${isDark ? 'text-emerald-200/80' : 'text-emerald-800/80'}`}>
                  Registrado em {formatarDataHora(c.at)} · este lembrete some após {somaAteAproximadamente(c.at)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            isDark ? 'bg-red-950/50 border-red-800 text-red-200' : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[160px] gap-3">
          <div className={`animate-spin rounded-full h-10 w-10 border-b-2 ${isDark ? 'border-blue-400' : 'border-orange-500'}`} />
          <p className={`text-sm ${isDark ? 'text-blue-200' : 'text-gray-600'}`}>Carregando turmas abertas para inscrição...</p>
        </div>
      ) : turmas.length === 0 ? (
        <div
          className={`rounded-2xl border p-8 text-center ${
            isDark ? 'bg-white/5 border-white/10 text-blue-100/80' : 'bg-white/80 border-gray-200 text-gray-600'
          }`}
        >
          <div className="text-4xl mb-3">📋</div>
          <p className="font-medium">Nenhuma turma disponível para inscrição no momento.</p>
          <p className="text-sm mt-2">
            Isso pode ocorrer se você já estiver na turma, se não houver vagas, ou se a escola ainda não tiver liberado inscrições para a sua turma atual.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {turmas.map((t) => {
            const max = t.max_students;
            const n = matriculadosPorTurma[t.id] ?? 0;
            const vagas =
              max != null && max > 0 ? Math.max(0, max - n) : null;
            return (
              <li
                key={t.id}
                className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                  isDark ? 'bg-white/10 border-white/10' : 'bg-white/90 border-orange-100 shadow-sm'
                }`}
              >
                <div>
                  <p className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{t.name}</p>
                  <p className={`text-sm ${isDark ? 'text-blue-100/80' : 'text-gray-600'}`}>
                    Curso: {courseName(t.course_id)}
                  </p>
                  <p className={`text-xs mt-1 ${isDark ? 'text-blue-200/70' : 'text-gray-500'}`}>
                    {max != null && max > 0 ? (
                      <>
                        Matriculados: {n} / {max}
                        {vagas != null && ` · Vagas restantes: ${vagas}`}
                      </>
                    ) : (
                      <>Matriculados: {n}</>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!!enrollingId || (vagas != null && vagas <= 0)}
                  onClick={() => handleEnroll(t.id)}
                  className={`shrink-0 px-5 py-2.5 rounded-xl font-medium text-white transition ${
                    enrollingId === t.id
                      ? 'bg-gray-400 cursor-wait'
                      : vagas != null && vagas <= 0
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 shadow-md'
                  }`}
                >
                  {enrollingId === t.id ? 'Processando...' : 'Inscrever-me'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
