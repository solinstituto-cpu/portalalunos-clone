/** Normaliza lista de disciplinas para comparação estável. */
export function normalizeDisciplinaIds(ids: string[] | null | undefined): string[] {
  return [...new Set((ids || []).map((id) => String(id).trim()).filter(Boolean))].sort();
}

export function disciplinaIdsMatch(
  a: string[] | null | undefined,
  b: string[] | null | undefined
): boolean {
  const na = normalizeDisciplinaIds(a);
  const nb = normalizeDisciplinaIds(b);
  if (na.length !== nb.length) return false;
  return na.every((id, i) => id === nb[i]);
}

/** Lista vazia = matrícula completa (todas as disciplinas) — conflita com qualquer outra na mesma turma. */
export function disciplinaIdsOverlap(
  a: string[] | null | undefined,
  b: string[] | null | undefined
): boolean {
  const na = normalizeDisciplinaIds(a);
  const nb = normalizeDisciplinaIds(b);
  if (na.length === 0 || nb.length === 0) return true;
  const sb = new Set(nb);
  return na.some((id) => sb.has(id));
}

export function enrollmentDisciplinaConflictMessage(): string {
  return 'Já existe matrícula nesta turma com a mesma disciplina (ou matrícula completa). Escolha disciplinas diferentes ou edite a matrícula existente.';
}
