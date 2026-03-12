/**
 * Gestão de cobranças PIX dentro do Portal Pagamentos.
 * Lista cobranças geradas (pix_charges), permite filtrar e cancelar pendentes.
 * Disponível apenas quando isVercelPortal() === true.
 */
import { useEffect, useMemo, useState } from 'react';
import { isVercelPortal } from '../../lib/vercelFinance';
import { supabase } from '../../lib/supabase';
import { getAuthToken } from '../../lib/authToken';
import { cancelarCobrancaViaApi } from './financeService';

type PixStatus = 'pending' | 'paid' | 'expired' | 'cancelled';

interface PixChargeRow {
  id: string;
  student_id: string;
  enrollment_id?: string | null;
  parcela_numero: number;
  valor: number;
  data_vencimento?: string | null;
  txid?: string | null;
  qr_code?: string | null;
  qr_code_text?: string | null;
  status: PixStatus;
  expires_at?: string | null;
  paid_at?: string | null;
  created_at?: string | null;
}

interface PixChargeWithMeta extends PixChargeRow {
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

export default function PixCobrancasPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [charges, setCharges] = useState<PixChargeWithMeta[]>([]);
  const [filterStatus, setFilterStatus] = useState<'todos' | PixStatus>('todos');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const isVercel = isVercelPortal();

  useEffect(() => {
    if (!isVercel) return;
    void loadCharges();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVercel]);

  async function loadCharges() {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('pix_charges')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (fetchError) {
        console.error('Erro ao carregar pix_charges:', fetchError);
        setError('Erro ao carregar cobranças PIX.');
        setCharges([]);
        setLoading(false);
        return;
      }
      let baseCharges = (data || []) as PixChargeRow[];

      if (baseCharges.length === 0) {
        setCharges([]);
        setLoading(false);
        return;
      }

      // Marcar como expiradas cobranças pendentes cujo expires_at já passou
      const now = new Date();
      const toExpire = baseCharges.filter((c) => {
        if (c.status !== 'pending' || !c.expires_at) return false;
        const exp = new Date(c.expires_at);
        return !Number.isNaN(exp.getTime()) && exp < now;
      });
      if (toExpire.length > 0) {
        const ids = toExpire.map((c) => c.id);
        try {
          await supabase
            .from('pix_charges')
            .update({ status: 'expired' })
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error supabase-js aceita array em in()
            .in('id', ids)
            .eq('status', 'pending');
          baseCharges = baseCharges.map((c) =>
            ids.includes(c.id) ? { ...c, status: 'expired' as PixStatus } : c
          );
        } catch (e) {
          console.error('Erro ao marcar cobranças PIX como expiradas:', e);
        }
      }

      const studentIds = Array.from(
        new Set(
          baseCharges
            .map((c) => c.student_id)
            .filter((id) => id && typeof id === 'string')
        )
      );

      let studentMap = new Map<string, string>();
      if (studentIds.length > 0) {
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('id, name')
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error supabase-js aceita array em in()
          .in('id', studentIds);
        if (studentsError) {
          console.error('Erro ao carregar alunos para PIX:', studentsError);
        } else if (studentsData) {
          studentMap = new Map<string, string>(
            (studentsData as { id: string; name?: string }[]).map((s) => [
              s.id,
              s.name || 'Aluno',
            ])
          );
        }
      }

      const withMeta: PixChargeWithMeta[] = baseCharges.map((c) => ({
        ...c,
        student_name: studentMap.get(c.student_id) ?? 'Aluno',
      }));
      setCharges(withMeta);
    } catch (e) {
      console.error(e);
      setError('Erro inesperado ao carregar cobranças PIX.');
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
      const name = (c.student_name || '').toLowerCase();
      const txid = (c.txid || '').toLowerCase();
      return name.includes(term) || txid.includes(term);
    });
  }, [charges, filterStatus, search]);

  const totalPending = charges
    .filter((c) => c.status === 'pending')
    .reduce((sum, c) => sum + (c.valor || 0), 0);
  const totalPaid = charges
    .filter((c) => c.status === 'paid')
    .reduce((sum, c) => sum + (c.valor || 0), 0);

  async function handleRefresh() {
    setRefreshing(true);
    await loadCharges();
    setRefreshing(false);
  }

  async function handleCancel(id: string) {
    const charge = charges.find((c) => c.id === id);
    if (!charge || charge.status !== 'pending') return;
    if (!window.confirm('Confirmar cancelamento desta cobrança PIX pendente?')) return;
    setCancellingId(id);
    try {
      const useApi = !!getAuthToken();
      const ok = useApi
        ? await cancelarCobrancaViaApi('pix', id)
        : (await supabase.from('pix_charges').update({ status: 'cancelled' }).eq('id', id).eq('status', 'pending')).error == null;
      if (!ok) {
        alert(useApi ? 'Erro ao cancelar cobrança PIX. Faça login novamente.' : 'Erro ao cancelar cobrança PIX.');
      } else {
        await loadCharges();
      }
    } finally {
      setCancellingId(null);
    }
  }

  if (!isVercel) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 max-w-md text-center">
          <h1 className="text-xl font-bold text-gray-800 mb-2">Módulo disponível apenas na versão Vercel</h1>
          <p className="text-gray-600 text-sm">
            As cobranças PIX são gerenciadas apenas no ambiente publicado em{' '}
            <span className="font-semibold">drmschool.com.br</span>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cobranças PIX</h1>
          <p className="text-sm text-gray-600">
            Acompanhe cobranças geradas pelo portal do aluno e cancele cobranças pendentes quando necessário.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-60"
        >
          {refreshing ? 'Atualizando…' : 'Atualizar lista'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
          <p className="text-xs text-blue-700 mb-1">Total pendente (PIX)</p>
          <p className="text-2xl font-bold text-blue-800">{formatCurrency(totalPending)}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-xs text-emerald-700 mb-1">Total pago (PIX)</p>
          <p className="text-2xl font-bold text-emerald-800">{formatCurrency(totalPaid)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 flex flex-col justify-center">
          <p className="text-xs text-gray-600 mb-1">Cobranças</p>
          <p className="text-lg font-semibold text-gray-800">
            {charges.length} total ·{' '}
            <span className="text-orange-600">
              {charges.filter((c) => c.status === 'pending').length} pendente(s)
            </span>
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-700 font-medium">Status:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'todos' | PixStatus)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
            >
              <option value="todos">Todos</option>
              <option value="pending">Pendentes</option>
              <option value="paid">Pagos</option>
              <option value="expired">Expirados</option>
              <option value="cancelled">Cancelados</option>
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por aluno ou TXID…"
              className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-6 text-gray-500 text-sm">Carregando cobranças PIX…</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-600">{error}</div>
        ) : filteredCharges.length === 0 ? (
          <div className="p-6 text-sm text-gray-500">
            {charges.length === 0
              ? 'Ainda não há cobranças PIX geradas.'
              : 'Nenhuma cobrança encontrada com os filtros atuais.'}
          </div>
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
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Criado em</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Pago em</th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredCharges.map((c) => (
                  <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-2">
                      <div className="font-medium text-gray-800">{c.student_name ?? 'Aluno'}</div>
                      {c.txid && (
                        <div className="text-xs text-gray-500 truncate max-w-[220px]">
                          TXID: {c.txid}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-semibold text-gray-800">#{c.parcela_numero}</span>
                    </td>
                    <td className="px-3 py-2">
                      {formatCurrency(c.valor || 0)}
                    </td>
                    <td className="px-3 py-2">
                      {formatDate(c.data_vencimento ?? null)}
                    </td>
                    <td className="px-3 py-2">
                      {c.status === 'pending' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                          Pendente
                        </span>
                      )}
                      {c.status === 'paid' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Pago
                        </span>
                      )}
                      {c.status === 'expired' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-200 text-gray-700 border border-gray-300">
                          Expirado
                        </span>
                      )}
                      {c.status === 'cancelled' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                          Cancelado
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {formatDateTime(c.created_at ?? null)}
                    </td>
                    <td className="px-3 py-2">
                      {c.paid_at ? formatDateTime(c.paid_at) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {c.status === 'pending' ? (
                        <button
                          type="button"
                          onClick={() => handleCancel(c.id)}
                          disabled={cancellingId === c.id}
                          className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          {cancellingId === c.id ? 'Cancelando…' : 'Cancelar cobrança'}
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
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

