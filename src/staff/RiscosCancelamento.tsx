import { useState, useEffect, useMemo, useCallback } from 'react';
import { getCourses, getTurmas, type CourseItem, type TurmaItem } from '../lib/supabaseService';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import { getTemplateMessage } from '../lib/whatsappUtils';
import { WhatsAppButton } from '../components/WhatsAppButton';
import {
  computeRiskForAllStudentsBatched,
  type StudentRiskResult,
  type RiskLevel,
} from '../lib/riskRadarService';
import {
  getLatestRiskActionsByStudentIds,
  getRiskActionsByStudentId,
  saveRiskAction,
  type ResultStatusValue,
  type RiskActionRow,
} from '../lib/riskActionsService';
import { getCurrentUser } from '../lib/storage';

function formatActionDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/** Opções de resultado da ação (visuais, padronizadas). */
const RESULT_OPTIONS: { value: ResultStatusValue; label: string; color: string }[] = [
  { value: 'em_andamento', label: 'Em andamento', color: 'bg-blue-100 text-blue-800' },
  { value: 'concluido', label: 'Concluído com sucesso', color: 'bg-emerald-100 text-emerald-800' },
  { value: 'sem_retorno', label: 'Sem retorno do aluno', color: 'bg-amber-100 text-amber-800' },
  { value: 'nao_resolvido', label: 'Não resolvido', color: 'bg-red-100 text-red-800' },
  { value: 'cancelamento_evitado', label: 'Cancelamento evitado', color: 'bg-green-100 text-green-800' },
  { value: 'outro', label: 'Outro', color: 'bg-gray-100 text-gray-800' },
];

const RISCO_LABEL: Record<RiskLevel, string> = {
  alto: 'Alto',
  medio: 'Médio',
  baixo: 'Baixo',
};

function getCourseNameById(courses: CourseItem[], courseId?: string | null): string {
  if (!courseId) return '—';
  return courses.find((c) => c.id === courseId)?.name ?? '—';
}

function getTurmaNameById(turmas: TurmaItem[], turmaId?: string | null): string {
  if (!turmaId) return '—';
  return turmas.find((t) => t.id === turmaId)?.name ?? '—';
}

/** Verifica se o aluno pertence ao curso/turma (considera course_ids/turma_ids). */
function studentMatchesCourse(student: StudentRiskResult['student'], courseId: string): boolean {
  if (student.course_id === courseId) return true;
  const ids = Array.isArray(student.course_ids) ? student.course_ids : [];
  return ids.includes(courseId);
}

function studentMatchesTurma(student: StudentRiskResult['student'], turmaId: string): boolean {
  if (student.turma_id === turmaId) return true;
  const ids = Array.isArray(student.turma_ids) ? student.turma_ids : [];
  return ids.includes(turmaId);
}

export default function RiscosCancelamento() {
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [results, setResults] = useState<StudentRiskResult[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCourseId, setFilterCourseId] = useState('');
  const [filterTurmaId, setFilterTurmaId] = useState('');
  const [filterRisk, setFilterRisk] = useState<RiskLevel | ''>('');
  const [riskActionsMap, setRiskActionsMap] = useState<
    Map<
      string,
      {
        actionText: string;
        performedByName: string;
        createdAt: string;
        resultStatus: string | null;
        resultNotes: string | null;
      }
    >
  >(new Map());
  const [actionInputs, setActionInputs] = useState<Record<string, string>>({});
  const [resultSelects, setResultSelects] = useState<Record<string, ResultStatusValue | ''>>({});
  const [resultNotes, setResultNotes] = useState<Record<string, string>>({});
  const [savingActionFor, setSavingActionFor] = useState<string | null>(null);
  const [timelineModal, setTimelineModal] = useState<{ studentId: string; studentName: string } | null>(null);
  const [timelineActions, setTimelineActions] = useState<RiskActionRow[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [whatsappTemplates, setWhatsappTemplates] = useState<{ key: string; label: string; message: string }[] | undefined>(undefined);

  useEffect(() => {
    (async () => {
      const [coursesData, turmasData] = await Promise.all([getCourses(), getTurmas()]);
      setCourses(coursesData);
      setTurmas(turmasData);
    })();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setProgress(null);
    computeRiskForAllStudentsBatched((loaded, total) => {
      if (!cancelled) setProgress({ loaded, total });
    })
      .then((data) => {
        if (!cancelled) setResults(data);
      })
      .catch((err) => {
        console.error('Erro ao calcular riscos:', err);
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setProgress(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadRiskActions = useCallback(async (studentIds: string[]) => {
    const map = await getLatestRiskActionsByStudentIds(studentIds);
    setRiskActionsMap(map);
  }, []);

  useEffect(() => {
    if (results.length > 0) {
      loadRiskActions(results.map((r) => r.student.id));
    }
  }, [results, loadRiskActions]);

  useEffect(() => {
    getSchoolSettings().then((s) => setWhatsappTemplates(s?.whatsapp_templates));
  }, []);

  const handleRegisterAction = async (studentId: string) => {
    const text = (actionInputs[studentId] || '').trim();
    if (!text) return;
    const user = getCurrentUser();
    const userName = user?.name || 'Usuário';
    const userId = user?.id || null;
    const resultStatus = (resultSelects[studentId] || '') as ResultStatusValue | '' | undefined;
    const resultNotesVal = (resultNotes[studentId] || '').trim() || undefined;
    setSavingActionFor(studentId);
    const saved = await saveRiskAction(
      studentId,
      userId,
      userName,
      text,
      resultStatus || undefined,
      resultNotesVal
    );
    setSavingActionFor(null);
    if (saved) {
      setActionInputs((prev) => ({ ...prev, [studentId]: '' }));
      setResultSelects((prev) => ({ ...prev, [studentId]: '' }));
      setResultNotes((prev) => ({ ...prev, [studentId]: '' }));
      const map = await getLatestRiskActionsByStudentIds([studentId]);
      setRiskActionsMap((prev) => {
        const next = new Map(prev);
        const entry = map.get(studentId);
        if (entry) next.set(studentId, entry);
        return next;
      });
    }
  };

  const getResultLabel = (resultStatus: string | null, resultNotes: string | null) => {
    if (!resultStatus) return null;
    const opt = RESULT_OPTIONS.find((o) => o.value === resultStatus);
    const label = opt?.label ?? resultStatus;
    if (resultNotes) return `${label}: ${resultNotes}`;
    return label;
  };

  const openTimelineModal = async (studentId: string, studentName: string) => {
    setTimelineModal({ studentId, studentName });
    setTimelineLoading(true);
    const actions = await getRiskActionsByStudentId(studentId);
    setTimelineActions(actions);
    setTimelineLoading(false);
  };

  const closeTimelineModal = () => {
    setTimelineModal(null);
    setTimelineActions([]);
  };

  const filtered = useMemo(() => {
    return results.filter((r) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        if (
          !r.student.name?.toLowerCase().includes(q) &&
          !r.student.email?.toLowerCase().includes(q)
        )
          return false;
      }
      if (filterCourseId && !studentMatchesCourse(r.student, filterCourseId)) return false;
      if (filterTurmaId && !studentMatchesTurma(r.student, filterTurmaId)) return false;
      if (filterRisk && r.level !== filterRisk) return false;
      return true;
    });
  }, [results, searchTerm, filterCourseId, filterTurmaId, filterRisk]);

  const counts = useMemo(() => {
    const alto = results.filter((r) => r.level === 'alto').length;
    const medio = results.filter((r) => r.level === 'medio').length;
    const baixo = results.filter((r) => r.level === 'baixo').length;
    return { alto, medio, baixo, total: results.length };
  }, [results]);

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Email', 'Telefone', 'Risco', 'Pontuação', 'Motivos', 'Ação registrada', 'Resultado da ação'];
    const rows = filtered.map((r) => {
      const action = riskActionsMap.get(r.student.id);
      const resultLabel = action ? getResultLabel(action.resultStatus, action.resultNotes) : '';
      return [
        r.student.name ?? '',
        r.student.email ?? '',
        r.student.phone ?? '',
        RISCO_LABEL[r.level],
        String(r.score),
        r.reasons.join('; '),
        action ? `${action.actionText} (por ${action.performedByName})` : '',
        resultLabel ?? '',
      ];
    });
    const csv =
      BOM +
      [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join(
        '\r\n'
      );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `riscos_cancelamento_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const dotColor = (level: RiskLevel) => {
    switch (level) {
      case 'alto':
        return 'bg-red-500';
      case 'medio':
        return 'bg-amber-500';
      default:
        return 'bg-emerald-500';
    }
  };

  const cardRiskColor = (level: RiskLevel) => {
    switch (level) {
      case 'alto':
        return 'border-red-200 bg-red-50';
      case 'medio':
        return 'border-amber-200 bg-amber-50';
      default:
        return 'border-emerald-200 bg-emerald-50';
    }
  };

  if (loading && !progress) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
        <p className="text-gray-600">Carregando alunos e calculando riscos...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
          Riscos de Cancelamento
        </h1>
        <p className="text-gray-600 mt-1">
          Alunos com maior chance de cancelar a matrícula. A escola pode agir antes do aluno sair.
        </p>
        {progress && (
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden max-w-xs">
              <div
                className="h-full bg-orange-500 transition-all duration-300"
                style={{ width: `${(progress.loaded / progress.total) * 100}%` }}
              />
            </div>
            <span className="text-sm text-gray-600">
              {progress.loaded} / {progress.total} alunos
            </span>
          </div>
        )}
      </div>

      {/* Cards de resumo (clicáveis: filtram a lista por nível de risco) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setFilterRisk(filterRisk === 'alto' ? '' : 'alto')}
          className={`rounded-xl border-2 p-5 shadow-lg transition-all hover:shadow-xl text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2 ${cardRiskColor('alto')} ${filterRisk === 'alto' ? 'ring-2 ring-red-400 ring-offset-2' : ''}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-red-700">Risco alto</span>
            <span className="w-3 h-3 rounded-full bg-red-500" />
          </div>
          <div className="text-3xl font-extrabold text-red-700 mt-1">{counts.alto}</div>
          <div className="text-xs text-red-600 mt-0.5">alunos · clique para filtrar</div>
        </button>
        <button
          type="button"
          onClick={() => setFilterRisk(filterRisk === 'medio' ? '' : 'medio')}
          className={`rounded-xl border-2 p-5 shadow-lg transition-all hover:shadow-xl text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2 ${cardRiskColor('medio')} ${filterRisk === 'medio' ? 'ring-2 ring-amber-400 ring-offset-2' : ''}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-amber-700">Risco médio</span>
            <span className="w-3 h-3 rounded-full bg-amber-500" />
          </div>
          <div className="text-3xl font-extrabold text-amber-700 mt-1">{counts.medio}</div>
          <div className="text-xs text-amber-600 mt-0.5">alunos · clique para filtrar</div>
        </button>
        <button
          type="button"
          onClick={() => setFilterRisk(filterRisk === 'baixo' ? '' : 'baixo')}
          className={`rounded-xl border-2 p-5 shadow-lg transition-all hover:shadow-xl text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 ${cardRiskColor('baixo')} ${filterRisk === 'baixo' ? 'ring-2 ring-emerald-400 ring-offset-2' : ''}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-emerald-700">Risco baixo</span>
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-700 mt-1">{counts.baixo}</div>
          <div className="text-xs text-emerald-600 mt-0.5">alunos · clique para filtrar</div>
        </button>
        <button
          type="button"
          onClick={() => setFilterRisk('')}
          className={`rounded-xl border-2 border-orange-200 bg-white p-5 shadow-lg transition-all hover:shadow-xl text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2 ${filterRisk === '' ? 'ring-2 ring-orange-400 ring-offset-2' : ''}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-orange-700">Total analisado</span>
          </div>
          <div className="text-3xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent mt-1">
            {counts.total}
          </div>
          <div className="text-xs text-orange-600 mt-0.5">alunos ativos · ver todos</div>
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Buscar por nome ou email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
          <select
            value={filterCourseId}
            onChange={(e) => setFilterCourseId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          >
            <option value="">Curso: Todos</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={filterTurmaId}
            onChange={(e) => setFilterTurmaId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          >
            <option value="">Turma: Todas</option>
            {turmas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value as RiskLevel | '')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          >
            <option value="">Risco: Todos</option>
            <option value="alto">Alto</option>
            <option value="medio">Médio</option>
            <option value="baixo">Baixo</option>
          </select>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-2 mt-3">
          <span className="text-sm text-gray-500">
            {filtered.length} aluno(s) listado(s)
          </span>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={exportCSV}
              className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium transition-colors"
            >
              📥 Exportar CSV
            </button>
          )}
        </div>
      </div>

      {/* Tabela de alunos em risco */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
        <div className="px-6 py-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white">
          <h2 className="font-bold text-lg">Alunos em risco</h2>
          <p className="text-orange-100 text-sm mt-0.5">
            Indicadores: faltas altas, atraso financeiro, pouco acesso ao portal e notas baixas.
          </p>
        </div>
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <div className="text-5xl mb-4">📊</div>
            <p className="font-medium">
              {results.length === 0
                ? 'Nenhum aluno ativo para analisar.'
                : 'Nenhum aluno corresponde aos filtros.'}
            </p>
            <p className="text-sm mt-2">
              {results.length === 0
                ? 'Cadastre alunos em Usuários (perfil Aluno).'
                : 'Ajuste os filtros para ver mais resultados.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Risco
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Nome
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Telefone
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    WhatsApp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Curso / Turma
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Motivos
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Ação registrada
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Resultado da ação
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Registrar ação
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Pontos
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((r) => {
                  const action = riskActionsMap.get(r.student.id);
                  return (
                    <tr key={r.student.id} className="hover:bg-orange-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-3 h-3 rounded-full shrink-0 ${dotColor(r.level)}`}
                            title={RISCO_LABEL[r.level]}
                          />
                          <span className="text-sm font-medium text-gray-800">
                            {RISCO_LABEL[r.level]}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{r.student.name}</div>
                        <div className="text-xs text-gray-500">{r.student.email}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {r.student.phone || '—'}
                      </td>
                      <td className="px-6 py-4">
                        <WhatsAppButton
                          phone={r.student.phone || ''}
                          message={getTemplateMessage(whatsappTemplates, 'risco_cancelamento', {
                            nome: r.student.name || '',
                            curso: getCourseNameById(courses, r.student.course_id),
                          })}
                          title="Aluno em risco"
                        />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {getCourseNameById(courses, r.student.course_id)} /{' '}
                        {getTurmaNameById(turmas, r.student.turma_id)}
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-700">
                          {r.reasons.join(' • ')}
                        </p>
                        {r.detalhes && (
                          <p className="text-xs text-gray-500 mt-1">
                            {r.detalhes.percentualFaltas != null && (
                              <span>Faltas: {r.detalhes.percentualFaltas}% </span>
                            )}
                            {r.detalhes.parcelasEmAtraso != null && r.detalhes.parcelasEmAtraso > 0 && (
                              <span>Parcelas atrasadas: {r.detalhes.parcelasEmAtraso} </span>
                            )}
                            {r.detalhes.diasSemAcesso != null && r.detalhes.diasSemAcesso >= 15 && (
                              <span>Sem acesso: {r.detalhes.diasSemAcesso} dias</span>
                            )}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <div className="text-sm text-gray-700">
                          {action ? (
                            <>
                              <p className="font-medium">{action.actionText}</p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                por {action.performedByName}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5" title="Data e hora da ação">
                                {formatActionDateTime(action.createdAt)}
                              </p>
                            </>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                          <button
                            type="button"
                            onClick={() => openTimelineModal(r.student.id, r.student.name || 'Aluno')}
                            className="block text-xs text-orange-600 hover:text-orange-800 hover:underline mt-1 font-medium"
                          >
                            Ver todas as ações
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        {action && (action.resultStatus || action.resultNotes) ? (
                          <div className="text-sm">
                            {action.resultStatus && (
                              <span
                                className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                                  RESULT_OPTIONS.find((o) => o.value === action.resultStatus)?.color ?? 'bg-gray-100 text-gray-800'
                                }`}
                              >
                                {RESULT_OPTIONS.find((o) => o.value === action.resultStatus)?.label ?? action.resultStatus}
                              </span>
                            )}
                            {action.resultNotes && (
                              <p className="text-gray-600 mt-1 text-xs">{action.resultNotes}</p>
                            )}
                            <p className="text-xs text-gray-400 mt-1" title="Data e hora">
                              {formatActionDateTime(action.createdAt)}
                            </p>
                          </div>
                        ) : action ? (
                          <p className="text-xs text-gray-400" title="Data e hora">
                            {formatActionDateTime(action.createdAt)}
                          </p>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-2 min-w-[200px]">
                          <input
                            type="text"
                            placeholder="Descreva a ação realizada..."
                            value={actionInputs[r.student.id] ?? ''}
                            onChange={(e) =>
                              setActionInputs((prev) => ({ ...prev, [r.student.id]: e.target.value }))
                            }
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                          />
                          <select
                            value={resultSelects[r.student.id] ?? ''}
                            onChange={(e) =>
                              setResultSelects((prev) => ({
                                ...prev,
                                [r.student.id]: (e.target.value || '') as ResultStatusValue | '',
                              }))
                            }
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                          >
                            <option value="">Resultado da ação (opcional)</option>
                            {RESULT_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          {resultSelects[r.student.id] && (
                            <input
                              type="text"
                              placeholder="Detalhes do resultado (opcional)"
                              value={resultNotes[r.student.id] ?? ''}
                              onChange={(e) =>
                                setResultNotes((prev) => ({ ...prev, [r.student.id]: e.target.value }))
                              }
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => handleRegisterAction(r.student.id)}
                            disabled={savingActionFor === r.student.id || !(actionInputs[r.student.id] ?? '').trim()}
                            className="text-xs px-2 py-1 rounded bg-orange-100 text-orange-800 hover:bg-orange-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                          >
                            {savingActionFor === r.student.id ? 'Salvando...' : 'Registrar ação'}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            r.level === 'alto'
                              ? 'bg-red-100 text-red-800'
                              : r.level === 'medio'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {r.score} pts
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="px-6 py-4 bg-orange-50 border-t border-orange-100">
            <p className="text-center text-orange-800 font-medium">
              A escola pode agir antes do aluno sair.
            </p>
          </div>
        )}
      </div>

      {/* Modal: Todas as ações (timeline) */}
      {timelineModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={closeTimelineModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="timeline-modal-title"
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 id="timeline-modal-title" className="text-lg font-bold text-gray-900">
                Todas as ações — {timelineModal.studentName}
              </h2>
              <button
                type="button"
                onClick={closeTimelineModal}
                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {timelineLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
                </div>
              ) : timelineActions.length === 0 ? (
                <p className="text-gray-500 text-center py-6">Nenhuma ação registrada ainda.</p>
              ) : (
                <ul className="space-y-0">
                  {timelineActions.map((item, index) => (
                    <li key={item.id} className="relative flex gap-4 pb-6 last:pb-0">
                      {index < timelineActions.length - 1 && (
                        <span
                          className="absolute left-[7px] top-6 bottom-0 w-0.5 bg-gray-200"
                          aria-hidden
                        />
                      )}
                      <span
                        className="relative z-10 shrink-0 w-4 h-4 rounded-full bg-orange-500 mt-1"
                        aria-hidden
                      />
                      <div className="flex-1 min-w-0 pt-0">
                        <p className="text-xs font-medium text-gray-500">
                          {formatActionDateTime(item.created_at)}
                        </p>
                        <p className="text-sm font-medium text-gray-900 mt-0.5">{item.action_text}</p>
                        <p className="text-xs text-gray-500 mt-0.5">por {item.performed_by_name}</p>
                        {(item.result_status || item.result_notes) && (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {item.result_status && (
                              <span
                                className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                                  RESULT_OPTIONS.find((o) => o.value === item.result_status)?.color ??
                                  'bg-gray-100 text-gray-800'
                                }`}
                              >
                                {RESULT_OPTIONS.find((o) => o.value === item.result_status)?.label ??
                                  item.result_status}
                              </span>
                            )}
                            {item.result_notes && (
                              <span className="text-xs text-gray-600">{item.result_notes}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="px-6 py-4 border-t border-gray-200">
              <button
                type="button"
                onClick={closeTimelineModal}
                className="w-full py-2 px-4 rounded-lg bg-orange-100 text-orange-800 font-medium hover:bg-orange-200"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
