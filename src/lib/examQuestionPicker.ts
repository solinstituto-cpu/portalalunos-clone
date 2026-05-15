/**
 * Sorteia questões da prova por aluno: conjunto estável e distinto entre alunos
 * (seed = prova + aluno + índice da tentativa).
 */

export type ExamQuestionPickable = { id: string };

function hashStringToUint32(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** PRNG determinístico a partir de uma semente 32-bit. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Escolhe `count` questões distintas do pool, ordem e composição únicas por `seed`.
 * Pool é ordenado por `id` antes do sorteio para reprodutibilidade.
 */
export function pickExamQuestionsForStudent<T extends ExamQuestionPickable>(
  pool: T[],
  count: number,
  seed: string
): T[] {
  if (!pool.length) return [];
  const n = Math.min(Math.max(1, count), pool.length);
  const sorted = [...pool].sort((a, b) => a.id.localeCompare(b.id));
  const rng = mulberry32(hashStringToUint32(seed));
  const idx = sorted.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = idx[i]!;
    idx[i] = idx[j]!;
    idx[j] = t;
  }
  return idx.slice(0, n).map((i) => sorted[i]!);
}
