/**
 * Regras de acesso às rotas da Gestão Escolar (/gestao/...) por permissão.
 * Admin ignora a checagem fina.
 */
import { currentUserHasPermission } from './storage';
import type { UserPermission } from './storage';
import { toCanonicalUserRole } from './roleNormalization';

export function gestaoAdminBypass(): boolean {
  if (typeof window === 'undefined') return false;
  return toCanonicalUserRole(localStorage.getItem('role') || '') === 'admin';
}

function hasAny(...perms: UserPermission[]): boolean {
  return perms.some((p) => currentUserHasPermission(p));
}

/**
 * @param path ex.: "/gestao/alunos", "/gestao/documentos/config-escola"
 */
export function canAccessGestaoPath(path: string): boolean {
  if (gestaoAdminBypass()) return true;
  const p = (path || '').split('?')[0].replace(/\/$/, '') || '/gestao';

  if (p === '/gestao') return true;

  if (p.startsWith('/gestao/usuarios')) return hasAny('users_manage');

  if (
    p.startsWith('/gestao/alunos') ||
    p.startsWith('/gestao/importar-alunos') ||
    p.startsWith('/gestao/riscos-cancelamento')
  ) {
    return hasAny('students_manage');
  }

  if (p.startsWith('/gestao/indicadores')) return hasAny('reports_view');

  if (p.startsWith('/gestao/cursos') || p.startsWith('/gestao/disciplinas')) {
    return hasAny('courses_manage');
  }

  if (p.startsWith('/gestao/professores')) return hasAny('teachers_manage');

  if (p.startsWith('/gestao/turmas')) return hasAny('students_manage');

  if (p.startsWith('/gestao/salas')) return hasAny('rooms_manage');

  if (p.startsWith('/gestao/agenda') || p.startsWith('/gestao/frequencia')) {
    return hasAny('schedule_manage', 'schedule_view');
  }

  if (p.startsWith('/gestao/planejamento')) return hasAny('courses_manage');

  if (p.startsWith('/gestao/planejamento-financeiro')) return hasAny('financial_manage');

  if (p.startsWith('/gestao/ferias-feriados')) return hasAny('holidays_manage');

  if (p.startsWith('/gestao/materiais') || p.startsWith('/gestao/vitrine-videos')) {
    return hasAny('materials_manage', 'materials_view');
  }

  if (
    p.startsWith('/gestao/provas') ||
    p.startsWith('/gestao/exercicios') ||
    p.startsWith('/gestao/notas-praticas') ||
    p.startsWith('/gestao/notas-gerais')
  ) {
    return hasAny('exams_manage', 'exams_view');
  }

  if (p.startsWith('/gestao/relatorios')) return hasAny('reports_view');

  if (p.startsWith('/gestao/notificadores') || p.startsWith('/gestao/recados')) {
    return hasAny('students_manage');
  }

  if (p.startsWith('/gestao/documentos')) {
    if (
      p.startsWith('/gestao/documentos/config-escola') ||
      p.startsWith('/gestao/documentos/declaracao-matricula-pos')
    ) {
      return hasAny('config_escola');
    }
    return hasAny('students_manage', 'students_view', 'courses_manage', 'courses_view');
  }

  if (p.startsWith('/gestao/ajuda')) return true;

  return true;
}
