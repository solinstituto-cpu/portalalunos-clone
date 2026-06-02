import { useState, useEffect } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { useStudentPreviewStore } from '../stores/studentPreviewStore';
import { useRouteTracker } from '../hooks/useRouteTracker';
import { useTheme } from '../hooks/useTheme';
import StudentPreviewModal from '../components/StudentPreviewModal';
import { getLoginPath } from '../lib/basePath';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import { getCurrentUser, logAccess, currentUserHasPermission } from '../lib/storage';
import { canAccessGestaoPath } from '../lib/gestaoPermissions';
import { toCanonicalUserRole } from '../lib/roleNormalization';
import { ensureAuthToken } from '../lib/authApi';
import { clearSession } from '../lib/authToken';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { getCachedMenuPrimary, hexToRgba, darkenHex } from '../lib/menuColor';

const menu = [
  { label: 'INÍCIO', path: '/gestao', roles: ['admin', 'funcionario', 'coordenador', 'secretaria'] },
  { label: 'ÚLTIMOS ACESSOS', path: '/gestao/ultimos-acessos', roles: ['admin', 'funcionario', 'coordenador', 'secretaria'] },
  { label: 'USUÁRIOS', path: '/gestao/usuarios', roles: ['admin', 'funcionario', 'coordenador', 'secretaria'] },
  { label: 'ALUNOS', path: '/gestao/alunos', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'IMPORTAR ALUNOS', path: '/gestao/importar-alunos', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'RISCOS DE CANCELAMENTO', path: '/gestao/riscos-cancelamento', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'INDICADORES', path: '/gestao/indicadores', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'CURSOS', path: '/gestao/cursos', roles: ['admin', 'coordenador'] },
  { label: 'DISCIPLINAS', path: '/gestao/disciplinas', roles: ['admin', 'coordenador'] },
  { label: 'PROFESSORES', path: '/gestao/professores', roles: ['admin', 'coordenador'] },
  { label: 'TURMAS', path: '/gestao/turmas', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'SALAS', path: '/gestao/salas', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'AGENDA', path: '/gestao/agenda', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'FREQUÊNCIA', path: '/gestao/frequencia', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'PLANEJAMENTO', path: '/gestao/planejamento', roles: ['admin', 'coordenador'] },
  { label: '💰 FINANCEIRO ALUNOS', path: '/financeiro', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: '💰 PLANEJAMENTO FINANCEIRO', path: '/gestao/planejamento-financeiro', roles: ['admin', 'coordenador'] },
  { label: 'FÉRIAS E FERIADOS', path: '/gestao/ferias-feriados', roles: ['admin', 'coordenador'] },
  { label: 'MATERIAIS', path: '/gestao/materiais', roles: ['admin', 'coordenador'] },
  { label: 'PROVAS', path: '/gestao/provas', roles: ['admin', 'coordenador'] },
  { label: 'EXERCÍCIOS', path: '/gestao/exercicios', roles: ['admin', 'coordenador'] },
  { label: 'VITRINE DE VÍDEOS', path: '/gestao/vitrine-videos', roles: ['admin', 'coordenador'] },
  { label: 'NOTAS PRÁTICAS', path: '/gestao/notas-praticas', roles: ['admin', 'coordenador'] },
  { label: 'NOTAS GERAIS', path: '/gestao/notas-gerais', roles: ['admin', 'coordenador'] },
  { label: 'RELATÓRIOS', path: '/gestao/relatorios', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'NOTIFICADORES', path: '/gestao/notificadores', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: 'RECADOS', path: '/gestao/recados', roles: ['admin', 'funcionario', 'coordenador'] },
  { label: '📄 DOCUMENTOS', path: '/gestao/documentos', roles: ['admin', 'funcionario', 'coordenador', 'secretaria'] },
  { label: '⚙️ CONFIGURAÇÕES', path: '/gestao/documentos/config-escola', roles: ['admin'] },
  { label: '📚 AJUDA', path: '/gestao/ajuda', roles: ['admin', 'funcionario', 'coordenador'] },
];

// Nome do recurso para log de acesso (subrotas usam o segmento principal)
const PATH_TO_RESOURCE: Record<string, string> = {
  '/gestao': 'Dashboard Principal',
  '/gestao/ultimos-acessos': 'Últimos Acessos',
  '/gestao/usuarios': 'Usuários',
  '/gestao/alunos': 'Alunos',
  '/gestao/importar-alunos': 'Importar Alunos',
  '/gestao/riscos-cancelamento': 'Riscos de Cancelamento',
  '/gestao/indicadores': 'Indicadores',
  '/gestao/cursos': 'Cursos',
  '/gestao/disciplinas': 'Disciplinas',
  '/gestao/professores': 'Professores',
  '/gestao/turmas': 'Turmas',
  '/gestao/salas': 'Salas',
  '/gestao/agenda': 'Agenda',
  '/gestao/frequencia': 'Frequência',
  '/gestao/planejamento': 'Planejamento',
  '/gestao/planejamento-financeiro': 'Planejamento Financeiro',
  '/gestao/ferias-feriados': 'Férias e Feriados',
  '/gestao/materiais': 'Materiais',
  '/gestao/provas': 'Provas',
  '/gestao/exercicios': 'Exercícios',
  '/gestao/vitrine-videos': 'Vitrine de Vídeos',
  '/gestao/notas-praticas': 'Notas Práticas',
  '/gestao/notas-gerais': 'Notas Gerais',
  '/gestao/relatorios': 'Relatórios',
  '/gestao/notificadores': 'Notificadores',
  '/gestao/recados': 'Recados',
  '/gestao/documentos': 'Documentos',
  '/gestao/documentos/config-escola': 'Configurações',
  '/gestao/ajuda': 'Ajuda',
};

function normalizeGestaoPathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.replace(/\/+$/, '');
  return pathname;
}

function getResourceNameForPath(pathname: string): string | null {
  if (!pathname.startsWith('/gestao')) return null;
  const p = normalizeGestaoPathname(pathname);
  // Match exato
  if (PATH_TO_RESOURCE[p]) return PATH_TO_RESOURCE[p];
  // Subrotas: ex. /gestao/planejamento/abc -> Planejamento
  const base = p.split('/').slice(0, 3).join('/');
  return PATH_TO_RESOURCE[base] ?? null;
}

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

export default function StaffLayout() {
  const [open, setOpen] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [menuPrimaryColor, setMenuPrimaryColor] = useState<string | null>(getCachedMenuPrimary());
  const [, setCurrentUserRefresh] = useState(0);
  const { isActive: isPreviewMode, exitStudentMode } = useStudentPreviewStore();
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    getSchoolSettings().then((s) => {
      const hex = s?.login_primary_color?.trim();
      if (hex && HEX_COLOR.test(hex)) {
        localStorage.setItem('school_login_primary_color', hex);
        setMenuPrimaryColor(hex);
      }
    }).catch(() => {});
  }, []);

  /** Renova JWT expirado ao abrir a gestão (e-mail de matrícula, financeiro, etc.). */
  useEffect(() => {
    ensureAuthToken().catch(() => {});
  }, []);

  // Definir variáveis CSS para botões e acentos (usado por AccentButton, PrimaryButton, etc.)
  useEffect(() => {
    const c = menuPrimaryColor ?? '#ea580c';
    document.documentElement.style.setProperty('--menu-primary', c);
    document.documentElement.style.setProperty('--menu-primary-light', hexToRgba(c, 0.15));
    document.documentElement.style.setProperty('--menu-primary-light-hover', hexToRgba(c, 0.25));
    document.documentElement.style.setProperty('--menu-primary-hover', darkenHex(c, 0.1));
  }, [menuPrimaryColor]);

  // Atualizar sidebar quando o usuário atual for atualizado (ex.: foto removida em Usuários)
  useEffect(() => {
    const handler = () => setCurrentUserRefresh((n) => n + 1);
    window.addEventListener('currentUserUpdated', handler);
    return () => window.removeEventListener('currentUserUpdated', handler);
  }, []);

  // Rastrear mudanças de rota para salvar a última rota não-preview
  useRouteTracker();

  // Registrar acesso ao mudar de página no menu da gestão (para Últimos Acessos)
  useEffect(() => {
    const resource = getResourceNameForPath(location.pathname);
    if (!resource) return;
    const user = getCurrentUser();
    const userId = user?.id ?? 'admin';
    const userName = user?.name ?? 'Administrador';
    const userRole = user?.role ?? 'admin';
    logAccess(userId, userName, userRole, 'Visualização', resource);
  }, [location.pathname]);

  // Obter papel do usuário atual
  const currentRole = toCanonicalUserRole(
    localStorage.getItem('userRole') || localStorage.getItem('role') || 'funcionario'
  );
  
  // Filtrar menu: papel + permissões (centralizado em canAccessGestaoPath para /gestao/*)
  const availableMenuItems = menu.filter(item => {
    if (!item.roles.includes(currentRole)) return false;
    if (item.path === '/financeiro') {
      return currentRole === 'admin' || currentRole === 'secretaria' || currentUserHasPermission('financial_manage');
    }
    if (item.path.startsWith('/gestao')) return canAccessGestaoPath(item.path);
    return true;
  });

  // Verificar se pode visualizar como aluno
  const canPreviewAsStudent = currentUserHasPermission('student_preview');

  const currentUser = getCurrentUser();
  const roleLabels: Record<string, string> = {
    admin: 'Administrador',
    secretaria: 'Secretária',
    professor: 'Professor',
    aluno: 'Aluno',
    coordenador: 'Coordenador',
    funcionario: 'Funcionário',
  };
  const userRoleLabel = currentUser?.role ? (roleLabels[currentUser.role] || currentUser.role) : '—';
  const userPhoto = (currentUser as { photoUrl?: string; photo_url?: string })?.photoUrl ?? (currentUser as { photo_url?: string })?.photo_url;
  const showUserPhoto = userPhoto && String(userPhoto).trim();

  return (
    <div className={`w-full h-full min-h-screen flex transition-colors duration-300 ${isDark ? 'dark bg-gray-900' : 'bg-gradient-to-br from-orange-50 to-amber-50'}`}>
      {/* Sidebar */}
      <aside
        className={`fixed z-40 top-0 left-0 h-full shadow-lg transition-transform duration-200 ease-in-out w-64 ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 flex flex-col ${isDark ? 'bg-gray-800 border-r border-gray-700' : 'bg-white'}`}
        style={!isDark && menuPrimaryColor ? { borderColor: hexToRgba(menuPrimaryColor, 0.3) } : undefined}
      >
        <div
          className="shrink-0 border-b border-white/20 p-3"
          style={menuPrimaryColor ? { backgroundColor: menuPrimaryColor } : { background: 'linear-gradient(to right, #f97316, #f59e0b)' }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-white/20 flex-shrink-0 overflow-hidden flex items-center justify-center text-white font-bold text-sm">
              {showUserPhoto ? (
                <img src={userPhoto} alt="" className="w-full h-full object-cover" />
              ) : (
                (currentUser?.name ?? '?').charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-white font-semibold text-sm truncate">{currentUser?.name ?? 'Usuário'}</div>
              <div className="text-orange-100 text-xs truncate">{userRoleLabel}</div>
            </div>
          </div>
          <Link
            to="/dashboard"
            className="flex items-center justify-center gap-2 w-full py-2 rounded-lg bg-white/20 hover:bg-white/30 text-white text-sm font-medium transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Voltar ao menu
          </Link>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          <nav className="space-y-1">
            {availableMenuItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/gestao' || item.path === '/gestao/documentos'}
                className={({ isActive }) => `block px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${isActive 
                  ? (isDark ? 'bg-gray-700 border border-gray-600' : 'border')
                  : (isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-50')}`}
                style={({ isActive }) => (isActive && menuPrimaryColor
                  ? (isDark ? { color: hexToRgba(menuPrimaryColor, 0.9) } : { backgroundColor: hexToRgba(menuPrimaryColor, 0.15), color: menuPrimaryColor, borderColor: hexToRgba(menuPrimaryColor, 0.4) })
                  : undefined)}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-orange-200 my-2" />
          {canPreviewAsStudent && (
            isPreviewMode ? (
              <button
                onClick={() => {
                  exitStudentMode();
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${isDark ? 'text-red-400 hover:bg-gray-700 border border-gray-600 hover:border-gray-500' : 'text-red-600 hover:bg-red-50 hover:text-red-700 border border-red-200 hover:border-red-300'}`}
              >
                🚪 Sair do Modo Aluno
              </button>
            ) : (
              <button
                onClick={() => {
                  setShowPreviewModal(true);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${isDark ? 'text-blue-300 hover:bg-gray-700 border border-gray-600 hover:border-gray-500' : 'text-blue-600 hover:bg-blue-50 hover:text-blue-700 border border-blue-200 hover:border-blue-300'}`}
              >
                👁️ Visualizar como Aluno
              </button>
            )
          )}
        </div>
        <div
          className={`shrink-0 p-3 border-t ${isDark ? 'border-gray-700 bg-gray-800' : 'bg-white'}`}
          style={!isDark && menuPrimaryColor ? { borderColor: hexToRgba(menuPrimaryColor, 0.3) } : undefined}
        >
          <button
            onClick={() => {
              clearSession();
              window.location.href = getLoginPath();
            }}
            className={`w-full px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${isDark ? 'text-red-400 hover:bg-gray-700 border border-gray-600' : 'text-red-600 hover:bg-red-50 hover:text-red-700 border border-red-200 hover:border-red-300'}`}
          >
            🚪 Sair
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 min-h-screen md:ml-64 w-full min-w-0 flex flex-col">
        <header
          className={`sticky top-0 z-30 h-16 shrink-0 backdrop-blur flex items-center px-4 gap-2 shadow-sm border-b min-w-0 ${isDark ? 'bg-gray-800/90 border-gray-700' : 'bg-white/90'}`}
          style={!isDark && menuPrimaryColor ? { borderColor: hexToRgba(menuPrimaryColor, 0.3) } : undefined}
        >
          <button
            className={`md:hidden p-2 rounded-lg border ${isDark ? 'border-gray-600 hover:bg-gray-700' : ''}`}
            style={menuPrimaryColor ? (isDark ? { color: menuPrimaryColor } : { borderColor: hexToRgba(menuPrimaryColor, 0.4), color: menuPrimaryColor }) : undefined}
            onClick={() => setOpen(o => !o)}
            aria-label="Abrir menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="font-bold min-w-0 truncate" style={menuPrimaryColor ? { color: menuPrimaryColor } : undefined}>Painel de Gestão</div>
          <div className="flex-1 min-w-0" />
          <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg border transition-colors shrink-0 ${isDark ? 'border-gray-600 hover:bg-gray-700 text-yellow-400' : ''}`}
            style={!isDark && menuPrimaryColor ? { borderColor: hexToRgba(menuPrimaryColor, 0.3) } : undefined}
            title={isDark ? 'Modo claro' : 'Modo escuro'}
          >
            {isDark ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
          </button>
        </header>
        <main className={`p-4 md:p-6 flex-1 min-h-0 min-w-0 overflow-auto ${isDark ? 'text-gray-100' : ''}`}>
          <Outlet />
        </main>
      </div>

      {/* Modal de Visualização como Aluno */}
      <StudentPreviewModal 
        isOpen={showPreviewModal} 
        onClose={() => setShowPreviewModal(false)} 
      />
    </div>
  );
}
