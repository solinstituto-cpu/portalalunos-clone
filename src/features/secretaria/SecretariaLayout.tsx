import { Outlet, Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useStudentPreviewStore } from '../../stores/studentPreviewStore';
import { useTheme } from '../../contexts/ThemeContext';
import { useMenuPrimaryColor } from '../../hooks/useMenuPrimaryColor';
import { getCurrentUser } from '../../lib/storage';
import { hexToRgba } from '../../lib/menuColor';

export default function SecretariaLayout() {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [, setRefresh] = useState(0);
  const { isActive: isPreviewActive } = useStudentPreviewStore();
  const { theme, toggleTheme } = useTheme();
  const menuColor = useMenuPrimaryColor();
  const isDark = theme === 'dark';

  useEffect(() => {
    const handler = () => setRefresh((n) => n + 1);
    window.addEventListener('currentUserUpdated', handler);
    return () => window.removeEventListener('currentUserUpdated', handler);
  }, []);

  const menuItems = [
    { path: '/secretaria', label: 'Dashboard', icon: '📊' },
    { path: '/secretaria/caixa', label: 'Caixa', icon: '💰' },
    { path: '/secretaria/caixa-cofre', label: 'Caixa Cofre', icon: '🏦' },
    { path: '/secretaria/movimentacoes-fechamentos', label: 'Mov. e Fechamentos', icon: '📋' },
    { path: '/secretaria/vendas', label: 'Vendas Produtos', icon: '🛒' },
    { path: '/secretaria/estoque', label: 'Estoque', icon: '📦' },
    { path: '/secretaria/consultas', label: 'Consultas', icon: '📅' },
    { path: '/secretaria/pacientes', label: 'Pacientes', icon: '👥' },
    { path: '/secretaria/profissionais', label: 'Profissionais', icon: '👩‍⚕️' },
    { path: '/secretaria/configuracoes', label: 'Configurações', icon: '⚙️' },
  ];

  const isActive = (path: string) => {
    if (path === '/secretaria') {
      return location.pathname === '/secretaria';
    }
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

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
    <div className={`min-h-screen overflow-y-auto ${isPreviewActive ? 'pt-16' : ''} ${isDark ? 'bg-gray-900' : 'bg-gray-100'}`}>
      {/* Navigation */}
      <nav className={`sticky z-40 border-b ${isPreviewActive ? 'top-16' : 'top-0'} ${isDark ? 'bg-gray-800 border-gray-700 shadow-sm' : 'bg-white shadow-sm border-gray-200'}`}>
        <div className="w-full px-2 sm:px-3 lg:px-4 min-w-0">
          <div className="flex items-center flex-nowrap h-16 gap-2 sm:gap-3 min-h-0">
            {/* Usuário logado + botão Voltar — sempre à esquerda, não quebra */}
            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 min-w-0">
              <div className="hidden sm:flex items-center gap-2 min-w-0 max-w-[140px] lg:max-w-[180px]">
                <div
                  className="w-9 h-9 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center text-sm font-bold"
                  style={{ backgroundColor: isDark ? hexToRgba(menuColor, 0.3) : hexToRgba(menuColor, 0.2), color: menuColor }}
                >
                  {showUserPhoto ? (
                    <img src={userPhoto} alt="" className="w-full h-full object-cover" />
                  ) : (
                    (currentUser?.name ?? '?').charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 overflow-hidden">
                  <div className={`text-sm font-semibold truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>{currentUser?.name ?? 'Usuário'}</div>
                  <div className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{userRoleLabel}</div>
                </div>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0 border"
                style={{
                  backgroundColor: isDark ? hexToRgba(menuColor, 0.2) : hexToRgba(menuColor, 0.15),
                  color: menuColor,
                  borderColor: isDark ? hexToRgba(menuColor, 0.4) : hexToRgba(menuColor, 0.4),
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span className="hidden min-[400px]:inline">Voltar ao menu</span>
                <span className="min-[400px]:hidden">Voltar</span>
              </Link>
            </div>
            
            {/* Navigation menu — scroll horizontal em telas médias para não quebrar linha */}
            <div className="hidden md:flex flex-1 min-w-0 overflow-x-auto overflow-y-hidden mx-1 lg:mx-2">
              <div className="flex flex-nowrap space-x-1 lg:space-x-2 xl:space-x-3 h-16 items-center py-1">
                {menuItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`inline-flex items-center justify-center px-2 lg:px-3 xl:px-4 h-full border-b-2 text-xs lg:text-sm xl:text-base font-medium transition-colors duration-200 whitespace-nowrap flex-shrink-0 ${
                      isActive(item.path)
                        ? ''
                        : isDark ? 'border-transparent text-gray-300 hover:text-white hover:bg-gray-700' : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                    style={isActive(item.path) ? {
                      borderColor: menuColor,
                      backgroundColor: isDark ? hexToRgba(menuColor, 0.2) : hexToRgba(menuColor, 0.15),
                      color: isDark ? '#fff' : menuColor,
                    } : undefined}
                  >
                    <span className="mr-1 lg:mr-2 text-sm lg:text-base">{item.icon}</span>
                    <span className="hidden lg:inline">{item.label}</span>
                    <span className="lg:hidden text-xs">{item.label.split(' ')[0]}</span>
                  </Link>
                ))}
              </div>
            </div>
            
            {/* Tema e menu mobile — sempre à direita */}
            <div className="flex items-center flex-shrink-0 gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${isDark ? 'hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}
                style={isDark ? { color: hexToRgba(menuColor, 0.9) } : undefined}
                title={isDark ? 'Tema escuro' : 'Tema claro'}
              >
                {isDark ? '☀️ Claro' : '🌙 Escuro'}
              </button>
              {/* Mobile menu button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-orange-500"
                aria-expanded="false"
              >
                <span className="sr-only">Abrir menu principal</span>
                {!isMobileMenuOpen ? (
                  <svg className="block h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                ) : (
                  <svg className="block h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <div className={`md:hidden ${isMobileMenuOpen ? 'block' : 'hidden'} border-t ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className={`px-2 pt-2 pb-3 space-y-1 border-t ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                  isActive(item.path) ? '' : isDark ? 'text-gray-300 hover:bg-gray-700 hover:text-white' : 'text-gray-600 hover:text-gray-900 hover:bg-white'
                }`}
                style={isActive(item.path) ? {
                  backgroundColor: isDark ? hexToRgba(menuColor, 0.2) : hexToRgba(menuColor, 0.15),
                  color: menuColor,
                } : undefined}
              >
                <span className="mr-3 text-base">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Main content - fundo por tema; conteúdo (Outlet) não é reescrito */}
      <main className={`flex-1 w-full py-4 sm:py-6 px-2 sm:px-3 lg:px-4 overflow-y-auto ${isDark ? 'bg-gray-900' : ''}`}>
        <div className="h-full w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
