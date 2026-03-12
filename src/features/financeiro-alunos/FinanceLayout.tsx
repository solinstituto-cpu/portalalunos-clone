/**
 * Layout do Portal Pagamentos (módulo financeiro).
 * Estilo parecido com a Gestão Escolar: sidebar + área de conteúdo.
 * Acessado via Dashboard → Portal Pagamentos.
 */
import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { getLoginPath } from '../../lib/basePath';
import { getCurrentUser } from '../../lib/storage';

const menu = [
  { label: 'INÍCIO', path: '/financeiro' },
  { label: '💰 FINANCEIRO ALUNOS', path: '/financeiro/alunos' },
  { label: 'PIX · COBRANÇAS', path: '/financeiro/pix' },
  { label: 'BOLETOS', path: '/financeiro/boletos' },
];

export default function FinanceLayout() {
  const [open, setOpen] = useState(false);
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
    <div className="w-full h-full min-h-screen flex bg-gradient-to-br from-green-50 via-white to-blue-50">
      {/* Sidebar - tema verde/azul (Portal Pagamentos) */}
      <aside
        className={`fixed z-40 top-0 left-0 h-full bg-white border-r border-green-200 shadow-lg transition-transform duration-200 ease-in-out w-64 ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 flex flex-col`}
      >
        <div className="shrink-0 border-b border-white/20 p-3 bg-gradient-to-br from-green-600 to-blue-600">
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
              <div className="text-green-100 text-xs truncate">{userRoleLabel}</div>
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
            {menu.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/financeiro'}
                className={({ isActive }) =>
                  `block px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-green-100 to-blue-100 text-green-800 border border-green-200'
                      : 'text-gray-700 hover:bg-green-50 hover:text-green-700'
                  }`
                }
                onClick={() => setOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="shrink-0 p-3 border-t border-green-200 bg-white">
          <button
            onClick={() => {
              localStorage.removeItem('role');
              localStorage.removeItem('currentUser');
              localStorage.removeItem('userId');
              window.location.href = getLoginPath();
            }}
            className="w-full px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 text-red-600 hover:bg-red-50 hover:text-red-700 border border-red-200 hover:border-red-300"
          >
            🚪 Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="flex-1 min-h-screen md:ml-64 w-full flex flex-col">
        <header className="sticky top-0 z-30 h-16 shrink-0 bg-white/90 backdrop-blur border-b border-green-200 flex items-center px-4 gap-2 shadow-sm">
          <button
            className="md:hidden p-2 rounded-lg border border-green-200 hover:bg-green-50 text-green-600"
            onClick={() => setOpen((o) => !o)}
            aria-label="Abrir menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
            Portal Pagamentos
          </div>
        </header>
        <main className="p-4 md:p-6 flex-1 min-h-0 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
