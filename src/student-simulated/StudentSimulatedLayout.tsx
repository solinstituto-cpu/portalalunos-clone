import { Outlet, NavLink, Link } from 'react-router-dom';
import { useStudentPreview } from '../contexts/StudentPreviewContext';
import StudentPreviewBanner from '../components/StudentPreviewBanner';

const studentMenu = [
  { label: 'INÍCIO', path: '/aluno-simulado' },
  { label: 'MATERIAIS', path: '/aluno-simulado/materiais' },
  { label: 'AGENDA', path: '/aluno-simulado/agenda' },
  { label: 'PROVAS', path: '/aluno-simulado/provas' },
  { label: 'NOTAS', path: '/aluno-simulado/notas' },
];

export default function StudentSimulatedLayout() {
  const { currentStudent, previewCourse, previewTurma } = useStudentPreview();

  return (
    <div className="w-full h-full min-h-screen flex bg-gradient-to-br from-blue-50 to-indigo-50">
      {/* Banner do modo preview sempre no topo */}
      <StudentPreviewBanner />
      
      {/* Layout principal com margem para o banner */}
      <div className="w-full pt-16">
        {/* Sidebar */}
        <aside className="fixed z-30 top-16 left-0 h-[calc(100vh-4rem)] bg-white border-r border-blue-200 shadow-lg w-64 flex flex-col">
          <div className="h-16 flex items-center px-4 border-b border-blue-200 bg-gradient-to-r from-blue-500 to-indigo-500">
            <Link to="/dashboard" className="hover:opacity-80 transition-opacity">
              <div className="text-xl font-extrabold tracking-wide text-white">Portal do Aluno</div>
            </Link>
          </div>
          
          {/* Info do aluno simulado */}
          <div className="p-4 bg-blue-50 border-b border-blue-200">
            <div className="text-sm font-medium text-blue-900">
              {currentStudent?.name}
            </div>
            <div className="text-xs text-blue-600 mt-1">
              {previewCourse?.name}
            </div>
            <div className="text-xs text-blue-500">
              {previewTurma?.name}
            </div>
          </div>

          <nav className="p-3 space-y-1 flex-1">
            {studentMenu.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/aluno-simulado'}
                className={({ isActive }) => `block px-3 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${
                  isActive 
                    ? 'bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 border border-blue-200' 
                    : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          
          {/* Info de simulação */}
          <div className="p-3 border-t border-blue-200 bg-yellow-50">
            <div className="text-xs text-yellow-700 font-medium">
              ⚠️ Modo Simulação
            </div>
            <div className="text-xs text-yellow-600 mt-1">
              Esta é uma visualização de como o aluno vê o sistema. Nenhuma ação real é executada.
            </div>
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1 ml-64 w-full">
          <header className="sticky top-16 z-20 h-16 bg-white/90 backdrop-blur border-b border-blue-200 flex items-center px-4 gap-2 shadow-sm">
            <div className="font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Portal do Aluno - Visualização
            </div>
          </header>
          <main className="p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
