/**
 * Relatório de fluxo de caixa - receita prevista vs recebida por período.
 */
import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { getAllEnrollments, getFinancePaymentsForStudents } from '../../lib/supabaseService';
import { getParcelaOverridesBatch, getParcelaExclusionsBatch, buildEnrollmentParcelasList } from './financeService';

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

interface MesFluxo {
  mes: string;
  label: string;
  previsto: number;
  recebido: number;
  diferenca: number;
  pctRealizado: number;
}

export default function FluxoCaixaPage() {
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [dados, setDados] = useState<MesFluxo[]>([]);
  const [qtdMeses, setQtdMeses] = useState(6);

  useEffect(() => {
    loadData();
  }, [qtdMeses]);

  const loadData = async () => {
    setLoading(true);
    try {
      const enrollments = await getAllEnrollments();

      const porMes = new Map<string, { previsto: number; recebido: number }>();
      const enrollmentIds = enrollments.map((e) => e.id);
      const studentIds = [...new Set(enrollments.map((e) => e.student_id).filter(Boolean))] as string[];
      const [overridesAll, exclusionsAll, allPayments] = await Promise.all([
        getParcelaOverridesBatch(enrollmentIds),
        getParcelaExclusionsBatch(enrollmentIds),
        getFinancePaymentsForStudents(studentIds),
      ]);

      for (const enrollment of enrollments) {
        if (!enrollment.student_id) continue;
        const parcelas = buildEnrollmentParcelasList(
          enrollment,
          overridesAll.get(enrollment.id) ?? new Map(),
          exclusionsAll.get(enrollment.id) ?? new Set()
        );
        const payMap = new Map<number, { valor_pago: number; data_pagamento: string }>();
        for (const pay of allPayments) {
          if (pay.student_id !== enrollment.student_id) continue;
          if (pay.enrollment_id && pay.enrollment_id !== enrollment.id) continue;
          payMap.set(pay.parcela_numero, { valor_pago: Number(pay.valor_pago), data_pagamento: pay.data_pagamento });
        }

        for (const p of parcelas) {
          const ym = p.data_vencimento.slice(0, 7);
          const cur = porMes.get(ym) || { previsto: 0, recebido: 0 };
          cur.previsto += p.valor_parcela;
          porMes.set(ym, cur);

          const pay = payMap.get(p.numero);
          if (pay && pay.data_pagamento) {
            const payYm = pay.data_pagamento.slice(0, 7);
            const payCur = porMes.get(payYm) || { previsto: 0, recebido: 0 };
            payCur.recebido += Number(pay.valor_pago);
            porMes.set(payYm, payCur);
          }
        }
      }

      const lista: MesFluxo[] = [];
      const d = new Date();
      for (let i = qtdMeses - 1; i >= 0; i--) {
        const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
        const ym = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
        const data = porMes.get(ym) || { previsto: 0, recebido: 0 };
        const diferenca = data.recebido - data.previsto;
        const pctRealizado = data.previsto > 0 ? (data.recebido / data.previsto) * 100 : 0;
        lista.push({
          mes: ym,
          label: m.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
          previsto: data.previsto,
          recebido: data.recebido,
          diferenca,
          pctRealizado,
        });
      }
      setDados(lista);
    } catch (err) {
      console.error('Erro ao carregar fluxo de caixa:', err);
    } finally {
      setLoading(false);
    }
  };

  const totais = useMemo(() => {
    const previsto = dados.reduce((s, x) => s + x.previsto, 0);
    const recebido = dados.reduce((s, x) => s + x.recebido, 0);
    return { previsto, recebido, diferenca: recebido - previsto };
  }, [dados]);

  if (loading) {
    return (
      <div className="flex justify-center h-64 items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Fluxo de Caixa</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Comparativo entre receita prevista e recebida por mês
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Meses:</label>
          <select
            value={qtdMeses}
            onChange={(e) => setQtdMeses(Number(e.target.value))}
            className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'}`}
          >
            <option value={3}>3 meses</option>
            <option value={6}>6 meses</option>
            <option value={12}>12 meses</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`rounded-xl p-5 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className={`text-xs font-semibold uppercase ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Previsto</div>
          <div className={`text-2xl font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
            {formatCurrency(totais.previsto)}
          </div>
        </div>
        <div className={`rounded-xl p-5 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className={`text-xs font-semibold uppercase ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Recebido</div>
          <div className={`text-2xl font-bold ${isDark ? 'text-green-400' : 'text-green-600'}`}>
            {formatCurrency(totais.recebido)}
          </div>
        </div>
        <div className={`rounded-xl p-5 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className={`text-xs font-semibold uppercase ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Diferença</div>
          <div className={`text-2xl font-bold ${totais.diferenca >= 0 ? (isDark ? 'text-green-400' : 'text-green-600') : (isDark ? 'text-red-400' : 'text-red-600')}`}>
            {formatCurrency(totais.diferenca)}
          </div>
        </div>
      </div>

      <div className={`rounded-xl overflow-hidden border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <table className="w-full text-sm">
          <thead className={isDark ? 'bg-gray-700/50' : 'bg-gray-50'}>
            <tr>
              <th className={`px-4 py-3 text-left font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Mês</th>
              <th className={`px-4 py-3 text-right font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Previsto</th>
              <th className={`px-4 py-3 text-right font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Recebido</th>
              <th className={`px-4 py-3 text-right font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>% Realizado</th>
              <th className={`px-4 py-3 text-right font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Diferença</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
            {dados.map((m) => (
              <tr key={m.mes} className={isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}>
                <td className={`px-4 py-3 font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{m.label}</td>
                <td className={`px-4 py-3 text-right ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                  {formatCurrency(m.previsto)}
                </td>
                <td className={`px-4 py-3 text-right ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                  {formatCurrency(m.recebido)}
                </td>
                <td className={`px-4 py-3 text-right ${m.pctRealizado >= 100 ? (isDark ? 'text-green-400' : 'text-green-600') : (isDark ? 'text-amber-400' : 'text-amber-600')}`}>
                  {m.pctRealizado.toFixed(1)}%
                </td>
                <td className={`px-4 py-3 text-right font-medium ${m.diferenca >= 0 ? (isDark ? 'text-green-400' : 'text-green-600') : (isDark ? 'text-red-400' : 'text-red-600')}`}>
                  {formatCurrency(m.diferenca)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
