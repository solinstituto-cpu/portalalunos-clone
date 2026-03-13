import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { getStudents, type StudentItem } from '../../lib/supabaseService';

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

function formatDateTime(s: string) {
  if (!s) return '-';
  return new Date(s).toLocaleString('pt-BR');
}

interface Transacao {
  id: string;
  tipo: 'baixa_manual' | 'baixa_pix' | 'baixa_boleto' | 'cancelamento' | 'cobranca_pix' | 'cobranca_boleto';
  studentName: string;
  parcela: number;
  valor: number;
  data: string;
  detalhes: string;
}

const tipoConfig: Record<string, { label: string; color: string }> = {
  baixa_manual: { label: 'Baixa manual', color: 'bg-green-100 text-green-800' },
  baixa_pix: { label: 'Pagamento PIX', color: 'bg-cyan-100 text-cyan-800' },
  baixa_boleto: { label: 'Pagamento Boleto', color: 'bg-indigo-100 text-indigo-800' },
  cancelamento: { label: 'Cancelamento', color: 'bg-red-100 text-red-800' },
  cobranca_pix: { label: 'Cobrança PIX', color: 'bg-blue-100 text-blue-800' },
  cobranca_boleto: { label: 'Cobrança Boleto', color: 'bg-purple-100 text-purple-800' },
};

export default function HistoricoFinanceiroPage() {
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [filterTipo, setFilterTipo] = useState('');
  const [search, setSearch] = useState('');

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
        all.push({
          id: `pix-${c.id}`,
          tipo: c.status === 'paid' ? 'baixa_pix' : c.status === 'cancelled' ? 'cancelamento' : 'cobranca_pix',
          studentName: studentMap.get(c.student_id) || 'Aluno',
          parcela: c.parcela_numero,
          valor: Number(c.amount),
          data: c.paid_at || c.created_at || '',
          detalhes: `PIX #${c.parcela_numero} — Status: ${c.status}${c.mp_payment_id ? ` (MP: ${c.mp_payment_id})` : ''}`,
        });
      }

      const { data: boletoCharges } = await supabase
        .from('boleto_charges')
        .select('*')
        .order('created_at', { ascending: false });

      for (const c of (boletoCharges || [])) {
        all.push({
          id: `boleto-${c.id}`,
          tipo: c.status === 'paid' ? 'baixa_boleto' : c.status === 'cancelled' ? 'cancelamento' : 'cobranca_boleto',
          studentName: studentMap.get(c.student_id) || 'Aluno',
          parcela: c.parcela_numero,
          valor: Number(c.amount),
          data: c.paid_at || c.created_at || '',
          detalhes: `Boleto #${c.parcela_numero} — Status: ${c.status}${c.mp_payment_id ? ` (MP: ${c.mp_payment_id})` : ''}`,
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
      return true;
    });
  }, [transacoes, filterTipo, search]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Histórico de Transações</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          {filtered.length} transações registradas
        </p>
      </div>

      <div className={`rounded-xl p-4 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
        </div>
      </div>

      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhuma transação encontrada</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={isDark ? 'bg-gray-700/50' : 'bg-gray-50'}>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Data/Hora</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Tipo</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aluno</th>
                  <th className={`px-4 py-3 text-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Parcela</th>
                  <th className={`px-4 py-3 text-right text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Valor</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Detalhes</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
                {filtered.slice(0, 200).map(t => {
                  const cfg = tipoConfig[t.tipo] || { label: t.tipo, color: 'bg-gray-100 text-gray-800' };
                  return (
                    <tr key={t.id} className={isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}>
                      <td className={`px-4 py-3 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{formatDateTime(t.data)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${cfg.color}`}>{cfg.label}</span>
                      </td>
                      <td className={`px-4 py-3 text-sm font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{t.studentName}</td>
                      <td className="px-4 py-3 text-center text-sm">#{t.parcela}</td>
                      <td className={`px-4 py-3 text-right text-sm font-bold ${
                        t.tipo.startsWith('baixa') ? 'text-green-600' : t.tipo === 'cancelamento' ? 'text-red-500' : (isDark ? 'text-gray-300' : 'text-gray-700')
                      }`}>
                        {formatCurrency(t.valor)}
                      </td>
                      <td className={`px-4 py-3 text-xs max-w-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t.detalhes}</td>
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
