
import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { getStudents, getAllEnrollments, getFinancePaymentsForEnrollments } from '../../lib/supabaseService';
import { computeParcelasFromEnrollment, getParcelaOverridesBatch, applyParcelaOverrides, type ParcelaItem } from './financeService';
import { Link } from 'react-router-dom';
import { getSchoolSettings } from '../documentos/services/documentService';
import { getTemplateMessage } from '../../lib/whatsappUtils';
import { WhatsAppButton } from '../../components/WhatsAppButton';

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

interface AlunoInadimplente {
  studentId: string;
  name: string;
  email: string;
  phone: string;
  totalDevido: number;
  parcelasAtraso: number;
  diasAtraso: number;
}

interface MonthData {
  label: string;
  previsto: number;
  recebido: number;
}

export default function DashboardFinanceiroPage() {
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [receitaMes, setReceitaMes] = useState(0);
  const [totalAtraso, setTotalAtraso] = useState(0);
  const [totalPendente, setTotalPendente] = useState(0);
  const [totalPagoMes, setTotalPagoMes] = useState(0);
  const [taxaInadimplencia, setTaxaInadimplencia] = useState(0);
  const [inadimplentes, setInadimplentes] = useState<AlunoInadimplente[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthData[]>([]);
  const [statusCounts, setStatusCounts] = useState({ pago: 0, pendente: 0, em_atraso: 0 });
  const [totalCobrancasPix, setTotalCobrancasPix] = useState(0);
  const [totalCobrancasBoleto, setTotalCobrancasBoleto] = useState(0);
  const [filterMes, setFilterMes] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [whatsappTemplates, setWhatsappTemplates] = useState<{ key: string; label: string; message: string }[] | undefined>(undefined);

  useEffect(() => {
    loadDashboard();
  }, [filterMes]);

  useEffect(() => {
    getSchoolSettings().then((s) => setWhatsappTemplates(s?.whatsapp_templates));
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [students, enrollments] = await Promise.all([
        getStudents(),
        getAllEnrollments(),
      ]);

      const hoje = new Date().toISOString().slice(0, 10);
      const mesAtual = filterMes || hoje.slice(0, 7);

      let allParcelas: (ParcelaItem & { studentId: string; studentName: string; studentEmail: string; studentPhone: string })[] = [];

      const studentMap = new Map(students.map(s => [s.id, s]));
      const enrollmentIds = enrollments.map((e) => e.id);
      const [overridesAll, allPayments] = await Promise.all([
        getParcelaOverridesBatch(enrollmentIds),
        getFinancePaymentsForEnrollments(enrollmentIds),
      ]);

      const paymentsByEnrollment = new Map<string, Map<number, { valor_pago: number; data_pagamento: string }>>();
      for (const pay of allPayments) {
        if (!pay.enrollment_id) continue;
        let map = paymentsByEnrollment.get(pay.enrollment_id);
        if (!map) {
          map = new Map();
          paymentsByEnrollment.set(pay.enrollment_id, map);
        }
        map.set(pay.parcela_numero, { valor_pago: Number(pay.valor_pago), data_pagamento: pay.data_pagamento });
      }

      for (const enrollment of enrollments) {
        if (!enrollment.student_id) continue;
        let parcelas = computeParcelasFromEnrollment(enrollment);
        const overrides = overridesAll.get(enrollment.id);
        if (overrides) parcelas = applyParcelaOverrides(parcelas, overrides);
        const payMap = paymentsByEnrollment.get(enrollment.id) ?? new Map();
        const student = studentMap.get(enrollment.student_id);

        for (const p of parcelas) {
          const pay = payMap.get(p.numero);
          const status = pay ? 'pago' as const : (p.data_vencimento < hoje ? 'em_atraso' as const : 'pendente' as const);
          allParcelas.push({
            ...p,
            valor_pago: pay ? Number(pay.valor_pago) : null,
            data_pagamento: pay?.data_pagamento?.slice(0, 10) ?? null,
            status,
            studentId: enrollment.student_id,
            studentName: student?.name || 'Aluno',
            studentEmail: student?.email || '',
            studentPhone: (student as any)?.phone || '',
          });
        }
      }

      const pagas = allParcelas.filter(p => p.status === 'pago');
      const pendentes = allParcelas.filter(p => p.status === 'pendente');
      const atrasadas = allParcelas.filter(p => p.status === 'em_atraso');

      setStatusCounts({ pago: pagas.length, pendente: pendentes.length, em_atraso: atrasadas.length });

      const pagasMes = pagas.filter(p => p.data_pagamento?.startsWith(mesAtual));
      setTotalPagoMes(pagasMes.reduce((s, p) => s + (p.valor_pago ?? 0), 0));

      const previstaMes = allParcelas.filter(p => p.data_vencimento.startsWith(mesAtual));
      setReceitaMes(previstaMes.reduce((s, p) => s + p.valor_parcela, 0));

      setTotalAtraso(atrasadas.reduce((s, p) => s + p.valor_parcela, 0));
      setTotalPendente(pendentes.reduce((s, p) => s + p.valor_parcela, 0));

      const totalParcelas = allParcelas.length;
      setTaxaInadimplencia(totalParcelas > 0 ? (atrasadas.length / totalParcelas) * 100 : 0);

      const inadMap = new Map<string, AlunoInadimplente>();
      for (const p of atrasadas) {
        const existing = inadMap.get(p.studentId);
        const dias = Math.floor((new Date(hoje).getTime() - new Date(p.data_vencimento).getTime()) / 86400000);
        if (existing) {
          existing.totalDevido += p.valor_parcela;
          existing.parcelasAtraso++;
          existing.diasAtraso = Math.max(existing.diasAtraso, dias);
        } else {
          inadMap.set(p.studentId, {
            studentId: p.studentId,
            name: p.studentName,
            email: p.studentEmail,
            phone: p.studentPhone,
            totalDevido: p.valor_parcela,
            parcelasAtraso: 1,
            diasAtraso: dias,
          });
        }
      }
      setInadimplentes(Array.from(inadMap.values()).sort((a, b) => b.totalDevido - a.totalDevido).slice(0, 10));

      const [fy, fm] = (mesAtual || '').split('-').map(Number);
      const refDate = new Date(fy, (fm || 1) - 1, 1);
      const months: MonthData[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(refDate.getFullYear(), refDate.getMonth() - i, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
        const previsto = allParcelas.filter(p => p.data_vencimento.startsWith(ym)).reduce((s, p) => s + p.valor_parcela, 0);
        const recebido = pagas.filter(p => p.data_pagamento?.startsWith(ym)).reduce((s, p) => s + (p.valor_pago ?? 0), 0);
        months.push({ label, previsto, recebido });
      }
      setMonthlyData(months);

      const { count: pixCount } = await supabase.from('pix_charges').select('id', { count: 'exact', head: true });
      const { count: boletoCount } = await supabase.from('boleto_charges').select('id', { count: 'exact', head: true });
      setTotalCobrancasPix(pixCount ?? 0);
      setTotalCobrancasBoleto(boletoCount ?? 0);

    } catch (err) {
      console.error('Erro ao carregar dashboard financeiro:', err);
    } finally {
      setLoading(false);
    }
  };

  const maxBar = useMemo(() => Math.max(...monthlyData.map(m => Math.max(m.previsto, m.recebido)), 1), [monthlyData]);
  const mesesDisponiveis = useMemo(() => {
    const list: { value: string; label: string }[] = [];
    const d = new Date();
    for (let i = 11; i >= 0; i--) {
      const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
      const value = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
      list.push({ value, label: m.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) });
    }
    return list;
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" />
      </div>
    );
  }

  const card = (title: string, value: string, color: string, sub?: string) => (
    <div className={`rounded-xl p-5 shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
      <div className={`text-xs font-semibold uppercase tracking-wide mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{title}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      {sub && <div className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{sub}</div>}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Dashboard Financeiro</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Visão geral das finanças dos alunos</p>
        </div>
        <div className="flex items-center gap-2">
          <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Período:</label>
          <select
            value={filterMes}
            onChange={(e) => setFilterMes(e.target.value)}
            className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'}`}
          >
            {mesesDisponiveis.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {card('Receita prevista (mês)', formatCurrency(receitaMes), isDark ? 'text-blue-400' : 'text-blue-600')}
        {card('Recebido no mês', formatCurrency(totalPagoMes), isDark ? 'text-green-400' : 'text-green-600')}
        {card('Total em atraso', formatCurrency(totalAtraso), isDark ? 'text-red-400' : 'text-red-600', `${statusCounts.em_atraso} parcelas`)}
        {card('Taxa de inadimplência', `${taxaInadimplencia.toFixed(1)}%`, taxaInadimplencia > 20 ? (isDark ? 'text-red-400' : 'text-red-600') : (isDark ? 'text-yellow-400' : 'text-yellow-600'), `${inadimplentes.length} alunos`)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {card('Total pendente', formatCurrency(totalPendente), isDark ? 'text-yellow-400' : 'text-yellow-600', `${statusCounts.pendente} parcelas`)}
        {card('Cobranças PIX', String(totalCobrancasPix), isDark ? 'text-cyan-400' : 'text-cyan-600')}
        {card('Cobranças Boleto', String(totalCobrancasBoleto), isDark ? 'text-indigo-400' : 'text-indigo-600')}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de barras - Receita últimos 6 meses */}
        <div className={`rounded-xl p-5 shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h3 className={`font-semibold mb-4 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Receita - Últimos 6 meses</h3>
          <div className="space-y-3">
            {monthlyData.map((m, i) => (
              <div key={i}>
                <div className="flex justify-between text-xs mb-1">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>{m.label}</span>
                  <span className={isDark ? 'text-gray-300' : 'text-gray-600'}>
                    {formatCurrency(m.recebido)} / {formatCurrency(m.previsto)}
                  </span>
                </div>
                <div className={`flex gap-1 h-5 rounded-full overflow-hidden ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <div
                    className="bg-green-500 rounded-full transition-all duration-500"
                    style={{ width: `${(m.recebido / maxBar) * 100}%` }}
                  />
                  <div
                    className="bg-blue-300 opacity-40 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(0, ((m.previsto - m.recebido) / maxBar) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            <div className="flex gap-4 text-xs mt-2">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> Recebido</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-300 opacity-40 inline-block" /> Previsto</span>
            </div>
          </div>
        </div>

        {/* Distribuição por status */}
        <div className={`rounded-xl p-5 shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h3 className={`font-semibold mb-4 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Distribuição de parcelas</h3>
          {(() => {
            const total = statusCounts.pago + statusCounts.pendente + statusCounts.em_atraso;
            if (total === 0) return <p className="text-gray-400 text-sm">Nenhuma parcela encontrada</p>;
            const pct = (v: number) => ((v / total) * 100).toFixed(1);
            return (
              <div className="space-y-4">
                <div className="flex h-8 rounded-full overflow-hidden">
                  <div className="bg-green-500 transition-all" style={{ width: `${pct(statusCounts.pago)}%` }} />
                  <div className="bg-yellow-400 transition-all" style={{ width: `${pct(statusCounts.pendente)}%` }} />
                  <div className="bg-red-500 transition-all" style={{ width: `${pct(statusCounts.em_atraso)}%` }} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-2xl font-bold text-green-500">{statusCounts.pago}</div>
                    <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Pagas ({pct(statusCounts.pago)}%)</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-yellow-500">{statusCounts.pendente}</div>
                    <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Pendentes ({pct(statusCounts.pendente)}%)</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-red-500">{statusCounts.em_atraso}</div>
                    <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Em atraso ({pct(statusCounts.em_atraso)}%)</div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Top inadimplentes */}
      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className={`px-5 py-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Top 10 Maiores Inadimplentes</h3>
        </div>
        {inadimplentes.length === 0 ? (
          <div className="p-6 text-center text-gray-400 text-sm">Nenhum aluno inadimplente</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={isDark ? 'bg-gray-700/50' : 'bg-gray-50'}>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aluno</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Contato</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`} style={{ width: 100 }}>WhatsApp</th>
                  <th className={`px-4 py-3 text-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Parcelas</th>
                  <th className={`px-4 py-3 text-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Dias atraso</th>
                  <th className={`px-4 py-3 text-right text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Total devido</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
                {inadimplentes.map((a) => (
                  <tr key={a.studentId} className={isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}>
                    <td className={`px-4 py-3 text-sm font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{a.name}</td>
                    <td className={`px-4 py-3 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {a.email && <div>{a.email}</div>}
                      {a.phone && <div>{a.phone}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <WhatsAppButton
                        phone={a.phone}
                        message={getTemplateMessage(whatsappTemplates, 'inadimplencia', {
                          nome: a.name,
                          valor: formatCurrency(a.totalDevido),
                          curso: '',
                        })}
                        title="Cobrança inadimplência"
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">{a.parcelasAtraso}</span>
                    </td>
                    <td className={`px-4 py-3 text-center text-sm font-medium ${a.diasAtraso > 60 ? 'text-red-500' : a.diasAtraso > 30 ? 'text-orange-500' : 'text-yellow-500'}`}>
                      {a.diasAtraso}d
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-red-500">{formatCurrency(a.totalDevido)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {inadimplentes.length > 0 && (
          <div className={`px-5 py-3 border-t text-right ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <Link to="/financeiro/inadimplencia" className="text-sm font-medium text-green-600 hover:text-green-700">Ver relatório completo →</Link>
          </div>
        )}
      </div>
    </div>
  );
}
