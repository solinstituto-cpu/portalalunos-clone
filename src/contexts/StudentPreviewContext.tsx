import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { useStudentPreviewStore } from '../stores/studentPreviewStore';
import { getCourses, getTurmas, getDisciplinas, getStudents, type StudentItem } from '../lib/storage';

interface StudentPreviewContextType {
  isPreviewMode: boolean;
  currentStudent: StudentItem | null;
  previewCourse: any;
  previewTurma: any;
  previewDisciplinas: any[];
}

const StudentPreviewContext = createContext<StudentPreviewContextType | null>(null);

interface StudentPreviewProviderProps {
  children: ReactNode;
}

export function StudentPreviewProvider({ children }: StudentPreviewProviderProps) {
  const {
    isActive,
    impersonatedStudentId,
    previewStudentData,
  } = useStudentPreviewStore();

  let currentStudent: StudentItem | null = null;
  let previewCourse: any = null;
  let previewTurma: any = null;
  let previewDisciplinas: any[] = [];

  if (isActive && impersonatedStudentId) {
    // Preferir dados guardados ao entrar no modo preview (vindos do Supabase)
    if (previewStudentData) {
      currentStudent = previewStudentData.student as StudentItem;
      previewCourse = previewStudentData.course;
      previewTurma = previewStudentData.turma;
      // Disciplinas: usar storage para lista (portal pode ainda usar storage em outros pontos)
      const disciplinas = getDisciplinas();
      previewDisciplinas = disciplinas.filter(
        (d: { courseId?: string }) => d.courseId === currentStudent?.courseId
      );
    } else {
      // Fallback: buscar do storage (compatibilidade)
      const students = getStudents();
      currentStudent = students.find((s) => s.id === impersonatedStudentId) || null;
      if (currentStudent) {
        const courses = getCourses();
        const turmas = getTurmas();
        const disciplinas = getDisciplinas();
        previewCourse = courses.find((c) => c.id === currentStudent!.courseId);
        previewTurma = turmas.find((t) => t.id === currentStudent!.turmaId);
        previewDisciplinas = disciplinas.filter((d) => d.courseId === currentStudent!.courseId);
      }
    }
  }

  const contextValue: StudentPreviewContextType = {
    isPreviewMode: isActive,
    currentStudent,
    previewCourse,
    previewTurma,
    previewDisciplinas,
  };

  return (
    <StudentPreviewContext.Provider value={contextValue}>
      {children}
    </StudentPreviewContext.Provider>
  );
}

export function useStudentPreview() {
  const context = useContext(StudentPreviewContext);
  if (!context) {
    throw new Error('useStudentPreview must be used within a StudentPreviewProvider');
  }
  return context;
}

// Hook para componentes que precisam saber se estão em modo preview
export function useIsPreviewMode() {
  const { isPreviewMode } = useStudentPreview();
  return isPreviewMode;
}

// Hook para obter o aluno atual (real ou simulado)
export function useCurrentStudent(): StudentItem | null {
  const { isPreviewMode, currentStudent } = useStudentPreview();
  
  if (isPreviewMode) {
    return currentStudent;
  }
  
  // Em modo normal, você retornaria o aluno real do contexto de auth
  // Por enquanto, retornamos null quando não está em modo preview
  return null;
}
