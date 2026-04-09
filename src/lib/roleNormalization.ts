/**
 * Normalização única de perfil (role) para rotas, menus e permissões.
 * Evita falhas quando o banco grava "Funcionário", "secretária", "Teacher", etc.
 */

const KNOWN_ROLES = ['admin', 'funcionario', 'coordenador', 'secretaria', 'professor', 'aluno'] as const;
export type CanonicalUserRole = (typeof KNOWN_ROLES)[number];

export function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Slug canônico em minúsculas e sem acento (pode ser desconhecido). */
export function normalizeAppRole(raw: string | null | undefined): string {
  if (raw == null || typeof raw !== 'string') return '';
  const r = stripDiacritics(raw.trim().toLowerCase());
  if (!r) return '';
  if (['student', 'aluno'].includes(r)) return 'aluno';
  if (['teacher', 'professor', 'docente'].includes(r)) return 'professor';
  if (['admin', 'administrator', 'administrador', 'root'].includes(r)) return 'admin';
  if (['employee', 'funcionario', 'staff'].includes(r)) return 'funcionario';
  if (['coordinator', 'coordenador'].includes(r)) return 'coordenador';
  if (['secretary', 'secretaria'].includes(r)) return 'secretaria';
  return r;
}

/** Perfil válido para permissões padrão; desconhecido vira funcionário (acesso mínimo de staff). */
export function toCanonicalUserRole(raw: string | null | undefined): CanonicalUserRole {
  const c = normalizeAppRole(raw);
  return (KNOWN_ROLES as readonly string[]).includes(c) ? (c as CanonicalUserRole) : 'funcionario';
}
