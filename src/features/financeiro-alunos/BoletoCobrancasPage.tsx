/**
 * Gestão de cobranças em boleto no Portal Pagamentos.
 * Lista boletos gerados (boleto_charges), filtros e cancelamento de pendentes.
 */
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { getAuthToken } from '../../lib/authToken';
import { getCurrentUser } from '../../lib/storage';
import { cancelarCobrancaViaApi, sincronizarBoletosComBanco } from './financeService';
import { gerarCobrancaBoleto } from './boletoService';
import { useTheme } from '../../hooks/useTheme';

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

export default function BoletoCobrancasPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [charges, setCharges] = useState<BoletoChargeWithMeta[]>([]);
  const [filterStatus, setFilterStatus] = useState<'todos' | BoletoStatus>('todos');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [gerandoSegundaViaId, setGerandoSegundaViaId] = useState<string | null>(null);
  const [segundaViaModal, setSegundaViaModal] = useState<{
    digitableLine: string;
    pdfUrl: string | null;
    valor: number;
    parcelaNumero: number;
    studentName: string;
  } | null>(null);

  const { isDark } = useTheme();

  useEffect(() => {
    void loadCharges();
  }, []);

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
      const studentMetaMap = new Map<string, { name: string; email: string }>();
      if (studentIds.length > 0) {
        const { data: studentsData } = await supabase.from('students').select('id, name, email').in('id', studentIds);
        if (studentsData) {
          for (const s of studentsData as { id: string; name?: string; email?: string }[]) {
            studentMetaMap.set(s.id, { name: s.name || 'Aluno', email: s.email || '' });
          }
        }
      }
      setCharges(baseCharges.map((c) => {
        const meta = studentMetaMap.get(c.student_id);
        return { ...c, student_name: meta?.name ?? 'Aluno', student_email: meta?.email ?? '' };
      }));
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

  async function handleSyncWithBank() {
    if (!getAuthToken()) {
      alert('Faça login novamente para sincronizar com o banco.');
      return;
    }
    setSyncing(true);
    try {
      const res = await sincronizarBoletosComBanco({ days: 60 });
      if (!res.ok) {
        alert(`Erro ao sincronizar: ${res.error || 'verifique sua sessão.'}`);
        return;
      }
      const msg = [
        `${res.settled ?? 0} boleto(s) baixado(s)`,
        `${res.alreadyPaid ?? 0} já constavam como pagos`,
        `${res.checked ?? 0} consultado(s)`,
      ].join(' · ');
      if (res.errors?.length) {
        alert(`${msg}\n\nAvisos:\n${res.errors.slice(0, 5).join('\n')}`);
      } else {
        alert(msg);
      }
      await loadCharges();
    } finally {
      setSyncing(false);
    }
  }

  async function handleCancel(id: string) {
    const charge = charges.find((c) => c.id === id);
    if (!charge || charge.status !== 'pending') return;
    if (!window.confirm('Cancelar este boleto pendente?')) return;
    const hasToken = !!getAuthToken();
    if (!hasToken && !window.confirm('Sessão de API não encontrada. Deseja tentar o cancelamento direto no banco?')) return;
    setCancellingId(id);
    try {
      let ok = false;
      let errMsg = '';
      if (hasToken) {
        const res = await cancelarCobrancaViaApi('boleto', id);
        ok = res.ok;
        errMsg = res.error || '';
      } else {
        const upd = await supabase.from('boleto_charges').update({ status: 'cancelled' }).eq('id', id).eq('status', 'pending');
        ok = upd.error == null;
        errMsg = upd.error?.message || '';
      }
      if (!ok) alert(`Erro ao cancelar boleto: ${errMsg || 'verifique sua sessão (logout/login).'}`);
      else await loadCharges();
    } finally {
      setCancellingId(null);
    }
  }

  async function handleGerarSegundaVia(c: BoletoChargeWithMeta) {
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
      const result = await gerarCobrancaBoleto({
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
        digitableLine: result.digitableLine,
        pdfUrl: result.pdfUrl,
        valor: c.valor,
        parcelaNumero: c.parcela_numero,
        studentName: c.student_name ?? 'Aluno',
      });
      await loadCharges();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Erro ao gerar 2ª via do boleto');
    } finally {
      setGerandoSegundaViaId(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Boletos</h1>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Cobranças em boleto geradas pelo portal do aluno.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => { void handleSyncWithBank(); }}
            disabled={loading || syncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
          >
            {syncing ? 'Sincronizando…' : 'Sincronizar com banco'}
          </button>
          <button
            type="button"
            onClick={() => { setRefreshing(true); loadCharges().then(() => setRefreshing(false)); }}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-60"
          >
            {refreshing ? 'Atualizando…' : 'Atualizar'}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className={`rounded-xl border p-4 ${isDark ? 'border-amber-700 bg-amber-900/40' : 'border-amber-200 bg-amber-50/60'}`}>
          <p className={`text-xs mb-1 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>Total pendente</p>
          <p className={`text-2xl font-bold ${isDark ? 'text-amber-200' : 'text-amber-800'}`}>{formatCurrency(totalPending)}</p>
        </div>
        <div className={`rounded-xl border p-4 ${isDark ? 'border-emerald-700 bg-emerald-900/40' : 'border-emerald-200 bg-emerald-50/60'}`}>
          <p className={`text-xs mb-1 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>Total pago</p>
          <p className={`text-2xl font-bold ${isDark ? 'text-emerald-200' : 'text-emerald-800'}`}>{formatCurrency(totalPaid)}</p>
        </div>
        <div className={`rounded-xl border p-4 ${isDark ? 'border-gray-600 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
          <p className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Boletos</p>
          <p className={`text-lg font-semibold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{charges.length} total · {charges.filter((c) => c.status === 'pending').length} pendente(s)</p>
        </div>
      </div>
      <div className={`rounded-xl border p-4 mb-4 ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'todos' | BoletoStatus)}
            className={`rounded-lg border px-3 py-1.5 text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'}`}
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
            className={`flex-1 min-w-[200px] rounded-lg border px-3 py-1.5 text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400' : 'border-gray-300'}`}
          />
        </div>
      </div>
      <div className={`rounded-xl border overflow-hidden ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
        {loading ? (
          <div className={`p-6 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Carregando…</div>
        ) : error ? (
          <div className={`p-6 text-sm ${isDark ? 'text-red-400' : 'text-red-600'}`}>{error}</div>
        ) : filteredCharges.length === 0 ? (
          <div className={`p-6 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Nenhum boleto encontrado.</div>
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
                  <th className={`px-3 py-2 text-left font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Criado</th>
                  <th className={`px-3 py-2 text-right font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredCharges.map((c) => (
                  <tr key={c.id} className={isDark ? 'border-b border-gray-600 hover:bg-gray-700/50' : 'border-b border-gray-100 hover:bg-gray-50'}>
                    <td className={`px-3 py-2 font-medium ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{c.student_name ?? 'Aluno'}</td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>#{c.parcela_numero}</td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{formatCurrency(c.valor || 0)}</td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{formatDate(c.data_vencimento)}</td>
                    <td className="px-3 py-2">
                      {c.status === 'pending' && <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isDark ? 'bg-amber-900/60 text-amber-300' : 'bg-amber-100 text-amber-800'}`}>Pendente</span>}
                      {c.status === 'paid' && <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isDark ? 'bg-emerald-900/60 text-emerald-300' : 'bg-emerald-100 text-emerald-800'}`}>Pago</span>}
                      {c.status === 'expired' && <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-200 text-gray-700'}`}>Expirado</span>}
                      {c.status === 'cancelled' && <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isDark ? 'bg-red-900/50 text-red-400' : 'bg-red-100 text-red-700'}`}>Cancelado</span>}
                    </td>
                    <td className={`px-3 py-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{formatDateTime(c.created_at)}</td>
                    <td className="px-3 py-2 text-right">
                      {c.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCancel(c.id)}
                            disabled={cancellingId === c.id}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border disabled:opacity-60 ${isDark ? 'border-red-700 text-red-400 hover:bg-red-900/40' : 'border-red-300 text-red-700 hover:bg-red-50'}`}
                          >
                            {cancellingId === c.id ? 'Cancelando…' : 'Cancelar'}
                          </button>
                          {c.pdf_url && (
                            <a href={c.pdf_url} target="_blank" rel="noopener noreferrer" className={`ml-2 text-xs hover:underline ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>PDF</a>
                          )}
                        </>
                      )}
                      {c.status === 'expired' && (
                        <button
                          type="button"
                          onClick={() => handleGerarSegundaVia(c)}
                          disabled={gerandoSegundaViaId === c.id}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-60 ${isDark ? 'bg-amber-700 text-amber-100 hover:bg-amber-600' : 'bg-amber-600 text-white hover:bg-amber-700'}`}
                        >
                          {gerandoSegundaViaId === c.id ? 'Gerando…' : '2ª via'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal 2ª via */}
      {segundaViaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSegundaViaModal(null)}>
          <div
            className={`max-w-md w-full rounded-xl shadow-xl p-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>2ª via gerada</h3>
            <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Parcela #{segundaViaModal.parcelaNumero} · {segundaViaModal.studentName} · {formatCurrency(segundaViaModal.valor)}
            </p>
            <div className="space-y-2 mb-4">
              <button
                type="button"
                onClick={() => {
                  if (segundaViaModal.digitableLine) navigator.clipboard.writeText(segundaViaModal.digitableLine);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-mono truncate ${isDark ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-800'}`}
                title="Clique para copiar"
              >
                {segundaViaModal.digitableLine || '—'}
              </button>
              {segundaViaModal.pdfUrl && (
                <a
                  href={segundaViaModal.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block w-full text-center py-2 rounded-lg font-medium ${isDark ? 'bg-amber-600 text-white hover:bg-amber-500' : 'bg-amber-500 text-white hover:bg-amber-600'}`}
                >
                  Abrir PDF do boleto
                </a>
              )}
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
