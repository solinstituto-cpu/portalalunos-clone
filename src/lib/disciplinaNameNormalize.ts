/** Chave estável para comparar nomes de disciplina (acentos, caixa, espaços). */
export function normalizeDisciplinaNameKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ');
}
