import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Aluno/curso/turma em formato camelCase para uso no portal (Materiais, Provas, etc.) */
export interface PreviewStudentData {
  student: {
    id: string;
    name: string;
    email: string;
    courseId?: string;
    turmaId?: string;
    status: string;
    [key: string]: unknown;
  };
  course: { id: string; name: string; [key: string]: unknown } | null;
  turma: { id: string; name: string; [key: string]: unknown } | null;
}

interface StudentPreviewState {
  isActive: boolean;
  impersonatedStudentId?: string;
  studentName?: string;
  lastNonStudentRoute?: string;
  /** Dados do aluno/curso/turma ao entrar no modo preview (evita depender do storage) */
  previewStudentData: PreviewStudentData | null;
}

interface StudentPreviewActions {
  enterStudentMode: (params: {
    studentId: string;
    studentName: string;
    currentRoute: string;
    previewStudentData?: PreviewStudentData | null;
  }) => void;
  exitStudentMode: () => string | undefined;
  updateLastRoute: (route: string) => void;
}

type StudentPreviewStore = StudentPreviewState & StudentPreviewActions;

export const useStudentPreviewStore = create<StudentPreviewStore>()(
  persist(
    (set, get) => ({
      // State
      isActive: false,
      impersonatedStudentId: undefined,
      studentName: undefined,
      lastNonStudentRoute: undefined,
      previewStudentData: null,

      // Actions
      enterStudentMode: ({ studentId, studentName, currentRoute, previewStudentData }) => {
        set({
          isActive: true,
          impersonatedStudentId: studentId,
          studentName,
          lastNonStudentRoute: currentRoute,
          previewStudentData: previewStudentData ?? null,
        });
      },

      exitStudentMode: () => {
        const { lastNonStudentRoute } = get();
        set({
          isActive: false,
          impersonatedStudentId: undefined,
          studentName: undefined,
          lastNonStudentRoute: undefined,
          previewStudentData: null,
        });
        return lastNonStudentRoute;
      },

      updateLastRoute: (route: string) => {
        const { isActive } = get();
        if (!isActive) {
          set({ lastNonStudentRoute: route });
        }
      },
    }),
    {
      name: 'student-preview-storage',
      storage: {
        getItem: (name: string) => {
          const str = sessionStorage.getItem(name);
          return str ? JSON.parse(str) : null;
        },
        setItem: (name: string, value: unknown) => {
          sessionStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: (name: string) => {
          sessionStorage.removeItem(name);
        },
      },
    }
  )
);
