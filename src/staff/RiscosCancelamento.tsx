import { useState, useEffect, useMemo } from 'react';
import { getCourses, getTurmas, type CourseItem, type TurmaItem } from '../lib/supabaseService';
import {
  computeRiskForAllStudentsBatched,
  type StudentRiskResult,
  type RiskLevel,
} from '../lib/riskRadarService';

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
    const headers = ['Nome', 'Email', 'Risco', 'Pontuação', 'Motivos'];
    const rows = filtered.map((r) => [
      r.student.name ?? '',
      r.student.email ?? '',
      RISCO_LABEL[r.level],
      String(r.score),
      r.reasons.join('; '),
    ]);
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

      {/* Cards de resumo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div
          className={`rounded-xl border-2 p-5 shadow-lg transition-all hover:shadow-xl ${cardRiskColor('alto')}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-red-700">Risco alto</span>
            <span className="w-3 h-3 rounded-full bg-red-500" />
          </div>
          <div className="text-3xl font-extrabold text-red-700 mt-1">{counts.alto}</div>
          <div className="text-xs text-red-600 mt-0.5">alunos</div>
        </div>
        <div
          className={`rounded-xl border-2 p-5 shadow-lg transition-all hover:shadow-xl ${cardRiskColor('medio')}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-amber-700">Risco médio</span>
            <span className="w-3 h-3 rounded-full bg-amber-500" />
          </div>
          <div className="text-3xl font-extrabold text-amber-700 mt-1">{counts.medio}</div>
          <div className="text-xs text-amber-600 mt-0.5">alunos</div>
        </div>
        <div
          className={`rounded-xl border-2 p-5 shadow-lg transition-all hover:shadow-xl ${cardRiskColor('baixo')}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-emerald-700">Risco baixo</span>
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-700 mt-1">{counts.baixo}</div>
          <div className="text-xs text-emerald-600 mt-0.5">alunos</div>
        </div>
        <div className="rounded-xl border-2 border-orange-200 bg-white p-5 shadow-lg transition-all hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-orange-700">Total analisado</span>
          </div>
          <div className="text-3xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent mt-1">
            {counts.total}
          </div>
          <div className="text-xs text-orange-600 mt-0.5">alunos ativos</div>
        </div>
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
                    Curso / Turma
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Motivos
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Pontos
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((r) => (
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
                ))}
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
    </div>
  );
}
