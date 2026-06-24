import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getStudents, getEvents, getPublishedMaterialsCount, getTodayAccessCountFromSupabase, getAllEnrollments, getFinancePaymentsForStudent, getStudentPortalOnlineCount, getStudentPortalUniqueVisitors24h, STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN, type StudentItem, type EventItem } from '../lib/supabaseService';
import type { AccessLogItem } from '../lib/storage';
import { fetchMergedRecentAccessLogs } from '../lib/accessLogsMerge';
import { getParcelaOverridesBatch, getParcelaExclusionsBatch, buildEnrollmentParcelasList } from '../features/financeiro-alunos/financeService';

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

/** Aluno ativo vinculado à turma (turma principal ou lista turma_ids). */
function studentLinkedToTurma(student: StudentItem, turmaId: string): boolean {
  if (student.turma_id === turmaId) return true;
  const tids = student.turma_ids;
  return Array.isArray(tids) && tids.includes(turmaId);
}

/**
 * Eventos da agenda que ainda não terminaram (em curso ou futuros), com turma, para contagem de alunos.
 * Ignora cancelados, feriados e recessos na grade.
 */
function collectTurmaIdsWithActiveOrFutureAgenda(events: EventItem[], nowMs: number): Set<string> {
  const ids = new Set<string>();
  for (const event of events) {
    if (!event.turma_id) continue;
    if (event.status === 'cancelado') continue;
    const t = event.type;
    if (t === 'feriado' || t === 'recesso') continue;
    if (event.status !== 'agendado') continue;
    const endMs = new Date(event.end_time).getTime();
    if (Number.isNaN(endMs) || endMs < nowMs) continue;
    ids.add(event.turma_id);
  }
  return ids;
}

function countActiveStudentsInTurmas(students: StudentItem[], turmaIds: Set<string>): number {
  if (turmaIds.size === 0) return 0;
  const seen = new Set<string>();
  for (const s of students) {
    const st = (s.status || '').toLowerCase();
    if (st !== 'ativo' && st !== 'active') continue;
    for (const tid of turmaIds) {
      if (studentLinkedToTurma(s, tid)) {
        seen.add(s.id);
        break;
      }
    }
  }
  return seen.size;
}

export default function StaffHome() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    weeklyClasses: 0,
    studentsWithAgendaClasses: 0,
    todayAccess: 0,
    publishedMaterials: 0,
    inadimplentesCount: 0,
    inadimplenciaValor: 0,
    parcelasVencendo7Dias: 0,
  });

  const [recentAccess, setRecentAccess] = useState<AccessLogItem[]>([]);
  const [financeLoaded, setFinanceLoaded] = useState(false);
  const [portalOnline5m, setPortalOnline5m] = useState<number | null>(null);
  const [portalUnique24h, setPortalUnique24h] = useState<number | null>(null);

  useEffect(() => {
    loadStats();
    void loadRecentAccess();
    void (async () => {
      const [on, u24] = await Promise.all([
        getStudentPortalOnlineCount(STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN),
        getStudentPortalUniqueVisitors24h(),
      ]);
      setPortalOnline5m(on);
      setPortalUnique24h(u24);
    })();
  }, []);

  // Indicadores financeiros (carregamento em background, não bloqueia a tela)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const enrollmentsAll = await getAllEnrollments();
        const enrollmentIds = enrollmentsAll.map((e) => e.id);
        const [overridesAll, exclusionsAll] = await Promise.all([
          getParcelaOverridesBatch(enrollmentIds),
          getParcelaExclusionsBatch(enrollmentIds),
        ]);
        const hoje = new Date().toISOString().slice(0, 10);
        const daqui7 = new Date();
        daqui7.setDate(daqui7.getDate() + 7);
        const hoje7 = daqui7.toISOString().slice(0, 10);
        const inadSet = new Set<string>();
        let inadValor = 0;
        let parcelasVencendo = 0;

        for (const enrollment of enrollmentsAll) {
          if (cancelled) return;
          const parcelas = buildEnrollmentParcelasList(
            enrollment,
            overridesAll.get(enrollment.id) ?? new Map(),
            exclusionsAll.get(enrollment.id) ?? new Set()
          );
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
      const [students, events, publishedMaterials] = await Promise.all([
        getStudents(),
        getEvents(),
        getPublishedMaterialsCount(),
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

      const nowMs = Date.now();
      const turmasComAulaVigente = collectTurmaIdsWithActiveOrFutureAgenda(events as EventItem[], nowMs);
      const studentsWithAgendaClasses = countActiveStudentsInTurmas(students as StudentItem[], turmasComAulaVigente);

      // Acessos hoje: preferir Supabase (persistente), senão localStorage (via lista mesclada)
      let todayAccess = 0;
      try {
        todayAccess = await getTodayAccessCountFromSupabase();
      } catch {
        // fallback
      }
      if (todayAccess === 0) {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const merged = await fetchMergedRecentAccessLogs(80);
        todayAccess = merged.filter((log) => log.timestamp >= todayStart.getTime()).length;
      }

      setStats((prev) => ({
        ...prev,
        totalStudents: activeStudents,
        weeklyClasses,
        studentsWithAgendaClasses,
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
    const merged = await fetchMergedRecentAccessLogs(12);
    setRecentAccess(merged);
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
      default: return 'btn-accent-light';
    }
  };

  const refreshPortalPresence = async () => {
    const [on, u24] = await Promise.all([
      getStudentPortalOnlineCount(STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN),
      getStudentPortalUniqueVisitors24h(),
    ]);
    setPortalOnline5m(on);
    setPortalUnique24h(u24);
  };

  return (
    <div className="min-h-full flex flex-col pb-8">
      <div className="flex-shrink-0">
        <div className="text-center mb-8 flex flex-col items-center gap-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent mb-2">Bem-vindo(a)!</h1>
          <p className="text-orange-700">Painel de controle do sistema escolar</p>
          <button
            type="button"
            onClick={() => {
              void loadStats();
              void loadRecentAccess();
              void refreshPortalPresence();
            }}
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

          <Link
            to="/gestao/agenda"
            className="bg-white rounded-xl border border-teal-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105 hover:border-teal-200 block"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">🎓</div>
              <div className="text-3xl font-extrabold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                {loading ? '—' : stats.studentsWithAgendaClasses}
              </div>
            </div>
            <div className="text-sm font-medium text-teal-800">Alunos com aulas na agenda</div>
            <div className="text-xs text-teal-700 mt-1">Ativos em turmas com aula em curso ou futura (não encerrada)</div>
          </Link>

          <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105">
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">📊</div>
              <div className="text-3xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                {loading ? '—' : stats.todayAccess}
              </div>
            </div>
            <div className="text-sm font-medium text-orange-700">Acessos Hoje</div>
          </div>

          <Link
            to="/gestao/ultimos-acessos"
            className="bg-white rounded-xl border border-teal-100 shadow-lg p-6 hover:shadow-xl transition-all duration-200 hover:scale-105 hover:border-teal-200 block"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="text-2xl">🟢</div>
              <div className="text-3xl font-extrabold text-teal-600">{portalOnline5m === null ? '—' : portalOnline5m}</div>
            </div>
            <div className="text-sm font-medium text-teal-800">
              Alunos no portal (online · últimos {STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN} min)
            </div>
            <div className="text-xs text-teal-700 mt-1">
              Únicos em 24h: {portalUnique24h === null ? '—' : portalUnique24h} · Ver log completo →
            </div>
          </Link>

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

        <div className="flex flex-wrap justify-end gap-4 mb-4">
          <Link to="/gestao/ultimos-acessos" className="text-sm text-teal-700 hover:text-teal-800 font-medium">
            📋 Últimos acessos e presença no portal →
          </Link>
          <Link to="/gestao/indicadores" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
            📊 Ver indicadores completos →
          </Link>
        </div>
      </div>

      <div className="mt-2">
        <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">📈</span>
              <div className="font-bold text-lg bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                Últimos acessos (prévia)
              </div>
            </div>
            <Link
              to="/gestao/ultimos-acessos"
              className="text-sm font-medium text-orange-600 hover:text-orange-700"
            >
              Abrir página completa →
            </Link>
          </div>
          <p className="text-sm text-gray-500 mb-3">
            Lista mesclada (Supabase + este navegador). Alunos aparecem ao usar o portal do aluno; a gestão ao navegar nos menus.
          </p>

          {recentAccess.length > 0 ? (
            <div className="space-y-2">
              {recentAccess.slice(0, 6).map((log) => (
                <div
                  key={`${log.id}-${log.timestamp}`}
                  className="flex items-center justify-between p-3 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 shrink-0 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      {(log.userName || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 truncate">{log.userName}</div>
                      <div className="text-sm text-gray-600 truncate">
                        {getRoleLabel(log.userRole)} — {log.action} • {log.resource}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                      {log.action}
                    </span>
                    <span className="text-xs text-gray-500 whitespace-nowrap">{formatTimeAgo(log.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="text-orange-700 font-medium">Nenhum acesso na prévia</div>
              <div className="text-sm text-orange-600 mt-1">
                Abra a página de últimos acessos ou navegue pela gestão. Se o Supabase bloquear <code>access_logs</code>, os
                registros locais do seu navegador ainda aparecem na página completa.
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={() => void loadRecentAccess()}
              className="text-sm text-orange-600 hover:text-orange-700 font-medium"
            >
              🔄 Atualizar prévia
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
