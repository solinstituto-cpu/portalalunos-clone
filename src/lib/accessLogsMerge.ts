/**
 * Mescla logs do Supabase com localStorage para o painel não ficar vazio
 * quando o SELECT em access_logs falha (RLS) ou a tabela está vazia, mas o navegador ainda tem histórico local.
 */
import { getRecentAccessLogsFromSupabase, type AccessLogRow } from './supabaseService';
import { getRecentAccessLogs, type AccessLogItem } from './storage';

function rowToItem(r: AccessLogRow): AccessLogItem {
  return {
    id: r.id,
    userId: r.user_id,
    userName: r.user_name,
    userRole: r.user_role,
    action: r.action,
    resource: r.resource,
    timestamp: new Date(r.created_at).getTime(),
  };
}

/** Chave para deduplicar o mesmo acesso gravado no browser e no servidor (~1 min). */
function dedupeKey(log: AccessLogItem): string {
  const bucket = Math.floor(log.timestamp / 60000);
  return `${log.userId}|${log.resource}|${log.action}|${bucket}`;
}

export async function fetchMergedRecentAccessLogs(limit: number): Promise<AccessLogItem[]> {
  let fromDb: AccessLogRow[] = [];
  try {
    fromDb = await getRecentAccessLogsFromSupabase(Math.max(limit, 100));
  } catch {
    fromDb = [];
  }
  const mapped = fromDb.map(rowToItem);
  const fromLocal = getRecentAccessLogs(150);
  const merged = [...mapped, ...fromLocal];
  merged.sort((a, b) => b.timestamp - a.timestamp);
  const seen = new Set<string>();
  const out: AccessLogItem[] = [];
  for (const log of merged) {
    const k = dedupeKey(log);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(log);
    if (out.length >= limit) break;
  }
  return out;
}
