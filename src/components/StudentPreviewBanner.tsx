import { useNavigate } from 'react-router-dom';
import { useStudentPreviewStore } from '../stores/studentPreviewStore';

export default function StudentPreviewBanner() {
  const navigate = useNavigate();
  const { 
    isActive, 
    studentName, 
    exitStudentMode 
  } = useStudentPreviewStore();

  if (!isActive) return null;

  const handleExitMode = () => {
    const returnRoute = exitStudentMode();
    
    // Navegar de volta para a rota anterior ou dashboard por padrão
    const targetRoute = returnRoute || '/staff';
    navigate(targetRoute);
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center space-x-3">
          <div className="bg-white bg-opacity-20 rounded-full p-1">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <div>
            <div className="font-semibold text-sm">
              🎓 Visualizando como Aluno
            </div>
            <div className="text-xs opacity-90">
              Você está vendo exatamente como: <span className="font-medium">{studentName}</span>
            </div>
          </div>
        </div>
        
        <button
          onClick={handleExitMode}
          className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center space-x-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013 3v1" />
          </svg>
          <span>Sair do Modo Aluno</span>
        </button>
      </div>
    </div>
  );
}
