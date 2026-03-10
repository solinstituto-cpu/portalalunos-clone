import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getLoginPath } from '../lib/basePath';
import { getCurrentUser } from '../lib/storage';
import { useTheme } from '../contexts/ThemeContext';
import { getRecadosUnreadCount } from '../features/recados/recadosService';
import NotificationBell from '../components/NotificationBell';
import GlobalSearch from '../components/GlobalSearch';
import { searchGlobalTeacher } from '../features/globalSearch/globalSearchService';

const menu = [
  { label: 'INÍCIO', path: '/prof', icon: '🏠' },
  { label: 'AGENDA', path: '/prof/agenda', icon: '📅' },
  { label: 'FREQUÊNCIA', path: '/prof/frequencia', icon: '✅' },
  { label: 'PLANEJAMENTO', path: '/prof/planejamento', icon: '📋' },
  { label: 'NOTAS PRÁTICAS', path: '/prof/notas-praticas', icon: '📝' },
  { label: 'MATERIAIS', path: '/prof/materiais', icon: '📚' },
  { label: 'RECADOS', path: '/prof/recados', icon: '📢' },
  { label: 'MEU PERFIL', path: '/prof/perfil', icon: '👤' },
];

// Verifica se é role de professor (aceita variações)
function isTeacherRole(role: string): boolean {
  return ['professor', 'teacher', 'Teacher'].includes(role);
}

export default function TeacherLayout() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [teacher, setTeacher] = useState<any | null>(null);
  const [recadosCount, setRecadosCount] = useState(0);

  const isDark = theme === 'dark';

  useEffect(() => {
    if (teacher?.id) {
      getRecadosUnreadCount('teacher', teacher.id).then(setRecadosCount).catch(() => {});
    }
  }, [teacher?.id]);

  useEffect(() => {
    const onRead = () => {
      if (teacher?.id) getRecadosUnreadCount('teacher', teacher.id).then(setRecadosCount).catch(() => {});
    };
    window.addEventListener('recados-read', onRead);
    return () => window.removeEventListener('recados-read', onRead);
  }, [teacher?.id]);

  useEffect(() => {
    const currentUser = getCurrentUser();
    
    if (!currentUser || !isTeacherRole(currentUser.role)) {
      navigate('/login');
      return;
    }

    setTeacher({
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      photoUrl: currentUser.photoUrl || null,
    });
  }, [navigate]);

  useEffect(() => {
    const handler = () => {
      const currentUser = getCurrentUser();
      if (currentUser && isTeacherRole(currentUser.role)) {
        setTeacher({
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          photoUrl: currentUser.photoUrl || null,
        });
      }
    };
    window.addEventListener('currentUserUpdated', handler);
    return () => window.removeEventListener('currentUserUpdated', handler);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('role');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    window.location.href = getLoginPath();
  };

  if (!teacher) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gradient-to-br from-slate-900 via-orange-900 to-amber-900' : 'bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50'}`}>
        <div className="text-center">
          <div className={`animate-spin rounded-full h-16 w-16 border-b-2 ${isDark ? 'border-orange-400' : 'border-orange-500'} mx-auto`}></div>
          <p className={`mt-4 ${isDark ? 'text-orange-200' : 'text-gray-600'}`}>Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDark ? 'bg-gradient-to-br from-slate-900 via-orange-900 to-amber-900' : 'bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50'}`}>
      {/* Sidebar */}
      <aside className={`fixed z-40 top-0 left-0 h-full transition-transform duration-200 ease-in-out w-64 ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 flex flex-col ${isDark ? 'bg-white/10 backdrop-blur-xl border-r border-white/10' : 'bg-white border-r border-orange-200 shadow-lg'}`}>
        {/* Logo */}
        <div className={`h-16 flex items-center px-4 border-b ${isDark ? 'border-white/10' : 'border-orange-200'}`}>
          <div className="flex items-center gap-3">
            <NavLink to="/prof/perfil" className="block">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-lg overflow-hidden hover:ring-2 transition-all ${isDark ? 'bg-gradient-to-br from-orange-400 to-amber-500 text-white hover:ring-orange-300' : 'bg-gradient-to-br from-orange-400 to-amber-500 text-white hover:ring-orange-300'}`}>
                {teacher.photoUrl && teacher.photoUrl.trim() ? (
                  <img src={teacher.photoUrl} alt="Foto" className="w-full h-full object-cover" />
                ) : (
                  teacher.name?.charAt(0).toUpperCase() || 'P'
                )}
              </div>
            </NavLink>
            <div>
              <div className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>Portal do Professor</div>
              <div className={`text-xs ${isDark ? 'text-orange-300' : 'text-orange-600'}`}>Instituto Sol</div>
            </div>
          </div>
        </div>

        {/* Info do professor */}
        <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-orange-200 bg-orange-50'}`}>
          <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {teacher.name}
          </div>
          <div className={`text-sm mt-1 ${isDark ? 'text-orange-300' : 'text-orange-600'}`}>
            {teacher.email}
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {menu.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/prof'}
              className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
                isActive 
                  ? isDark ? 'bg-white/20 text-white shadow-lg' : 'bg-gradient-to-r from-orange-100 to-amber-100 text-orange-800 border border-orange-200'
                  : isDark ? 'text-orange-200 hover:bg-white/10 hover:text-white' : 'text-gray-700 hover:bg-orange-50 hover:text-orange-700'
              }`}
              onClick={() => setOpen(false)}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="flex-1">{item.label}</span>
              {item.path === '/prof/recados' && recadosCount > 0 && (
                <span className="min-w-[1.25rem] h-5 px-1.5 flex items-center justify-center rounded-full text-xs font-bold bg-red-500 text-white">
                  {recadosCount > 99 ? '99+' : recadosCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Botão de tema */}
        <div className={`p-3 border-t ${isDark ? 'border-white/10' : 'border-orange-200'}`}>
          <button
            onClick={toggleTheme}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm transition-all ${isDark ? 'text-orange-300 hover:bg-white/10' : 'text-orange-600 hover:bg-orange-100'}`}
          >
            {isDark ? '☀️' : '🌙'}
            <span>{isDark ? 'Tema Claro' : 'Tema Escuro'}</span>
          </button>
        </div>
        
        {/* Botão Sair */}
        <div className={`p-3 border-t ${isDark ? 'border-white/10' : 'border-orange-200'}`}>
          <button 
            onClick={handleLogout}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-xl transition-all ${isDark ? 'text-red-300 hover:bg-red-500/20 hover:text-red-200' : 'text-red-600 hover:bg-red-50 border border-red-200'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sair do Sistema
          </button>
        </div>
      </aside>

      {/* Content: max-h-screen para rolagem ficar dentro do main no mobile */}
      <div className="md:ml-64 min-h-screen max-h-screen flex flex-col">
        <header className={`sticky top-0 z-30 h-16 flex items-center px-6 gap-3 ${isDark ? 'bg-white/5 backdrop-blur-xl border-b border-white/10' : 'bg-white/90 backdrop-blur border-b border-orange-200 shadow-sm'}`}>
          <button 
            className={`md:hidden p-2 rounded-lg border shrink-0 ${isDark ? 'border-white/20 hover:bg-white/10 text-orange-300' : 'border-orange-200 hover:bg-orange-50 text-orange-600'}`}
            onClick={() => setOpen(o => !o)} 
            aria-label="Abrir menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className={`font-semibold truncate shrink-0 ${isDark ? 'text-white' : 'text-orange-800'}`}>
            Área do Professor
          </div>
          <div className="hidden sm:block flex-1 min-w-0 max-w-md mx-2">
            <GlobalSearch onSearch={searchGlobalTeacher} isDark={isDark} placeholder="Buscar materiais, agenda, recados..." />
          </div>
          <NotificationBell
            totalCount={recadosCount}
            items={[{ label: 'Recados não lidos', count: recadosCount, href: '/prof/recados' }]}
            isDark={isDark}
          />
        </header>
        <main className="p-4 md:p-6 pb-24 flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          <Outlet context={{ theme, isDark }} />
        </main>
      </div>

      {/* Overlay para mobile */}
      {open && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}
