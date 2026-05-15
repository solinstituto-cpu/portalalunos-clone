/** Aulas canceladas na agenda: sem lançamento de frequência (UI somente leitura / badge Cancelada). */
export function isLessonCancelled(event: { status?: string | null } | null | undefined): boolean {
  if (!event?.status) return false;
  const s = String(event.status).toLowerCase();
  return s === 'cancelado' || s === 'cancelada' || s === 'cancelled';
}
