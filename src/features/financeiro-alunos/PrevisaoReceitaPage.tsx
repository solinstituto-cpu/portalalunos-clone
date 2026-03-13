/**
 * Relatório de previsão de receita - parcelas esperadas nos próximos meses.
 */
import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { getStudents, getCourses, getAllEnrollments, getFinancePaymentsForStudent } from '../../lib/supabaseService';
import { computeParcelasFromEnrollment } from './financeService';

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

  useEffect(() => {
    loadData();
  }, [qtdMeses]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [students, enrollments, courses] = await Promise.all([
        getStudents(),
        getAllEnrollments(),
        getCourses(),
      ]);
      const courseMap = new Map(courses.map(c => [c.id, c.name]));
      const hoje = new Date().toISOString().slice(0, 10);

      const porMes = new Map<string, { previsto: number; parcelas: number }>();

      for (const enrollment of enrollments) {
        const parcelas = computeParcelasFromEnrollment(enrollment);
        const payments = await getFinancePaymentsForStudent(enrollment.student_id, enrollment.id);
        const payMap = new Set(payments.map(p => p.parcela_numero));

        for (const p of parcelas) {
          if (payMap.has(p.numero)) continue;
          if (p.data_vencimento < hoje) continue;
          const ym = p.data_vencimento.slice(0, 7);
          const cur = porMes.get(ym) || { previsto: 0, parcelas: 0 };
          cur.previsto += p.valor_parcela;
          cur.parcelas += 1;
          porMes.set(ym, cur);
        }
      }

      const lista: MesPrevisao[] = [];
      const d = new Date();
      for (let i = 0; i < qtdMeses; i++) {
        const m = new Date(d.getFullYear(), d.getMonth() + i, 1);
        const ym = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
        const data = porMes.get(ym) || { previsto: 0, parcelas: 0 };
        lista.push({
          mes: ym,
          label: m.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
          previsto: data.previsto,
          parcelas: data.parcelas,
        });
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
