import { createClient } from '@supabase/supabase-js';

declare global {
  interface Window {
    __SUPABASE_URL__?: string;
    __SUPABASE_ANON_KEY__?: string;
  }
}

const FALLBACK_URL = 'https://jfbduyvqrrtxymbjocdf.supabase.co';
const FALLBACK_KEY = 'sb_publishable_SS3GMlLldIjUvyBykDrxUw_7vfj90pb';

export function getSupabaseConfig() {
  const url =
    (typeof window !== 'undefined' && window.__SUPABASE_URL__) ||
    import.meta.env.VITE_SUPABASE_URL ||
    FALLBACK_URL;
  const key =
    (typeof window !== 'undefined' && window.__SUPABASE_ANON_KEY__) ||
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    FALLBACK_KEY;
  return { url, key };
}

function isValidHttpUrl(value?: string): boolean {
  if (!value || typeof value !== 'string') return false;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

let _client: ReturnType<typeof createClient> | null = null;

function createSupabaseSafe() {
  const { url, key } = getSupabaseConfig();
  console.log('[Supabase Debug] URL:', url ? 'Definido' : 'Undefined');
  console.log('[Supabase Debug] Key:', key ? 'Definido' : 'Undefined');
  if (!isValidHttpUrl(url) || !key) {
    console.error('[Supabase] Missing or invalid env.');
    const handler: ProxyHandler<object> = {
      get() {
        throw new Error('[Supabase] Client not configured. Check VITE_SUPABASE_URL/KEY.');
      },
    };
    return new Proxy({}, handler) as any;
  }
  try {
    console.log('[Supabase] Inicializando client com sucesso...');
    return createClient(url, key);
  } catch (err) {
    console.error('[Supabase] Failed to initialize client:', err);
    const handler: ProxyHandler<object> = {
      get() {
        throw err instanceof Error ? err : new Error(String(err));
      },
    };
    return new Proxy({}, handler) as any;
  }
}

function getClient() {
  if (_client == null) {
    _client = createSupabaseSafe();
  }
  return _client;
}

export const supabase = new Proxy({} as ReturnType<typeof createClient>, {
  get(_, prop) {
    return (getClient() as any)[prop];
  },
});

export const isSupabaseReady = () => {
  const { url, key } = getSupabaseConfig();
  return isValidHttpUrl(url) && !!key;
};

// Tipos das tabelas do banco
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          name: string;
          password: string; // ✅ Campo adicionado
          role: 'admin' | 'student' | 'teacher' | 'staff';
          status: 'active' | 'inactive';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          name: string;
          password: string; // ✅ Campo adicionado
          role: 'admin' | 'student' | 'teacher' | 'staff';
          status?: 'active' | 'inactive';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string;
          role?: 'admin' | 'student' | 'teacher' | 'staff';
          status?: 'active' | 'inactive';
          updated_at?: string;
        };
      };
      courses: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          duration: number | null;
          status: 'active' | 'inactive';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          duration?: number | null;
          status?: 'active' | 'inactive';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          duration?: number | null;
          status?: 'active' | 'inactive';
          updated_at?: string;
        };
      };
      disciplinas: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          course_id: string | null;
          hours: number | null;
          semester: number | null;
          status: 'active' | 'inactive';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          course_id?: string | null;
          hours?: number | null;
          semester?: number | null;
          status?: 'active' | 'inactive';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          course_id?: string | null;
          hours?: number | null;
          semester?: number | null;
          status?: 'active' | 'inactive';
          updated_at?: string;
        };
      };
      students: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          email: string;
          phone: string | null;
          cpf: string | null;
          birth_date: string | null;
          address: string | null;
          turma_id: string | null;
          status: 'active' | 'inactive' | 'graduated' | 'dropped';
          enrollment_date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          email: string;
          phone?: string | null;
          cpf?: string | null;
          birth_date?: string | null;
          address?: string | null;
          turma_id?: string | null;
          status?: 'active' | 'inactive' | 'graduated' | 'dropped';
          enrollment_date: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          cpf?: string | null;
          birth_date?: string | null;
          address?: string | null;
          turma_id?: string | null;
          status?: 'active' | 'inactive' | 'graduated' | 'dropped';
          enrollment_date?: string;
          updated_at?: string;
        };
      };
      turmas: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          course_id: string;
          disciplina_id: string;
          teacher_id: string | null;
          start_date: string;
          end_date: string | null;
          max_students: number | null;
          schedule: string | null;
          status: 'active' | 'inactive' | 'finished';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          course_id: string;
          disciplina_id: string;
          teacher_id?: string | null;
          start_date: string;
          end_date?: string | null;
          max_students?: number | null;
          schedule?: string | null;
          status?: 'active' | 'inactive' | 'finished';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          course_id?: string;
          disciplina_id?: string;
          teacher_id?: string | null;
          start_date?: string;
          end_date?: string | null;
          max_students?: number | null;
          schedule?: string | null;
          status?: 'active' | 'inactive' | 'finished';
          updated_at?: string;
        };
      };
      teachers: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          email: string;
          phone: string | null;
          specialties: string[];
          status: 'active' | 'inactive';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          email: string;
          phone?: string | null;
          specialties: string[];
          status?: 'active' | 'inactive';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          specialties?: string[];
          status?: 'active' | 'inactive';
          updated_at?: string;
        };
      };
      events: {
        Row: {
          id: string;
          title: string;
          start_time: string;
          end_time: string;
          type: 'online' | 'presencial' | 'hibrido';
          teacher_id: string;
          course_id: string | null;
          turma_id: string;
          disciplina_id: string;
          room_id: string | null;
          meet_link: string | null;
          location: string | null;
          status: 'scheduled' | 'completed' | 'cancelled';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          start_time: string;
          end_time: string;
          type: 'online' | 'presencial' | 'hibrido';
          teacher_id: string;
          course_id?: string | null;
          turma_id: string;
          disciplina_id: string;
          room_id?: string | null;
          meet_link?: string | null;
          location?: string | null;
          status?: 'scheduled' | 'completed' | 'cancelled';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          start_time?: string;
          end_time?: string;
          type?: 'online' | 'presencial' | 'hibrido';
          teacher_id?: string;
          course_id?: string | null;
          turma_id?: string;
          disciplina_id?: string;
          room_id?: string | null;
          meet_link?: string | null;
          location?: string | null;
          status?: 'scheduled' | 'completed' | 'cancelled';
          updated_at?: string;
        };
      };
      materials: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          url: string | null;
          file_type: string | null;
          disciplina_id: string | null;
          course_id: string | null;
          turma_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          url?: string | null;
          file_type?: string | null;
          disciplina_id?: string | null;
          course_id?: string | null;
          turma_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          url?: string | null;
          file_type?: string | null;
          disciplina_id?: string | null;
          course_id?: string | null;
          turma_id?: string | null;
          updated_at?: string;
        };
      };
      turma_exams: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          disciplina_id: string;
          turma_id: string;
          total_questions: number;
          duration_minutes: number;
          available_from: string;
          available_until: string;
          max_attempts: number;
          passing_score: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          disciplina_id: string;
          turma_id: string;
          total_questions?: number;
          duration_minutes?: number;
          available_from: string;
          available_until: string;
          max_attempts?: number;
          passing_score?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          disciplina_id?: string;
          turma_id?: string;
          total_questions?: number;
          duration_minutes?: number;
          available_from?: string;
          available_until?: string;
          max_attempts?: number;
          passing_score?: number;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      exam_questions: {
        Row: {
          id: string;
          disciplina_id: string;
          question: string;
          options: string[];
          correct_answer: number;
          difficulty: 'easy' | 'medium' | 'hard';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          disciplina_id: string;
          question: string;
          options: string[];
          correct_answer: number;
          difficulty?: 'easy' | 'medium' | 'hard';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          disciplina_id?: string;
          question?: string;
          options?: string[];
          correct_answer?: number;
          difficulty?: 'easy' | 'medium' | 'hard';
          updated_at?: string;
        };
      };
      student_exam_attempts: {
        Row: {
          id: string;
          student_id: string;
          exam_id: string;
          answers: number[];
          score: number;
          completed_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          exam_id: string;
          answers: number[];
          score: number;
          completed_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          exam_id?: string;
          answers?: number[];
          score?: number;
          completed_at?: string;
        };
      };
    };
  };
};
