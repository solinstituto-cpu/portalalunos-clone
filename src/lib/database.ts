import { supabase, type Database } from './supabase';
import { sanitizeUserForStorage, safeSetItem } from './storage';
import { toCanonicalUserRole } from './roleNormalization';

// Tipos simplificados baseados no schema
export type User = Database['public']['Tables']['users']['Row'];
export type Course = Database['public']['Tables']['courses']['Row'];
export type Disciplina = Database['public']['Tables']['disciplinas']['Row'];
export type Student = Database['public']['Tables']['students']['Row'];
export type Teacher = Database['public']['Tables']['teachers']['Row'];
export type Turma = Database['public']['Tables']['turmas']['Row'];
export type Event = Database['public']['Tables']['events']['Row'];
export type Material = Database['public']['Tables']['materials']['Row'];
export type TurmaExam = Database['public']['Tables']['turma_exams']['Row'];
export type ExamQuestion = Database['public']['Tables']['exam_questions']['Row'];
export type StudentExamAttempt = Database['public']['Tables']['student_exam_attempts']['Row'];

// Inserts types
export type UserInsert = Database['public']['Tables']['users']['Insert'];
export type CourseInsert = Database['public']['Tables']['courses']['Insert'];
export type DisciplinaInsert = Database['public']['Tables']['disciplinas']['Insert'];
export type StudentInsert = Database['public']['Tables']['students']['Insert'];
export type TeacherInsert = Database['public']['Tables']['teachers']['Insert'];
export type TurmaInsert = Database['public']['Tables']['turmas']['Insert'];
export type EventInsert = Database['public']['Tables']['events']['Insert'];
export type MaterialInsert = Database['public']['Tables']['materials']['Insert'];
export type TurmaExamInsert = Database['public']['Tables']['turma_exams']['Insert'];
export type ExamQuestionInsert = Database['public']['Tables']['exam_questions']['Insert'];
export type StudentExamAttemptInsert = Database['public']['Tables']['student_exam_attempts']['Insert'];

// =============================================================================
// USER SERVICES
// =============================================================================

export async function getUsers() {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
}

export async function createUser(user: UserInsert) {
  const { data, error } = await supabase
    .from('users')
    .insert(user)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateUser(id: string, updates: Partial<User>) {
  const { data, error } = await supabase
    .from('users')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteUser(id: string) {
  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

/** Atualiza apenas a senha do usuário (usado no primeiro acesso do aluno). */
export async function updateUserPassword(userId: string, newPassword: string): Promise<boolean> {
  const { error } = await supabase
    .from('users')
    .update({ password: newPassword, updated_at: new Date().toISOString() })
    .eq('id', userId);
  return !error;
}

// =============================================================================
// COURSE SERVICES
// =============================================================================

export async function getCourses() {
  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .order('name');
  
  if (error) throw error;
  return data;
}

export async function createCourse(course: CourseInsert) {
  const { data, error } = await supabase
    .from('courses')
    .insert(course)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateCourse(id: string, updates: Partial<Course>) {
  const { data, error } = await supabase
    .from('courses')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteCourse(id: string) {
  const { error } = await supabase
    .from('courses')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// DISCIPLINA SERVICES
// =============================================================================

export async function getDisciplinas() {
  const { data, error } = await supabase
    .from('disciplinas')
    .select(`
      *,
      courses (
        id,
        name
      )
    `)
    .order('name');
  
  if (error) throw error;
  return data;
}

export async function createDisciplina(disciplina: DisciplinaInsert) {
  const { data, error } = await supabase
    .from('disciplinas')
    .insert(disciplina)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateDisciplina(id: string, updates: Partial<Disciplina>) {
  const { data, error } = await supabase
    .from('disciplinas')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteDisciplina(id: string) {
  const { error } = await supabase
    .from('disciplinas')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// STUDENT SERVICES
// =============================================================================

export async function getStudents() {
  const { data, error } = await supabase
    .from('students')
    .select(`
      *,
      users (
        id,
        email,
        role,
        status
      ),
      turmas (
        id,
        name,
        courses (
          id,
          name
        ),
        disciplinas (
          id,
          name
        )
      )
    `)
    .order('name');
  
  if (error) throw error;
  return data;
}

export async function getStudentByUserId(userId: string) {
  const { data, error } = await supabase
    .from('students')
    .select(`
      *,
      users (
        id,
        email,
        role,
        status
      ),
      turmas (
        id,
        name,
        courses (
          id,
          name
        ),
        disciplinas (
          id,
          name
        )
      )
    `)
    .eq('user_id', userId)
    .single();
  
  if (error) throw error;
  return data;
}

export async function createStudent(student: StudentInsert) {
  const { data, error } = await supabase
    .from('students')
    .insert(student)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateStudent(id: string, updates: Partial<Student>) {
  const { data, error } = await supabase
    .from('students')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteStudent(id: string) {
  const { error } = await supabase
    .from('students')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// TEACHER SERVICES
// =============================================================================

export async function getTeachers() {
  const { data, error } = await supabase
    .from('teachers')
    .select(`
      *,
      users (
        id,
        email,
        role,
        status
      )
    `)
    .order('name');
  
  if (error) throw error;
  return data;
}

export async function createTeacher(teacher: TeacherInsert) {
  const { data, error } = await supabase
    .from('teachers')
    .insert(teacher)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateTeacher(id: string, updates: Partial<Teacher>) {
  const { data, error } = await supabase
    .from('teachers')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteTeacher(id: string) {
  const { error } = await supabase
    .from('teachers')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// TURMA SERVICES
// =============================================================================

export async function getTurmas() {
  const { data, error } = await supabase
    .from('turmas')
    .select(`
      *,
      courses (
        id,
        name
      ),
      disciplinas (
        id,
        name
      ),
      teachers (
        id,
        name
      )
    `)
    .order('name');
  
  if (error) throw error;
  return data;
}

export async function createTurma(turma: TurmaInsert) {
  const { data, error } = await supabase
    .from('turmas')
    .insert(turma)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateTurma(id: string, updates: Partial<Turma>) {
  const { data, error } = await supabase
    .from('turmas')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteTurma(id: string) {
  const { error } = await supabase
    .from('turmas')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// EVENT SERVICES
// =============================================================================

export async function getEvents() {
  const { data, error } = await supabase
    .from('events')
    .select(`
      *,
      teachers (
        id,
        name
      ),
      turmas (
        id,
        name
      ),
      disciplinas (
        id,
        name
      ),
      courses (
        id,
        name
      )
    `)
    .order('start_time');
  
  if (error) throw error;
  return data;
}

export async function getEventsByTurma(turmaId: string) {
  const { data, error } = await supabase
    .from('events')
    .select(`
      *,
      teachers (
        id,
        name
      ),
      disciplinas (
        id,
        name
      )
    `)
    .eq('turma_id', turmaId)
    .order('start_time');
  
  if (error) throw error;
  return data;
}

export async function createEvent(event: EventInsert) {
  const { data, error } = await supabase
    .from('events')
    .insert(event)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateEvent(id: string, updates: Partial<Event>) {
  const { data, error } = await supabase
    .from('events')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteEvent(id: string) {
  const { error } = await supabase
    .from('events')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// MATERIAL SERVICES
// =============================================================================

export async function getMaterials() {
  const { data, error } = await supabase
    .from('materials')
    .select(`
      *,
      disciplinas (
        id,
        name
      ),
      courses (
        id,
        name
      ),
      turmas (
        id,
        name
      )
    `)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
}

export async function getMaterialsByTurma(turmaId: string) {
  const { data, error } = await supabase
    .from('materials')
    .select(`
      *,
      disciplinas (
        id,
        name
      )
    `)
    .eq('turma_id', turmaId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
}

export async function createMaterial(material: MaterialInsert) {
  const { data, error } = await supabase
    .from('materials')
    .insert(material)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateMaterial(id: string, updates: Partial<Material>) {
  const { data, error } = await supabase
    .from('materials')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteMaterial(id: string) {
  const { error } = await supabase
    .from('materials')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// EXAM SERVICES
// =============================================================================

export async function getTurmaExams() {
  const { data, error } = await supabase
    .from('turma_exams')
    .select(`
      *,
      disciplinas (
        id,
        name
      ),
      turmas (
        id,
        name
      )
    `)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
}

export async function getTurmaExamsByStudent(studentId: string) {
  // Primeiro busca a turma do estudante
  const { data: student, error: studentError } = await supabase
    .from('students')
    .select('turma_id')
    .eq('id', studentId)
    .single();
  
  if (studentError) throw studentError;
  if (!student?.turma_id) return [];

  // Depois busca os exames da turma
  const { data, error } = await supabase
    .from('turma_exams')
    .select(`
      *,
      disciplinas (
        id,
        name
      )
    `)
    .eq('turma_id', student.turma_id)
    .eq('is_active', true)
    .order('available_from');
  
  if (error) throw error;
  return data;
}

export async function createTurmaExam(exam: TurmaExamInsert) {
  const { data, error } = await supabase
    .from('turma_exams')
    .insert(exam)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateTurmaExam(id: string, updates: Partial<TurmaExam>) {
  const { data, error } = await supabase
    .from('turma_exams')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteTurmaExam(id: string) {
  const { error } = await supabase
    .from('turma_exams')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// EXAM QUESTION SERVICES
// =============================================================================

export async function getExamQuestions() {
  const { data, error } = await supabase
    .from('exam_questions')
    .select(`
      *,
      disciplinas (
        id,
        name
      )
    `)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
}

export async function getQuestionsByDisciplina(disciplinaId: string) {
  const { data, error } = await supabase
    .from('exam_questions')
    .select('*')
    .eq('disciplina_id', disciplinaId);
  
  if (error) throw error;
  return data;
}

export async function createExamQuestion(question: ExamQuestionInsert) {
  const { data, error } = await supabase
    .from('exam_questions')
    .insert(question)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateExamQuestion(id: string, updates: Partial<ExamQuestion>) {
  const { data, error } = await supabase
    .from('exam_questions')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteExamQuestion(id: string) {
  const { error } = await supabase
    .from('exam_questions')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// =============================================================================
// STUDENT EXAM ATTEMPT SERVICES
// =============================================================================

export async function getStudentExamAttempts(studentId: string, examId: string) {
  const { data, error } = await supabase
    .from('student_exam_attempts')
    .select('*')
    .eq('student_id', studentId)
    .eq('exam_id', examId)
    .order('completed_at', { ascending: false });
  
  if (error) throw error;
  return data;
}

export async function saveStudentExamAnswer(attempt: StudentExamAttemptInsert) {
  const { data, error } = await supabase
    .from('student_exam_attempts')
    .insert(attempt)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

export async function generateExamQuestions(disciplinaId: string, totalQuestions: number = 10) {
  const questions = await getQuestionsByDisciplina(disciplinaId);
  
  if (questions.length < totalQuestions) {
    throw new Error(`Não há questões suficientes na disciplina. Disponíveis: ${questions.length}, Necessárias: ${totalQuestions}`);
  }
  
  // Embaralhar e selecionar questões
  const shuffled = questions.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, totalQuestions);
}

export function calculateExamScore(questions: ExamQuestion[], answers: number[]): number {
  if (questions.length !== answers.length) {
    throw new Error('Número de questões e respostas não coincidem');
  }
  
  let correct = 0;
  for (let i = 0; i < questions.length; i++) {
    if (questions[i].correct_answer === answers[i]) {
      correct++;
    }
  }
  
  return (correct / questions.length) * 10; // Nota de 0 a 10
}

// =============================================================================
// AUTHENTICATION SERVICES
// =============================================================================

export async function loginUser(email: string, password: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .eq('password', password) // ⚠️ Em produção, use hash de senha
    .eq('status', 'active')
    .single();
  
  if (error) {
    console.error('Login error:', error);
    return null;
  }
  
  // Registrar último login
  if (data) {
    try {
      const { error: updateErr } = await supabase
        .from('users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', data.id);
      if (updateErr) console.warn('Último login não atualizado (adicione coluna last_login?):', updateErr.message);
    } catch (_) { /* ignora */ }
    
    // Permissões do Supabase (JSONB)
    const rawP = data.permissions;
    const permissions = rawP != null && Array.isArray(rawP) ? rawP : (typeof rawP === 'string' ? (() => { try { return JSON.parse(rawP); } catch { return []; } })() : []);
    const mappedRole = data.role === 'student' ? 'aluno' : data.role === 'teacher' ? 'professor' : data.role;
    const role = toCanonicalUserRole(String(mappedRole ?? ''));
    const normalizedUser = {
      ...data,
      courseId: data.course_id,
      courseIds: data.course_id ? [data.course_id] : [],
      turmaId: data.turma_id,
      materialsAccess: data.materials_access !== false,
      materialsBlockMessage: data.materials_block_message,
      photoUrl: data.photo_url,
      lastLogin: data.last_login,
      isActive: data.status === 'active',
      role,
      permissions,
      first_login_completed: (data as { first_login_completed?: boolean }).first_login_completed ?? false,
    };
    
    // Salvar usuário logado localmente
    if (typeof window !== 'undefined') {
      const sanitized = sanitizeUserForStorage(normalizedUser as unknown as Record<string, unknown>);
      safeSetItem('currentUser', JSON.stringify(sanitized));
      safeSetItem('role', normalizedUser.role);
    }
    
    return normalizedUser as User;
  }
  
  return null;
}

export async function logoutUser(): Promise<void> {
  if (typeof window !== 'undefined') {
    const { clearSession } = await import('./authToken');
    clearSession();
  }
}

export async function getCurrentUser(): Promise<User | null> {
  // Primeiro, tenta pegar do localStorage
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('currentUser');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error('Error parsing stored user:', e);
      }
    }
  }
  
  return null;
}

export async function createInitialAdmin(): Promise<User> {
  const adminUser: UserInsert = {
    email: 'admin@escola.com',
    name: 'Administrador',
    role: 'admin',
    password: 'admin123', // ⚠️ Em produção, use hash
    status: 'active'
  };
  
  const { data, error } = await supabase
    .from('users')
    .insert(adminUser)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export function isExamAvailable(exam: TurmaExam): boolean {
  const now = new Date();
  const availableFrom = new Date(exam.available_from);
  const availableUntil = new Date(exam.available_until);
  
  return now >= availableFrom && now <= availableUntil && exam.is_active;
}
