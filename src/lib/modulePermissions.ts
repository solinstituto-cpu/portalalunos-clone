/**
 * Controle granular de acesso aos módulos staff por usuário.
 *
 * Módulos:
 *   - 'gestao'      → /gestao
 *   - 'financeiro'  → /financeiro
 *   - 'secretaria'  → /secretaria
 *
 * Semântica do campo users.modules_access (whitelist):
 *   - undefined / null  → comportamento padrão por role (não restringe).
 *   - []                → bloqueia todos os módulos staff.
 *   - ['gestao']        → libera somente Gestão.
 *
 * Admin SEMPRE tem acesso (bypass).
 * Aluno e Professor não são staff e passam livremente por `currentUserCanAccessModule`
 * (eles têm guards próprios, como `StudentPortalRoute`).
 */
import { toCanonicalUserRole } from './roleNormalization';

export type ModuleKey = 'gestao' | 'financeiro' | 'secretaria';

export const ALL_MODULES: { key: ModuleKey; label: string; description: string }[] = [
  { key: 'gestao', label: 'Gestão Escolar', description: 'Cursos, turmas, alunos, agenda, configurações' },
  { key: 'financeiro', label: 'Portal Pagamentos', description: 'Parcelas, cobranças, recebimentos' },
  { key: 'secretaria', label: 'Secretaria', description: 'Atendimentos, produtos' },
];

const STAFF_ROLES = new Set(['admin', 'funcionario', 'coordenador', 'secretaria']);

/** Defaults por role quando users.modules_access é NULL. */
export function getDefaultModulesByRole(role: string | null | undefined): ModuleKey[] {
  const r = toCanonicalUserRole(role || '');
  switch (r) {
    case 'admin':
      return ['gestao', 'financeiro', 'secretaria'];
    case 'coordenador':
    case 'funcionario':
      return ['gestao', 'financeiro'];
    case 'secretaria':
      return ['gestao', 'financeiro', 'secretaria'];
    default:
      return [];
  }
}

function isValidModuleKey(v: unknown): v is ModuleKey {
  return v === 'gestao' || v === 'financeiro' || v === 'secretaria';
}

/** Normaliza o array salvo (filtra valores inválidos). */
export function normalizeModulesAccess(value: unknown): ModuleKey[] | null {
  if (value == null) return null;
  if (!Array.isArray(value)) return null;
  return value.filter(isValidModuleKey);
}

/** Lê o campo modules_access do usuário atual (do localStorage). */
function readCurrentUserModulesAccess(): {
  role: string;
  modulesAccess: ModuleKey[] | null;
} {
  try {
    const raw = JSON.parse(localStorage.getItem('currentUser') || '{}') as {
      role?: string;
      modules_access?: unknown;
      modulesAccess?: unknown;
    };
    const role = String(raw.role || '');
    const fromCamel = normalizeModulesAccess(raw.modulesAccess);
    const fromSnake = normalizeModulesAccess(raw.modules_access);
    return { role, modulesAccess: fromCamel ?? fromSnake };
  } catch {
    return { role: '', modulesAccess: null };
  }
}

/**
 * Verifica se o usuário atual pode acessar o módulo.
 * - Admin sempre passa.
 * - Aluno/Professor passam por padrão (eles têm wrappers internos próprios).
 * - Staff (funcionario/coordenador/secretaria) precisa do módulo na whitelist (modules_access).
 *   Se modules_access for null, usa o default do role.
 */
export function currentUserCanAccessModule(moduleKey: ModuleKey): boolean {
  const { role, modulesAccess } = readCurrentUserModulesAccess();
  const canonical = toCanonicalUserRole(role);
  if (canonical === 'admin') return true;
  // Aluno/professor não são restringidos por modules_access — outros guards (StudentPortalRoute, etc.) cuidam disso.
  if (!STAFF_ROLES.has(canonical)) return true;
  const list = modulesAccess ?? getDefaultModulesByRole(role);
  return list.includes(moduleKey);
}

/** Lista os módulos acessíveis pelo usuário atual (apenas para staff/admin; alunos/professores → []). */
export function currentUserAccessibleModules(): ModuleKey[] {
  const { role, modulesAccess } = readCurrentUserModulesAccess();
  const canonical = toCanonicalUserRole(role);
  if (canonical === 'admin') return ['gestao', 'financeiro', 'secretaria'];
  if (!STAFF_ROLES.has(canonical)) return [];
  return modulesAccess ?? getDefaultModulesByRole(role);
}
