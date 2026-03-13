import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getStudents, getEvents, getMaterials, getRecentAccessLogsFromSupabase, getTodayAccessCountFromSupabase, getAllEnrollments, getFinancePaymentsForStudent } from '../lib/supabaseService';
import { getRecentAccessLogs, type AccessLogItem } from '../lib/storage';
import { computeParcelasFromEnrollment, getParcelaOverridesBatch, applyParcelaOverrides } from '../features/financeiro-alunos/financeService';

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  secretaria: 'Secretária',
  professor: 'Professor',
  aluno: 'Aluno',
  coordenador: 'Coordenador',
  funcionario: 'Funcionário',
};

function getRoleLabel(role: string): string {
  return ROLE_LABELS[role?.toLowerCase()] || role || '—';
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
}

export default function StaffHome() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    weeklyClasses: 0,
    todayAccess: 0,
    publishedMaterials: 0,
    inadimplentesCount: 0,
    inadimplenciaValor: 0,
    parcelasVencendo7Dias: 0,
  });

  const [recentAccess, setRecentAccess] = useState<AccessLogItem[]>([]);
  const [financeLoaded, setFinanceLoaded] = useState(false);

  useEffect(() => {
    loadStats();
    loadRecentAccess();
  }, []);

  // Indicadores financeiros (carregamento em background, não bloqueia a tela)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const enrollmentsAll = await getAllEnrollments();
        const overridesAll = await getParcelaOverridesBatch(enrollmentsAll.map((e) => e.id));
        const hoje = new Date().toISOString().slice(0, 10);
        const daqui7 = new Date();
        daqui7.setDate(daqui7.getDate() + 7);
        const hoje7 = daqui7.toISOString().slice(0, 10);
        const inadSet = new Set<string>();
        let inadValor = 0;
        let parcelasVencendo = 0;

        for (const enrollment of enrollmentsAll) {
          if (cancelled) return;
          let parcelas = computeParcelasFromEnrollment(enrollment);
          const overrides = overridesAll.get(enrollment.id);
          if (overrides) parcelas = applyParcelaOverrides(parcelas, overrides);
          const payments = await getFinancePaymentsForStudent(enrollment.student_id);
          const paySet = new Set(
            payments
              .filter((p) => !p.enrollment_id || p.enrollment_id === enrollment.id)
              .map((p) => p.parcela_numero)
          );

          for (const p of parcelas) {
            if (paySet.has(p.numero)) continue;
            if (p.data_vencimento < hoje) {
              inadValor += p.valor_parcela;
              inadSet.add(`${enrollment.student_id}-${enrollment.id}`);
            } else if (p.data_vencimento >= hoje && p.data_vencimento <= hoje7) {
              parcelasVencendo++;
            }
          }
        }

        if (!cancelled) {
          setStats((prev) => ({
            ...prev,
            inadimplentesCount: inadSet.size,
            inadimplenciaValor: inadValor,
            parcelasVencendo7Dias: parcelasVencendo,
          }));
          setFinanceLoaded(true);
        }
      } catch (e) {
        if (!cancelled) console.warn('Erro ao carregar indicadores financeiros:', e);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const [students, events, materials] = await Promise.all([
        getStudents(),
        getEvents(),
        getMaterials(),
      ]);

      // Total de alunos (ativos: ativo ou status equivalente no banco)
      const activeStudents = students.filter(
        (s: { status?: string }) => (s.status === 'ativo' || s.status === 'active')
      ).length;

      // Aulas agendadas na semana atual (status agendado)
      const today = new Date();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const weeklyClasses = events.filter((event: { start_time: string; status?: string }) => {
        const eventDate = new Date(event.start_time);
        const isAgendado = event.status === 'agendado';
        return eventDate >= weekStart && eventDate < weekEnd && isAgendado;
      }).length;

      // Acessos hoje: preferir Supabase (persistente), senão localStorage
      let todayAccess = 0;
      try {
        todayAccess = await getTodayAccessCountFromSupabase();
      } catch {
        // fallback
      }
      if (todayAccess === 0) {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        todayAccess = getRecentAccessLogs(50).filter((log) => new Date(log.timestamp) >= todayStart).length;
      }

      // Materiais publicados (considerar ativos ou todos se is_active não existir)
      const publishedMaterials = materials.filter(
        (m: { is_active?: boolean }) => m.is_active !== false
      ).length;

      setStats((prev) => ({
        ...prev,
        totalStudents: activeStudents,
        weeklyClasses,
        todayAccess,
        publishedMaterials,
      }));
    } catch (e) {
      console.error('Erro ao carregar estatísticas do dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadRecentAccess = async () => {
    try {
      const rows = await getRecentAccessLogsFromSupabase(20);
      if (rows.length > 0) {
        const logs: AccessLogItem[] = rows.map((r) => ({
          id: r.id,
          userId: r.user_id,
          userName: r.user_name,
          userRole: r.user_role,
          action: r.action,
          resource: r.resource,
          timestamp: new Date(r.created_at).getTime(),
        }));
        setRecentAccess(logs);
        return;
      }
    } catch {
      // fallback para localStorage
    }
    const logs = getRecentAccessLogs(20);
    setRecentAccess(logs);
  };

  const formatTimeAgo = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Agora há pouco';
    if (minutes < 60) return `${minutes}min atrás`;
    if (hours < 24) return `${hours}h atrás`;
    return `${days}d atrás`;
  };

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'login': return 'text-green-600 bg-green-50';
      case 'logout': return 'text-red-600 bg-red-50';
      case 'criação': return 'text-blue-600 bg-blue-50';
      case 'edição': return 'text-yellow-600 bg-yellow-50';
      case 'exclusão': return 'text-red-600 bg-red-50';
      case 'visualização': return 'text-gray-600 bg-gray-50';
      default: return 'text-orange-600 bg-orange-50';
    }
  };

  return (
    <div className="h-full max-h-[calc(100vh-120px)] flex flex-col">
      <div className="flex-shrink-0">
        <div className="text-center mb-8 flex flex-col items-center gap-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent mb-2">Bem-vindo(a)!</h1>
          <p className="text-orange-700">Painel de controle do sistema escolar</p>
          <button
            type="button"
            onClick={() => loadStats()}
            disabled={loading}
            className="text-sm text-orange-600 hover:text-orange-700 font-medium disabled:opacity-50"
          >
            {loading ? 'Carregando…' : '🔄 Atualizar números'}
          </button>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105">
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">👥</div>
              <div className="text-3xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                {loading ? '—' : stats.totalStudents}
              </div>
            </div>
            <div className="text-sm font-medium text-orange-700">Total de Alunos</div>
          </div>

          <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105">
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">📅</div>
              <div className="text-3xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                {loading ? '—' : stats.weeklyClasses}
              </div>
            </div>
            <div className="text-sm font-medium text-orange-700">Aulas Agendadas (semana)</div>
          </div>

          <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105">
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">📊</div>
              <div className="text-3xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                {loading ? '—' : stats.todayAccess}
              </div>
            </div>
            <div className="text-sm font-medium text-orange-700">Acessos Hoje</div>
          </div>

          <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105">
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">📚</div>
              <div className="text-3xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                {loading ? '—' : stats.publishedMaterials}
              </div>
            </div>
            <div className="text-sm font-medium text-orange-700">Materiais Publicados</div>
          </div>

          <Link to="/financeiro/inadimplencia" className="bg-white rounded-xl border border-red-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105 hover:border-red-200 block">
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">⚠️</div>
              <div className="text-3xl font-extrabold text-red-700">
                {financeLoaded ? stats.inadimplentesCount : '—'}
              </div>
            </div>
            <div className="text-sm font-medium text-red-700">Inadimplentes</div>
            <div className="text-xs text-red-600 mt-1">{financeLoaded ? `${formatCurrency(stats.inadimplenciaValor)} em atraso` : '—'}</div>
          </Link>

          <Link to="/financeiro/inadimplencia" className="bg-white rounded-xl border border-amber-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105 hover:border-amber-200 block">
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">📅</div>
              <div className="text-3xl font-extrabold text-amber-700">
                {financeLoaded ? stats.parcelasVencendo7Dias : '—'}
              </div>
            </div>
            <div className="text-sm font-medium text-amber-700">Parcelas vencendo (7 dias)</div>
          </Link>
        </div>

        <div className="flex justify-end mb-4">
          <Link to="/gestao/indicadores" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
            📊 Ver indicadores completos →
          </Link>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2">
        <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">📈</span>
            <div className="font-bold text-xl bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">Últimos Acessos</div>
          </div>
          <p className="text-sm text-gray-500 mb-4">Quem acessou o sistema, o que foi acessado e quando</p>
          
          {recentAccess.length > 0 ? (
            <div className="space-y-2">
              {recentAccess.map((log) => (
                <div key={log.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      {log.userName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{log.userName}</div>
                      <div className="text-sm text-gray-600">Perfil: {getRoleLabel(log.userRole)} — {log.action} • {log.resource}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                      {log.action}
                    </span>
                    <span className="text-xs text-gray-500">{formatTimeAgo(log.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="text-orange-700 font-medium">Nenhum acesso registrado ainda</div>
              <div className="text-sm text-orange-600 mt-1">Os acessos ao sistema aparecerão aqui conforme os usuários navegarem.</div>
            </div>
          )}
          
          {recentAccess.length > 0 && (
            <div className="mt-4 text-center">
              <button 
                onClick={loadRecentAccess}
                className="text-sm text-orange-600 hover:text-orange-700 font-medium"
              >
                🔄 Atualizar lista
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
