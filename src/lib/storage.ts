// Simple localStorage-based storage for events and materials

import { toCanonicalUserRole } from './roleNormalization';

// Utility: sanitize user object before storing in localStorage
// Removes large base64 photos that would exceed quota
export function sanitizeUserForStorage(user: Record<string, unknown>): Record<string, unknown> {
  if (!user) return user;
  const sanitized = { ...user };
  
  // Check and remove large base64 photos
  const photoFields = ['photo_url', 'photoUrl', 'avatar', 'avatarUrl'];
  for (const field of photoFields) {
    const value = sanitized[field];
    if (typeof value === 'string') {
      // If it's a data URL (base64) and larger than 10KB, remove it
      if (value.startsWith('data:') && value.length > 10000) {
        delete sanitized[field];
        console.warn(`[sanitizeUserForStorage] Removed large base64 ${field} (${Math.round(value.length / 1024)}KB) to prevent quota error`);
      }
    }
  }
  
  // Also check nested objects
  if (sanitized.user && typeof sanitized.user === 'object') {
    sanitized.user = sanitizeUserForStorage(sanitized.user as Record<string, unknown>);
  }
  
  return sanitized;
}

// Safe localStorage setItem that catches quota errors
export function safeSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.error(`[safeSetItem] Failed to save "${key}":`, e);
    // Try to clear old data and retry
    try {
      // Remove some less important cached data
      const keysToTry = ['cachedStudents', 'cachedCourses', 'cachedEvents', 'themePref'];
      for (const k of keysToTry) {
        localStorage.removeItem(k);
      }
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
}

// Types
export type EventType = 'online' | 'presencial' | 'hibrido';
export type EventItem = {
  id: string;
  title: string;
  start: number; // epoch ms
  end: number;   // epoch ms
  type: EventType;
  teacherId: string;
  courseId?: string;
  turmaId: string; // Agendamento SEMPRE pertence a uma turma
  disciplinaId: string; // E a uma disciplina específica
  roomId?: string; // Nova: referência à sala
  materialIds?: string[];
  meetLink?: string;
  location?: string;
  status?: 'pendente' | 'agendado' | 'concluido' | 'cancelado'; // Status do evento
  recurrence?: {
    type: 'weekly' | 'biweekly' | 'monthly';
    days: number[]; // 0-6 (domingo-sábado)
    endDate?: number; // Quando parar a recorrência (epoch ms)
  };
  attendanceList?: { studentId: string; present: boolean }[]; // Lista de presença
};

/** Tipo do material: link (URL), vídeo, PDF ou conjunto de arquivos */
export type MaterialType = 'link' | 'video' | 'pdf' | 'files';

/** Arquivo anexado a um material (upload ou link) */
export type MaterialFileItem = {
  id: string;
  name: string;
  type: string; // MIME ou extensão: pdf, doc, etc.
  url: string;  // URL externa ou data URL (base64) para uploads
  size?: number; // bytes, opcional
};

export type MaterialItem = {
  id: string;
  title: string;
  description?: string;
  /** Tipo: link genérico, vídeo (incorporado), PDF (visualizável), ou arquivos (lista com uploads) */
  type?: MaterialType;
  /** URL principal (link externo, ou usado para PDF quando type=pdf) */
  url?: string;
  /** URL do vídeo: YouTube embed, Vimeo, ou URL direta .mp4/.webm (para rodar dentro do sistema) */
  videoUrl?: string;
  /** Lista de arquivos anexados (quando type=files); permite excluir e editar nome */
  files?: MaterialFileItem[];
  fileType?: string;
  disciplina?: string; // Mantido para compatibilidade
  disciplinaId?: string; // Novo campo
  courseId?: string;
  turmaId?: string;
};

export type CourseItem = {
  id: string;
  name: string;
  description?: string;
  duration?: number; // em horas
  status: 'ativo' | 'inativo';
  createdAt: number;
};

export type DisciplinaItem = {
  id: string;
  name: string;
  description?: string;
  courseId?: string; // Disciplina pode existir sem curso inicialmente
  hours?: number; // carga horária
  semester?: number;
  status: 'ativa' | 'inativa';
  createdAt: number;
};

export type StudentItem = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  cpf?: string;
  birthDate?: string;
  address?: string;
  courseId?: string; // Mantido para compatibilidade - primeiro curso
  courseIds?: string[]; // NOVO: Array de IDs dos cursos matriculados
  turmaId?: string;
  userId?: string; // ID do usuário para login
  status: 'ativo' | 'inativo' | 'formado' | 'desistente';
  enrollmentDate: number;
  createdAt: number;
  enrolledDisciplinas?: string[]; // IDs das disciplinas liberadas
  // Controle de acesso a materiais
  materialsAccess?: boolean; // true = tem acesso, false = bloqueado
  materialsBlockMessage?: string; // Mensagem customizada quando bloqueado
};

export type TurmaItem = {
  id: string;
  name: string;
  description?: string;
  courseId: string;
  disciplinaId: string;
  teacherId?: string; // Professor responsável
  startDate: number;
  endDate?: number;
  maxStudents?: number;
  schedule?: string; // Ex: "Segunda 19h-22h, Quarta 19h-22h"
  status: 'ativa' | 'inativa' | 'finalizada';
  studentIds: string[]; // IDs dos alunos matriculados
  createdAt: number;
};

export type TeacherItem = {
  id: string;
  userId?: string; // ID do usuário do sistema (SystemUserItem) - para vincular login
  name: string;
  email: string;
  phone?: string;
  specialties: string[]; // IDs das disciplinas que pode lecionar
  status: 'ativo' | 'inativo';
  createdAt: number;
};

export type RoomItem = {
  id: string;
  name: string;
  description?: string;
  capacity: number;
  type: 'sala' | 'laboratorio' | 'auditorio' | 'online';
  equipment?: string[]; // Ex: ['projetor', 'computadores', 'quadro digital']
  status: 'ativo' | 'inativo' | 'manutencao';
  createdAt: number;
};

export type StudentDisciplinaItem = {
  id: string;
  studentId: string;
  disciplinaId: string;
  turmaId: string;
  enrollmentDate: number;
  status: 'ativo' | 'concluido' | 'trancado';
  grade?: number; // Nota final
  createdAt: number;
};

export type QuestionItem = {
  id: string;
  disciplinaId: string;
  courseId: string;
  question: string;
  type: 'multiple' | 'essay' | 'truefalse';
  options?: string[]; // Para questões múltipla escolha
  correctAnswer?: string | number; // índice da resposta correta ou texto
  points: number;
  difficulty: 'facil' | 'medio' | 'dificil';
  createdAt: number;
  /** URL pública da imagem que compõe o enunciado (opcional). */
  imageUrl?: string | null;
};

export type ExamItem = {
  id: string;
  title: string;
  description?: string;
  disciplinaId: string;
  courseId: string;
  turmaId?: string;
  questions: string[]; // IDs das questões
  duration: number; // em minutos
  startDate: number;
  endDate: number;
  status: 'rascunho' | 'publicada' | 'finalizada';
  maxAttempts: number;
  examValue: number; // Novo campo: valor/peso da prova
  shuffleQuestions: boolean;
  createdAt: number;
};

export type UserRole = 'admin' | 'funcionario' | 'professor' | 'coordenador' | 'secretaria' | 'aluno';

export type UserPermission = 
  | 'users_manage'        // Gerenciar usuários
  | 'courses_manage'      // Gerenciar cursos
  | 'students_manage'     // Gerenciar alunos
  | 'teachers_manage'     // Gerenciar professores
  | 'schedule_manage'     // Gerenciar agenda
  | 'materials_manage'    // Gerenciar materiais
  | 'exams_manage'        // Gerenciar provas
  | 'exams_view'          // Ver provas
  | 'rooms_manage'        // Gerenciar salas
  | 'reports_view'        // Ver relatórios
  | 'financial_manage'    // Gerenciar financeiro
  | 'students_view'       // Ver alunos
  | 'schedule_view'       // Ver agenda
  | 'materials_view'      // Ver materiais
  | 'courses_view'        // Ver cursos
  | 'sales_refund'        // Estornar vendas
  | 'delete_professionals' // Excluir profissionais
  | 'delete_patients'     // Excluir pacientes
  | 'secretaria_manage'   // Gerenciar secretaria
  | 'holidays_manage'     // Gerenciar férias e feriados
  | 'delete_holidays'     // Excluir férias e feriados
  | 'delete_appointments' // Excluir consultas
  | 'delete_movements'    // Excluir movimentações
  | 'delete_categories'   // Excluir categorias
  | 'delete_students'     // Excluir alunos
  | 'delete_courses'      // Excluir cursos
  | 'delete_disciplines'  // Excluir disciplinas
  | 'delete_classes'      // Excluir turmas
  | 'delete_rooms'        // Excluir salas
  | 'delete_materials'    // Excluir materiais
  | 'delete_exams'        // Excluir provas
  | 'products_edit'       // Editar produtos
  | 'products_delete'     // Excluir produtos
  | 'professionals_edit'  // Editar profissionais
  | 'professionals_delete' // Excluir profissionais
  | 'student_preview'    // Visualizar como aluno
  | 'config_escola';     // Acessar Configurações da Escola (documentos, logo)

export type SystemUserItem = {
  id: string;
  username: string;
  email: string;
  password: string; // Em produção seria hash
  name: string;
  role: UserRole;
  permissions: UserPermission[];
  phone?: string;
  cpf?: string;
  rg?: string;
  // Campos de endereço
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  department?: string;
  courseId?: string; // ID do curso principal (para compatibilidade)
  courseIds?: string[]; // Array de IDs dos cursos para matrículas múltiplas
  turmaId?: string;  // ID da turma para alunos
  enrolledDisciplinas?: string[]; // Para alunos: disciplinas matriculadas
  isActive: boolean;
  lastLogin?: number;
  createdAt: number;
  createdBy: string;
  // Controle de acesso a materiais (para alunos)
  materialsAccess?: boolean; // true = tem acesso, false = bloqueado
  materialsBlockMessage?: string; // Mensagem customizada quando bloqueado
  // Foto do perfil
  photoUrl?: string;
  // Data de nascimento (para Notificador de aniversário — todos os perfis)
  birthDate?: string;
  // Observações internas sobre o usuário (anotações livres da equipe)
  notes?: string;
  /**
   * Whitelist de módulos staff que o usuário pode acessar (admin/coord/funcionario/secretaria).
   * `null`/`undefined` = acesso conforme defaults do role.
   * Array vazio = bloqueia todos os módulos staff.
   * Valores válidos: 'gestao', 'financeiro', 'secretaria'.
   */
  modulesAccess?: string[] | null;
};

const EVENTS_KEY = 'school_events';
const MATERIALS_KEY = 'school_materials';
const COURSES_KEY = 'school_courses';
const DISCIPLINAS_KEY = 'school_disciplinas';
const STUDENTS_KEY = 'school_students';
const TURMAS_KEY = 'school_turmas';
const TEACHERS_KEY = 'school_teachers';
const ROOMS_KEY = 'school_rooms';
const STUDENT_DISCIPLINAS_KEY = 'school_student_disciplinas';
const QUESTIONS_KEY = 'school_questions';
const EXAMS_KEY = 'school_exams';
const TEACHER_GIVEN_KEY = 'teacher_given';
const USERS_KEY = 'school_users';

export type TeacherGivenItem = { materialId: string; ts: number };

// ID generator
export function uid(prefix = 'id') {
  const rnd = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rnd}`;
}

/** Gera um UUID v4 válido (para colunas UUID no Supabase, ex: recurrence_series_id). */
export function randomUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Events
export function getEvents(): EventItem[] {
  try {
    return JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveEvents(list: EventItem[]) {
  localStorage.setItem(EVENTS_KEY, JSON.stringify(list));
}

export function upsertEvent(ev: EventItem) {
  const list = getEvents();
  const i = list.findIndex(e => e.id === ev.id);
  if (i >= 0) list[i] = ev; else list.push(ev);
  saveEvents(list);
}

export function deleteEvent(id: string) {
  const list = getEvents().filter(e => e.id !== id);
  saveEvents(list);
}

// Materials
export function getMaterials(): MaterialItem[] {
  try {
    return JSON.parse(localStorage.getItem(MATERIALS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveMaterials(list: MaterialItem[]) {
  localStorage.setItem(MATERIALS_KEY, JSON.stringify(list));
}

export function upsertMaterial(m: MaterialItem) {
  const list = getMaterials();
  const i = list.findIndex(e => e.id === m.id);
  if (i >= 0) list[i] = m; else list.push(m);
  saveMaterials(list);
}

export function deleteMaterial(id: string) {
  const list = getMaterials().filter(e => e.id !== id);
  saveMaterials(list);
}

// Teacher marks ("Aula dada")
export function getTeacherGiven(teacherId: string): TeacherGivenItem[] {
  try {
    const all = JSON.parse(localStorage.getItem(TEACHER_GIVEN_KEY) || '{}');
    return Array.isArray(all[teacherId]) ? all[teacherId] : [];
  } catch {
    return [];
  }
}

export function setTeacherGiven(teacherId: string, items: TeacherGivenItem[]) {
  const all = JSON.parse(localStorage.getItem(TEACHER_GIVEN_KEY) || '{}');
  all[teacherId] = items;
  localStorage.setItem(TEACHER_GIVEN_KEY, JSON.stringify(all));
}

export function markMaterialGiven(teacherId: string, materialId: string) {
  const items = getTeacherGiven(teacherId);
  if (!items.find(i => i.materialId === materialId)) items.push({ materialId, ts: Date.now() });
  setTeacherGiven(teacherId, items);
}

export function unmarkMaterialGiven(teacherId: string, materialId: string) {
  const items = getTeacherGiven(teacherId).filter(i => i.materialId !== materialId);
  setTeacherGiven(teacherId, items);
}

// Courses
export function getCourses(): CourseItem[] {
  try {
    return JSON.parse(localStorage.getItem(COURSES_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveCourses(list: CourseItem[]) {
  localStorage.setItem(COURSES_KEY, JSON.stringify(list));
}

export function upsertCourse(course: CourseItem) {
  const list = getCourses();
  const i = list.findIndex(c => c.id === course.id);
  if (i >= 0) list[i] = course; else list.push(course);
  saveCourses(list);
}

export function deleteCourse(id: string) {
  const list = getCourses().filter(c => c.id !== id);
  saveCourses(list);
}

// Disciplinas
export function getDisciplinas(): DisciplinaItem[] {
  try {
    return JSON.parse(localStorage.getItem(DISCIPLINAS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveDisciplinas(list: DisciplinaItem[]) {
  localStorage.setItem(DISCIPLINAS_KEY, JSON.stringify(list));
}

export function upsertDisciplina(disciplina: DisciplinaItem) {
  const list = getDisciplinas();
  const i = list.findIndex(d => d.id === disciplina.id);
  if (i >= 0) list[i] = disciplina; else list.push(disciplina);
  saveDisciplinas(list);
}

export function deleteDisciplina(id: string) {
  const list = getDisciplinas().filter(d => d.id !== id);
  saveDisciplinas(list);
}

export function getDisciplinasByCourse(courseId: string): DisciplinaItem[] {
  return getDisciplinas().filter(d => d.courseId === courseId);
}

// Students
export function getStudents(): StudentItem[] {
  try {
    return JSON.parse(localStorage.getItem(STUDENTS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveStudents(list: StudentItem[]) {
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(list));
}

export function upsertStudent(student: StudentItem) {
  const list = getStudents();
  const i = list.findIndex(s => s.id === student.id);
  if (i >= 0) list[i] = student; else list.push(student);
  saveStudents(list);
}

export function deleteStudent(id: string) {
  const list = getStudents().filter(s => s.id !== id);
  saveStudents(list);
}

// Questions
export function getQuestions(): QuestionItem[] {
  try {
    return JSON.parse(localStorage.getItem(QUESTIONS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveQuestions(list: QuestionItem[]) {
  localStorage.setItem(QUESTIONS_KEY, JSON.stringify(list));
}

export function upsertQuestion(question: QuestionItem) {
  const list = getQuestions();
  const i = list.findIndex(q => q.id === question.id);
  if (i >= 0) list[i] = question; else list.push(question);
  saveQuestions(list);
}

export function deleteQuestion(id: string) {
  const list = getQuestions().filter(q => q.id !== id);
  saveQuestions(list);
}

export function getQuestionsByDisciplina(disciplinaId: string): QuestionItem[] {
  return getQuestions().filter(q => q.disciplinaId === disciplinaId);
}

// Exams
export function getExams(): ExamItem[] {
  try {
    return JSON.parse(localStorage.getItem(EXAMS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveExams(list: ExamItem[]) {
  localStorage.setItem(EXAMS_KEY, JSON.stringify(list));
}

export function upsertExam(exam: ExamItem) {
  const list = getExams();
  const i = list.findIndex(e => e.id === exam.id);
  if (i >= 0) list[i] = exam; else list.push(exam);
  saveExams(list);
}

export function deleteExam(id: string) {
  const list = getExams().filter(e => e.id !== id);
  saveExams(list);
}

export function getExamsByDisciplina(disciplinaId: string): ExamItem[] {
  return getExams().filter(e => e.disciplinaId === disciplinaId);
}

// Turmas
export function getTurmas(): TurmaItem[] {
  try {
    return JSON.parse(localStorage.getItem(TURMAS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveTurmas(list: TurmaItem[]) {
  localStorage.setItem(TURMAS_KEY, JSON.stringify(list));
}

export function upsertTurma(turma: TurmaItem) {
  const list = getTurmas();
  const i = list.findIndex(t => t.id === turma.id);
  if (i >= 0) list[i] = turma; else list.push(turma);
  saveTurmas(list);
}

export function deleteTurma(id: string) {
  const list = getTurmas().filter(t => t.id !== id);
  saveTurmas(list);
}

export function getTurmasByCourse(courseId: string): TurmaItem[] {
  return getTurmas().filter(t => t.courseId === courseId);
}

export function getTurmasByDisciplina(disciplinaId: string): TurmaItem[] {
  return getTurmas().filter(t => t.disciplinaId === disciplinaId);
}

// Matricula/Desmatricula alunos em turmas
export function enrollStudentInTurma(studentId: string, turmaId: string) {
  const turma = getTurmas().find(t => t.id === turmaId);
  if (!turma) return false;
  
  if (!turma.studentIds.includes(studentId)) {
    turma.studentIds.push(studentId);
    upsertTurma(turma);
    
    // Atualiza o aluno também
    const student = getStudents().find(s => s.id === studentId);
    if (student) {
      student.turmaId = turmaId;
      student.courseId = turma.courseId;
      upsertStudent(student);
      
      // IMPORTANTE: Atualizar também o SystemUserItem se existir
      const users = getUsers();
      const userToUpdate = users.find(u => u.id === student.userId || u.username === `aluno.${student.name.toLowerCase().replace(/\s+/g, '.')}`);
      if (userToUpdate) {
        userToUpdate.turmaId = turmaId;
        userToUpdate.courseId = turma.courseId;
        upsertUser(userToUpdate);
        console.log(`✅ Aluno ${student.name} matriculado na turma ${turma.name} - Usuário atualizado!`);
      }
    }
  }
  return true;
}

export function unenrollStudentFromTurma(studentId: string, turmaId: string) {
  const turma = getTurmas().find(t => t.id === turmaId);
  if (!turma) return false;
  
  turma.studentIds = turma.studentIds.filter(id => id !== studentId);
  upsertTurma(turma);
  
  // Atualiza o aluno também
  const student = getStudents().find(s => s.id === studentId);
  if (student && student.turmaId === turmaId) {
    student.turmaId = undefined;
    upsertStudent(student);
    
    // IMPORTANTE: Atualizar também o SystemUserItem se existir
    const users = getUsers();
    const userToUpdate = users.find(u => u.id === student.userId || u.username === `aluno.${student.name.toLowerCase().replace(/\s+/g, '.')}`);
    if (userToUpdate) {
      userToUpdate.turmaId = undefined;
      upsertUser(userToUpdate);
      console.log(`✅ Aluno ${student.name} desmatriculado da turma ${turma.name} - Usuário atualizado!`);
    }
  }
  return true;
}

// Teachers
export function getTeachers(): TeacherItem[] {
  try {
    return JSON.parse(localStorage.getItem(TEACHERS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveTeachers(list: TeacherItem[]) {
  localStorage.setItem(TEACHERS_KEY, JSON.stringify(list));
}

export function upsertTeacher(teacher: TeacherItem) {
  const list = getTeachers();
  const i = list.findIndex(t => t.id === teacher.id);
  if (i >= 0) list[i] = teacher; else list.push(teacher);
  saveTeachers(list);
}

export function deleteTeacher(id: string) {
  const list = getTeachers().filter(t => t.id !== id);
  saveTeachers(list);
}

// Eventos relacionados a turmas
export function getEventsByTurma(turmaId: string): EventItem[] {
  return getEvents().filter(e => e.turmaId === turmaId);
}

export function getEventsByTeacher(teacherId: string): EventItem[] {
  return getEvents().filter(e => e.teacherId === teacherId);
}

// Função para garantir que sempre temos usuários de teste
export function createTestUsers() {
  const existingUsers = getUsers();
  
  // IDs fixos para garantir consistência
  const adsFixedCourseId = 'course_ads_fixed_id';
  const turmaAFixedId = 'turma_a_fixed_id';
  const turmaBFixedId = 'turma_b_fixed_id';
  
  // Usuários de teste que sempre devem existir
  const testUsers: SystemUserItem[] = [
    {
      id: uid('user'),
      username: 'admin',
      email: 'admin@escola.com',
      password: 'admin123',
      name: 'Administrador do Sistema',
      role: 'admin',
      permissions: getDefaultPermissions('admin'),
      department: 'TI',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: uid('user'),
      username: 'coord.joao',
      email: 'joao.coordenador@escola.com',
      password: 'coord123',
      name: 'João Silva - Coordenador',
      role: 'coordenador',
      permissions: getDefaultPermissions('coordenador'),
      department: 'Coordenação Acadêmica',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: uid('user'),
      username: 'func.maria',
      email: 'maria.funcionaria@escola.com',
      password: 'func123',
      name: 'Maria Santos - Funcionária',
      role: 'funcionario',
      permissions: getDefaultPermissions('funcionario'),
      department: 'Atendimento',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: uid('user'),
      username: 'sec.ana',
      email: 'ana.secretaria@escola.com',
      password: 'sec123',
      name: 'Ana Costa - Secretária',
      role: 'secretaria',
      permissions: getDefaultPermissions('secretaria'),
      department: 'Secretaria',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: uid('user'),
      username: 'teste',
      email: 'teste@escola.com',
      password: '1234',
      name: 'Usuário de Teste',
      role: 'admin',
      permissions: getDefaultPermissions('admin'),
      department: 'Teste',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    // Professores de teste
    {
      id: uid('user'),
      username: 'prof.joao',
      email: 'joao.silva@escola.com',
      password: 'prof123',
      name: 'Prof. João Silva',
      role: 'professor',
      permissions: getDefaultPermissions('professor'),
      department: 'Programação',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: uid('user'),
      username: 'prof.maria',
      email: 'maria.santos@escola.com',
      password: 'prof123',
      name: 'Profa. Maria Santos',
      role: 'professor',
      permissions: getDefaultPermissions('professor'),
      department: 'Banco de Dados',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: uid('user'),
      username: 'prof.carlos',
      email: 'carlos.oliveira@escola.com',
      password: 'prof123',
      name: 'Prof. Carlos Oliveira',
      role: 'professor',
      permissions: getDefaultPermissions('professor'),
      department: 'Programação',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: uid('user'),
      username: 'prof.ana',
      email: 'ana.costa@escola.com',
      password: 'prof123',
      name: 'Profa. Ana Costa',
      role: 'professor',
      permissions: getDefaultPermissions('professor'),
      department: 'Desenvolvimento Web',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    // ALUNOS DE TESTE - COM courseId e turmaId
    {
      id: 'user_joao_fixed_id',
      username: 'aluno.joao',
      email: 'joao.pedro@aluno.escola.comT',
      password: 'aluno123',
      name: 'João Pedro Silva',
      role: 'aluno',
      permissions: getDefaultPermissions('aluno'),
      department: 'ADS 2024.1',
      courseId: 'course_ads_fixed_id', // ID fixo do curso
      turmaId: 'turma_a_fixed_id',
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: 'user_maria_fixed_id',
      username: 'aluno.maria',
      email: 'maria.fernanda@aluno.escola.com',
      password: 'aluno123',
      name: 'Maria Fernanda Costa',
      role: 'aluno',
      permissions: getDefaultPermissions('aluno'),
      department: 'ADS 2024.1',
      courseId: adsFixedCourseId,
      turmaId: turmaAFixedId,
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    },
    {
      id: 'user_carlos_fixed_id',
      username: 'aluno.carlos',
      email: 'carlos.eduardo@aluno.escola.com',
      password: 'aluno123',
      name: 'Carlos Eduardo Santos',
      role: 'aluno',
      permissions: getDefaultPermissions('aluno'),
      department: 'ADS 2024.1',
      courseId: adsFixedCourseId,
      turmaId: turmaBFixedId,
      isActive: true,
      createdAt: Date.now(),
      createdBy: 'system'
    }
  ];

  // Filtrar usuários que ainda não existem
  const usersToAdd = testUsers.filter(testUser => 
    !existingUsers.some(existing => 
      existing.username === testUser.username || existing.email === testUser.email
    )
  );

  if (usersToAdd.length > 0) {
    const allUsers = [...existingUsers, ...usersToAdd];
    saveUsers(allUsers);
    console.log(`✅ Adicionados ${usersToAdd.length} usuários de teste`);
  }
}

// Initialize sample data if storage is empty
export function initializeSampleData() {
  // Sempre garantir que temos usuários de teste, mesmo que outros dados existam
  const existingUsers = getUsers();
  const hasAdminUser = existingUsers.some(u => u.username === 'admin');
  
  if (!hasAdminUser) {
    console.log('🔧 Criando usuários de teste...');
    createTestUsers();
  }

  // Inicializar dados da Secretaria
  if (typeof window !== 'undefined') {
    import('../features/secretaria/services/secretariaService').then(({ initializeSecretariaData }) => {
      initializeSecretariaData();
    });
  }

  // Check if we already have data
  if (getCourses().length > 0) return;

  console.log('🔧 Inicializando dados completos...');

  // Sample courses com ID fixo
  const sampleCourses: CourseItem[] = [
    {
      id: 'course_ads_fixed_id', // ID fixo para consistência
      name: 'Análise e Desenvolvimento de Sistemas',
      description: 'Curso superior de tecnologia focado em desenvolvimento de software',
      duration: 2400, // 2400 horas
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('course'),
      name: 'Administração',
      description: 'Curso de bacharelado em administração de empresas',
      duration: 3200,
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('course'),
      name: 'Engenharia de Software',
      description: 'Curso de engenharia focado em desenvolvimento de sistemas complexos',
      duration: 4000,
      status: 'ativo',
      createdAt: Date.now()
    }
  ];

  // Save sample courses
  saveCourses(sampleCourses);

  // Sample disciplines for the first course (ADS)
  const adsCourse = sampleCourses[0];
  const sampleDisciplinas: DisciplinaItem[] = [
    {
      id: uid('disc'),
      name: 'Programação I',
      description: 'Introdução à programação com Python',
      courseId: adsCourse.id,
      hours: 80,
      semester: 1,
      status: 'ativa',
      createdAt: Date.now()
    },
    {
      id: uid('disc'),
      name: 'Banco de Dados',
      description: 'Fundamentos de bancos de dados relacionais',
      courseId: adsCourse.id,
      hours: 60,
      semester: 2,
      status: 'ativa',
      createdAt: Date.now()
    },
    {
      id: uid('disc'),
      name: 'Desenvolvimento Web',
      description: 'HTML, CSS, JavaScript e frameworks modernos',
      courseId: adsCourse.id,
      hours: 100,
      semester: 3,
      status: 'ativa',
      createdAt: Date.now()
    },
    {
      id: uid('disc'),
      name: 'Engenharia de Software',
      description: 'Metodologias e boas práticas de desenvolvimento',
      courseId: adsCourse.id,
      hours: 80,
      semester: 4,
      status: 'ativa',
      createdAt: Date.now()
    }
  ];

  // Save sample disciplines
  saveDisciplinas(sampleDisciplinas);

  // Sample teachers
  const sampleTeachers: TeacherItem[] = [
    {
      id: uid('teacher'),
      name: 'Prof. João Silva',
      email: 'joao.silva@escola.com',
      phone: '(11) 99999-1111',
      specialties: [sampleDisciplinas[0].id, sampleDisciplinas[2].id], // Programação I e Dev Web
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('teacher'),
      name: 'Profa. Maria Santos',
      email: 'maria.santos@escola.com',
      phone: '(11) 99999-2222',
      specialties: [sampleDisciplinas[1].id, sampleDisciplinas[3].id], // BD e Eng. Software
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('teacher'),
      name: 'Prof. Carlos Oliveira',
      email: 'carlos.oliveira@escola.com',
      phone: '(11) 99999-3333',
      specialties: [sampleDisciplinas[0].id], // Programação I
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('teacher'),
      name: 'Profa. Ana Costa',
      email: 'ana.costa@escola.com',
      phone: '(11) 99999-4444',
      specialties: [sampleDisciplinas[1].id, sampleDisciplinas[2].id], // BD e Dev Web
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('teacher'),
      name: 'Prof. Pedro Almeida',
      email: 'pedro.almeida@escola.com',
      phone: '(11) 99999-5555',
      specialties: [sampleDisciplinas[3].id], // Eng. Software
      status: 'ativo',
      createdAt: Date.now()
    }
  ];

  saveTeachers(sampleTeachers);

  // Sample turmas com IDs fixos
  const sampleTurmas: TurmaItem[] = [
    {
      id: 'turma_a_fixed_id', // ID fixo para consistência
      name: 'ADS 2024.1 - Turma A',
      description: 'Turma matutina de Análise e Desenvolvimento de Sistemas',
      courseId: adsCourse.id,
      disciplinaId: sampleDisciplinas[0].id, // Programação I
      teacherId: sampleTeachers[0].id,
      startDate: new Date('2024-02-01').getTime(),
      endDate: new Date('2024-06-30').getTime(),
      maxStudents: 30,
      schedule: 'Segunda e Quarta 08h-11h',
      status: 'ativa',
      studentIds: [],
      createdAt: Date.now()
    },
    {
      id: 'turma_b_fixed_id', // ID fixo para consistência
      name: 'ADS 2024.1 - Turma B',
      description: 'Turma noturna de Análise e Desenvolvimento de Sistemas',
      courseId: adsCourse.id,
      disciplinaId: sampleDisciplinas[1].id, // Banco de Dados
      teacherId: sampleTeachers[1].id,
      startDate: new Date('2024-02-01').getTime(),
      endDate: new Date('2024-06-30').getTime(),
      maxStudents: 25,
      schedule: 'Terça e Quinta 19h-22h',
      status: 'ativa',
      studentIds: [],
      createdAt: Date.now()
    }
  ];

  saveTurmas(sampleTurmas);

  // Create sample rooms
  const sampleRooms: RoomItem[] = [
    {
      id: uid('room'),
      name: 'Sala 101',
      description: 'Sala de aula padrão com projetor',
      capacity: 40,
      type: 'sala',
      equipment: ['projetor', 'quadro branco', 'ar condicionado'],
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('room'),
      name: 'Lab de Informática',
      description: 'Laboratório com 20 computadores',
      capacity: 20,
      type: 'laboratorio',
      equipment: ['20 computadores', 'projetor', 'quadro digital', 'ar condicionado'],
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('room'),
      name: 'Auditório Principal',
      description: 'Auditório para eventos e palestras',
      capacity: 150,
      type: 'auditorio',
      equipment: ['sistema de som', 'projetor', 'tela grande', 'microfones'],
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('room'),
      name: 'Sala Virtual',
      description: 'Sala para aulas online',
      capacity: 50,
      type: 'online',
      equipment: ['plataforma digital', 'streaming'],
      status: 'ativo',
      createdAt: Date.now()
    }
  ];

  saveRooms(sampleRooms);

  // Sample students com IDs fixos para consistência
  const sampleStudents: StudentItem[] = [
    {
      id: 'user_joao_fixed_id',
      name: 'João Pedro Silva',
      email: 'joao.pedro@aluno.escola.com',
      courseId: adsCourse.id,
      turmaId: sampleTurmas[0].id,
      status: 'ativo',
      enrollmentDate: Date.now(),
      createdAt: Date.now(),
      userId: 'user_joao_fixed_id' // Link to login account - ID fixo
    },
    {
      id: uid('student'),
      name: 'Maria Fernanda Costa',
      email: 'maria.fernanda@aluno.escola.com',
      courseId: adsCourse.id,
      turmaId: sampleTurmas[0].id,
      status: 'ativo',
      enrollmentDate: Date.now(),
      createdAt: Date.now(),
      userId: 'user_maria_fixed_id' // Link to login account - ID fixo
    },
    {
      id: uid('student'),
      name: 'Carlos Eduardo Santos',
      email: 'carlos.eduardo@aluno.escola.com',
      courseId: adsCourse.id,
      turmaId: sampleTurmas[1].id,
      status: 'ativo',
      enrollmentDate: Date.now(),
      createdAt: Date.now(),
      userId: 'user_carlos_fixed_id' // Link to login account - ID fixo
    },
    {
      id: uid('student'),
      name: 'Ana Beatriz Oliveira',
      email: 'ana.beatriz@aluno.escola.com',
      courseId: adsCourse.id,
      turmaId: sampleTurmas[1].id,
      status: 'ativo',
      enrollmentDate: Date.now(),
      createdAt: Date.now()
    },
    {
      id: uid('student'),
      name: 'Felipe Henrique Lima',
      email: 'felipe.henrique@aluno.escola.com',
      courseId: adsCourse.id,
      turmaId: sampleTurmas[0].id,
      status: 'ativo',
      enrollmentDate: Date.now(),
      createdAt: Date.now()
    },
    {
      id: uid('student'),
      name: 'Larissa Moreira Ribeiro',
      email: 'larissa.moreira@aluno.escola.com',
      courseId: adsCourse.id,
      turmaId: sampleTurmas[1].id,
      status: 'ativo',
      enrollmentDate: Date.now(),
      createdAt: Date.now()
    }
  ];

  saveStudents(sampleStudents);

  // Update turmas with student IDs
  const updatedTurmas = sampleTurmas.map(turma => ({
    ...turma,
    studentIds: sampleStudents
      .filter(student => student.turmaId === turma.id)
      .map(student => student.id)
  }));

  saveTurmas(updatedTurmas);

  // Create sample materials for ADS course
  const sampleMaterials: MaterialItem[] = [
    {
      id: uid('material'),
      title: 'Introdução ao Python - Aula 01',
      description: 'Material introdutório sobre Python: variáveis, tipos de dados e estruturas básicas',
      url: 'https://example.com/python-intro.pdf',
      fileType: 'pdf',
      disciplinaId: sampleDisciplinas[0].id, // Programação I
      courseId: adsCourse.id,
      turmaId: sampleTurmas[0].id // Turma A
    },
    {
      id: uid('material'),
      title: 'Exercícios Python - Lista 01',
      description: 'Lista de exercícios práticos para iniciantes em Python',
      url: 'https://example.com/python-exercises.pdf',
      fileType: 'pdf',
      disciplinaId: sampleDisciplinas[0].id, // Programação I
      courseId: adsCourse.id,
      turmaId: sampleTurmas[0].id // Turma A
    },
    {
      id: uid('material'),
      title: 'Conceitos de Banco de Dados',
      description: 'Introdução aos conceitos fundamentais de banco de dados relacionais',
      url: 'https://example.com/bd-concepts.pdf',
      fileType: 'pdf',
      disciplinaId: sampleDisciplinas[1].id, // Banco de Dados
      courseId: adsCourse.id,
      turmaId: sampleTurmas[1].id // Turma B
    },
    {
      id: uid('material'),
      title: 'HTML e CSS Básico',
      description: 'Fundamentos do desenvolvimento web com HTML5 e CSS3',
      url: 'https://example.com/html-css.pdf',
      fileType: 'pdf',
      disciplinaId: sampleDisciplinas[2].id, // Desenvolvimento Web
      courseId: adsCourse.id,
      turmaId: sampleTurmas[0].id // Turma A
    },
    {
      id: uid('material'),
      title: 'Metodologias Ágeis - Scrum',
      description: 'Introdução ao framework Scrum e práticas ágeis',
      url: 'https://example.com/scrum-guide.pdf',
      fileType: 'pdf',
      disciplinaId: sampleDisciplinas[3].id, // Engenharia de Software
      courseId: adsCourse.id,
      turmaId: sampleTurmas[0].id // Turma A
    }
  ];

  saveMaterials(sampleMaterials);
  console.log('📚 Materiais de exemplo criados para o curso ADS');

  // Inicializar feriados e férias de exemplo
  if (!localStorage.getItem('school_holidays')) {
    const currentYear = new Date().getFullYear();
    const sampleHolidays = [
      {
        id: uid('holiday'),
        name: 'Natal',
        type: 'feriado' as const,
        startDate: `${currentYear}-12-25`,
        endDate: `${currentYear}-12-25`,
        description: 'Feriado de Natal',
        isRecurring: true,
        createdAt: Date.now(),
        createdBy: 'system'
      },
      {
        id: uid('holiday'),
        name: 'Ano Novo',
        type: 'feriado' as const,
        startDate: `${currentYear + 1}-01-01`,
        endDate: `${currentYear + 1}-01-01`,
        description: 'Feriado de Ano Novo',
        isRecurring: true,
        createdAt: Date.now(),
        createdBy: 'system'
      },
      {
        id: uid('holiday'),
        name: 'Férias de Julho',
        type: 'ferias' as const,
        startDate: `${currentYear}-07-01`,
        endDate: `${currentYear}-07-31`,
        description: 'Período de férias escolares de julho',
        isRecurring: true,
        createdAt: Date.now(),
        createdBy: 'system'
      },
      {
        id: uid('holiday'),
        name: 'Férias de Dezembro/Janeiro',
        type: 'ferias' as const,
        startDate: `${currentYear}-12-15`,
        endDate: `${currentYear + 1}-01-31`,
        description: 'Período de férias de final de ano',
        isRecurring: true,
        createdAt: Date.now(),
        createdBy: 'system'
      }
    ];
    
    localStorage.setItem('school_holidays', JSON.stringify(sampleHolidays));
    console.log('🏖️ Feriados e férias de exemplo inicializados');
  }

  console.log('Sample data initialized successfully!');
}

// Rooms Management
export function getRooms(): RoomItem[] {
  try {
    return JSON.parse(localStorage.getItem(ROOMS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveRooms(list: RoomItem[]) {
  localStorage.setItem(ROOMS_KEY, JSON.stringify(list));
}

export function upsertRoom(room: RoomItem) {
  const list = getRooms();
  const i = list.findIndex(r => r.id === room.id);
  if (i >= 0) list[i] = room; else list.push(room);
  saveRooms(list);
}

export function deleteRoom(id: string) {
  const list = getRooms().filter(r => r.id !== id);
  saveRooms(list);
}

// Student-Disciplina Enrollment Management
export function getStudentDisciplinas(): StudentDisciplinaItem[] {
  try {
    return JSON.parse(localStorage.getItem(STUDENT_DISCIPLINAS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveStudentDisciplinas(list: StudentDisciplinaItem[]) {
  localStorage.setItem(STUDENT_DISCIPLINAS_KEY, JSON.stringify(list));
}

export function enrollStudentInDisciplina(studentId: string, disciplinaId: string, turmaId: string): boolean {
  const enrollments = getStudentDisciplinas();
  
  // Verificar se já está matriculado nesta disciplina
  const existing = enrollments.find(e => 
    e.studentId === studentId && 
    e.disciplinaId === disciplinaId && 
    e.status === 'ativo'
  );
  
  if (existing) {
    return false; // Já matriculado
  }

  const newEnrollment: StudentDisciplinaItem = {
    id: uid('enrollment'),
    studentId,
    disciplinaId,
    turmaId,
    enrollmentDate: Date.now(),
    status: 'ativo',
    createdAt: Date.now()
  };

  enrollments.push(newEnrollment);
  saveStudentDisciplinas(enrollments);
  
  return true;
}

export function unenrollStudentFromDisciplina(studentId: string, disciplinaId: string) {
  const enrollments = getStudentDisciplinas();
  const updated = enrollments.map(e => 
    e.studentId === studentId && e.disciplinaId === disciplinaId
      ? { ...e, status: 'trancado' as const }
      : e
  );
  saveStudentDisciplinas(updated);
}

export function getStudentEnrollments(studentId: string): StudentDisciplinaItem[] {
  return getStudentDisciplinas().filter(e => e.studentId === studentId);
}

export function getDisciplinaEnrollments(disciplinaId: string): StudentDisciplinaItem[] {
  return getStudentDisciplinas().filter(e => e.disciplinaId === disciplinaId && e.status === 'ativo');
}

// Room Conflict Detection
export function checkRoomConflict(roomId: string, start: number, end: number, excludeEventId?: string): EventItem[] {
  const events = getEvents();
  return events.filter(event => {
    if (excludeEventId && event.id === excludeEventId) return false;
    if (event.roomId !== roomId) return false;
    if (event.status === 'cancelado') return false;
    
    // Verificar sobreposição de horários
    return (start < event.end && end > event.start);
  });
}

// Teacher Scheduling Conflict Detection
export function checkTeacherConflict(teacherId: string, start: number, end: number, excludeEventId?: string): EventItem[] {
  const events = getEvents();
  return events.filter(event => {
    if (excludeEventId && event.id === excludeEventId) return false;
    if (event.teacherId !== teacherId) return false;
    if (event.status === 'cancelado') return false;
    
    // Verificar sobreposição de horários
    return (start < event.end && end > event.start);
  });
}

// Enhanced Event Conflict Detection
export function getEventConflicts(event: Partial<EventItem> & { start: number; end: number }): {
  teacherConflicts: EventItem[];
  roomConflicts: EventItem[];
  hasConflicts: boolean;
} {
  const teacherConflicts = event.teacherId 
    ? checkTeacherConflict(event.teacherId, event.start, event.end, event.id)
    : [];
    
  const roomConflicts = event.roomId 
    ? checkRoomConflict(event.roomId, event.start, event.end, event.id)
    : [];

  return {
    teacherConflicts,
    roomConflicts,
    hasConflicts: teacherConflicts.length > 0 || roomConflicts.length > 0
  };
}

// Sistema de Usuários
export function getUsers(): SystemUserItem[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveUsers(list: SystemUserItem[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(list));
}

export function upsertUser(user: SystemUserItem) {
  const list = getUsers();
  const i = list.findIndex(u => u.id === user.id);
  if (i >= 0) list[i] = user; else list.push(user);
  saveUsers(list);
  
  // Se é o usuário atual sendo editado, atualizar também o currentUser
  const currentUserStr = localStorage.getItem('currentUser');
  const currentUsername = localStorage.getItem('username');
  
  let shouldUpdate = false;
  
  if (currentUserStr) {
    try {
      const currentUser = JSON.parse(currentUserStr);
      if (currentUser.id === user.id) {
        shouldUpdate = true;
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }
  
  // Também verificar por username se não encontrou por ID
  if (!shouldUpdate && currentUsername === user.username) {
    shouldUpdate = true;
  }
  // Também verificar por userId salvo no login
  const loggedUserId = localStorage.getItem('userId');
  if (!shouldUpdate && loggedUserId && loggedUserId === user.id) {
    shouldUpdate = true;
  }
  
  if (shouldUpdate) {
    const sanitized = sanitizeUserForStorage(user as unknown as Record<string, unknown>);
    safeSetItem('currentUser', JSON.stringify(sanitized));
  }

  // Sincronizar usuário aluno para a lista de alunos (fonte única: Usuários)
  if (user.role === 'aluno') {
    syncUserToStudent(user);
  }
  
  // Sincronizar usuário professor para a lista de professores (fonte única: Usuários)
  if (user.role === 'professor') {
    syncUserToTeacher(user);
  }
}

export function deleteUser(id: string) {
  const list = getUsers().filter(u => u.id !== id);
  saveUsers(list);
  // Remover aluno vinculado (mesma fonte: usuário)
  const students = getStudents().filter(s => s.userId !== id);
  saveStudents(students);
  // Remover professor vinculado (mesma fonte: usuário)
  const teachers = getTeachers().filter(t => t.userId !== id);
  saveTeachers(teachers);
}

/** Sincroniza um usuário com role=aluno para a lista de alunos (StudentItem). Fonte única: Usuários. */
export function syncUserToStudent(user: SystemUserItem): void {
  if (user.role !== 'aluno') return;
  const students = getStudents();
  const idx = students.findIndex(s => s.userId === user.id);
  const status = user.isActive ? 'ativo' : 'inativo';
  const studentRecord: StudentItem = {
    id: idx >= 0 ? students[idx].id : uid('student'),
    name: user.name,
    email: user.email,
    phone: user.phone,
    courseId: user.courseId,
    courseIds: user.courseIds || (user.courseId ? [user.courseId] : []),
    turmaId: user.turmaId,
    userId: user.id,
    status: status as StudentItem['status'],
    enrollmentDate: idx >= 0 ? students[idx].enrollmentDate : Date.now(),
    createdAt: idx >= 0 ? students[idx].createdAt : Date.now(),
    enrolledDisciplinas: user.enrolledDisciplinas ?? (idx >= 0 ? students[idx].enrolledDisciplinas : undefined),
    materialsAccess: user.materialsAccess ?? (idx >= 0 ? students[idx].materialsAccess : true),
    materialsBlockMessage: user.materialsBlockMessage ?? (idx >= 0 ? students[idx].materialsBlockMessage : undefined)
  };
  if (idx >= 0) students[idx] = studentRecord;
  else students.push(studentRecord);
  saveStudents(students);
}

/** Sincroniza um usuário com role=professor para a lista de professores (TeacherItem). Fonte única: Usuários. */
export function syncUserToTeacher(user: SystemUserItem): void {
  if (user.role !== 'professor') return;
  const teachers = getTeachers();
  const idx = teachers.findIndex(t => t.userId === user.id);
  const status = user.isActive ? 'ativo' : 'inativo';
  const teacherRecord: TeacherItem = {
    id: idx >= 0 ? teachers[idx].id : uid('teacher'),
    userId: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    specialties: idx >= 0 ? teachers[idx].specialties : [], // Manter especialidades existentes
    status: status as TeacherItem['status'],
    createdAt: idx >= 0 ? teachers[idx].createdAt : Date.now()
  };
  if (idx >= 0) teachers[idx] = teacherRecord;
  else teachers.push(teacherRecord);
  saveTeachers(teachers);
  console.log(`✅ Professor sincronizado: ${user.name} (userId: ${user.id})`);
}

/** Busca professor pelo ID do usuário logado (userId) */
export function getTeacherByUserId(userId: string): TeacherItem | null {
  const teachers = getTeachers();
  return teachers.find(t => t.userId === userId) || null;
}

// Definir permissões padrão por role
export function getDefaultPermissions(role: UserRole): UserPermission[] {
  switch (role) {
    case 'admin':
      return [
        'users_manage', 'courses_manage', 'students_manage', 'teachers_manage',
        'schedule_manage', 'materials_manage', 'exams_manage', 'rooms_manage',
        'reports_view', 'financial_manage', 'students_view', 'schedule_view',
        'materials_view', 'courses_view', 'sales_refund', 'delete_professionals',
        'delete_patients', 'delete_appointments', 'delete_movements', 'delete_categories',
        'delete_students', 'delete_courses', 'delete_disciplines', 'delete_classes',
        'delete_rooms', 'delete_materials', 'delete_exams', 'student_preview',
        'secretaria_manage', 'holidays_manage', 'delete_holidays', 'products_edit',
        'products_delete', 'professionals_edit', 'professionals_delete', 'config_escola'
      ];
    
    case 'coordenador':
      return [
        'courses_manage', 'students_manage', 'teachers_manage', 'schedule_manage',
        'materials_manage', 'exams_manage', 'rooms_manage', 'reports_view',
        'students_view', 'schedule_view', 'materials_view', 'courses_view',
        'delete_materials', 'delete_disciplines',
        'financial_manage',
      ];
    
    case 'funcionario':
      return [
        'students_manage', 'schedule_view', 'materials_view', 'courses_view',
        'students_view', 'reports_view', 'financial_manage',
      ];
    
    case 'secretaria':
      return [
        'students_manage', 'schedule_manage', 'rooms_manage', 'students_view',
        'schedule_view', 'materials_view', 'courses_view', 'secretaria_manage',
        'products_edit', 'products_delete', 'financial_manage',
      ];
    
    case 'professor':
      return [
        'schedule_view', 'materials_manage', 'materials_view', 'students_view'
      ];
    
    case 'aluno':
      return [
        'schedule_view', 'materials_view', 'exams_view'
      ];
    
    default:
      return ['schedule_view', 'materials_view'];
  }
}

// Verificar se usuário tem permissão
export function userHasPermission(user: SystemUserItem, permission: UserPermission): boolean {
  return user.permissions.includes(permission);
}

// Verificar se usuário atual tem permissão
export function currentUserHasPermission(permission: UserPermission): boolean {
  try {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (!currentUser.id) return false;
    const perms = currentUser.permissions;
    const roleForDefaults = toCanonicalUserRole(currentUser.role) as UserRole;
    const list = Array.isArray(perms) && perms.length > 0 ? perms : getDefaultPermissions(roleForDefaults);
    return list.includes(permission);
  } catch {
    return false;
  }
}

// Obter usuário atual
export function getCurrentUser(): SystemUserItem | null {
  try {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    return currentUser.id ? currentUser : null;
  } catch {
    return null;
  }
}

export function setCurrentUser(user: SystemUserItem): void {
  const sanitized = sanitizeUserForStorage(user as unknown as Record<string, unknown>);
  safeSetItem('currentUser', JSON.stringify(sanitized));
}

// Validar login (versão simples)
export function validateLogin(username: string, password: string): SystemUserItem | null {
  const users = getUsers();
  const user = users.find(u => 
    (u.username === username || u.email === username) && 
    u.password === password && 
    u.isActive
  );
  
  if (user) {
    // Atualizar último login
    user.lastLogin = Date.now();
    upsertUser(user);
  }
  
  return user || null;
}

// Verificar se username/email já existe
export function checkUserExists(username: string, email: string, excludeId?: string): boolean {
  const users = getUsers();
  return users.some(u => 
    u.id !== excludeId && 
    (u.username === username || u.email === email)
  );
}

// Função para criar novo usuário no sistema (via painel administrativo)
export function createNewUser(userData: {
  username: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  phone?: string;
  department?: string;
  courseId?: string; // Para alunos - curso principal
  courseIds?: string[]; // Para alunos - múltiplos cursos
  turmaId?: string;  // Para alunos
  enrolledDisciplinas?: string[]; // Para alunos
}, createdBy: string = 'admin'): SystemUserItem {
  
  // Verificar se já existe
  if (checkUserExists(userData.username, userData.email)) {
    throw new Error('Username ou email já existe no sistema');
  }
  
  const newUser: SystemUserItem = {
    id: uid('user'),
    username: userData.username,
    email: userData.email,
    password: userData.password,
    name: userData.name,
    role: userData.role,
    permissions: getDefaultPermissions(userData.role),
    phone: userData.phone,
    department: userData.department,
    isActive: true,
    createdAt: Date.now(),
    createdBy
  };
  
  // Se é aluno, adicionar dados acadêmicos e sempre sincronizar com lista de alunos (fonte única: Usuários)
  if (userData.role === 'aluno') {
    newUser.courseId = userData.courseId;
    newUser.courseIds = userData.courseIds || (userData.courseId ? [userData.courseId] : []);
    newUser.turmaId = userData.turmaId;
    newUser.enrolledDisciplinas = userData.enrolledDisciplinas;
  }

  // Salvar usuário
  upsertUser(newUser);

  // Sincronizar aluno para a lista de alunos (para aparecer em Gestão de Alunos e em turmas/materiais)
  if (userData.role === 'aluno') {
    syncUserToStudent(newUser);
    if (userData.enrolledDisciplinas && userData.enrolledDisciplinas.length > 0) {
      const students = getStudents();
      const s = students.find(st => st.userId === newUser.id);
      if (s) {
        s.enrolledDisciplinas = userData.enrolledDisciplinas;
        saveStudents(students);
      }
    }
  }
  
  // Sincronizar professor para a lista de professores (para planejamento de aulas)
  if (userData.role === 'professor') {
    syncUserToTeacher(newUser);
  }
  
  console.log(`✅ Usuário ${userData.role} criado: ${userData.username}`);
  return newUser;
}

// Sistema de Log de Acessos
export type AccessLogItem = {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  resource: string;
  timestamp: number;
  ip?: string;
  userAgent?: string;
};

const ACCESS_LOG_KEY = 'accessLog';

// Persiste no Supabase (fire-and-forget) para não perder ao limpar localStorage
function persistAccessLogToSupabase(userId: string, userName: string, userRole: string, action: string, resource: string) {
  import('./supabaseService').then(({ insertAccessLog }) => {
    insertAccessLog(userId, userName, userRole, action, resource).catch(() => {});
  });
}

export function getAccessLogs(): AccessLogItem[] {
  try {
    return JSON.parse(localStorage.getItem(ACCESS_LOG_KEY) || '[]');
  } catch {
    return [];
  }
}

export type GestaoAuditAction = 'Criação' | 'Edição' | 'Exclusão' | 'Visualização';

/**
 * Auditoria da gestão: grava em access_logs (e localStorage) com ação + módulo + detalhe legível.
 * Use após salvar/excluir com sucesso para aparecer em "Últimos Acessos".
 */
export function logGestaoAuditoria(action: GestaoAuditAction, modulo: string, detalhe: string): void {
  const user = getCurrentUser();
  if (!user?.id) return;
  const name = (user.name || (user as { username?: string }).username || 'Usuário').trim() || 'Usuário';
  const role = toCanonicalUserRole(user.role) || user.role || 'funcionario';
  const mod = modulo.replace(/\s+/g, ' ').trim();
  let det = detalhe.replace(/\s+/g, ' ').trim();
  const maxTotal = 480;
  const sep = ' — ';
  if (mod.length + sep.length + det.length > maxTotal) {
    det = `${det.slice(0, Math.max(0, maxTotal - mod.length - sep.length - 1))}…`;
  }
  const resource = `${mod}${sep}${det}`;
  logAccess(user.id, name, role, action, resource);
}

export function logAccess(userId: string, userName: string, userRole: string, action: string, resource: string) {
  const logs = getAccessLogs();
  const newLog: AccessLogItem = {
    id: uid('log'),
    userId,
    userName,
    userRole,
    action,
    resource,
    timestamp: Date.now(),
    ip: '127.0.0.1', // Simulado para localhost
    userAgent: navigator.userAgent,
  };
  
  logs.unshift(newLog); // Adiciona no início da lista
  
  // Manter apenas os últimos 100 logs para não sobrecarregar o localStorage
  if (logs.length > 100) {
    logs.splice(100);
  }
  
  localStorage.setItem(ACCESS_LOG_KEY, JSON.stringify(logs));
  persistAccessLogToSupabase(userId, userName, userRole, action, resource);
}

export function getRecentAccessLogs(limit: number = 10): AccessLogItem[] {
  return getAccessLogs().slice(0, limit);
}

export function clearAccessLogs() {
  localStorage.removeItem(ACCESS_LOG_KEY);
}

// Função para buscar estudante pelo userId
export function getStudentByUserId(userId: string): StudentItem | null {
  const students = getStudents();
  return students.find(s => s.userId === userId) || null;
}

// Função para validar se um usuário é um estudante e obter seus dados
export function validateStudentUser(user: SystemUserItem): { student: StudentItem | null; isLinked: boolean } {
  if (user.role !== 'aluno') {
    return { student: null, isLinked: false };
  }
  
  const student = getStudentByUserId(user.id);
  return { 
    student, 
    isLinked: !!student 
  };
}

// Função nova: Buscar materiais usando dados diretamente do usuário
export function getMaterialsByUser(user: SystemUserItem): MaterialItem[] {
  const materials = getMaterials();
  
  // Se o usuário não é aluno, retorna todos os materiais (para staff)
  if (user.role !== 'aluno') {
    return materials;
  }
  
  // Se é aluno, filtra pelos dados do usuário (courseId, turmaId)
  if (!user.courseId && !user.turmaId) {
    console.warn('⚠️ Usuário aluno sem courseId/turmaId definidos:', user.username);
    return [];
  }
  
  return materials.filter(material => {
    // Filtrar por curso se especificado no material
    if (material.courseId && user.courseId && material.courseId !== user.courseId) {
      return false;
    }
    
    // Filtrar por turma se especificado no material
    if (material.turmaId && user.turmaId && material.turmaId !== user.turmaId) {
      return false;
    }
    
    return true;
  });
}

// Função nova: Buscar disciplinas de um aluno
export function getDisciplinasByStudent(user: SystemUserItem): DisciplinaItem[] {
  if (user.role !== 'aluno') {
    return getDisciplinas(); // Staff vê todas
  }
  
  // Primeiro tentar usar enrolledDisciplinas do StudentItem
  const student = getStudentByUserId(user.id);
  if (student && student.enrolledDisciplinas && student.enrolledDisciplinas.length > 0) {
    const allDisciplinas = getDisciplinas();
    return allDisciplinas.filter(d => student.enrolledDisciplinas!.includes(d.id));
  }
  
  // Fallback: usar disciplinas do curso
  if (user.courseId) {
    return getDisciplinasByCourse(user.courseId);
  }
  
  console.warn('⚠️ Aluno sem disciplinas definidas:', user.username);
  return [];
}

// Função nova: Verificar se aluno tem acesso a uma disciplina
export function studentHasDisciplina(user: SystemUserItem, disciplinaId: string): boolean {
  if (user.role !== 'aluno') {
    return true; // Staff tem acesso a tudo
  }
  
  const student = getStudentByUserId(user.id);
  if (student && student.enrolledDisciplinas) {
    return student.enrolledDisciplinas.includes(disciplinaId);
  }
  
  // Fallback: verificar se a disciplina pertence ao curso do aluno
  if (user.courseId) {
    const disciplina = getDisciplinas().find(d => d.id === disciplinaId);
    return disciplina?.courseId === user.courseId;
  }
  
  return false;
}

// ========== SISTEMA DE PROVAS POR TURMA ==========

// Tipos para o sistema de provas dinâmicas
export type TurmaExamItem = {
  id: string;
  turmaId: string;
  examTitle: string;
  disciplinaId: string;
  questionCount: number;
  totalPoints: number;
  duration: number; // em minutos
  startDate: number;
  endDate: number;
  status: 'agendada' | 'em-andamento' | 'finalizada';
  createdAt: number;
};

export type StudentAnswerItem = {
  id: string;
  turmaExamId: string;
  studentId: string;
  studentUserId: string;
  answers: number[]; // índices das respostas escolhidas
  score: number;
  completedAt: number;
  attempt: number; // 1, 2, ou 3 (recuperação)
};

/** @deprecated Provas por turma ficam no Supabase (tabela turma_exams). Use getTurmaExamsFromSupabase/getAllTurmaExams do supabaseService. */
export function getTurmaExams(): TurmaExamItem[] {
  try {
    return JSON.parse(localStorage.getItem('turma_exams') || '[]');
  } catch {
    return [];
  }
}

/** @deprecated Salvar no Supabase via upsertTurmaExamSupabase (supabaseService). */
export function saveTurmaExams(list: TurmaExamItem[]) {
  localStorage.setItem('turma_exams', JSON.stringify(list));
}

// Buscar provas da turma de um aluno específico
export function getTurmaExamsByStudent(user: SystemUserItem): TurmaExamItem[] {
  if (user.role !== 'aluno' || !user.turmaId) {
    return [];
  }
  
  const turmaExams = getTurmaExams();
  
  return turmaExams.filter(exam => {
    // Filtrar apenas provas da turma do aluno
    if (exam.turmaId !== user.turmaId) return false;
    
    // Mostrar provas agendadas, em andamento ou finalizadas
    return true;
  });
}

// Verificar se uma prova está disponível para o aluno fazer agora
export function isExamAvailable(exam: TurmaExamItem): boolean {
  const now = Date.now();
  return exam.status === 'agendada' && now >= exam.startDate && now <= exam.endDate;
}

// Buscar respostas de um aluno para uma prova específica
export function getStudentAnswers(): StudentAnswerItem[] {
  try {
    return JSON.parse(localStorage.getItem('student_answers') || '[]');
  } catch {
    return [];
  }
}

export function saveStudentAnswers(list: StudentAnswerItem[]) {
  localStorage.setItem('student_answers', JSON.stringify(list));
}

// Buscar tentativas de um aluno em uma prova específica
export function getStudentExamAttempts(studentUserId: string, turmaExamId: string): StudentAnswerItem[] {
  const answers = getStudentAnswers();
  return answers.filter(a => a.studentUserId === studentUserId && a.turmaExamId === turmaExamId);
}

// Salvar resposta de um aluno
export function saveStudentExamAnswer(answer: StudentAnswerItem) {
  const answers = getStudentAnswers();
  answers.push(answer);
  saveStudentAnswers(answers);
}

// Gerar questões aleatórias para uma prova
export function generateExamQuestions(disciplinaId: string, questionCount: number, usedQuestionIds: string[] = []): QuestionItem[] {
  const allQuestions = getQuestionsByDisciplina(disciplinaId);
  const availableQuestions = allQuestions.filter(q => !usedQuestionIds.includes(q.id));
  
  if (availableQuestions.length < questionCount) {
    console.warn(`⚠️ Apenas ${availableQuestions.length} questões disponíveis, solicitado: ${questionCount}`);
    return availableQuestions;
  }
  
  // Embaralhar e selecionar
  const shuffled = [...availableQuestions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, questionCount);
}

// Calcular nota da prova
export function calculateExamScore(questions: QuestionItem[], answers: number[]): number {
  let correctAnswers = 0;
  
  questions.forEach((question, index) => {
    if (question.type === 'multiple' && answers[index] === question.correctAnswer) {
      correctAnswers++;
    }
  });
  
  return questions.length > 0 ? Math.round((correctAnswers / questions.length) * 10 * 100) / 100 : 0;
}
