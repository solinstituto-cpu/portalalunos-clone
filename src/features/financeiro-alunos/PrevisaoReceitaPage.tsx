/**
 * Relatório de previsão de receita - parcelas esperadas nos próximos meses.
 */
import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { getAllEnrollments, getFinancePaymentsForEnrollments } from '../../lib/supabaseService';
import { computeParcelasFromEnrollment, getParcelaOverridesBatch, applyParcelaOverrides, calculateParcelaComAtraso, getAtrasoConfigEffective } from './financeService';

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

interface MesPrevisao {
  mes: string;
  label: string;
  previsto: number;
  parcelas: number;
}

export default function PrevisaoReceitaPage() {
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [mesesPrevisao, setMesesPrevisao] = useState<MesPrevisao[]>([]);
  const [totalGeral, setTotalGeral] = useState(0);
  const [qtdMeses, setQtdMeses] = useState(6);
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const usePeriodoCustom = Boolean(dataInicio && dataFim);

  useEffect(() => {
    loadData();
  }, [qtdMeses, dataInicio, dataFim]);

  const loadData = async () => {
    setLoading(true);
    try {
      const enrollments = await getAllEnrollments();
      const hoje = new Date().toISOString().slice(0, 10);
      const atrasoConfig = await getAtrasoConfigEffective();

      const porMes = new Map<string, { previsto: number; parcelas: number }>();
      const enrollmentIds = enrollments.map((e) => e.id);
      const [overridesAll, allPayments] = await Promise.all([
        getParcelaOverridesBatch(enrollmentIds),
        getFinancePaymentsForEnrollments(enrollmentIds),
      ]);
      const paymentsByEnrollment = new Map<string, Set<number>>();
      for (const pay of allPayments) {
        if (!pay.enrollment_id) continue;
        let paidSet = paymentsByEnrollment.get(pay.enrollment_id);
        if (!paidSet) {
          paidSet = new Set<number>();
          paymentsByEnrollment.set(pay.enrollment_id, paidSet);
        }
        paidSet.add(pay.parcela_numero);
      }

      for (const enrollment of enrollments) {
        let parcelas = computeParcelasFromEnrollment(enrollment);
        const overrides = overridesAll.get(enrollment.id);
        if (overrides) parcelas = applyParcelaOverrides(parcelas, overrides);
        const payMap = paymentsByEnrollment.get(enrollment.id) ?? new Set<number>();

        for (const p of parcelas) {
          if (payMap.has(p.numero)) continue;
          const calc = calculateParcelaComAtraso(p, atrasoConfig, hoje);
          const valorParcela = calc.valorCorrigido;
          if (p.data_vencimento < hoje) continue;
          const ym = p.data_vencimento.slice(0, 7);
          const cur = porMes.get(ym) || { previsto: 0, parcelas: 0 };
          cur.previsto += valorParcela;
          cur.parcelas += 1;
          porMes.set(ym, cur);
        }
      }

      const lista: MesPrevisao[] = [];
      let startDate: Date;
      let endDate: Date;

      if (usePeriodoCustom && dataInicio && dataFim) {
        const [yi, mi] = dataInicio.split('-').map(Number);
        const [yf, mf] = dataFim.split('-').map(Number);
        startDate = new Date(yi, (mi || 1) - 1, 1);
        endDate = new Date(yf, (mf || 12) - 1, 1);
        if (endDate < startDate) [startDate, endDate] = [endDate, startDate];
      } else {
        const d = new Date();
        startDate = new Date(d.getFullYear(), d.getMonth(), 1);
        endDate = new Date(d.getFullYear(), d.getMonth() + qtdMeses, 0);
      }

      const cur = new Date(startDate);
      while (cur <= endDate) {
        const ym = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
        const data = porMes.get(ym) || { previsto: 0, parcelas: 0 };
        lista.push({
          mes: ym,
          label: cur.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
          previsto: data.previsto,
          parcelas: data.parcelas,
        });
        cur.setMonth(cur.getMonth() + 1);
      }
      setMesesPrevisao(lista);
      setTotalGeral(lista.reduce((s, x) => s + x.previsto, 0));
    } catch (err) {
      console.error('Erro ao carregar previsão:', err);
    } finally {
      setLoading(false);
    }
  };

  const maxVal = useMemo(() => Math.max(...mesesPrevisao.map(m => m.previsto), 1), [mesesPrevisao]);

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
          <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Previsão de Receita</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Parcelas pendentes (não vencidas) nos próximos meses
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Meses:</label>
            <select
              value={qtdMeses}
              onChange={(e) => setQtdMeses(Number(e.target.value))}
              disabled={usePeriodoCustom}
              className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'} disabled:opacity-60`}
            >
              <option value={3}>3 meses</option>
              <option value={6}>6 meses</option>
              <option value={12}>12 meses</option>
              <option value={18}>18 meses</option>
              <option value={24}>24 meses</option>
              <option value={36}>36 meses</option>
            </select>
          </div>
          <div className={`h-4 w-px ${isDark ? 'bg-gray-600' : 'bg-gray-300'}`} />
          <div className="flex items-center gap-2">
            <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Ou período:</label>
            <input
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'}`}
              placeholder="Início"
            />
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>até</span>
            <input
              type="date"
              value={dataFim}
              onChange={(e) => setDataFim(e.target.value)}
              className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'}`}
              placeholder="Fim"
            />
            {(dataInicio || dataFim) && (
              <button
                type="button"
                onClick={() => { setDataInicio(''); setDataFim(''); }}
                className={`text-xs px-2 py-1 rounded ${isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={`rounded-xl p-5 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className={`text-lg font-bold mb-4 ${isDark ? 'text-green-400' : 'text-green-600'}`}>
          Total previsto: {formatCurrency(totalGeral)}
        </div>
        <div className="space-y-3">
          {mesesPrevisao.map((m) => (
            <div key={m.mes}>
              <div className="flex justify-between text-sm mb-1">
                <span className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{m.label}</span>
                <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>
                  {formatCurrency(m.previsto)} · {m.parcelas} parcela(s)
                </span>
              </div>
              <div className={`h-6 rounded-full overflow-hidden ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                <div
                  className="h-full bg-green-500 rounded-full transition-all"
                  style={{ width: `${(m.previsto / maxVal) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={`rounded-xl overflow-hidden border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <table className="w-full text-sm">
          <thead className={isDark ? 'bg-gray-700/50' : 'bg-gray-50'}>
            <tr>
              <th className={`px-4 py-3 text-left font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Mês</th>
              <th className={`px-4 py-3 text-center font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Parcelas</th>
              <th className={`px-4 py-3 text-right font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Valor previsto</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
            {mesesPrevisao.map((m) => (
              <tr key={m.mes} className={isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}>
                <td className={`px-4 py-3 font-medium ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{m.label}</td>
                <td className={`px-4 py-3 text-center ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{m.parcelas}</td>
                <td className={`px-4 py-3 text-right font-bold ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                  {formatCurrency(m.previsto)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className={isDark ? 'bg-gray-700/30' : 'bg-gray-50'}>
            <tr>
              <td colSpan={2} className={`px-4 py-3 text-right font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Total:</td>
              <td className={`px-4 py-3 text-right font-bold ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                {formatCurrency(totalGeral)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
