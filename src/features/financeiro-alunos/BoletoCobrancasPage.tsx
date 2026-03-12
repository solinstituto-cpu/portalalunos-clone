/**
 * Gestão de cobranças em boleto no Portal Pagamentos.
 * Lista boletos gerados (boleto_charges), filtros e cancelamento de pendentes.
 */
import { useEffect, useMemo, useState } from 'react';
import { isVercelPortal } from '../../lib/vercelFinance';
import { supabase } from '../../lib/supabase';
import { getAuthToken } from '../../lib/authToken';
import { cancelarCobrancaViaApi } from './financeService';

type BoletoStatus = 'pending' | 'paid' | 'expired' | 'cancelled';

interface BoletoChargeRow {
  id: string;
  student_id: string;
  enrollment_id?: string | null;
  parcela_numero: number;
  valor: number;
  data_vencimento?: string | null;
  txid?: string | null;
  digitable_line?: string | null;
  pdf_url?: string | null;
  status: BoletoStatus;
  paid_at?: string | null;
  created_at?: string | null;
}

interface BoletoChargeWithMeta extends BoletoChargeRow {
  student_name?: string;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR');
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value.includes('T') ? value : `${value}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR');
}

export default function BoletoCobrancasPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [charges, setCharges] = useState<BoletoChargeWithMeta[]>([]);
  const [filterStatus, setFilterStatus] = useState<'todos' | BoletoStatus>('todos');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const isVercel = isVercelPortal();

  useEffect(() => {
    if (!isVercel) return;
    void loadCharges();
  }, [isVercel]);

  async function loadCharges() {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('boleto_charges')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (fetchError) {
        console.error('Erro ao carregar boleto_charges:', fetchError);
        setError('Erro ao carregar boletos.');
        setCharges([]);
        setLoading(false);
        return;
      }
      const baseCharges = (data || []) as BoletoChargeRow[];
      if (baseCharges.length === 0) {
        setCharges([]);
        setLoading(false);
        return;
      }
      const studentIds = Array.from(new Set(baseCharges.map((c) => c.student_id).filter(Boolean))) as string[];
      let studentMap = new Map<string, string>();
      if (studentIds.length > 0) {
        const { data: studentsData } = await supabase.from('students').select('id, name').in('id', studentIds);
        if (studentsData) {
          studentMap = new Map(
            (studentsData as { id: string; name?: string }[]).map((s) => [s.id, s.name || 'Aluno'])
          );
        }
      }
      setCharges(baseCharges.map((c) => ({ ...c, student_name: studentMap.get(c.student_id) ?? 'Aluno' })));
    } catch (e) {
      console.error(e);
      setError('Erro inesperado ao carregar boletos.');
      setCharges([]);
    } finally {
      setLoading(false);
    }
  }

  const filteredCharges = useMemo(() => {
    return charges.filter((c) => {
      if (filterStatus !== 'todos' && c.status !== filterStatus) return false;
      if (!search) return true;
      const term = search.toLowerCase();
      return (c.student_name || '').toLowerCase().includes(term) || (c.txid || '').toLowerCase().includes(term);
    });
  }, [charges, filterStatus, search]);

  const totalPending = charges.filter((c) => c.status === 'pending').reduce((sum, c) => sum + (c.valor || 0), 0);
  const totalPaid = charges.filter((c) => c.status === 'paid').reduce((sum, c) => sum + (c.valor || 0), 0);

  async function handleCancel(id: string) {
    const charge = charges.find((c) => c.id === id);
    if (!charge || charge.status !== 'pending') return;
    if (!window.confirm('Cancelar este boleto pendente?')) return;
    setCancellingId(id);
    try {
      const useApi = !!getAuthToken();
      const ok = useApi
        ? await cancelarCobrancaViaApi('boleto', id)
        : (await supabase.from('boleto_charges').update({ status: 'cancelled' }).eq('id', id).eq('status', 'pending')).error == null;
      if (!ok) alert(useApi ? 'Erro ao cancelar. Faça login novamente.' : 'Erro ao cancelar boleto.');
      else await loadCharges();
    } finally {
      setCancellingId(null);
    }
  }

  if (!isVercel) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 max-w-md text-center">
          <h1 className="text-xl font-bold text-gray-800 mb-2">Módulo disponível apenas na versão Vercel</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Boletos</h1>
          <p className="text-sm text-gray-600">Cobranças em boleto geradas pelo portal do aluno.</p>
        </div>
        <button
          type="button"
          onClick={() => { setRefreshing(true); loadCharges().then(() => setRefreshing(false)); }}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-60"
        >
          {refreshing ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <p className="text-xs text-amber-700 mb-1">Total pendente</p>
          <p className="text-2xl font-bold text-amber-800">{formatCurrency(totalPending)}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-xs text-emerald-700 mb-1">Total pago</p>
          <p className="text-2xl font-bold text-emerald-800">{formatCurrency(totalPaid)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
          <p className="text-xs text-gray-600 mb-1">Boletos</p>
          <p className="text-lg font-semibold text-gray-800">{charges.length} total · {charges.filter((c) => c.status === 'pending').length} pendente(s)</p>
        </div>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white p-4 mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'todos' | BoletoStatus)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="todos">Todos</option>
            <option value="pending">Pendentes</option>
            <option value="paid">Pagos</option>
            <option value="expired">Expirados</option>
            <option value="cancelled">Cancelados</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por aluno ou TXID…"
            className="flex-1 min-w-[200px] rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          />
        </div>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-6 text-gray-500 text-sm">Carregando…</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-600">{error}</div>
        ) : filteredCharges.length === 0 ? (
          <div className="p-6 text-sm text-gray-500">Nenhum boleto encontrado.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Aluno</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Parcela</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Valor</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Vencimento</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Criado</th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredCharges.map((c) => (
                  <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium text-gray-800">{c.student_name ?? 'Aluno'}</td>
                    <td className="px-3 py-2">#{c.parcela_numero}</td>
                    <td className="px-3 py-2">{formatCurrency(c.valor || 0)}</td>
                    <td className="px-3 py-2">{formatDate(c.data_vencimento)}</td>
                    <td className="px-3 py-2">
                      {c.status === 'pending' && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Pendente</span>}
                      {c.status === 'paid' && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Pago</span>}
                      {c.status === 'expired' && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-200 text-gray-700">Expirado</span>}
                      {c.status === 'cancelled' && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">Cancelado</span>}
                    </td>
                    <td className="px-3 py-2">{formatDateTime(c.created_at)}</td>
                    <td className="px-3 py-2 text-right">
                      {c.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(c.id)}
                          disabled={cancellingId === c.id}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          {cancellingId === c.id ? 'Cancelando…' : 'Cancelar'}
                        </button>
                      )}
                      {c.pdf_url && c.status === 'pending' && (
                        <a href={c.pdf_url} target="_blank" rel="noopener noreferrer" className="ml-2 text-blue-600 text-xs hover:underline">PDF</a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
