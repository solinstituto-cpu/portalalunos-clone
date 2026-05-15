import type { AttendanceItem } from './supabaseService';

function parseTs(s?: string | null): number {
  if (!s) return 0;
  const t = Date.parse(String(s));
  return Number.isNaN(t) ? 0 : t;
}

export type TeacherLikeForAttendance = { id: string; user_id?: string; name: string };

/**
 * Último lançamento de frequência para um evento (maior data entre os registros dos alunos).
 */
export function formatAttendanceLaunchMeta(
  eventId: string | undefined,
  attendance: AttendanceItem[],
  teachers: TeacherLikeForAttendance[],
  opts?: { currentUserId?: string | null; currentUserName?: string | null }
): { atText: string; byText: string } | null {
  if (!eventId) return null;
  const rows = attendance.filter((a) => a.event_id === eventId);
  if (rows.length === 0) return null;

  let bestTime = 0;
  let bestRow: AttendanceItem | null = null;
  for (const r of rows) {
    const t = Math.max(parseTs(r.registered_at), parseTs(r.updated_at), parseTs(r.created_at));
    if (t > bestTime) {
      bestTime = t;
      bestRow = r;
    } else if (t === bestTime && t > 0 && r.registered_by && !bestRow?.registered_by) {
      bestRow = r;
    }
  }

  if (bestTime === 0) {
    return { atText: '—', byText: 'Sem data de lançamento nos registros' };
  }

  const atText = new Date(bestTime).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const bestBy = bestRow?.registered_by;
  let byText = 'Não registrado (lançamentos antigos)';
  if (bestBy) {
    const teacher = teachers.find((x) => x.user_id === bestBy || x.id === bestBy);
    if (teacher) byText = teacher.name;
    else if (opts?.currentUserId && bestBy === opts.currentUserId && opts.currentUserName?.trim()) {
      byText = opts.currentUserName.trim();
    } else {
      byText = `Usuário (${bestBy.slice(0, 8)}…)`;
    }
  }

  return { atText, byText };
}
