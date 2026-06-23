/** Formata data ISO (YYYY-MM-DD) ou timestamp para dd/mm/aaaa (pt-BR). */
export function formatDatePtBr(input: string | null | undefined, fallback = "—"): string {
  const s = String(input ?? "").trim();
  if (!s) return fallback;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, d] = s.slice(0, 10).split("-").map(Number);
    if (y && m && d) {
      return new Date(y, m - 1, d).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    }
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  }
  return s;
}
