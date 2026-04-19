import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchMergedRecentAccessLogs } from '../lib/accessLogsMerge';
import type { AccessLogItem } from '../lib/storage';
import {
  getStudentPortalOnlineWithNames,
  getStudentPortalUniqueVisitors24h,
  STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN,
  type StudentPortalOnlineRow,
} from '../lib/supabaseService';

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

/** Atualiza textos “há Xs” na lista de online sem esperar o próximo fetch. */
function useNowTick(intervalMs: number) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
}

function formatLastSignal(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '—';
  const sec = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (sec < 8) return 'agora';
  if (sec < 60) return `há ${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  return `há ${h} h`;
}

function shortPortalScreen(path: string | null): string {
  if (!path?.trim()) return '—';
  let p = path.trim();
  if (p.length > 1 && p.endsWith('/')) p = p.replace(/\/+$/, '');
  const map: Record<string, string> = {
    '/aluno': 'Início',
    '/aluno/manual': 'Manual',
    '/aluno/inscricoes': 'Inscrições',
    '/aluno/materiais': 'Materiais',
    '/aluno/explorar-cursos': 'Explorar cursos',
    '/aluno/agenda': 'Agenda',
    '/aluno/frequencia': 'Frequência',
    '/aluno/parcelas': 'Parcelas',
    '/aluno/provas': 'Provas',
    '/aluno/exercicios': 'Exercícios',
    '/aluno/notas': 'Notas',
    '/aluno/recados': 'Recados',
    '/aluno/documentos': 'Documentos',
    '/aluno/contato': 'Contato',
    '/aluno/perfil': 'Perfil',
  };
  return map[p] || p.replace(/^\/aluno\/?/, '') || '—';
}

function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (minutes < 1) return 'Agora há pouco';
  if (minutes < 60) return `${minutes}min atrás`;
  if (hours < 24) return `${hours}h atrás`;
  return `${days}d atrás`;
}

/** Logs gerados no portal (/aluno/*) — separados da equipe na gestão. */
function isStudentPortalAccessLog(log: AccessLogItem): boolean {
  const role = (log.userRole || '').toLowerCase();
  if (role === 'aluno' || role === 'student') return true;
  const res = (log.resource || '').trim();
  if (res.startsWith('Portal aluno')) return true;
  return false;
}

function getActionColor(action: string): string {
  switch (action.toLowerCase()) {
    case 'login':
      return 'text-green-600 bg-green-50';
    case 'logout':
      return 'text-red-600 bg-red-50';
    case 'criação':
      return 'text-blue-600 bg-blue-50';
    case 'edição':
      return 'text-yellow-600 bg-yellow-50';
    case 'exclusão':
      return 'text-red-600 bg-red-50';
    case 'visualização':
      return 'text-gray-600 bg-gray-50';
    default:
      return 'text-gray-700 bg-gray-100';
  }
}

type AccessTab = 'school' | 'students';

export default function UltimosAcessosPage() {
  const [logs, setLogs] = useState<AccessLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');
  const [activeTab, setActiveTab] = useState<AccessTab>('school');
  const [onlineList, setOnlineList] = useState<StudentPortalOnlineRow[]>([]);
  const [unique24h, setUnique24h] = useState<number | null>(null);

  useNowTick(4000);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [merged, online, u24] = await Promise.all([
        fetchMergedRecentAccessLogs(200),
        getStudentPortalOnlineWithNames(),
        getStudentPortalUniqueVisitors24h(),
      ]);
      setLogs(merged);
      setOnlineList(online);
      setUnique24h(u24);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 45000);
    return () => clearInterval(id);
  }, [load]);

  /** Atualiza só presença com mais frequência para a lista “online” acompanhar o aluno. */
  useEffect(() => {
    const id = setInterval(() => {
      void getStudentPortalOnlineWithNames().then(setOnlineList);
    }, 18000);
    return () => clearInterval(id);
  }, []);

  const schoolLogs = useMemo(() => logs.filter((l) => !isStudentPortalAccessLog(l)), [logs]);
  const studentLogs = useMemo(() => logs.filter((l) => isStudentPortalAccessLog(l)), [logs]);

  const tabSource = activeTab === 'school' ? schoolLogs : studentLogs;

  const filtered = useMemo(() => {
    const t = filterText.trim().toLowerCase();
    if (!t) return tabSource;
    return tabSource.filter(
      (l) =>
        l.userName.toLowerCase().includes(t) ||
        l.resource.toLowerCase().includes(t) ||
        getRoleLabel(l.userRole).toLowerCase().includes(t)
    );
  }, [tabSource, filterText]);

  return (
    <div className="max-w-5xl mx-auto px-2 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-orange-800">Últimos acessos</h1>
          <p className="text-sm text-gray-600 mt-1">
            Abaixo, equipe (gestão) e alunos (portal) ficam em listas separadas. Os dados mesclam Supabase e o histórico
            local do navegador em que você abriu esta página.
          </p>
        </div>
        <Link to="/gestao" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
          ← Voltar ao início
        </Link>
      </div>

      <div className="rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white shadow-md p-5 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-teal-900">Alunos online no portal</h2>
            <p className="text-xs text-teal-800/90 mt-1 max-w-2xl">
              Lista atualizada automaticamente. Usamos <strong>heartbeat</strong> no Supabase quando disponível e, em
              paralelo, <strong>visualizações do portal</strong> gravadas em <code className="text-[11px]">access_logs</code>{' '}
              (mesma janela de <strong>{STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN} min</strong>), para não ficar em zero
              quando a tabela de presença ainda não foi criada ou o SELECT dela falha por RLS. O horário é o último
              sinal ou último acesso registrado nessa janela.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="rounded-full bg-teal-600 text-white text-sm font-bold px-3 py-1.5 tabular-nums">
              {onlineList.length} online
            </span>
          </div>
        </div>
        {onlineList.length === 0 ? (
          <div className="rounded-lg border border-dashed border-teal-300 bg-white/60 px-4 py-6 text-center text-sm text-teal-900">
            Nenhum aluno com atividade recente nos últimos {STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN} min (presença +
            logs). Se alunos usam o portal e nada aparece, confira no Supabase a tabela{' '}
            <code className="bg-teal-100/80 px-1 rounded text-xs">access_logs</code> (INSERT/SELECT) e, se quiser
            heartbeat dedicado, <code className="bg-teal-100/80 px-1 rounded text-xs">supabase-student-portal-presence.sql</code>.
          </div>
        ) : (
          <ul className="space-y-2 max-h-[min(40vh,320px)] overflow-y-auto pr-1">
            {onlineList.map((row) => (
              <li
                key={row.student_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-100 bg-white px-3 py-2.5 shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-sm font-bold text-white">
                    {(row.student_name || '?').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-gray-900 truncate">{row.student_name}</div>
                    <div className="text-xs text-gray-600 truncate" title={row.last_path || undefined}>
                      Tela: <span className="font-medium text-teal-800">{shortPortalScreen(row.last_path)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-0.5 shrink-0 text-right">
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                    Online
                  </span>
                  <span className="text-xs text-gray-500 whitespace-nowrap" title={new Date(row.last_seen_at).toLocaleString('pt-BR')}>
                    Último sinal: {formatLastSignal(row.last_seen_at)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white rounded-xl border border-indigo-100 shadow p-5 mb-6 max-w-lg">
        <div className="text-sm text-indigo-800 font-medium">Alunos distintos (últimas 24h)</div>
        <div className="text-3xl font-extrabold text-indigo-600 mt-1">
          {unique24h === null ? '—' : unique24h}
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Quantos perfis diferentes tocaram o portal pelo menos uma vez no período (útil para comparar dias).
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-lg p-2 mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab('school');
            setFilterText('');
          }}
          className={`flex-1 min-w-[140px] rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === 'school'
              ? 'bg-orange-600 text-white shadow'
              : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          Equipe (gestão)
          <span className={`ml-1.5 text-xs font-normal ${activeTab === 'school' ? 'text-orange-100' : 'text-gray-500'}`}>
            ({schoolLogs.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('students');
            setFilterText('');
          }}
          className={`flex-1 min-w-[140px] rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === 'students'
              ? 'bg-teal-600 text-white shadow'
              : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          Alunos (portal)
          <span className={`ml-1.5 text-xs font-normal ${activeTab === 'students' ? 'text-teal-100' : 'text-gray-500'}`}>
            ({studentLogs.length})
          </span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-4 mb-4 flex flex-wrap gap-3 items-center">
        <label className="flex-1 min-w-[200px]">
          <span className="text-xs text-gray-500 block mb-1">
            Filtrar nesta aba (nome, recurso ou perfil)
          </span>
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Digite para filtrar…"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="self-end px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-medium hover:bg-orange-700 disabled:opacity-50"
        >
          {loading ? 'Atualizando…' : 'Atualizar agora'}
        </button>
      </div>

      <div
        className={`bg-white rounded-xl shadow-lg p-4 border ${
          activeTab === 'school' ? 'border-orange-100' : 'border-teal-100'
        }`}
      >
        {loading && logs.length === 0 ? (
          <p className="text-gray-500 py-8 text-center">Carregando…</p>
        ) : filtered.length === 0 ? (
          <div
            className={`rounded-lg p-6 text-center border ${
              activeTab === 'school' ? 'bg-orange-50 border-orange-200' : 'bg-teal-50 border-teal-200'
            }`}
          >
            <p className={`font-medium ${activeTab === 'school' ? 'text-orange-800' : 'text-teal-900'}`}>
              Nenhum registro nesta aba
            </p>
            <p className={`text-sm mt-2 ${activeTab === 'school' ? 'text-orange-700' : 'text-teal-800'}`}>
              {activeTab === 'school' ? (
                <>
                  Navegue pela <strong>gestão</strong> neste navegador ou confira a tabela{' '}
                  <code className="bg-white/80 px-1 rounded">access_logs</code> no Supabase.
                </>
              ) : (
                <>
                  Acessos do <strong>portal do aluno</strong> aparecem aqui (perfil aluno ou tela “Portal aluno — …”).
                  Verifique também o heartbeat acima e a tabela <code className="bg-white/80 px-1 rounded">access_logs</code>.
                </>
              )}
            </p>
          </div>
        ) : (
          <ul className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
            {filtered.map((log) => (
              <li
                key={`${log.id}-${log.timestamp}`}
                className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border ${
                  activeTab === 'school'
                    ? 'bg-orange-50/80 border-orange-100'
                    : 'bg-teal-50/80 border-teal-100'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                      activeTab === 'school'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500'
                        : 'bg-gradient-to-r from-teal-500 to-cyan-500'
                    }`}
                  >
                    {(log.userName || '?').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900 truncate">{log.userName}</div>
                    <div className="text-sm text-gray-600 truncate">
                      {getRoleLabel(log.userRole)} — {log.action} · {log.resource}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                    {log.action}
                  </span>
                  <span className="text-xs text-gray-500 whitespace-nowrap">{formatTimeAgo(log.timestamp)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
