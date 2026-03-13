/**
 * Gestão de cobranças PIX dentro do Portal Pagamentos.
 * Lista cobranças geradas (pix_charges), permite filtrar e cancelar pendentes.
 * Disponível apenas quando isVercelPortal() === true.
 */
import { useEffect, useMemo, useState } from 'react';
import { isVercelPortal } from '../../lib/vercelFinance';
import { supabase } from '../../lib/supabase';
import { getAuthToken } from '../../lib/authToken';
import { getCurrentUser } from '../../lib/storage';
import { cancelarCobrancaViaApi } from './financeService';
import { gerarCobrancaPix } from './pixService';
import { useTheme } from '../../hooks/useTheme';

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
  student_email?: string;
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
  const [gerandoSegundaViaId, setGerandoSegundaViaId] = useState<string | null>(null);
  const [segundaViaModal, setSegundaViaModal] = useState<{
    qrCode: string;
    qrCodeText: string;
    valor: number;
    parcelaNumero: number;
    studentName: string;
  } | null>(null);

  const isVercel = isVercelPortal();
  const { isDark } = useTheme();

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

      const studentMetaMap = new Map<string, { name: string; email: string }>();
      if (studentIds.length > 0) {
        const { data: studentsData } = await supabase
          .from('students')
          .select('id, name, email')
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error supabase-js aceita array em in()
          .in('id', studentIds);
        if (studentsData) {
          for (const s of studentsData as { id: string; name?: string; email?: string }[]) {
            studentMetaMap.set(s.id, { name: s.name || 'Aluno', email: s.email || '' });
          }
        }
      }

      const withMeta: PixChargeWithMeta[] = baseCharges.map((c) => {
        const meta = studentMetaMap.get(c.student_id);
        return {
          ...c,
          student_name: meta?.name ?? 'Aluno',
          student_email: meta?.email ?? '',
        };
      });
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
    if (isVercel && !getAuthToken()) {
      alert('Faça login novamente para realizar esta ação.');
      return;
    }
    setCancellingId(id);
    try {
      const ok = isVercel
        ? await cancelarCobrancaViaApi('pix', id)
        : (await supabase.from('pix_charges').update({ status: 'cancelled' }).eq('id', id).eq('status', 'pending')).error == null;
      if (!ok) {
        alert(isVercel ? 'Erro ao cancelar cobrança PIX. Faça login novamente.' : 'Erro ao cancelar cobrança PIX.');
      } else {
        await loadCharges();
      }
    } finally {
      setCancellingId(null);
    }
  }

  async function handleGerarSegundaVia(c: PixChargeWithMeta) {
    if (!getAuthToken()) {
      alert('Faça login novamente para realizar esta ação.');
      return;
    }
    const email = c.student_email?.trim();
    if (!email) {
      alert('Aluno sem e-mail cadastrado. Cadastre o e-mail do aluno antes de gerar a 2ª via.');
      return;
    }
    const uid = getCurrentUser()?.id ?? '';
    if (!uid) {
      alert('Sessão inválida. Faça login novamente.');
      return;
    }
    setGerandoSegundaViaId(c.id);
    try {
      const result = await gerarCobrancaPix({
        userId: uid,
        enrollmentId: c.enrollment_id || undefined,
        studentId: c.student_id,
        parcelaNumero: c.parcela_numero,
        valor: c.valor,
        studentName: c.student_name ?? 'Aluno',
        studentEmail: email,
        dataVencimento: c.data_vencimento || undefined,
      });
      setSegundaViaModal({
        qrCode: result.qrCode,
        qrCodeText: result.qrCodeText,
        valor: c.valor,
        parcelaNumero: c.parcela_numero,
        studentName: c.student_name ?? 'Aluno',
      });
      await loadCharges();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Erro ao gerar 2ª via do PIX');
    } finally {
      setGerandoSegundaViaId(null);
    }
  }

  if (!isVercel) {
    return (
      <div className={`min-h-[60vh] flex items-center justify-center ${isDark ? 'bg-gray-900' : ''}`}>
        <div className={`rounded-xl shadow-lg border p-8 max-w-md text-center ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h1 className={`text-xl font-bold mb-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Módulo disponível apenas na versão Vercel</h1>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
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
          <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Cobranças PIX</h1>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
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
        <div className={`rounded-xl border p-4 ${isDark ? 'border-blue-800 bg-blue-900/40' : 'border-blue-200 bg-blue-50/60'}`}>
          <p className={`text-xs mb-1 ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>Total pendente (PIX)</p>
          <p className={`text-2xl font-bold ${isDark ? 'text-blue-200' : 'text-blue-800'}`}>{formatCurrency(totalPending)}</p>
        </div>
        <div className={`rounded-xl border p-4 ${isDark ? 'border-emerald-800 bg-emerald-900/40' : 'border-emerald-200 bg-emerald-50/60'}`}>
          <p className={`text-xs mb-1 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>Total pago (PIX)</p>
          <p className={`text-2xl font-bold ${isDark ? 'text-emerald-200' : 'text-emerald-800'}`}>{formatCurrency(totalPaid)}</p>
        </div>
        <div className={`rounded-xl border p-4 flex flex-col justify-center ${isDark ? 'border-gray-600 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
          <p className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Cobranças</p>
          <p className={`text-lg font-semibold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
            {charges.length} total ·{' '}
            <span className={isDark ? 'text-orange-400' : 'text-orange-600'}>
              {charges.filter((c) => c.status === 'pending').length} pendente(s)
            </span>
          </p>
        </div>
      </div>

      <div className={`rounded-xl border p-4 mb-4 ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Status:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'todos' | PixStatus)}
              className={`rounded-lg border px-3 py-1.5 text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'}`}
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
              className={`w-full rounded-lg border px-3 py-1.5 text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400' : 'border-gray-300'}`}
            />
          </div>
        </div>
      </div>

      <div className={`rounded-xl border overflow-hidden ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
        {loading ? (
          <div className={`p-6 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Carregando cobranças PIX…</div>
        ) : error ? (
          <div className={`p-6 text-sm ${isDark ? 'text-red-400' : 'text-red-600'}`}>{error}</div>
        ) : filteredCharges.length === 0 ? (
          <div className={`p-6 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {charges.length === 0
              ? 'Ainda não há cobranças PIX geradas.'
              : 'Nenhuma cobrança encontrada com os filtros atuais.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className={isDark ? 'bg-gray-700 border-b border-gray-600' : 'bg-gray-50 border-b border-gray-200'}>
                <tr>
                  <th className={`px-3 py-2 text-left font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Aluno</th>
                  <th className={`px-3 py-2 text-left font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Parcela</th>
                  <th className={`px-3 py-2 text-left font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Valor</th>
                  <th className={`px-3 py-2 text-left font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Vencimento</th>
                  <th className={`px-3 py-2 text-left font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Status</th>
                  <th className={`px-3 py-2 text-left font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Criado em</th>
                  <th className={`px-3 py-2 text-left font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Pago em</th>
                  <th className={`px-3 py-2 text-right font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredCharges.map((c) => (
                  <tr key={c.id} className={isDark ? 'border-b border-gray-600 hover:bg-gray-700/50' : 'border-b border-gray-100 hover:bg-gray-50'}>
                    <td className="px-3 py-2">
                      <div className={`font-medium ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{c.student_name ?? 'Aluno'}</div>
                      {c.txid && (
                        <div className={`text-xs truncate max-w-[220px] ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          TXID: {c.txid}
                        </div>
                      )}
                    </td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                      <span className="font-semibold">#{c.parcela_numero}</span>
                    </td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                      {formatCurrency(c.valor || 0)}
                    </td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                      {formatDate(c.data_vencimento ?? null)}
                    </td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : ''}`}>
                      {c.status === 'pending' && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${isDark ? 'bg-amber-900/60 text-amber-200 border-amber-700' : 'bg-amber-100 text-amber-800 border-amber-200'}`}>
                          Pendente
                        </span>
                      )}
                      {c.status === 'paid' && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${isDark ? 'bg-emerald-900/60 text-emerald-200 border-emerald-700' : 'bg-emerald-100 text-emerald-800 border-emerald-200'}`}>
                          Pago
                        </span>
                      )}
                      {c.status === 'expired' && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${isDark ? 'bg-gray-700 text-gray-200 border-gray-600' : 'bg-gray-200 text-gray-700 border-gray-300'}`}>
                          Expirado
                        </span>
                      )}
                      {c.status === 'cancelled' && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${isDark ? 'bg-red-900/60 text-red-200 border-red-700' : 'bg-red-100 text-red-700 border-red-200'}`}>
                          Cancelado
                        </span>
                      )}
                    </td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                      {formatDateTime(c.created_at ?? null)}
                    </td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                      {c.paid_at ? formatDateTime(c.paid_at) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {c.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(c.id)}
                          disabled={cancellingId === c.id}
                          className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium border disabled:opacity-60 ${isDark ? 'border-red-700 text-red-400 hover:bg-red-900/40' : 'border-red-300 text-red-700 hover:bg-red-50'}`}
                        >
                          {cancellingId === c.id ? 'Cancelando…' : 'Cancelar cobrança'}
                        </button>
                      )}
                      {c.status === 'expired' && (
                        <button
                          type="button"
                          onClick={() => handleGerarSegundaVia(c)}
                          disabled={gerandoSegundaViaId === c.id}
                          className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-60 ${isDark ? 'bg-cyan-700 text-cyan-100 hover:bg-cyan-600' : 'bg-cyan-600 text-white hover:bg-cyan-700'}`}
                        >
                          {gerandoSegundaViaId === c.id ? 'Gerando…' : '2ª via'}
                        </button>
                      )}
                      {c.status !== 'pending' && c.status !== 'expired' && (
                        <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal 2ª via PIX */}
      {segundaViaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSegundaViaModal(null)}>
          <div
            className={`max-w-md w-full rounded-xl shadow-xl p-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>2ª via PIX gerada</h3>
            <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Parcela #{segundaViaModal.parcelaNumero} · {segundaViaModal.studentName} · {formatCurrency(segundaViaModal.valor)}
            </p>
            <div className="space-y-2 mb-4">
              {segundaViaModal.qrCode && (
                <div className="flex justify-center p-2 bg-white rounded-lg">
                  <img src={segundaViaModal.qrCode} alt="QR Code PIX" className="w-40 h-40" />
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (segundaViaModal.qrCodeText) navigator.clipboard.writeText(segundaViaModal.qrCodeText);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-mono truncate ${isDark ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-800'}`}
                title="Clique para copiar"
              >
                {segundaViaModal.qrCodeText || '—'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSegundaViaModal(null)}
              className={`w-full py-2 rounded-lg font-medium ${isDark ? 'bg-gray-600 text-gray-100 hover:bg-gray-500' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

