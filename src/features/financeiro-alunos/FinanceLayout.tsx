/**
 * Layout do Portal Pagamentos (módulo financeiro).
 * Estilo parecido com a Gestão Escolar: sidebar + área de conteúdo.
 * Cor do menu vem de Configurações da Escola (login_primary_color).
 */
import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { getLoginPath } from '../../lib/basePath';
import { getCurrentUser } from '../../lib/storage';
import { clearSession } from '../../lib/authToken';
import { useTheme } from '../../hooks/useTheme';
import { useMenuPrimaryColor } from '../../hooks/useMenuPrimaryColor';
import { hexToRgba } from '../../lib/menuColor';

const menu = [
  { label: 'DASHBOARD', path: '/financeiro' },
  { label: '💰 FINANCEIRO ALUNOS', path: '/financeiro/alunos' },
  { label: 'PIX · COBRANÇAS', path: '/financeiro/pix' },
  { label: 'BOLETOS', path: '/financeiro/boletos' },
  { label: '📊 INADIMPLÊNCIA', path: '/financeiro/inadimplencia' },
  { label: '📈 RECEBIMENTOS', path: '/financeiro/recebimentos' },
  { label: '🤝 NEGOCIAÇÕES', path: '/financeiro/negociacoes' },
  { label: '📋 HISTÓRICO', path: '/financeiro/historico' },
  { label: '📅 PREVISÃO RECEITA', path: '/financeiro/previsao' },
  { label: '💵 FLUXO DE CAIXA', path: '/financeiro/fluxo-caixa' },
  { label: '📄 NOTA FISCAL', path: '/financeiro/nota-fiscal' },
  { label: '📤📥 REMESSA / RETORNO', path: '/financeiro/remessa-retorno' },
];

export default function FinanceLayout() {
  const [open, setOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const menuColor = useMenuPrimaryColor();
  const currentUser = getCurrentUser();
  const roleLabels: Record<string, string> = {
    admin: 'Administrador',
    secretaria: 'Secretária',
    coordenador: 'Coordenador',
    funcionario: 'Funcionário',
  };
  const userRoleLabel = currentUser?.role ? (roleLabels[currentUser.role] || currentUser.role) : '—';
  const userPhoto = (currentUser as { photoUrl?: string; photo_url?: string })?.photoUrl ?? (currentUser as { photo_url?: string })?.photo_url;
  const showUserPhoto = userPhoto && String(userPhoto).trim();

  return (
    <div className={`w-full h-full min-h-screen flex transition-colors duration-300 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Sidebar */}
      <aside
        className={`fixed z-40 top-0 left-0 h-full border-r shadow-lg transition-all duration-200 ease-in-out w-64 ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 flex flex-col ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white'
        }`}
        style={!isDark ? { borderColor: hexToRgba(menuColor, 0.3) } : undefined}
      >
        <div className="shrink-0 border-b border-white/20 p-3" style={{ backgroundColor: menuColor }}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-white/20 flex-shrink-0 overflow-hidden flex items-center justify-center text-white font-bold text-sm">
              {showUserPhoto ? (
                <img src={userPhoto} alt="" className="w-full h-full object-cover" />
              ) : (
                (currentUser?.name ?? '?').charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className={`font-semibold text-sm truncate ${isDark ? 'text-gray-100' : 'text-white'}`}>{currentUser?.name ?? 'Usuário'}</div>
              <div className="text-xs truncate text-white/80">{userRoleLabel}</div>
            </div>
          </div>
          <Link
            to="/dashboard"
            className="flex items-center justify-center gap-2 w-full py-2 rounded-lg text-sm font-medium transition-colors text-white"
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Voltar ao menu
          </Link>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          <nav className="space-y-1">
            {menu.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/financeiro'}
                className={({ isActive }) =>
                  `block px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${
                    isActive
                      ? isDark
                        ? 'bg-gray-700 border border-gray-600'
                        : 'border'
                      : isDark
                        ? 'text-gray-300 hover:bg-gray-700 hover:text-gray-100'
                        : 'text-gray-700 hover:bg-gray-50'
                  }`
                }
                style={({ isActive }) => (isActive && !isDark ? {
                  backgroundColor: hexToRgba(menuColor, 0.15),
                  color: menuColor,
                  borderColor: hexToRgba(menuColor, 0.4),
                } : isActive && isDark ? { color: hexToRgba(menuColor, 0.9) } : undefined)}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className={`shrink-0 p-3 border-t ${isDark ? 'border-gray-700 bg-gray-800' : 'bg-white'}`} style={!isDark ? { borderColor: hexToRgba(menuColor, 0.2) } : undefined}>
          <button
            onClick={() => {
              clearSession();
              window.location.href = getLoginPath();
            }}
            className={`w-full px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 border ${
              isDark ? 'text-red-400 hover:bg-gray-700 border-gray-600' : 'text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200 hover:border-red-300'
            }`}
          >
            🚪 Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="flex-1 min-h-screen md:ml-64 w-full flex flex-col">
        <header className={`sticky top-0 z-30 h-16 shrink-0 backdrop-blur border-b flex items-center px-4 gap-2 shadow-sm ${
          isDark ? 'bg-gray-800/90 border-gray-700' : 'bg-white/90'
        }`}
          style={!isDark ? { borderColor: hexToRgba(menuColor, 0.2) } : undefined}
        >
          <button
            className={`md:hidden p-2 rounded-lg border ${isDark ? 'border-gray-600 hover:bg-gray-700' : ''}`}
            style={!isDark ? { borderColor: hexToRgba(menuColor, 0.3), color: menuColor } : { color: menuColor }}
            onClick={() => setOpen((o) => !o)}
            aria-label="Abrir menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="font-bold" style={{ color: menuColor }}>
            Portal Pagamentos
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className={`ml-auto p-2 rounded-lg border transition-colors ${isDark ? 'border-gray-600 hover:bg-gray-700 text-yellow-400' : ''}`}
            style={!isDark ? { borderColor: hexToRgba(menuColor, 0.3) } : undefined}
            title={isDark ? 'Modo claro' : 'Modo escuro'}
          >
            {isDark ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
          </button>
        </header>
        <main className={`p-4 md:p-6 flex-1 min-h-0 overflow-y-auto ${isDark ? 'bg-gray-900' : ''}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
