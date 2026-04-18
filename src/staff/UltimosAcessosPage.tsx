import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchMergedRecentAccessLogs } from '../lib/accessLogsMerge';
import type { AccessLogItem } from '../lib/storage';
import { getStudentPortalOnlineCount, getStudentPortalUniqueVisitors24h } from '../lib/supabaseService';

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

export default function UltimosAcessosPage() {
  const [logs, setLogs] = useState<AccessLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');
  const [online5m, setOnline5m] = useState<number | null>(null);
  const [unique24h, setUnique24h] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [merged, on, u24] = await Promise.all([
        fetchMergedRecentAccessLogs(200),
        getStudentPortalOnlineCount(5),
        getStudentPortalUniqueVisitors24h(),
      ]);
      setLogs(merged);
      setOnline5m(on);
      setUnique24h(u24);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 60000);
    return () => clearInterval(id);
  }, [load]);

  const filtered = useMemo(() => {
    const t = filterText.trim().toLowerCase();
    if (!t) return logs;
    return logs.filter(
      (l) =>
        l.userName.toLowerCase().includes(t) ||
        l.resource.toLowerCase().includes(t) ||
        getRoleLabel(l.userRole).toLowerCase().includes(t)
    );
  }, [logs, filterText]);

  return (
    <div className="max-w-5xl mx-auto px-2 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-orange-800">Últimos acessos</h1>
          <p className="text-sm text-gray-600 mt-1">
            Quem acessou o sistema (gestão e portal do aluno) e qual tela foi aberta. Lista mescla Supabase e registros
            locais do navegador.
          </p>
        </div>
        <Link to="/gestao" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
          ← Voltar ao início
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-teal-100 shadow p-5">
          <div className="text-sm text-teal-800 font-medium">Alunos no portal (≈ últimos 5 min)</div>
          <div className="text-3xl font-extrabold text-teal-600 mt-1">
            {online5m === null ? '—' : online5m}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Baseado em heartbeat na área do aluno. Se ficar sempre 0, rode o SQL{' '}
            <code className="bg-gray-100 px-1 rounded">supabase-student-portal-presence.sql</code> e políticas RLS de
            leitura/escrita.
          </p>
        </div>
        <div className="bg-white rounded-xl border border-indigo-100 shadow p-5">
          <div className="text-sm text-indigo-800 font-medium">Alunos distintos (últimas 24h)</div>
          <div className="text-3xl font-extrabold text-indigo-600 mt-1">
            {unique24h === null ? '—' : unique24h}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Contagem aproximada de quantos perfis de aluno abriram o portal pelo menos uma vez no período — útil para
            comparar dias.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-4 mb-4 flex flex-wrap gap-3 items-center">
        <label className="flex-1 min-w-[200px]">
          <span className="text-xs text-gray-500 block mb-1">Filtrar por nome, recurso ou perfil</span>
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

      <div className="bg-white rounded-xl border border-orange-100 shadow-lg p-4">
        {loading && logs.length === 0 ? (
          <p className="text-gray-500 py-8 text-center">Carregando…</p>
        ) : filtered.length === 0 ? (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 text-center">
            <p className="text-orange-800 font-medium">Nenhum registro encontrado</p>
            <p className="text-sm text-orange-700 mt-2">
              Navegue pela gestão para gerar logs locais ou verifique a tabela <code>access_logs</code> no Supabase
              (INSERT/SELECT com a chave anônima do app).
            </p>
          </div>
        ) : (
          <ul className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
            {filtered.map((log) => (
              <li
                key={`${log.id}-${log.timestamp}`}
                className="flex flex-wrap items-center justify-between gap-2 p-3 bg-orange-50/80 rounded-lg border border-orange-100"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 shrink-0 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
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
