import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getIndicadores, type IndicadoresData } from '../lib/indicadoresService';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/** Barra horizontal: label + barra de tamanho proporcional ao máximo da lista. */
function BarChart<T>({
  items,
  labelKey,
  valueKey,
  maxBars = 10,
  barColor = 'from-orange-500 to-amber-500',
  height = 'h-6',
}: {
  items: T[];
  labelKey: keyof T;
  valueKey: keyof T;
  maxBars?: number;
  barColor?: string;
  height?: string;
}) {
  const slice = items.slice(0, maxBars);
  const max = Math.max(1, ...slice.map((i) => Number(i[valueKey]) ?? 0));
  return (
    <div className="space-y-2">
      {slice.map((item, idx) => {
        const val = Number(item[valueKey]) ?? 0;
        const pct = max > 0 ? (val / max) * 100 : 0;
        return (
          <div key={idx} className="flex items-center gap-3">
            <span className="w-40 shrink-0 truncate text-sm text-gray-700" title={String(item[labelKey])}>
              {String(item[labelKey])}
            </span>
            <div className={`flex-1 ${height} min-w-0 rounded bg-gray-100 overflow-hidden`}>
              <div
                className={`h-full rounded bg-gradient-to-r ${barColor} transition-all duration-500`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-10 shrink-0 text-right text-sm font-medium text-gray-800">{val}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function Indicadores() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<IndicadoresData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getIndicadores()
      .then(setData)
      .catch((err) => {
        console.error('Erro ao carregar indicadores:', err);
        setError('Não foi possível carregar os indicadores.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
        <p className="text-gray-600">Carregando indicadores...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-700 font-medium">{error ?? 'Dados não disponíveis.'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
          Indicadores
        </h1>
        <p className="text-gray-600 mt-1">
          Visão geral de alunos, faturamento, cursos e desempenho da instituição.
        </p>
        <p className="text-gray-500 text-sm mt-1">
          📈 Matrículas: novas matrículas no mês, cancelamentos, turmas mais cheias · 📚 Turmas: turmas com poucos alunos, turmas lotadas.
        </p>
      </div>

      {/* Cards principais (topo) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-6 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-orange-700">Alunos ativos</span>
            <span className="text-2xl">👥</span>
          </div>
          <div className="text-3xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
            {data.alunosAtivos}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-emerald-100 shadow-lg p-6 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-emerald-700">Faturamento total</span>
            <span className="text-2xl">💰</span>
          </div>
          <div className="text-2xl font-extrabold text-emerald-700">
            {formatCurrency(data.faturamentoTotal)}
          </div>
          <div className="text-xs text-emerald-600 mt-1">
            Este mês: {formatCurrency(data.faturamentoEsteMes)} · Ano: {formatCurrency(data.faturamentoAno)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-blue-100 shadow-lg p-6 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-700">Taxa de conclusão</span>
            <span className="text-2xl">✅</span>
          </div>
          <div className="text-3xl font-extrabold text-blue-700">{data.taxaConclusao}%</div>
          <div className="text-xs text-blue-600 mt-1">
            {data.matriculasConcluidas} de {data.totalMatriculas} matrículas
          </div>
        </div>

        <div className="bg-white rounded-xl border border-violet-100 shadow-lg p-6 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-violet-700">Turmas · Materiais</span>
            <span className="text-2xl">📚</span>
          </div>
          <div className="text-2xl font-extrabold text-violet-700">
            {data.totalTurmas} turmas
          </div>
          <div className="text-xs text-violet-600 mt-1">
            {data.materiaisPublicados} materiais publicados
          </div>
        </div>

        <Link to="/financeiro/inadimplencia" className="bg-white rounded-xl border border-red-100 shadow-lg p-6 hover:shadow-xl transition-shadow hover:border-red-200 block">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-red-700">Inadimplentes</span>
            <span className="text-2xl">⚠️</span>
          </div>
          <div className="text-3xl font-extrabold text-red-700">
            {data.inadimplentesCount}
          </div>
          <div className="text-xs text-red-600 mt-1">
            {formatCurrency(data.inadimplenciaValor)} em atraso
          </div>
        </Link>

        <Link to="/financeiro/inadimplencia" className="bg-white rounded-xl border border-amber-100 shadow-lg p-6 hover:shadow-xl transition-shadow hover:border-amber-200 block">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-amber-700">Vencendo em 7 dias</span>
            <span className="text-2xl">📅</span>
          </div>
          <div className="text-3xl font-extrabold text-amber-700">
            {data.parcelasVencendo7Dias}
          </div>
          <div className="text-xs text-amber-600 mt-1">
            parcelas
          </div>
        </Link>
      </div>

      {/* Matrículas e Turmas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-gray-100 shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white">
            <h2 className="font-bold text-lg">📈 Matrículas</h2>
            <p className="text-orange-100 text-sm mt-0.5">Novas matrículas no mês, cancelamentos e turmas mais cheias</p>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex justify-between items-center p-3 rounded-lg bg-orange-50 border border-orange-100">
              <span className="text-sm font-medium text-orange-800">Novas matrículas no mês</span>
              <span className="text-xl font-bold text-orange-700">{data.matriculasNoMes}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-red-50 border border-red-100">
              <span className="text-sm font-medium text-red-800">Cancelamentos</span>
              <span className="text-xl font-bold text-red-700">{data.cancelamentos}</span>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Turmas mais cheias</p>
              {data.turmasMaisCheias.length === 0 ? (
                <p className="text-gray-500 text-sm">Nenhuma turma com matrículas.</p>
              ) : (
                <BarChart
                  items={data.turmasMaisCheias}
                  labelKey="turmaName"
                  valueKey="total"
                  maxBars={8}
                  barColor="from-amber-500 to-orange-500"
                  height="h-5"
                />
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-violet-500 to-purple-600 text-white">
            <h2 className="font-bold text-lg">📚 Turmas</h2>
            <p className="text-violet-100 text-sm mt-0.5">Turmas com poucos alunos e turmas lotadas</p>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Turmas com poucos alunos (&lt; 5)</p>
              {data.turmasComPoucosAlunos.length === 0 ? (
                <p className="text-gray-500 text-sm">Nenhuma turma abaixo do limite.</p>
              ) : (
                <BarChart
                  items={data.turmasComPoucosAlunos}
                  labelKey="turmaName"
                  valueKey="total"
                  maxBars={8}
                  barColor="from-amber-400 to-yellow-500"
                  height="h-5"
                />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Turmas lotadas (alunos ≥ capacidade)</p>
              {data.turmasLotadas.length === 0 ? (
                <p className="text-gray-500 text-sm">Nenhuma turma no limite de capacidade.</p>
              ) : (
                <ul className="space-y-2">
                  {data.turmasLotadas.slice(0, 8).map((t, i) => (
                    <li key={i} className="flex justify-between items-center text-sm p-2 rounded bg-violet-50 border border-violet-100">
                      <span className="font-medium text-violet-800 truncate mr-2">{t.turmaName}</span>
                      <span className="text-violet-700 shrink-0">{t.total} / {t.max}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Gráficos em grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Cursos mais vendidos (matrículas por curso) */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white">
            <h2 className="font-bold text-lg">Cursos mais vendidos</h2>
            <p className="text-orange-100 text-sm mt-0.5">Matrículas por curso (top 10)</p>
          </div>
          <div className="p-6">
            {data.cursosMaisVendidos.length === 0 ? (
              <p className="text-gray-500 text-sm">Nenhuma matrícula registrada.</p>
            ) : (
              <BarChart
                items={data.cursosMaisVendidos}
                labelKey="courseName"
                valueKey="total"
                maxBars={10}
                barColor="from-orange-500 to-amber-500"
              />
            )}
          </div>
        </div>

        {/* Total de alunos por curso */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-blue-500 to-indigo-500 text-white">
            <h2 className="font-bold text-lg">Alunos por curso</h2>
            <p className="text-blue-100 text-sm mt-0.5">Distribuição de alunos ativos por curso</p>
          </div>
          <div className="p-6">
            {data.alunosPorCurso.length === 0 ? (
              <p className="text-gray-500 text-sm">Nenhum aluno ativo por curso.</p>
            ) : (
              <BarChart
                items={data.alunosPorCurso}
                labelKey="courseName"
                valueKey="total"
                maxBars={10}
                barColor="from-blue-500 to-indigo-500"
              />
            )}
          </div>
        </div>

        {/* Total de alunos por disciplina */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-lg overflow-hidden lg:col-span-2">
          <div className="px-6 py-4 bg-gradient-to-r from-emerald-500 to-teal-500 text-white">
            <h2 className="font-bold text-lg">Alunos por disciplina</h2>
            <p className="text-emerald-100 text-sm mt-0.5">Matrículas por disciplina (top 15)</p>
          </div>
          <div className="p-6">
            {data.alunosPorDisciplina.length === 0 ? (
              <p className="text-gray-500 text-sm">Nenhum dado por disciplina.</p>
            ) : (
              <BarChart
                items={data.alunosPorDisciplina}
                labelKey="disciplinaName"
                valueKey="total"
                maxBars={15}
                barColor="from-emerald-500 to-teal-500"
              />
            )}
          </div>
        </div>
      </div>

      {/* Resumo faturamento */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100">
          <h2 className="font-bold text-lg text-gray-800">Faturamento</h2>
          <p className="text-gray-500 text-sm mt-0.5">Valores recebidos (baixas lançadas no sistema)</p>
        </div>
        <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="text-center p-4 rounded-lg bg-emerald-50 border border-emerald-100">
            <div className="text-sm font-medium text-emerald-700">Total geral</div>
            <div className="text-2xl font-bold text-emerald-800 mt-1">{formatCurrency(data.faturamentoTotal)}</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-blue-50 border border-blue-100">
            <div className="text-sm font-medium text-blue-700">Este mês</div>
            <div className="text-2xl font-bold text-blue-800 mt-1">{formatCurrency(data.faturamentoEsteMes)}</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-violet-50 border border-violet-100">
            <div className="text-sm font-medium text-violet-700">Este ano</div>
            <div className="text-2xl font-bold text-violet-800 mt-1">{formatCurrency(data.faturamentoAno)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
