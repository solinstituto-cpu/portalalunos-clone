import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { getStudents, type StudentItem } from '../../lib/supabaseService';
import {
  getFinanceHistoryEvents,
  FINANCE_HISTORY_EVENT_LABELS,
} from './financeHistoryService';

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

function formatDateTime(s: string) {
  if (!s) return '-';
  return new Date(s).toLocaleString('pt-BR');
}

interface Transacao {
  id: string;
  tipo: 'baixa_manual' | 'baixa_pix' | 'baixa_boleto' | 'cancelamento' | 'cobranca_pix' | 'cobranca_boleto' | 'extorno' | 'exclusao_parcela' | 'baixa_manual_hist';
  studentName: string;
  parcela: number;
  valor: number;
  data: string;
  detalhes: string;
}

const tipoConfig: Record<string, { label: string; color: string; colorDark: string }> = {
  baixa_manual: { label: 'Baixa manual', color: 'bg-green-100 text-green-800', colorDark: 'bg-green-900/60 text-green-200' },
  baixa_manual_hist: { label: 'Baixa manual', color: 'bg-green-100 text-green-800', colorDark: 'bg-green-900/60 text-green-200' },
  baixa_pix: { label: 'Pagamento PIX', color: 'bg-cyan-100 text-cyan-800', colorDark: 'bg-cyan-900/60 text-cyan-200' },
  baixa_boleto: { label: 'Pagamento Boleto', color: 'bg-indigo-100 text-indigo-800', colorDark: 'bg-indigo-900/60 text-indigo-200' },
  cancelamento: { label: 'Cancelamento', color: 'bg-red-100 text-red-800', colorDark: 'bg-red-900/60 text-red-200' },
  extorno: { label: 'Extorno', color: 'bg-orange-100 text-orange-800', colorDark: 'bg-orange-900/60 text-orange-200' },
  exclusao_parcela: { label: 'Exclusão de parcela', color: 'bg-rose-100 text-rose-800', colorDark: 'bg-rose-900/60 text-rose-200' },
  cobranca_pix: { label: 'Cobrança PIX', color: 'bg-blue-100 text-blue-800', colorDark: 'bg-blue-900/60 text-blue-200' },
  cobranca_boleto: { label: 'Cobrança Boleto', color: 'bg-purple-100 text-purple-800', colorDark: 'bg-purple-900/60 text-purple-200' },
};

export default function HistoricoFinanceiroPage() {
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [filterTipo, setFilterTipo] = useState('');
  const [search, setSearch] = useState('');
  const [dateStart, setDateStart] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 10);
  });
  const [dateEnd, setDateEnd] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const students = await getStudents();
      const studentMap = new Map(students.map(s => [s.id, s.name]));

      const all: Transacao[] = [];

      const { data: payments } = await supabase
        .from('student_finance_payments')
        .select('*')
        .order('created_at', { ascending: false });

      for (const p of (payments || [])) {
        all.push({
          id: `pay-${p.id}`,
          tipo: 'baixa_manual',
          studentName: studentMap.get(p.student_id) || 'Aluno',
          parcela: p.parcela_numero,
          valor: Number(p.valor_pago),
          data: p.created_at || p.data_pagamento || '',
          detalhes: `Parcela #${p.parcela_numero} — Pagamento em ${p.data_pagamento?.slice(0, 10) || '-'}`,
        });
      }

      const { data: pixCharges } = await supabase
        .from('pix_charges')
        .select('*')
        .order('created_at', { ascending: false });

      for (const c of (pixCharges || [])) {
        const valor = Number((c as { valor?: number; amount?: number }).valor ?? (c as { amount?: number }).amount ?? 0);
        all.push({
          id: `pix-${c.id}`,
          tipo: c.status === 'paid' ? 'baixa_pix' : c.status === 'cancelled' ? 'cancelamento' : 'cobranca_pix',
          studentName: studentMap.get(c.student_id) || 'Aluno',
          parcela: c.parcela_numero,
          valor,
          data: c.paid_at || c.created_at || '',
          detalhes: `PIX #${c.parcela_numero} — Status: ${c.status}`,
        });
      }

      const { data: boletoCharges } = await supabase
        .from('boleto_charges')
        .select('*')
        .order('created_at', { ascending: false });

      for (const c of (boletoCharges || [])) {
        const valor = Number((c as { valor?: number; amount?: number }).valor ?? (c as { amount?: number }).amount ?? 0);
        all.push({
          id: `boleto-${c.id}`,
          tipo: c.status === 'paid' ? 'baixa_boleto' : c.status === 'cancelled' ? 'cancelamento' : 'cobranca_boleto',
          studentName: studentMap.get(c.student_id) || 'Aluno',
          parcela: c.parcela_numero,
          valor,
          data: c.paid_at || c.created_at || '',
          detalhes: `Boleto #${c.parcela_numero} — Status: ${c.status}`,
        });
      }

      const historyEvents = await getFinanceHistoryEvents({ limit: 500 });
      for (const h of historyEvents) {
        const tipo =
          h.event_type === 'baixa_manual'
            ? 'baixa_manual_hist'
            : h.event_type === 'extorno'
              ? 'extorno'
              : h.event_type === 'exclusao_parcela'
                ? 'exclusao_parcela'
                : 'cancelamento';
        all.push({
          id: `hist-${h.id}`,
          tipo,
          studentName: studentMap.get(h.student_id) || 'Aluno',
          parcela: h.parcela_numero ?? 0,
          valor: Number(h.valor ?? 0),
          data: h.created_at || '',
          detalhes: h.detalhes || FINANCE_HISTORY_EVENT_LABELS[h.event_type] || h.event_type,
        });
      }

      all.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
      setTransacoes(all);
    } catch (err) {
      console.error('Erro ao carregar histórico:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return transacoes.filter(t => {
      if (filterTipo && t.tipo !== filterTipo) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!t.studentName.toLowerCase().includes(q) && !t.detalhes.toLowerCase().includes(q)) return false;
      }
      if (dateStart || dateEnd) {
        const dataStr = t.data ? t.data.slice(0, 10) : '';
        if (dateStart && dataStr < dateStart) return false;
        if (dateEnd && dataStr > dateEnd) return false;
      }
      return true;
    });
  }, [transacoes, filterTipo, search, dateStart, dateEnd]);

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Data/Hora', 'Tipo', 'Aluno', 'Parcela', 'Valor', 'Detalhes'];
    const rows = filtered.map(t => [
      formatDateTime(t.data),
      (tipoConfig[t.tipo]?.label ?? t.tipo),
      t.studentName,
      `#${t.parcela}`,
      t.valor.toFixed(2).replace('.', ','),
      t.detalhes,
    ]);
    const csv = BOM + [headers.join(';'), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `historico_transacoes_${dateStart}_${dateEnd}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Histórico de Transações</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {filtered.length} transações (filtradas)
          </p>
        </div>
        {filtered.length > 0 && (
          <button
            onClick={exportCSV}
            className={`px-4 py-2 rounded-lg font-medium text-sm ${isDark ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-green-600 hover:bg-green-700 text-white'}`}
          >
            Exportar CSV
          </button>
        )}
      </div>

      <div className={`rounded-xl p-4 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Buscar por aluno ou detalhes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}
          />
          <select
            value={filterTipo}
            onChange={e => setFilterTipo(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}
          >
            <option value="">Todos os tipos</option>
            {Object.entries(tipoConfig).map(([key, { label }]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateStart}
            onChange={e => setDateStart(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}
            title="Data inicial"
          />
          <input
            type="date"
            value={dateEnd}
            onChange={e => setDateEnd(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}
            title="Data final"
          />
        </div>
      </div>

      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        {filtered.length === 0 ? (
          <div className={`p-8 text-center ${isDark ? 'text-gray-300' : 'text-gray-400'}`}>Nenhuma transação encontrada</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={isDark ? 'bg-gray-700/50' : 'bg-gray-50'}>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Data/Hora</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Tipo</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Aluno</th>
                  <th className={`px-4 py-3 text-center text-xs font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Parcela</th>
                  <th className={`px-4 py-3 text-right text-xs font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Valor</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>Detalhes</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
                {filtered.slice(0, 200).map(t => {
                  const cfg = tipoConfig[t.tipo] || { label: t.tipo, color: 'bg-gray-100 text-gray-800', colorDark: 'bg-gray-700 text-gray-200' };
                  return (
                    <tr key={t.id} className={isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}>
                      <td className={`px-4 py-3 text-xs ${isDark ? 'text-gray-100' : 'text-gray-500'}`}>{formatDateTime(t.data)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${isDark ? cfg.colorDark : cfg.color}`}>{cfg.label}</span>
                      </td>
                      <td className={`px-4 py-3 text-sm font-medium ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{t.studentName}</td>
                      <td className={`px-4 py-3 text-center text-sm ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>#{t.parcela}</td>
                      <td className={`px-4 py-3 text-right text-sm font-bold ${
                        t.tipo.startsWith('baixa') ? (isDark ? 'text-green-400' : 'text-green-600')
                          : t.tipo === 'extorno' || t.tipo === 'cancelamento' || t.tipo === 'exclusao_parcela'
                            ? (isDark ? 'text-orange-400' : 'text-orange-600')
                            : (isDark ? 'text-gray-100' : 'text-gray-700')
                      }`}>
                        {formatCurrency(t.valor)}
                      </td>
                      <td className={`px-4 py-3 text-xs max-w-xs truncate ${isDark ? 'text-gray-200' : 'text-gray-500'}`}>{t.detalhes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
