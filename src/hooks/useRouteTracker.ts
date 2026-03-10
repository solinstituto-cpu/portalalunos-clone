import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useStudentPreviewStore } from '../stores/studentPreviewStore';

export function useRouteTracker() {
  const location = useLocation();
  const { updateLastRoute } = useStudentPreviewStore();

  useEffect(() => {
    // Atualizar a última rota apenas se não estivermos em modo preview
    if (!location.pathname.startsWith('/aluno-simulado')) {
      updateLastRoute(location.pathname);
    }
  }, [location.pathname, updateLastRoute]);
}
