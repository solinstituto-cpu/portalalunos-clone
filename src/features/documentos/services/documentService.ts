// =============================================
// SERVIÇO DE DOCUMENTOS
// =============================================

import { supabase } from '../../../lib/supabase';
import {
  getStudent,
  getProvaGradeForStudentDisciplina,
  normalizeEnrollmentProgramTypeId,
  normalizeEnrollmentAttendanceTypeId,
} from '../../../lib/supabaseService';
import type { GradeItem, StudentItem } from '../../../lib/supabaseService';
import {
  calculateStudentGrade,
  filterManualProvaGradesForDisciplina,
  pickManualProvaScoreFromLoadedGrades,
  mergeStudentGradeSummaryWithManualProva,
} from '../../exercicios/services/practicalGradeService';
import type {
  DocumentType,
  SchoolSettings,
  EventTypeConfig,
  AgendaStatusConfig,
  EnrollmentProgramTypeConfig,
  StudentExtraData,
  GeneratedDocument,
  CarteirinhaData,
  BoletimData,
  HistoricoData,
  DeclaracaoData,
  DeclaracaoMatriculaPosData,
  CertifyingInstitution,
  DeclaracaoMatriculaPosTemplateConfig,
  AtestadoFrequenciaData,
  ContratoData,
  ContractTemplate,
  FichaMatriculaData,
  TermoQuitacaoData,
  RequerimentoCancelamentoData,
  RequerimentoCancelamentoOverrides,
  TermoTrancamentoData,
  TermoTrancamentoOverrides,
  AutorizacaoImagemData,
  DeclaracaoConclusaoData,
  CertificadoConclusaoData,
  ListaChamadaData,
  PlanoEstudosData,
  GradeHorariosData,
  FichaCadastralData,
  GradeCursoData,
  DiarioClasseData,
  DocumentCategoryConfig,
} from '../types';
import { DEFAULT_ENROLLMENT_ATTENDANCE_TYPES, DEFAULT_ENROLLMENT_PROGRAM_TYPES } from '../types';

const CONTRACT_TEMPLATES_KEY = 'contract_templates';
const SUPABASE_PAGE_SIZE = 1000;

const MESES_EXTENSO = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function formatRequerimentoDateBr(isoOrDate: string | undefined): string {
  if (!isoOrDate) return '';
  const raw = String(isoOrDate).slice(0, 10);
  const [y, m, d] = raw.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
}

// Interfaces auxiliares para Supabase
interface SupabaseUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  photo_url?: string;
  course_id?: string;
  turma_id?: string;
  created_at: string;
}

interface SupabaseCourse {
  id: string;
  name: string;
  duration_months?: number;
  workload_hours?: number | null;
  semester_count?: number | null;
  numero_semestres?: number | null;
  total_classes?: number | null;
  quantidade_aulas?: number | null;
}

interface SupabaseTurma {
  id: string;
  name: string;
  course_id?: string;
  shift?: string;
  disciplina_id?: string;
  disciplina_ids?: string[];
}

interface SupabaseDisciplina {
  id: string;
  name: string;
  course_id: string;
  description?: string;
  hours?: number;
  semester?: number;
}

interface SupabaseGrade {
  id: string;
  student_id: string;
  disciplina_id: string;
  exam_id?: string | null;
  course_id?: string | null;
  score?: number;
  created_at?: string;
  updated_at?: string;
}

interface SupabaseAttendance {
  id: string;
  user_id: string;
  disciplina_id?: string;
  status: string;
}

interface SupabaseTeacher {
  id: string;
  name: string;
  specialties?: string[];
}

// =============================================
// CONFIGURAÇÕES DA ESCOLA
// =============================================

const DEFAULT_EVENT_TYPES: EventTypeConfig[] = [
  { value: 'presencial', label: 'Presencial', hasLink: false, hasRoom: true },
  { value: 'online', label: 'Online', hasLink: true, hasRoom: false },
  { value: 'hibrido', label: 'Híbrido', hasLink: true, hasRoom: true },
];
const DEFAULT_AGENDA_EVENT_STATUSES: AgendaStatusConfig[] = [
  { value: 'pendente', label: 'Não definido', color: '#94a3b8' },
  { value: 'agendado', label: 'Agendada', color: '#f59e0b' },
  { value: 'concluido', label: 'Aula dada', color: '#16a34a' },
  { value: 'cancelado', label: 'Cancelada', color: '#ef4444' },
];

function normalizeEventType(t: EventTypeConfig): EventTypeConfig {
  const hasRoom = t.hasRoom !== undefined ? t.hasRoom : (t.value !== 'online');
  return { ...t, hasRoom };
}

function parseEventTypes(raw: unknown): EventTypeConfig[] {
  if (Array.isArray(raw)) return (raw as EventTypeConfig[]).map(normalizeEventType);
  if (typeof raw === 'string') {
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? (arr as EventTypeConfig[]).map(normalizeEventType) : DEFAULT_EVENT_TYPES;
    } catch { return DEFAULT_EVENT_TYPES; }
  }
  return DEFAULT_EVENT_TYPES;
}

function parseAgendaEventStatuses(raw: unknown): AgendaStatusConfig[] {
  let arr: unknown[] | null = null;
  if (Array.isArray(raw)) arr = raw;
  else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      arr = Array.isArray(parsed) ? parsed : null;
    } catch {
      arr = null;
    }
  }
  if (!arr) return DEFAULT_AGENDA_EVENT_STATUSES;
  const out: AgendaStatusConfig[] = [];
  const seen = new Set<string>();
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const value = String(o.value || '').trim().toLowerCase().replace(/\s+/g, '_');
    const label = String(o.label || '').trim();
    const color = String(o.color || '').trim();
    if (!value || !label || seen.has(value)) continue;
    seen.add(value);
    out.push({ value, label, color: /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#64748b' });
  }
  for (const base of DEFAULT_AGENDA_EVENT_STATUSES) {
    if (!out.some((s) => s.value === base.value)) out.push(base);
  }
  return out;
}

const HEX6 = /^#[0-9A-Fa-f]{6}$/;

function normalizeEnrollmentProgramTypeConfig(x: unknown): EnrollmentProgramTypeConfig | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const id = typeof o.id === 'string' && o.id.trim() ? o.id.trim() : '';
  const name = typeof o.name === 'string' && o.name.trim() ? o.name.trim() : '';
  let color = typeof o.color === 'string' && o.color.trim() ? o.color.trim() : '#64748b';
  if (!HEX6.test(color)) color = '#64748b';
  if (!id || !name) return null;
  return { id, name, color };
}

/** Lê o campo bruto (array ou JSON string) da escola. */
export function parseEnrollmentProgramTypesField(raw: unknown): EnrollmentProgramTypeConfig[] {
  let arr: unknown[] | null = null;
  if (Array.isArray(raw)) arr = raw;
  else if (typeof raw === 'string') {
    try {
      const p = JSON.parse(raw);
      arr = Array.isArray(p) ? p : null;
    } catch {
      arr = null;
    }
  }
  if (!arr) return [];
  const out: EnrollmentProgramTypeConfig[] = [];
  for (const item of arr) {
    const n = normalizeEnrollmentProgramTypeConfig(item);
    if (n) out.push(n);
  }
  return out;
}

/** Remove duplicados e itens inválidos mantendo a ordem de entrada. */
export function dedupeEnrollmentTypeConfig(list: EnrollmentProgramTypeConfig[]): EnrollmentProgramTypeConfig[] {
  const out: EnrollmentProgramTypeConfig[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

/** Lista efetiva para UI (nunca vazia: cai no padrão Curso livre / Pós). */
export function resolveEnrollmentProgramTypes(settings: SchoolSettings | null | undefined): EnrollmentProgramTypeConfig[] {
  const list = parseEnrollmentProgramTypesField(settings?.enrollment_program_types as unknown);
  return dedupeEnrollmentTypeConfig(list.length > 0 ? list : [...DEFAULT_ENROLLMENT_PROGRAM_TYPES]);
}

/** Lista efetiva para UI (nunca vazia: cai no padrão Presencial/Online/Híbrido). */
export function resolveEnrollmentAttendanceTypes(settings: SchoolSettings | null | undefined): EnrollmentProgramTypeConfig[] {
  const list = parseEnrollmentProgramTypesField(settings?.enrollment_attendance_types as unknown);
  return dedupeEnrollmentTypeConfig(list.length > 0 ? list : [...DEFAULT_ENROLLMENT_ATTENDANCE_TYPES]);
}

/** Rótulo e cor para um ID de modalidade (ex.: selo na turma). */
export function enrollmentProgramDisplayForId(
  id: string | null | undefined,
  types: EnrollmentProgramTypeConfig[]
): { label: string; color: string } {
  const nid = normalizeEnrollmentProgramTypeId(id);
  const c = types.find((t) => t.id === nid);
  if (c) return { label: c.name, color: c.color };
  return { label: nid, color: '#94a3b8' };
}

export async function getSchoolSettings(): Promise<SchoolSettings | null> {
  const { data, error } = await supabase
    .from('school_settings')
    .select('*')
    .single();
  
  if (error) {
    console.error('Erro ao buscar configurações da escola:', error);
    return null;
  }
  if (!data) return null;
  const normalized: SchoolSettings = { ...data } as SchoolSettings;
  normalized.event_types = parseEventTypes(data.event_types);
  normalized.agenda_event_statuses = parseAgendaEventStatuses(
    (data as { agenda_event_statuses?: unknown }).agenda_event_statuses
  );
  if (normalized.agenda_start_hour == null) normalized.agenda_start_hour = 7;
  if (normalized.agenda_end_hour == null) normalized.agenda_end_hour = 22;
  if (normalized.period_label == null) normalized.period_label = 'Semestre';
  if (normalized.period_count == null) normalized.period_count = 2;
  if (normalized.contract_templates == null || typeof normalized.contract_templates !== 'object') {
    normalized.contract_templates = {};
  }
  if (normalized.carteirinha_validity_months == null || normalized.carteirinha_validity_months < 1) {
    normalized.carteirinha_validity_months = 12;
  }
  // Critérios de aprovação - defaults caso não configurados
  if (normalized.min_average_approval == null) normalized.min_average_approval = 7.0;
  if (normalized.min_frequency_approval == null) normalized.min_frequency_approval = 75;
  if (normalized.recovery_min_average == null) normalized.recovery_min_average = 4.0;
  if (normalized.recovery_max_average == null) normalized.recovery_max_average = 6.9;
  // Turnos e status de turmas
  if (typeof data.turma_shifts === 'string') {
    try {
      normalized.turma_shifts = JSON.parse(data.turma_shifts);
    } catch {
      normalized.turma_shifts = undefined;
    }
  }
  if (typeof data.turma_statuses === 'string') {
    try {
      normalized.turma_statuses = JSON.parse(data.turma_statuses);
    } catch {
      normalized.turma_statuses = undefined;
    }
  }
  // Canais de contato (JSON em texto)
  if (typeof (data as { contact_channels?: unknown }).contact_channels === 'string') {
    try {
      const arr = JSON.parse((data as { contact_channels: string }).contact_channels);
      normalized.contact_channels = Array.isArray(arr) ? arr : [];
    } catch {
      normalized.contact_channels = [];
    }
  }
  // Templates WhatsApp (JSON em texto)
  if (typeof (data as { whatsapp_templates?: unknown }).whatsapp_templates === 'string') {
    try {
      const arr = JSON.parse((data as { whatsapp_templates: string }).whatsapp_templates);
      normalized.whatsapp_templates = Array.isArray(arr) ? arr : undefined;
    } catch {
      normalized.whatsapp_templates = undefined;
    }
  }
  // Portal do aluno - seções visíveis (JSONB retorna array; coluna texto retorna string)
  const rawMenu = (data as { portal_aluno_menu_enabled?: unknown }).portal_aluno_menu_enabled;
  if (Array.isArray(rawMenu)) {
    normalized.portal_aluno_menu_enabled = rawMenu.length > 0 ? rawMenu : undefined;
  } else if (typeof rawMenu === 'string') {
    try {
      const arr = JSON.parse(rawMenu);
      normalized.portal_aluno_menu_enabled = Array.isArray(arr) && arr.length > 0 ? arr : undefined;
    } catch {
      normalized.portal_aluno_menu_enabled = undefined;
    }
  } else {
    normalized.portal_aluno_menu_enabled = undefined;
  }
  const programTypes = parseEnrollmentProgramTypesField(
    (data as { enrollment_program_types?: unknown }).enrollment_program_types
  );
  normalized.enrollment_program_types =
    dedupeEnrollmentTypeConfig(programTypes.length > 0 ? programTypes : [...DEFAULT_ENROLLMENT_PROGRAM_TYPES]);
  const attendanceTypes = parseEnrollmentProgramTypesField(
    (data as { enrollment_attendance_types?: unknown }).enrollment_attendance_types
  );
  normalized.enrollment_attendance_types =
    dedupeEnrollmentTypeConfig(attendanceTypes.length > 0 ? attendanceTypes : [...DEFAULT_ENROLLMENT_ATTENDANCE_TYPES]);
  const certRaw = (data as { certifying_institutions?: unknown }).certifying_institutions;
  if (typeof certRaw === 'string') {
    try {
      const arr = JSON.parse(certRaw);
      normalized.certifying_institutions = Array.isArray(arr) ? (arr as CertifyingInstitution[]) : [];
    } catch {
      normalized.certifying_institutions = [];
    }
  } else if (Array.isArray(certRaw)) {
    normalized.certifying_institutions = certRaw as CertifyingInstitution[];
  } else {
    normalized.certifying_institutions = [];
  }
  const tplRaw = (data as { declaracao_matricula_pos_template?: unknown }).declaracao_matricula_pos_template;
  if (typeof tplRaw === 'string') {
    try {
      normalized.declaracao_matricula_pos_template = JSON.parse(tplRaw) as DeclaracaoMatriculaPosTemplateConfig;
    } catch {
      normalized.declaracao_matricula_pos_template = undefined;
    }
  } else if (tplRaw && typeof tplRaw === 'object') {
    normalized.declaracao_matricula_pos_template = tplRaw as DeclaracaoMatriculaPosTemplateConfig;
  }
  const catRaw = (data as { document_category_templates?: unknown }).document_category_templates;
  if (typeof catRaw === 'string') {
    try {
      normalized.document_category_templates = JSON.parse(catRaw) as Record<string, DocumentCategoryConfig>;
    } catch {
      normalized.document_category_templates = undefined;
    }
  } else if (catRaw && typeof catRaw === 'object') {
    normalized.document_category_templates = catRaw as Record<string, DocumentCategoryConfig>;
  }
  return normalized;
}

export const DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE: DeclaracaoMatriculaPosTemplateConfig = {
  document_title: 'Declaração de Matrícula',
  body:
    'Declaramos para os devidos fins que {{NOME_ALUNO}}, inscrito(a) sob o número: {{CODIGO_MATRICULA_ALUNO}}, portador(a) do CPF: {{CPF_ALUNO}}, é aluno(a) regularmente matriculado(a) no Curso de Pós-Graduação em {{CURSO_MATRICULADO}} da {{INSTITUICAO_NOME}}, CNPJ. {{INSTITUICAO_CNPJ}}, {{INSTITUICAO_PORTARIA_MEC}}. As aulas são ministradas no {{POLO_TEXTO}} {{POLO_NOME}}.',
  line_workload: 'O curso tem carga horária total de {{CARGA_HORARIA}}.',
  line_start: 'Curso iniciado em: {{DATA_INICIO_ALUNO_TURMA}}',
  line_duration: 'Duração prevista: {{DURACAO_PREVISTA}}',
  closing: 'Sem mais,',
  polo_text: 'polo Vila Azevedo – SP, denominado',
  polo_name: '{{RAZAO_SOCIAL_POLO}}',
  director_title: 'Diretor do Sol Instituto Terapêutico',
};

export function resolveDeclaracaoMatriculaPosTemplate(
  school: SchoolSettings | null
): DeclaracaoMatriculaPosTemplateConfig {
  const t = school?.declaracao_matricula_pos_template;
  if (!t || typeof t !== 'object') return { ...DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE };
  return {
    ...DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE,
    ...t,
    document_title: String(t.document_title || DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.document_title),
    body: String(t.body || DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.body),
    line_workload: String(t.line_workload ?? DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.line_workload),
    line_start: String(t.line_start ?? DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.line_start),
    line_duration: String(t.line_duration ?? DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.line_duration),
    closing: String(t.closing ?? DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.closing),
    polo_text: String(t.polo_text ?? DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.polo_text),
    polo_name: String(t.polo_name ?? DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.polo_name),
    director_title: String(t.director_title ?? DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE.director_title),
  };
}

export function resolveCertifyingInstitutions(school: SchoolSettings | null): CertifyingInstitution[] {
  const list = school?.certifying_institutions;
  return Array.isArray(list) ? list.filter((i) => i?.id && i?.name) : [];
}

export function applyDocumentPlaceholders(text: string, vars: Record<string, string>): string {
  let out = text;
  for (const [key, value] of Object.entries(vars)) {
    out = out.split(`{{${key}}}`).join(value ?? '');
  }
  return out;
}

export async function saveDeclaracaoMatriculaPosSettings(
  schoolId: string,
  data: {
    certifying_institutions: CertifyingInstitution[];
    declaracao_matricula_pos_template: DeclaracaoMatriculaPosTemplateConfig;
  }
): Promise<boolean> {
  const { error } = await supabase
    .from('school_settings')
    .update({
      certifying_institutions: JSON.stringify(data.certifying_institutions),
      declaracao_matricula_pos_template: JSON.stringify(data.declaracao_matricula_pos_template),
    })
    .eq('id', schoolId);
  if (error) {
    console.error('Erro ao salvar declaração pós:', error);
    return false;
  }
  return true;
}

export async function updateSchoolSettings(settings: Partial<SchoolSettings>): Promise<boolean> {
  const { error } = await supabase
    .from('school_settings')
    .update(settings)
    .eq('id', settings.id);
  
  if (error) {
    console.error('Erro ao atualizar configurações:', error);
    return false;
  }
  return true;
}

// =============================================
// DADOS EXTRAS DO ALUNO
// =============================================

export async function getStudentExtraData(userId: string): Promise<StudentExtraData | null> {
  const { data, error } = await supabase
    .from('student_extra_data')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Erro ao buscar dados extras:', error);
  }
  return data || null;
}

export async function upsertStudentExtraData(data: Partial<StudentExtraData> & { user_id: string }): Promise<StudentExtraData | null> {
  const { data: result, error } = await supabase
    .from('student_extra_data')
    .upsert(data, { onConflict: 'user_id' })
    .select()
    .single();
  
  if (error) {
    console.error('Erro ao salvar dados extras:', error);
    return null;
  }
  return result;
}

// =============================================
// HISTÓRICO DE DOCUMENTOS
// =============================================

export async function saveGeneratedDocument(doc: Omit<GeneratedDocument, 'id' | 'generated_at'>): Promise<boolean> {
  const { error } = await supabase
    .from('generated_documents')
    .insert(doc);
  
  if (error) {
    console.error('Erro ao salvar documento:', error);
    return false;
  }
  return true;
}

export async function getGeneratedDocuments(studentId?: string): Promise<GeneratedDocument[]> {
  let query = supabase
    .from('generated_documents')
    .select('*')
    .order('generated_at', { ascending: false });
  
  if (studentId) {
    query = query.eq('student_id', studentId);
  }
  
  const { data, error } = await query;
  
  if (error) {
    console.error('Erro ao buscar documentos:', error);
    return [];
  }
  return data || [];
}

// =============================================
// BUSCAR ALUNOS PARA SELEÇÃO
// =============================================

export interface EnrollmentOption {
  /** ID em student_enrollments (quando há mais de uma matrícula no mesmo curso/turma). */
  enrollment_id?: string;
  course_id: string;
  course_name: string;
  turma_id: string;
  turma_name: string;
  /** Disciplinas ou matricula_curso — exibido no seletor para distinguir contratos. */
  subtitle?: string;
}

export interface StudentForDocument {
  id: string;
  name: string;
  email: string;
  photo_url?: string;
  course_id?: string;
  course_name?: string;
  turma_id?: string;
  turma_name?: string;
  matricula?: string;
  /** Matrículas do aluno (múltiplos cursos/turmas); usado para escolher qual curso imprimir no documento */
  enrollments?: EnrollmentOption[];
}

export async function getStudentsForDocuments(): Promise<StudentForDocument[]> {
  try {
    async function fetchAllUsersForDocuments(): Promise<SupabaseUser[]> {
      const all: SupabaseUser[] = [];
      let from = 0;
      while (true) {
        const to = from + SUPABASE_PAGE_SIZE - 1;
        const { data, error } = await supabase
          .from('users')
          .select('id, name, email, role, status, photo_url, course_id, turma_id, created_at')
          .order('name')
          .range(from, to);
        if (error) {
          console.error('Erro ao buscar alunos (users):', error);
          return all;
        }
        const page = (data || []) as SupabaseUser[];
        all.push(...page);
        if (page.length < SUPABASE_PAGE_SIZE) break;
        from += SUPABASE_PAGE_SIZE;
      }
      return all;
    }

    async function fetchAllStudentsForDocuments(): Promise<Array<SupabaseUser & { user_id?: string; course_ids?: string[]; turma_ids?: string[] }>> {
      const all: Array<SupabaseUser & { user_id?: string; course_ids?: string[]; turma_ids?: string[] }> = [];
      let from = 0;
      while (true) {
        const to = from + SUPABASE_PAGE_SIZE - 1;
        const { data, error } = await supabase
          .from('students')
          .select('*')
          .order('name')
          .range(from, to);
        if (error) {
          console.error('Erro ao buscar alunos (students):', error);
          return all;
        }
        const page = (data || []) as Array<SupabaseUser & { user_id?: string; course_ids?: string[]; turma_ids?: string[] }>;
        all.push(...page);
        if (page.length < SUPABASE_PAGE_SIZE) break;
        from += SUPABASE_PAGE_SIZE;
      }
      return all;
    }

    // Fonte principal: users com perfil aluno; complemento: tabela students.
    const usersAll = await fetchAllUsersForDocuments();
    const studentRows = await fetchAllStudentsForDocuments();
    const studentsByUserId = new Map<string, SupabaseUser & { user_id?: string; course_ids?: string[]; turma_ids?: string[] }>();
    studentRows.forEach((s) => {
      const uid = s.user_id || s.id;
      if (uid) studentsByUserId.set(uid, s);
    });
    const usersList = usersAll.filter((u) => {
      const role = String(u.role || '').toLowerCase().trim();
      const hasStudentRow = studentsByUserId.has(u.id);
      return hasStudentRow || role === 'student' || role === 'aluno';
    });

    const { data: courses } = await supabase.from('courses').select('*');
    const { data: turmas } = await supabase.from('turmas').select('*');
    const { data: extraData } = await supabase.from('student_extra_data').select('*');
    const { data: disciplinasDoc } = await supabase.from('disciplinas').select('*');
    const allDiscDoc = (disciplinasDoc as SupabaseDisciplina[] | null) || [];
    const { data: enrollments } = await supabase
      .from('student_enrollments')
      .select('id, user_id, student_id, course_id, turma_id, matricula_curso, disciplina_ids');
    const coursesList = (courses as SupabaseCourse[] | null) || [];
    const turmasList = (turmas as SupabaseTurma[] | null) || [];

    return usersList.map((u: SupabaseUser) => {
      const s = studentsByUserId.get(u.id);
      const uid = u.id;
      const cids = Array.isArray(s?.course_ids) ? s!.course_ids! : [];
      const tids = Array.isArray(s?.turma_ids) ? s!.turma_ids! : [];
      const studentItem = (s as unknown as StudentItem) ?? null;
      const fromArrays: EnrollmentOption[] = cids.slice(0, tids.length).map((course_id, i) => ({
        course_id,
        course_name: resolveDocumentCourseNameFromEnrollment({
          student: studentItem,
          courseId: course_id,
          turmaId: tids[i],
          enrollmentMini: null,
          course: coursesList.find((c: SupabaseCourse) => c.id === course_id),
          allDisciplinas: allDiscDoc,
        }),
        turma_id: tids[i] || '',
        turma_name: turmasList.find((t: SupabaseTurma) => t.id === tids[i])?.name || '-'
      }));
      const primaryCourseId = s?.course_id || u.course_id;
      const primaryTurmaId = s?.turma_id || u.turma_id;
      const course = coursesList.find((c: SupabaseCourse) => c.id === primaryCourseId);
      const turma = turmasList.find((t: SupabaseTurma) => t.id === primaryTurmaId);
      const hasPrimary = primaryCourseId && primaryTurmaId && fromArrays.some((e) => e.course_id === primaryCourseId && e.turma_id === primaryTurmaId);
      const fromPrimary: EnrollmentOption[] = hasPrimary || !primaryCourseId || !primaryTurmaId
        ? []
        : [{ course_id: primaryCourseId, course_name: resolveDocumentCourseNameFromEnrollment({
            student: studentItem,
            courseId: primaryCourseId,
            turmaId: primaryTurmaId,
            enrollmentMini: null,
            course,
            allDisciplinas: allDiscDoc,
          }), turma_id: primaryTurmaId, turma_name: turma?.name || '-' }];
      const fromEnrollments: EnrollmentOption[] = (enrollments || [])
        .filter((e: { user_id?: string | null; student_id?: string | null; course_id?: string | null; turma_id?: string | null }) =>
          e.course_id && e.turma_id && (e.user_id === uid || e.student_id === (s?.id || uid))
        )
        .map((e: { id: string; course_id: string; turma_id: string; matricula_curso?: string | null; disciplina_ids?: unknown }) => ({
          enrollment_id: e.id,
          course_id: e.course_id,
          course_name: resolveDocumentCourseNameFromEnrollment({
            student: studentItem,
            courseId: e.course_id,
            turmaId: e.turma_id,
            enrollmentMini: {
              matricula_curso: e.matricula_curso ?? null,
              disciplina_ids: Array.isArray(e.disciplina_ids) ? (e.disciplina_ids as string[]) : [],
            },
            course: coursesList.find((c: SupabaseCourse) => c.id === e.course_id),
            allDisciplinas: allDiscDoc,
          }),
          turma_id: e.turma_id,
          turma_name: turmasList.find((t: SupabaseTurma) => t.id === e.turma_id)?.name || '-',
          subtitle: buildEnrollmentOptionSubtitle(e, allDiscDoc),
        }));
      const mergedEnrollments = mergeEnrollmentOptionsForDocuments([
        ...fromPrimary,
        ...fromArrays,
        ...fromEnrollments,
      ]);

      const extra = (extraData as StudentExtraData[] | null)?.find((e: StudentExtraData) => e.user_id === uid);
      return {
        id: uid,
        name: u.name,
        email: u.email,
        photo_url: u.photo_url,
        course_id: primaryCourseId,
        course_name: resolveDocumentCourseNameFromEnrollment({
          student: studentItem,
          courseId: primaryCourseId,
          turmaId: primaryTurmaId,
          enrollmentMini: null,
          course,
          allDisciplinas: allDiscDoc,
        }),
        turma_id: primaryTurmaId,
        turma_name: turma?.name,
        matricula: extra?.matricula || generateMatricula(uid, u.created_at || (s as { created_at?: string })?.created_at || ''),
        enrollments: mergedEnrollments.length > 0 ? mergedEnrollments : undefined
      };
    });
  } catch (error) {
    console.error('Erro inesperado ao montar alunos para documentos:', error);
    return [];
  }
}

// Gerar matrícula automática
export function generateMatricula(id: string, createdAt: string): string {
  const year = new Date(createdAt).getFullYear();
  const idPart = id.slice(-6).toUpperCase();
  return `${year}${idPart}`;
}

function resolveCourseWorkloadHours(courseWorkload: number | null | undefined, fallbackWorkload: number): number {
  if (typeof courseWorkload === 'number' && Number.isFinite(courseWorkload) && courseWorkload > 0) {
    return courseWorkload;
  }
  return fallbackWorkload;
}

function resolvePositiveInt(...values: Array<number | null | undefined>): number | undefined {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) return Math.trunc(value);
  }
  return undefined;
}

/** Compara nomes de disciplina no contrato (acentos / caixa). */
function normalizeContratoDisciplinaNome(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ');
}

/** Disciplina do curso cujo nome coincide com o texto da matrícula (ou contém / é contido). */
function findDisciplinaByNomeNoCurso(
  allDisciplinas: SupabaseDisciplina[],
  courseId: string,
  nomeReferencia: string
): SupabaseDisciplina | null {
  const target = normalizeContratoDisciplinaNome(nomeReferencia);
  if (!target) return null;
  const pool = allDisciplinas.filter((d) => d.course_id === courseId);
  let row = pool.find((d) => normalizeContratoDisciplinaNome(d.name) === target);
  if (!row) {
    row =
      pool.find((d) => {
        const n = normalizeContratoDisciplinaNome(d.name);
        return n.includes(target) || target.includes(n);
      }) ?? null;
  }
  return row;
}

/**
 * Matrícula "por disciplina" no contrato: mesma regra da tela de usuários
 * (`enrollment_type` explícito em `enrollments_extra`, senão disciplina_ids não vazios).
 */
function isEnrollmentByDisciplinaForContrato(
  turmaId: string | undefined,
  disciplinaIdsFromEnrollment: string[],
  student: StudentItem | null
): boolean {
  if (turmaId) {
    const tids = Array.isArray(student?.turma_ids) ? student.turma_ids : [];
    const extra = Array.isArray(student?.enrollments_extra) ? student.enrollments_extra : [];
    const idx = tids.indexOf(turmaId);
    const kind = idx >= 0 ? extra[idx]?.enrollment_type : undefined;
    if (kind === 'by_disciplina') return true;
    if (kind === 'complete') return false;
  }
  return disciplinaIdsFromEnrollment.length > 0;
}

/** Curso/carga no contrato quando a matrícula é por disciplina: nome e horas da linha em `disciplinas`. */
function resolveContratoDisciplinaPorMatricula(
  allDisciplinas: SupabaseDisciplina[],
  courseId: string | undefined,
  enrollmentFragment: { matricula_curso?: string | null; disciplina_ids?: string[] }
): { nome: string; hours?: number } | null {
  if (!courseId) return null;
  const ids = Array.isArray(enrollmentFragment.disciplina_ids)
    ? enrollmentFragment.disciplina_ids.filter(Boolean)
    : [];
  const matriculaNome = String(enrollmentFragment.matricula_curso || '').trim();

  let row: SupabaseDisciplina | null = null;
  if (matriculaNome) {
    row = findDisciplinaByNomeNoCurso(allDisciplinas, courseId, matriculaNome);
  }
  if (!row && ids.length === 1) {
    row = allDisciplinas.find((d) => d.course_id === courseId && d.id === ids[0]) ?? null;
  }
  if (!row && ids.length > 0) {
    row = allDisciplinas.find((d) => d.course_id === courseId && ids.includes(d.id)) ?? null;
  }

  if (row) {
    const h = row.hours;
    const hours = typeof h === 'number' && Number.isFinite(h) && h > 0 ? h : undefined;
    return { nome: row.name, hours };
  }
  if (matriculaNome) {
    return { nome: matriculaNome, hours: undefined };
  }
  return null;
}

type EnrollmentMiniDoc = { matricula_curso?: string | null; disciplina_ids?: string[] };

/** `disciplina_ids` na matrícula; se vazio, repete o de `students.enrollments_extra` na mesma turma. */
function mergeDisciplinaIdsFromStudentExtra(
  student: StudentItem | null,
  turmaId: string | undefined,
  enrollmentPart: EnrollmentMiniDoc | null | undefined
): string[] {
  const fromTable = Array.isArray(enrollmentPart?.disciplina_ids)
    ? enrollmentPart.disciplina_ids.filter((id): id is string => Boolean(id))
    : [];
  if (fromTable.length > 0) return fromTable;
  if (!student || !turmaId) return [];
  const tids = Array.isArray(student.turma_ids) ? student.turma_ids : [];
  const idx = tids.indexOf(turmaId);
  const ex = Array.isArray(student.enrollments_extra) ? student.enrollments_extra : [];
  if (idx < 0) return [];
  const ids = ex[idx]?.disciplina_ids;
  return Array.isArray(ids) ? ids.filter((id): id is string => Boolean(id)) : [];
}

/** Nome do "curso" em documentos do aluno (matrícula por disciplina → nome da disciplina). */
export function resolveDocumentCourseNameFromEnrollment(args: {
  student: StudentItem | null;
  courseId: string | undefined;
  turmaId: string | undefined;
  enrollmentMini: EnrollmentMiniDoc | null;
  course: SupabaseCourse | undefined | null;
  allDisciplinas: SupabaseDisciplina[];
}): string {
  const { student, courseId, turmaId, enrollmentMini, course, allDisciplinas } = args;
  const mergedIds = mergeDisciplinaIdsFromStudentExtra(student, turmaId, enrollmentMini);
  const porDisciplina = Boolean(
    courseId && isEnrollmentByDisciplinaForContrato(turmaId, mergedIds, student)
  );
  if (porDisciplina && courseId) {
    const discRes = resolveContratoDisciplinaPorMatricula(allDisciplinas, courseId, {
      matricula_curso: enrollmentMini?.matricula_curso,
      disciplina_ids: mergedIds,
    });
    if (discRes) return discRes.nome;
  }
  return course?.name || 'Não informado';
}

function buildEnrollmentOptionSubtitle(
  enrollment: { matricula_curso?: string | null; disciplina_ids?: unknown },
  allDisciplinas: SupabaseDisciplina[]
): string | undefined {
  const matriculaCurso = String(enrollment.matricula_curso ?? '').trim();
  if (matriculaCurso) return matriculaCurso;
  const ids = Array.isArray(enrollment.disciplina_ids)
    ? (enrollment.disciplina_ids as string[]).filter(Boolean)
    : [];
  if (!ids.length) return undefined;
  const names = ids
    .map((id) => allDisciplinas.find((d) => d.id === id)?.name)
    .filter((name): name is string => Boolean(name));
  return names.length ? names.join(', ') : undefined;
}

/** Mantém todas as matrículas com enrollment_id; legado (arrays) só preenche lacunas. */
export function mergeEnrollmentOptionsForDocuments(options: EnrollmentOption[]): EnrollmentOption[] {
  const valid = options.filter((e) => e.course_id && e.turma_id);
  const withEnrollmentId = valid.filter((e) => e.enrollment_id);
  const withoutEnrollmentId = valid.filter((e) => !e.enrollment_id);

  const keysCoveredByEnrollment = new Set(
    withEnrollmentId.map((e) => `${e.course_id}|${e.turma_id}`)
  );

  const uniqueWithId = withEnrollmentId.filter(
    (e, i, arr) => arr.findIndex((x) => x.enrollment_id === e.enrollment_id) === i
  );

  const legacy = withoutEnrollmentId.filter((e, i, arr) => {
    if (keysCoveredByEnrollment.has(`${e.course_id}|${e.turma_id}`)) return false;
    return arr.findIndex((x) => x.course_id === e.course_id && x.turma_id === e.turma_id) === i;
  });

  return [...uniqueWithId, ...legacy];
}

export function getEnrollmentOptionKey(enrollment: EnrollmentOption): string {
  return enrollment.enrollment_id || `${enrollment.course_id}|${enrollment.turma_id}`;
}

export function formatEnrollmentOptionLabel(enrollment: EnrollmentOption): string {
  const base = `${enrollment.course_name} — ${enrollment.turma_name}`;
  return enrollment.subtitle ? `${base} (${enrollment.subtitle})` : base;
}

export function findEnrollmentOption(
  enrollments: EnrollmentOption[],
  key: string
): EnrollmentOption | undefined {
  return enrollments.find(
    (e) => e.enrollment_id === key || `${e.course_id}|${e.turma_id}` === key
  );
}

export async function fetchEnrollmentMiniForDocuments(
  studentId: string,
  courseId: string | undefined,
  turmaId: string | undefined,
  enrollmentId?: string
): Promise<EnrollmentMiniDoc | null> {
  if (enrollmentId) {
    const { data } = await supabase
      .from('student_enrollments')
      .select('matricula_curso, disciplina_ids')
      .eq('id', enrollmentId)
      .maybeSingle();
    if (!data) return null;
    const row = data as { matricula_curso?: string | null; disciplina_ids?: unknown };
    return {
      matricula_curso: row.matricula_curso ?? null,
      disciplina_ids: Array.isArray(row.disciplina_ids) ? (row.disciplina_ids as string[]) : [],
    };
  }
  if (!courseId || !turmaId) return null;
  const { data } = await supabase
    .from('student_enrollments')
    .select('matricula_curso, disciplina_ids')
    .or(`student_id.eq.${studentId},user_id.eq.${studentId}`)
    .eq('course_id', courseId)
    .eq('turma_id', turmaId)
    .maybeSingle();
  if (!data) return null;
  const row = data as { matricula_curso?: string | null; disciplina_ids?: unknown };
  return {
    matricula_curso: row.matricula_curso ?? null,
    disciplina_ids: Array.isArray(row.disciplina_ids) ? (row.disciplina_ids as string[]) : [],
  };
}

/** Disciplinas do curso a considerar em boletim/histórico/plano quando matrícula é por disciplina. */
function narrowCourseDisciplinasForStudentEnrollment(
  courseDisciplinas: SupabaseDisciplina[],
  courseId: string | undefined,
  turmaId: string | undefined,
  student: StudentItem | null,
  enrollmentMini: EnrollmentMiniDoc | null
): SupabaseDisciplina[] {
  if (!courseId || courseDisciplinas.length === 0) return courseDisciplinas;
  const mergedIds = mergeDisciplinaIdsFromStudentExtra(student, turmaId, enrollmentMini);
  if (!isEnrollmentByDisciplinaForContrato(turmaId, mergedIds, student)) return courseDisciplinas;
  const picked = resolveContratoDisciplinaPorMatricula(courseDisciplinas, courseId, {
    matricula_curso: enrollmentMini?.matricula_curso,
    disciplina_ids: mergedIds,
  });
  if (!picked) return courseDisciplinas;
  const exact = courseDisciplinas.find(
    (d) => normalizeContratoDisciplinaNome(d.name) === normalizeContratoDisciplinaNome(picked.nome)
  );
  if (exact) return [exact];
  const byIds = mergedIds
    .map((id) => courseDisciplinas.find((d) => d.id === id))
    .filter((d): d is SupabaseDisciplina => Boolean(d));
  if (byIds.length) return byIds;
  return courseDisciplinas;
}

/** Texto para contratos: "18" → "18 meses"; texto livre (ex. "Exc 4", "18 meses") mantém como digitado. */
function formatDuracaoMesesContratoLabel(duracao: number | string | null | undefined): string | undefined {
  if (duracao == null) return undefined;
  const raw =
    typeof duracao === 'number' && Number.isFinite(duracao)
      ? String(Math.trunc(duracao))
      : String(duracao).trim();
  if (!raw) return undefined;
  if (/^\d+$/.test(raw)) return `${parseInt(raw, 10)} meses`;
  const normalized = raw.replace(',', '.');
  if (/^\d+\.\d+$/.test(normalized)) {
    const n = Number(normalized);
    if (Number.isFinite(n) && n > 0) return `${normalized} meses`;
  }
  return raw;
}

function buildStudentFullAddress(extraData: StudentExtraData | null, user: Record<string, unknown>): string {
  const street = String(extraData?.address || user.address || '').trim();
  const number = String(extraData?.address_number || user.street_number || user.streetNumber || '').trim();
  const complement = String(extraData?.address_complement || user.complement || '').trim();
  const neighborhood = String(extraData?.neighborhood || user.neighborhood || '').trim();
  const city = String(extraData?.city || user.city || '').trim();
  const state = String(extraData?.state || user.state || '').trim();

  const streetBlock = [street, number].filter(Boolean).join(', ');
  const streetWithComplement = complement
    ? [streetBlock || street, complement].filter(Boolean).join(' - ')
    : (streetBlock || street);
  const cityState = [city, state].filter(Boolean).join('/');

  return [streetWithComplement, neighborhood, cityState].filter(Boolean).join(' - ');
}

// =============================================
// MONTAR DADOS PARA CADA TIPO DE DOCUMENTO
// =============================================

export type DocumentContext = { course_id?: string; turma_id?: string; enrollment_id?: string } | null;

export async function buildCarteirinhaData(studentId: string, context?: DocumentContext): Promise<CarteirinhaData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const student = await getStudent(studentId);
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: allDiscForCart } = await supabase.from('disciplinas').select('*');
  const school = await getSchoolSettings();
  
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);
  const enrollmentMini = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMini ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDiscForCart as SupabaseDisciplina[] | null) || [],
  });
  
  const now = new Date();
  const validityMonths = school?.carteirinha_validity_months ?? 12;
  const validity = new Date(now);
  validity.setMonth(validity.getMonth() + validityMonths);

  return {
    student_id: user.id,
    student_name: user.name,
    student_photo: user.photo_url || undefined,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    course_name: courseDisplayName,
    turma_name: turma?.name || 'Não informado',
    school_name: school?.name || '',
    school_logo: school?.logo_url || undefined,
    issue_date: now.toLocaleDateString('pt-BR'),
    validity_date: validity.toLocaleDateString('pt-BR')
  };
}

export async function buildBoletimData(studentId: string, period?: string, context?: DocumentContext): Promise<BoletimData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: allDisciplinas } = await supabase.from('disciplinas').select('*');
  const { data: teachers } = await supabase.from('teachers').select('*');
  
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);

  const student = await getStudent(studentId);
  const enrollmentMini = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMini ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDisciplinas as SupabaseDisciplina[] | null) || [],
  });

  const { data: studentRow } = await supabase
    .from('students')
    .select('id, user_id, course_id')
    .eq('user_id', studentId)
    .maybeSingle();

  const studentIdForAttendance = studentRow?.id || studentId;
  const gradeCalcStudentId = studentRow?.id || studentId;
  const gradeQueryIds = Array.from(new Set([studentId, studentRow?.id].filter(Boolean) as string[]));

  const { data: grades } = await supabase
    .from('grades')
    .select('*')
    .in('student_id', gradeQueryIds.length > 0 ? gradeQueryIds : [studentId]);
  
  const { data: attendance } = await supabase
    .from('attendance')
    .select('*')
    .or(`student_id.eq.${studentIdForAttendance},user_id.eq.${studentId}`);
  
  const school = await getSchoolSettings();
  let courseDisciplinas = (allDisciplinas as SupabaseDisciplina[] | null)?.filter(
    (d: SupabaseDisciplina) => d.course_id === courseId
  ) || [];
  courseDisciplinas = narrowCourseDisciplinasForStudentEnrollment(
    courseDisciplinas,
    courseId,
    turmaId,
    student,
    enrollmentMini
  );
  const allGradesForPicker = (grades || []) as unknown as GradeItem[];

  const disciplinas = await Promise.all(courseDisciplinas.map(async (disc: SupabaseDisciplina) => {
    const discGrades = (grades as SupabaseGrade[] | null)?.filter((g: SupabaseGrade) => g.disciplina_id === disc.id) || [];
    const discAttendance = (attendance as SupabaseAttendance[] | null)?.filter((a: SupabaseAttendance) => a.disciplina_id === disc.id) || [];

    const manualRows = filterManualProvaGradesForDisciplina(allGradesForPicker, disc.id);
    const manualProva = pickManualProvaScoreFromLoadedGrades(
      manualRows,
      {
        id: studentRow?.id,
        user_id: studentId,
        course_id: studentRow?.course_id ?? courseId ?? null,
      },
      { turmaCourseId: turma?.course_id ?? disc.course_id ?? courseId ?? null }
    );

    const rawSummary = await calculateStudentGrade(gradeCalcStudentId, disc.id);
    const gradeSummary = rawSummary ? mergeStudentGradeSummaryWithManualProva(rawSummary, manualProva) : null;

    let average = 0;
    let notaProva = 0;
    let notaPratica = 0;
    let bonus = 0;

    if (gradeSummary) {
      average = gradeSummary.media_final;
      notaProva = gradeSummary.nota_prova;
      notaPratica = gradeSummary.nota_pratica;
      bonus = gradeSummary.total_bonus;
    } else {
      // Fallback: usar notas manuais caso não tenha prova/exercícios
      const provaGrade = await getProvaGradeForStudentDisciplina(gradeCalcStudentId, disc.id);
      const manualAverage = discGrades.length > 0
        ? discGrades.reduce((sum: number, g: SupabaseGrade) => sum + (g.score || 0), 0) / discGrades.length
        : 0;
      average = provaGrade ?? manualAverage;
      notaProva = provaGrade ?? 0;
    }

    const totalClasses = discAttendance.length;
    const presentClasses = discAttendance.filter((a: SupabaseAttendance) => a.status === 'presente' || a.status === 'atrasado').length;
    const frequency = totalClasses > 0 ? (presentClasses / totalClasses) * 100 : 100;

    // Usar critérios configurados na escola
    const minAvgApproval = school?.min_average_approval ?? 7.0;
    const minFreqApproval = school?.min_frequency_approval ?? 75;
    const recoveryMinAvg = school?.recovery_min_average ?? 4.0;
    const recoveryMaxAvg = school?.recovery_max_average ?? 6.9;

    let status: 'aprovado' | 'reprovado' | 'recuperacao' | 'cursando' = 'cursando';
    if (average >= minAvgApproval && frequency >= minFreqApproval) status = 'aprovado';
    else if (average < recoveryMinAvg || frequency < minFreqApproval) status = 'reprovado';
    else if (average >= recoveryMinAvg && average <= recoveryMaxAvg) status = 'recuperacao';

    const teacher = (teachers as SupabaseTeacher[] | null)?.find((t: SupabaseTeacher) => t.specialties?.includes(disc.id));

    return {
      id: disc.id,
      name: disc.name,
      teacher_name: teacher?.name,
      n1: discGrades[0]?.score,
      n2: discGrades[1]?.score,
      n3: discGrades[2]?.score,
      n4: discGrades[3]?.score,
      nota_prova: Math.round(notaProva * 10) / 10,
      nota_pratica: Math.round(notaPratica * 10) / 10,
      bonus: Math.round(bonus * 10) / 10,
      average: Math.round(average * 10) / 10,
      frequency: Math.round(frequency),
      workload: disc.hours || 60,
      status
    };
  }));

  // Calcular totais
  const general_average = disciplinas.length > 0
    ? disciplinas.reduce((sum: number, d: { average: number }) => sum + d.average, 0) / disciplinas.length
    : 0;
  
  const general_frequency = disciplinas.length > 0
    ? disciplinas.reduce((sum: number, d: { frequency: number }) => sum + d.frequency, 0) / disciplinas.length
    : 0;
  
  const total_workload = resolveCourseWorkloadHours(
    course?.workload_hours,
    disciplinas.reduce((sum: number, d: { workload: number }) => sum + d.workload, 0)
  );

  const now = new Date();
  const currentPeriod = period || `${now.getFullYear()}.${now.getMonth() < 6 ? 1 : 2}`;
  const issueLocation = school?.city && school?.state ? `${school.city} - ${school.state}` : undefined;

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    student_rg: extraData?.rg || user.rg,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    course_name: courseDisplayName,
    turma_name: turma?.name || 'Não informado',
    period: currentPeriod,
    disciplinas,
    general_average: Math.round(general_average * 10) / 10,
    general_frequency: Math.round(general_frequency),
    total_workload,
    school_name: school?.name || '',
    school_logo: school?.logo_url || undefined,
    school_city: school?.city,
    school_state: school?.state,
    coordinator_name: school?.coordinator_name,
    coordinator_signature_url: school?.coordinator_signature_url,
    min_average_approval: school?.min_average_approval ?? 7.0,
    min_frequency_approval: school?.min_frequency_approval ?? 75,
    recovery_min_average: school?.recovery_min_average ?? 4.0,
    recovery_max_average: school?.recovery_max_average ?? 6.9,
    issue_date: now.toLocaleDateString('pt-BR'),
    issue_location: issueLocation
  };
}

export async function buildHistoricoData(studentId: string, context?: DocumentContext): Promise<HistoricoData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: allDisciplinas } = await supabase.from('disciplinas').select('*');
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const student = await getStudent(studentId);
  const enrollmentMini = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMini ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDisciplinas as SupabaseDisciplina[] | null) || [],
  });

  const { data: studentRowHist } = await supabase
    .from('students')
    .select('id, user_id, course_id')
    .eq('user_id', studentId)
    .maybeSingle();

  const studentIdForAttendanceHist = studentRowHist?.id || studentId;
  const gradeCalcStudentIdHist = studentRowHist?.id || studentId;
  const gradeQueryIdsHist = Array.from(new Set([studentId, studentRowHist?.id].filter(Boolean) as string[]));

  const { data: grades } = await supabase
    .from('grades')
    .select('*')
    .in('student_id', gradeQueryIdsHist.length > 0 ? gradeQueryIdsHist : [studentId]);
  
  const { data: attendance } = await supabase
    .from('attendance')
    .select('*')
    .or(`student_id.eq.${studentIdForAttendanceHist},user_id.eq.${studentId}`);
  
  const school = await getSchoolSettings();
  let courseDisciplinas = (allDisciplinas as SupabaseDisciplina[] | null)?.filter(
    (d: SupabaseDisciplina) => d.course_id === courseId
  ) || [];
  courseDisciplinas = narrowCourseDisciplinasForStudentEnrollment(
    courseDisciplinas,
    courseId,
    turmaId,
    student,
    enrollmentMini
  );
  const allGradesHistPicker = (grades || []) as unknown as GradeItem[];

  const disciplinas = await Promise.all(courseDisciplinas.map(async (disc: SupabaseDisciplina) => {
    const discGrades = (grades as SupabaseGrade[] | null)?.filter((g: SupabaseGrade) => g.disciplina_id === disc.id) || [];
    const discAttendance = (attendance as SupabaseAttendance[] | null)?.filter((a: SupabaseAttendance) => a.disciplina_id === disc.id) || [];

    const manualRows = filterManualProvaGradesForDisciplina(allGradesHistPicker, disc.id);
    const manualProva = pickManualProvaScoreFromLoadedGrades(
      manualRows,
      {
        id: studentRowHist?.id,
        user_id: studentId,
        course_id: studentRowHist?.course_id ?? courseId ?? null,
      },
      { turmaCourseId: disc.course_id ?? courseId ?? null }
    );

    const rawSummary = await calculateStudentGrade(gradeCalcStudentIdHist, disc.id);
    const gradeSummary = rawSummary ? mergeStudentGradeSummaryWithManualProva(rawSummary, manualProva) : null;

    let grade = 0;
    let notaProva = 0;
    let notaPratica = 0;
    let bonus = 0;

    if (gradeSummary) {
      grade = gradeSummary.media_final;
      notaProva = gradeSummary.nota_prova;
      notaPratica = gradeSummary.nota_pratica;
      bonus = gradeSummary.total_bonus;
    } else {
      const provaGrade = await getProvaGradeForStudentDisciplina(gradeCalcStudentIdHist, disc.id);
      const manualGrade = discGrades.length > 0
        ? discGrades.reduce((sum: number, g: SupabaseGrade) => sum + (g.score || 0), 0) / discGrades.length
        : 0;
      grade = provaGrade ?? manualGrade;
      notaProva = provaGrade ?? 0;
    }

    const totalClasses = discAttendance.length;
    const presentClasses = discAttendance.filter((a: SupabaseAttendance) => a.status === 'presente' || a.status === 'atrasado').length;
    const frequency = totalClasses > 0 ? (presentClasses / totalClasses) * 100 : 100;

    const minAvgApproval = school?.min_average_approval ?? 7.0;
    const minFreqApproval = school?.min_frequency_approval ?? 75;
    const recoveryMinAvg = school?.recovery_min_average ?? 4.0;

    let status: 'aprovado' | 'reprovado' | 'cursando' = 'cursando';
    if (grade >= minAvgApproval && frequency >= minFreqApproval) status = 'aprovado';
    else if (grade < recoveryMinAvg || frequency < minFreqApproval) status = 'reprovado';

    const now = new Date();

    return {
      name: disc.name,
      workload: disc.hours || 60,
      grade: Math.round(grade * 10) / 10,
      nota_prova: Math.round(notaProva * 10) / 10,
      nota_pratica: Math.round(notaPratica * 10) / 10,
      bonus: Math.round(bonus * 10) / 10,
      frequency: Math.round(frequency),
      status,
      period: `${now.getFullYear()}.${disc.semester || 1}`
    };
  }));

  const total_workload = resolveCourseWorkloadHours(
    course?.workload_hours,
    disciplinas.reduce((sum: number, d: { workload: number }) => sum + d.workload, 0)
  );
  const average_grade = disciplinas.length > 0
    ? disciplinas.reduce((sum: number, d: { grade: number }) => sum + d.grade, 0) / disciplinas.length
    : 0;
  
  const issueLocation = school?.city && school?.state ? `${school.city} - ${school.state}` : undefined;

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    student_rg: extraData?.rg || user.rg,
    student_birth_date: extraData?.birth_date || user.birth_date,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    course_name: courseDisplayName,
    course_duration: course?.duration_months ? `${course.duration_months} meses` : undefined,
    disciplinas,
    total_workload,
    average_grade: Math.round(average_grade * 10) / 10,
    school_name: school?.name || '',
    school_address: school?.address ? `${school.address}, ${school.city} - ${school.state}` : undefined,
    school_cnpj: school?.cnpj,
    school_logo: school?.logo_url,
    director_name: school?.director_name,
    director_signature_url: school?.director_signature_url,
    min_average_approval: school?.min_average_approval ?? 7.0,
    min_frequency_approval: school?.min_frequency_approval ?? 75,
    recovery_min_average: school?.recovery_min_average ?? 4.0,
    recovery_max_average: school?.recovery_max_average ?? 6.9,
    issue_date: new Date().toLocaleDateString('pt-BR'),
    issue_location: issueLocation
  };
}

export async function buildDeclaracaoMatriculaPosData(
  studentId: string,
  institutionId: string,
  context?: DocumentContext
): Promise<DeclaracaoMatriculaPosData | null> {
  const school = await getSchoolSettings();
  const institutions = resolveCertifyingInstitutions(school);
  const institution = institutions.find((i) => i.id === institutionId);
  if (!institution) return null;

  const { data: user } = await supabase.from('users').select('*').eq('id', studentId).single();
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const student = await getStudent(studentId);
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;

  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: disciplinas } = await supabase.from('disciplinas').select('*');

  let enrollment: {
    data_inicio_prevista?: string;
    created_at?: string;
    duracao_meses?: number | string | null;
  } | null = null;
  if (courseId && turmaId) {
    const { data: enrollmentData } = await supabase
      .from('student_enrollments')
      .select('data_inicio_prevista, created_at, duracao_meses')
      .or(`student_id.eq.${studentId},user_id.eq.${studentId}`)
      .eq('course_id', courseId)
      .eq('turma_id', turmaId)
      .maybeSingle();
    if (enrollmentData) enrollment = enrollmentData;
  }

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const enrollmentMini = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMini ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (disciplinas as SupabaseDisciplina[] | null) || [],
  });

  const courseDisciplinas =
    (disciplinas as SupabaseDisciplina[] | null)?.filter((d: SupabaseDisciplina) => d.course_id === courseId) || [];
  const cargaHoraria = courseDisciplinas.reduce((s: number, d: { hours?: number }) => s + (d.hours || 0), 0);
  const workloadLabel = `${resolveCourseWorkloadHours(course?.workload_hours, cargaHoraria)} horas`;

  const dataInicioRaw = enrollment?.data_inicio_prevista || enrollment?.created_at;
  const enrollmentStartDate = formatRequerimentoDateBr(
    typeof dataInicioRaw === 'string' ? dataInicioRaw.slice(0, 10) : undefined
  );
  const duracaoPrevista =
    formatDuracaoMesesContratoLabel(enrollment?.duracao_meses) || '_______________';

  const poloSchoolName =
    school?.name?.trim() || 'Sol Instituto - Escola de Formação Profissional LTDA.';
  const template = resolveDeclaracaoMatriculaPosTemplate(school);

  const templateVars: Record<string, string> = {
    NOME_ALUNO: user.name,
    CPF_ALUNO: extraData?.cpf || user.cpf || '_______________',
    CODIGO_MATRICULA_ALUNO:
      extraData?.matricula || generateMatricula(user.id, user.created_at),
    CURSO_MATRICULADO: courseDisplayName,
    TURMANOME: (turmas as SupabaseTurma[] | null)?.find((t) => t.id === turmaId)?.name || '—',
    DATA_INICIO_ALUNO_TURMA: enrollmentStartDate || '_______________',
    INSTITUICAO_NOME: institution.name,
    INSTITUICAO_RAZAO: institution.legal_name || institution.name,
    INSTITUICAO_CNPJ: institution.cnpj,
    INSTITUICAO_PORTARIA_MEC: institution.mec_portaria,
    POLO_TEXTO: template.polo_text,
    POLO_NOME: applyDocumentPlaceholders(template.polo_name, { RAZAO_SOCIAL_POLO: poloSchoolName }),
    RAZAO_SOCIAL_POLO: poloSchoolName,
    CARGA_HORARIA: workloadLabel,
    DURACAO_PREVISTA: duracaoPrevista,
  };

  const now = new Date();
  const issueLocation = school?.city?.trim() || 'São Paulo';

  return {
    student_id: user.id,
    student_name: user.name,
    institution,
    school_logo: school?.logo_url,
    template,
    template_vars: templateVars,
    director_name: school?.director_name || 'Rogério Fernando dos Santos',
    director_signature_url: school?.director_signature_url,
    issue_location: issueLocation,
    issue_day: now.getDate(),
    issue_month: MESES_EXTENSO[now.getMonth()],
    issue_year: now.getFullYear(),
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

export async function buildDeclaracaoData(studentId: string, context?: DocumentContext): Promise<DeclaracaoData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  
  // Buscar curso e turma
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);
  const school = await getSchoolSettings();
  const student = await getStudent(studentId);
  const { data: allDiscDecl } = await supabase.from('disciplinas').select('*');
  const enrollmentMini = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMini ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDiscDecl as SupabaseDisciplina[] | null) || [],
  });
  const now = new Date();
  const issueLocation = school?.city && school?.state ? `${school.city} - ${school.state}` : undefined;

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    student_rg: extraData?.rg || user.rg,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    course_name: courseDisplayName,
    turma_name: turma?.name || 'Não informado',
    shift: turma?.shift === 'manha' ? 'Manhã' : turma?.shift === 'tarde' ? 'Tarde' : turma?.shift === 'noite' ? 'Noite' : undefined,
    period: `${now.getFullYear()}.${now.getMonth() < 6 ? 1 : 2}`,
    school_name: school?.name || '',
    school_cnpj: school?.cnpj,
    school_address: school?.address ? `${school.address}, ${school.city} - ${school.state}` : undefined,
    school_logo: school?.logo_url,
    school_stamp_url: school?.school_stamp_url,
    director_name: school?.director_name,
    director_signature_url: school?.director_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
    issue_location: issueLocation
  };
}

export async function buildAtestadoData(studentId: string, context?: DocumentContext): Promise<AtestadoFrequenciaData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);
  const student = await getStudent(studentId);
  const { data: allDiscAtest } = await supabase.from('disciplinas').select('*');
  const enrollmentMiniAtest = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayNameAtest = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniAtest ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDiscAtest as SupabaseDisciplina[] | null) || [],
  });
  
  // Buscar student_id da tabela students pelo user_id
  const { data: studentRecordAtestado } = await supabase
    .from('students')
    .select('id')
    .eq('user_id', studentId)
    .maybeSingle();
  
  const studentIdForAttendanceAtestado = studentRecordAtestado?.id || studentId;
  
  // Buscar frequência - filtrar por turma se disponível para maior precisão
  let attendanceQuery = supabase
    .from('attendance')
    .select('*')
    .or(`student_id.eq.${studentIdForAttendanceAtestado},user_id.eq.${studentId}`);
  
  if (turmaId) {
    attendanceQuery = attendanceQuery.eq('turma_id', turmaId);
  }
  
  const { data: attendance } = await attendanceQuery;
  
  // Buscar configurações da escola
  const school = await getSchoolSettings();
  
  const totalClasses = attendance?.length || 0;
  const attendedClasses = (attendance as SupabaseAttendance[] | null)?.filter((a: SupabaseAttendance) => a.status === 'presente' || a.status === 'atrasado').length || 0;
  const frequency = totalClasses > 0 ? (attendedClasses / totalClasses) * 100 : 100;
  
  const now = new Date();
  const issueLocation = school?.city && school?.state ? `${school.city} - ${school.state}` : undefined;

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    course_name: courseDisplayNameAtest,
    turma_name: turma?.name || 'Não informado',
    period: `${now.getFullYear()}.${now.getMonth() < 6 ? 1 : 2}`,
    frequency_percentage: Math.round(frequency),
    total_classes: totalClasses,
    attended_classes: attendedClasses,
    school_name: school?.name || '',
    school_cnpj: school?.cnpj,
    school_logo: school?.logo_url,
    coordinator_name: school?.coordinator_name,
    coordinator_signature_url: school?.coordinator_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
    issue_location: issueLocation
  };
}

// =============================================
// FUNÇÃO PRINCIPAL PARA GERAR DOCUMENTO
// =============================================

// =============================================
// MODELOS DE CONTRATO (cláusulas por modalidade) — Supabase (school_settings) + fallback localStorage
// =============================================

export async function getContractTemplates(): Promise<Record<string, ContractTemplate>> {
  try {
    const settings = await getSchoolSettings();
    const fromDb = settings?.contract_templates as Record<string, ContractTemplate> | undefined;
    if (fromDb && typeof fromDb === 'object' && Object.keys(fromDb).length > 0) {
      return fromDb;
    }
  } catch (_) {}
  try {
    const raw = localStorage.getItem(CONTRACT_TEMPLATES_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ContractTemplate>;
  } catch {
    return {};
  }
}

export function getContractTemplateSync(all: Record<string, ContractTemplate>, modalidade: string): ContractTemplate | null {
  const t = all[modalidade];
  if (!t || !t.clauses) return null;
  return {
    modality: modalidade,
    sectionInformacoesGerais: t.sectionInformacoesGerais || '',
    sectionContratado: t.sectionContratado || '',
    sectionContratante: t.sectionContratante || '',
    clauses: t.clauses,
  };
}

/** Sincrono: lê apenas do localStorage. Prefira carregar com getContractTemplates() e usar o objeto em estado. */
export function getContractTemplate(modalidade: string): ContractTemplate | null {
  try {
    const raw = localStorage.getItem(CONTRACT_TEMPLATES_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, ContractTemplate>;
    const t = all[modalidade];
    if (!t || !t.clauses) return null;
    return {
      modality: modalidade,
      sectionInformacoesGerais: t.sectionInformacoesGerais || '',
      sectionContratado: t.sectionContratado || '',
      sectionContratante: t.sectionContratante || '',
      clauses: t.clauses,
    };
  } catch {
    return null;
  }
}

export async function saveContractTemplate(modalidade: string, template: ContractTemplate): Promise<void> {
  const all = await getContractTemplates();
  all[modalidade] = {
    ...template,
    modality: modalidade,
    sectionInformacoesGerais: template.sectionInformacoesGerais || '',
    sectionContratado: template.sectionContratado || '',
    sectionContratante: template.sectionContratante || '',
  };
  try {
    localStorage.setItem(CONTRACT_TEMPLATES_KEY, JSON.stringify(all));
  } catch (_) {}
  try {
    const settings = await getSchoolSettings();
    if (settings?.id) {
      await supabase
        .from('school_settings')
        .update({ contract_templates: all, updated_at: new Date().toISOString() })
        .eq('id', settings.id);
    }
  } catch (e) {
    console.warn('Erro ao salvar modelos de contrato no Supabase:', e);
  }
}

export async function removeContractTemplate(modalidade: string): Promise<void> {
  const all = await getContractTemplates();
  delete all[modalidade];
  try {
    localStorage.setItem(CONTRACT_TEMPLATES_KEY, JSON.stringify(all));
  } catch (_) {}
  try {
    const settings = await getSchoolSettings();
    if (settings?.id) {
      await supabase
        .from('school_settings')
        .update({ contract_templates: all, updated_at: new Date().toISOString() })
        .eq('id', settings.id);
    }
  } catch (e) {
    console.warn('Erro ao remover modalidade no Supabase:', e);
  }
}

// Modalidades padrão (podem ser editadas na página de modelos)
export const DEFAULT_MODALIDADES = ['Pós-Graduação', 'Extensão', 'Curso Livre'];

// =============================================
// DADOS DO CONTRATO
// =============================================

export async function buildContratoData(studentId: string, modalidade: string, context?: DocumentContext): Promise<ContratoData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const student = await getStudent(studentId);
  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();

  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: disciplinas } = await supabase.from('disciplinas').select('*');
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;

  // Buscar dados financeiros da matrícula (student_enrollments) se context for fornecido
  let enrollment: {
    num_parcelas?: number;
    data_inicio_prevista?: string;
    data_vencimento?: string;
    dia_vencimento_parcelas?: number;
    enrollment_program_type?: string;
    enrollment_attendance_type?: string;
    valor_sem_desconto?: number;
    valor_com_desconto?: number;
    valor_matricula?: number;
    matricula_curso?: string;
    numero_semestres?: number;
    quantidade_aulas?: number;
    vendido_por?: string;
    disciplina_ids?: string[];
  } | null = null;
  
  if (context?.enrollment_id) {
    const { data: enrollmentData } = await supabase
      .from('student_enrollments')
      .select(
        'num_parcelas, data_inicio_prevista, data_vencimento, dia_vencimento_parcelas, enrollment_program_type, enrollment_attendance_type, valor_sem_desconto, valor_com_desconto, valor_matricula, duracao_meses, numero_semestres, quantidade_aulas, vendido_por, matricula_curso, disciplina_ids'
      )
      .eq('id', context.enrollment_id)
      .maybeSingle();
    if (enrollmentData) {
      enrollment = enrollmentData;
    }
  } else if (courseId && turmaId) {
    const { data: enrollmentData } = await supabase
      .from('student_enrollments')
      .select(
        'num_parcelas, data_inicio_prevista, data_vencimento, dia_vencimento_parcelas, enrollment_program_type, enrollment_attendance_type, valor_sem_desconto, valor_com_desconto, valor_matricula, duracao_meses, numero_semestres, quantidade_aulas, vendido_por, matricula_curso, disciplina_ids'
      )
      .or(`student_id.eq.${studentId},user_id.eq.${studentId}`)
      .eq('course_id', courseId)
      .eq('turma_id', turmaId)
      .maybeSingle();
    
    if (enrollmentData) {
      enrollment = enrollmentData;
    }
  }

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);

  // Buscar disciplinas vinculadas ao CURSO do aluno (não da turma)
  const courseDisciplinas = (disciplinas as SupabaseDisciplina[] | null)?.filter((d: SupabaseDisciplina) => d.course_id === courseId) || [];
  const disciplinaNames = courseDisciplinas.map((d: { name: string }) => d.name).join(', ');
  const cargaHoraria = courseDisciplinas.reduce((s: number, d: { hours?: number }) => s + (d.hours || 0), 0);
  const courseWorkloadHours = resolveCourseWorkloadHours(course?.workload_hours, cargaHoraria);
  const enrollmentSemesters = resolvePositiveInt(enrollment?.numero_semestres);
  const enrollmentTotalClasses = resolvePositiveInt(enrollment?.quantidade_aulas);
  const courseDurationFromEnrollment = formatDuracaoMesesContratoLabel(enrollment?.duracao_meses);

  const now = new Date();
  
  // Usar dados da matrícula (enrollment) se existir, senão fallback para student
  const financeData = {
    num_parcelas: enrollment?.num_parcelas ?? student?.num_parcelas ?? undefined,
    data_inicio_prevista: enrollment?.data_inicio_prevista ?? undefined,
    data_vencimento: enrollment?.data_vencimento ?? student?.data_vencimento ?? undefined,
    dia_vencimento_parcelas: enrollment?.dia_vencimento_parcelas ?? undefined,
    valor_sem_desconto: enrollment?.valor_sem_desconto ?? student?.valor_sem_desconto ?? undefined,
    valor_com_desconto: enrollment?.valor_com_desconto ?? student?.valor_com_desconto ?? undefined,
    valor_matricula:
      enrollment?.valor_matricula != null ? enrollment.valor_matricula : undefined,
    vendido_por: enrollment?.vendido_por ?? student?.vendido_por ?? undefined,
  };
  
  const dataVencimento = financeData.data_vencimento
    ? (typeof financeData.data_vencimento === 'string' ? financeData.data_vencimento.slice(0, 10) : '')
    : '';
  const dataInicioPrevista = financeData.data_inicio_prevista
    ? (typeof financeData.data_inicio_prevista === 'string' ? financeData.data_inicio_prevista.slice(0, 10) : '')
    : '';
  const formatDate = (d: string) => {
    if (!d) return '';
    const [y, m, day] = d.split('-');
    return `${day}/${m}/${y}`;
  };

  const fullAddress = school?.address
    ? [school.address, school?.city, school?.state].filter(Boolean).join(' - ')
    : '';
  const fullStudentAddress = buildStudentFullAddress(extraData, user as unknown as Record<string, unknown>);
  const programTypes = resolveEnrollmentProgramTypes(school);
  const attendanceTypes = resolveEnrollmentAttendanceTypes(school);
  const enrollmentProgramId = normalizeEnrollmentProgramTypeId(enrollment?.enrollment_program_type);
  const enrollmentAttendanceId = normalizeEnrollmentAttendanceTypeId(enrollment?.enrollment_attendance_type);
  const enrollmentProgramLabel = programTypes.find((t) => t.id === enrollmentProgramId)?.name || enrollmentProgramId;
  const enrollmentAttendanceLabel = attendanceTypes.find((t) => t.id === enrollmentAttendanceId)?.name || enrollmentAttendanceId;
  const composedModalidade = [enrollmentProgramLabel, enrollmentAttendanceLabel].filter(Boolean).join(' - ');

  const enrollmentDisciplinaIds = mergeDisciplinaIdsFromStudentExtra(student, turmaId, enrollment);
  const allDisciplinasList = (disciplinas as SupabaseDisciplina[] | null) || [];
  const contratoPorDisciplina = Boolean(
    courseId &&
      isEnrollmentByDisciplinaForContrato(turmaId, enrollmentDisciplinaIds, student)
  );

  let contractCourseName = course?.name || 'Não informado';
  let contractMatriculaCurso =
    (enrollment?.matricula_curso != null && String(enrollment.matricula_curso).trim() !== ''
      ? String(enrollment.matricula_curso).trim()
      : undefined) || course?.name || 'Não informado';
  let contractDisciplinaNames = disciplinaNames || undefined;
  let contractCargaHoraria: string | undefined = courseWorkloadHours
    ? `${courseWorkloadHours} horas`
    : undefined;

  if (contratoPorDisciplina && courseId) {
    const discRes = resolveContratoDisciplinaPorMatricula(allDisciplinasList, courseId, {
      matricula_curso: enrollment?.matricula_curso,
      disciplina_ids: enrollmentDisciplinaIds,
    });
    if (discRes) {
      contractCourseName = discRes.nome;
      contractMatriculaCurso = discRes.nome;
      contractDisciplinaNames = discRes.nome;
      contractCargaHoraria =
        discRes.hours != null ? `${discRes.hours} horas` : undefined;
    }
  }

  return {
    student_id: user.id,
    student_name: user.name,
    student_email: user.email,
    student_phone: user.phone || extraData?.guardian_phone,
    student_cpf: extraData?.cpf || user.cpf,
    student_rg: extraData?.rg || user.rg,
    student_address: fullStudentAddress || extraData?.address || user.address,
    student_zip_code: extraData?.zip_code || user.zip_code,
    student_birth_date: extraData?.birth_date || user.birth_date,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    guardian_name: extraData?.guardian_name,
    guardian_cpf: extraData?.guardian_cpf,
    guardian_phone: extraData?.guardian_phone,
    course_name: contractCourseName,
    matricula_curso: contractMatriculaCurso,
    course_duration:
      courseDurationFromEnrollment ??
      (course?.duration_months ? `${course.duration_months} meses` : undefined),
    numero_semestres: enrollmentSemesters,
    quantidade_aulas: enrollmentTotalClasses,
    turma_name: turma?.name || 'Não informado',
    shift: turma?.shift === 'manha' ? 'Manhã' : turma?.shift === 'tarde' ? 'Tarde' : turma?.shift === 'noite' ? 'Noite' : undefined,
    modalidade: composedModalidade || modalidade || 'Pós-Graduação',
    disciplina_names: contractDisciplinaNames,
    carga_horaria: contractCargaHoraria,
    num_parcelas: financeData.num_parcelas,
    valor_sem_desconto: financeData.valor_sem_desconto,
    valor_com_desconto: financeData.valor_com_desconto,
    valor_matricula: financeData.valor_matricula,
    valor_total_curso: (() => {
      const n = financeData.num_parcelas;
      const v = financeData.valor_com_desconto ?? financeData.valor_sem_desconto;
      if (n != null && n > 0 && v != null) return v * n;
      return (student as { valor_total_curso?: number })?.valor_total_curso ?? financeData.valor_sem_desconto ?? undefined;
    })(),
    valor_total_curso_sem_desconto: (() => {
      const n = financeData.num_parcelas;
      const v = financeData.valor_sem_desconto;
      if (n != null && n > 0 && v != null) return v * n;
      return undefined;
    })(),
    data_vencimento: dataVencimento || undefined,
    dia_vencimento_parcelas: financeData.dia_vencimento_parcelas,
    vendido_por: financeData.vendido_por,
    school_name: school?.name || '',
    school_cnpj: school?.cnpj,
    school_address: fullAddress || undefined,
    school_phone: school?.phone,
    school_logo: school?.logo_url,
    director_name: school?.director_name,
    director_signature_url: school?.director_signature_url,
    contract_date: now.toLocaleDateString('pt-BR'),
    start_date: dataInicioPrevista ? formatDate(dataInicioPrevista) : undefined,
    issue_date: now.toLocaleDateString('pt-BR')
  };
}

export async function buildFichaMatriculaData(studentId: string, context?: DocumentContext): Promise<FichaMatriculaData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const student = await getStudent(studentId);
  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();

  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: disciplinas } = await supabase.from('disciplinas').select('*');
  
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;

  // Buscar dados da matrícula (enrollment)
  let enrollment: {
    num_parcelas?: number;
    data_vencimento?: string;
    valor_sem_desconto?: number;
    valor_com_desconto?: number;
    vendido_por?: string;
    created_at?: string;
    matricula_curso?: string | null;
    disciplina_ids?: string[];
  } | null = null;
  
  if (courseId && turmaId) {
    const { data: enrollmentData } = await supabase
      .from('student_enrollments')
      .select('num_parcelas, data_vencimento, valor_sem_desconto, valor_com_desconto, vendido_por, created_at, matricula_curso, disciplina_ids')
      .or(`student_id.eq.${studentId},user_id.eq.${studentId}`)
      .eq('course_id', courseId)
      .eq('turma_id', turmaId)
      .maybeSingle();
    
    if (enrollmentData) enrollment = enrollmentData;
  }

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);
  
  // Buscar disciplinas vinculadas à TURMA do aluno
  const turmaDisciplinaIds = turma?.disciplina_ids?.length
    ? turma.disciplina_ids
    : (turma?.disciplina_id ? [turma.disciplina_id] : []);
  const disciplinasList = (disciplinas as SupabaseDisciplina[] | null)?.filter((d: { id: string }) => turmaDisciplinaIds.includes(d.id)) || [];
  const disciplinaNames = disciplinasList.map((d: { name: string }) => d.name).join(', ');

  const allDiscArr = (disciplinas as SupabaseDisciplina[] | null) || [];
  const enrollmentMiniFicha: EnrollmentMiniDoc = {
    matricula_curso: enrollment?.matricula_curso ?? null,
    disciplina_ids: Array.isArray(enrollment?.disciplina_ids) ? enrollment.disciplina_ids : [],
  };
  const fichaCourseName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniFicha,
    course,
    allDisciplinas: allDiscArr,
  });
  const mergedIdsFicha = mergeDisciplinaIdsFromStudentExtra(student, turmaId, enrollmentMiniFicha);
  let fichaDisciplinaNames = disciplinaNames || undefined;
  if (
    courseId &&
    isEnrollmentByDisciplinaForContrato(turmaId, mergedIdsFicha, student)
  ) {
    const dr = resolveContratoDisciplinaPorMatricula(allDiscArr, courseId, {
      matricula_curso: enrollmentMiniFicha.matricula_curso,
      disciplina_ids: mergedIdsFicha,
    });
    if (dr) fichaDisciplinaNames = dr.nome;
  }

  const now = new Date();
  const financeData = {
    num_parcelas: enrollment?.num_parcelas ?? student?.num_parcelas ?? undefined,
    data_vencimento: enrollment?.data_vencimento ?? student?.data_vencimento ?? undefined,
    valor_sem_desconto: enrollment?.valor_sem_desconto ?? student?.valor_sem_desconto ?? undefined,
    valor_com_desconto: enrollment?.valor_com_desconto ?? student?.valor_com_desconto ?? undefined,
    vendido_por: enrollment?.vendido_por ?? student?.vendido_por ?? undefined,
  };

  return {
    student_id: user.id,
    student_name: user.name,
    student_email: user.email,
    student_phone: user.phone || extraData?.guardian_phone,
    student_cpf: extraData?.cpf || user.cpf,
    student_rg: extraData?.rg || user.rg,
    student_address: extraData?.address || user.address,
    student_zip_code: extraData?.zip_code || user.zip_code,
    student_birth_date: extraData?.birth_date || user.birth_date,
    photo_url: user.photo_url,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    guardian_name: extraData?.guardian_name,
    guardian_cpf: extraData?.guardian_cpf,
    guardian_phone: extraData?.guardian_phone,
    course_name: fichaCourseName,
    turma_name: turma?.name || 'Não informado',
    shift: turma?.shift === 'manha' ? 'Manhã' : turma?.shift === 'tarde' ? 'Tarde' : turma?.shift === 'noite' ? 'Noite' : undefined,
    modalidade: 'Pós-Graduação',
    disciplina_names: fichaDisciplinaNames,
    num_parcelas: financeData.num_parcelas,
    valor_sem_desconto: financeData.valor_sem_desconto,
    valor_com_desconto: financeData.valor_com_desconto,
    valor_total_curso: financeData.num_parcelas && financeData.valor_com_desconto 
      ? financeData.valor_com_desconto * financeData.num_parcelas 
      : undefined,
    data_vencimento: financeData.data_vencimento,
    vendido_por: financeData.vendido_por,
    enrollment_date: enrollment?.created_at ? new Date(enrollment.created_at).toLocaleDateString('pt-BR') : undefined,
    school_name: school?.name || '',
    school_logo: school?.logo_url,
    coordinator_name: school?.coordinator_name,
    coordinator_signature_url: school?.coordinator_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

export async function buildTermoQuitacaoData(studentId: string, context?: DocumentContext): Promise<TermoQuitacaoData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const student = await getStudent(studentId);
  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();

  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;

  // Buscar dados da matrícula e pagamentos
  let enrollment: { id?: string; num_parcelas?: number; valor_com_desconto?: number } | null = null;
  
  if (courseId && turmaId) {
    const { data: enrollmentData } = await supabase
      .from('student_enrollments')
      .select('id, num_parcelas, valor_com_desconto')
      .or(`student_id.eq.${studentId},user_id.eq.${studentId}`)
      .eq('course_id', courseId)
      .eq('turma_id', turmaId)
      .maybeSingle();
    
    if (enrollmentData) enrollment = enrollmentData;
  }

  // Buscar pagamentos realizados
  const { data: payments } = await supabase
    .from('student_finance_payments')
    .select('*')
    .eq('student_id', studentId)
    .eq('status', 'paga')
    .order('payment_date', { ascending: false });

  const valorTotalPago = (payments || []).reduce((acc: number, p: { amount?: number }) => acc + (p.amount || 0), 0);
  const ultimoPagamento = payments?.[0];

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);

  const { data: allDiscTermo } = await supabase.from('disciplinas').select('*');
  const enrollmentMiniTermo = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayNameTermo = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniTermo ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDiscTermo as SupabaseDisciplina[] | null) || [],
  });

  const now = new Date();
  const fullAddress = school?.address
    ? [school.address, school?.city, school?.state].filter(Boolean).join(' - ')
    : '';

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    student_rg: extraData?.rg || user.rg,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    course_name: courseDisplayNameTermo,
    turma_name: turma?.name || 'Não informado',
    num_parcelas: enrollment?.num_parcelas ?? student?.num_parcelas ?? undefined,
    valor_total_pago: valorTotalPago > 0 ? valorTotalPago : undefined,
    data_ultima_parcela: ultimoPagamento?.payment_date 
      ? new Date(ultimoPagamento.payment_date).toLocaleDateString('pt-BR') 
      : undefined,
    school_name: school?.name || '',
    school_cnpj: school?.cnpj,
    school_address: fullAddress || undefined,
    school_logo: school?.logo_url,
    director_name: school?.director_name,
    director_signature_url: school?.director_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

export const REQUERIMENTO_CANCELAMENTO_OBS_PADRAO =
  'Tendo o seu financeiro do restante das parcelas canceladas.';

export const REQUERIMENTO_CANCELAMENTO_TX_TAXA_PADRAO = 'Quitada';

type RequerimentoCancelamentoVariant = 'padrao' | 'tx_quitada';

function formatRequerimentoMoney(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
}

export async function buildRequerimentoCancelamentoData(
  studentId: string,
  context?: DocumentContext,
  overrides?: RequerimentoCancelamentoOverrides
): Promise<RequerimentoCancelamentoData | null> {
  return buildRequerimentoCancelamentoCore(studentId, context, overrides, 'padrao');
}

export async function buildRequerimentoCancelamentoTxQuitadaData(
  studentId: string,
  context?: DocumentContext,
  overrides?: RequerimentoCancelamentoOverrides
): Promise<RequerimentoCancelamentoData | null> {
  return buildRequerimentoCancelamentoCore(studentId, context, overrides, 'tx_quitada');
}

async function buildRequerimentoCancelamentoCore(
  studentId: string,
  context?: DocumentContext,
  overrides?: RequerimentoCancelamentoOverrides,
  variant: RequerimentoCancelamentoVariant = 'padrao'
): Promise<RequerimentoCancelamentoData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const student = await getStudent(studentId);
  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();

  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');

  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;

  let enrollment: {
    data_inicio_prevista?: string;
    created_at?: string;
    valor_matricula?: number | null;
    enrollment_attendance_type?: string;
    matricula_curso?: string | null;
    disciplina_ids?: string[];
  } | null = null;

  if (courseId && turmaId) {
    const { data: enrollmentData } = await supabase
      .from('student_enrollments')
      .select(
        'data_inicio_prevista, created_at, valor_matricula, enrollment_attendance_type, matricula_curso, disciplina_ids'
      )
      .or(`student_id.eq.${studentId},user_id.eq.${studentId}`)
      .eq('course_id', courseId)
      .eq('turma_id', turmaId)
      .maybeSingle();
    if (enrollmentData) enrollment = enrollmentData;
  }

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);

  const { data: allDiscReq } = await supabase.from('disciplinas').select('*');
  const enrollmentMiniReq = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniReq ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDiscReq as SupabaseDisciplina[] | null) || [],
  });

  const attendanceTypes = resolveEnrollmentAttendanceTypes(school);
  const attendanceId = normalizeEnrollmentAttendanceTypeId(enrollment?.enrollment_attendance_type);
  const attendanceLabel = attendanceTypes.find((t) => t.id === attendanceId)?.name || attendanceId;

  const dataInicioRaw = enrollment?.data_inicio_prevista || enrollment?.created_at;
  const enrollmentStartDate = formatRequerimentoDateBr(
    typeof dataInicioRaw === 'string' ? dataInicioRaw.slice(0, 10) : undefined
  );

  const courseLocal =
    (turma?.name && String(turma.name).trim()) ||
    (attendanceLabel && String(attendanceLabel).trim()) ||
    (school?.city && String(school.city).trim()) ||
    undefined;

  const taxaDefault =
    variant === 'tx_quitada'
      ? REQUERIMENTO_CANCELAMENTO_TX_TAXA_PADRAO
      : formatRequerimentoMoney(enrollment?.valor_matricula ?? undefined);

  const now = new Date();
  const issueLocation = school?.city?.trim() || 'São Paulo';
  const fullAddress = school?.address
    ? [school.address, school?.city, school?.state].filter(Boolean).join(' - ')
    : '';

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    enrollment_start_date: enrollmentStartDate || undefined,
    course_name: courseDisplayName,
    course_local: courseLocal,
    motivo_cancelamento: overrides?.motivo_cancelamento?.trim() || undefined,
    taxa_cancelamento: overrides?.taxa_cancelamento?.trim() || taxaDefault || undefined,
    observacoes: overrides?.observacoes?.trim() || REQUERIMENTO_CANCELAMENTO_OBS_PADRAO,
    school_name: school?.name || 'SOL INSTITUTO TERAPÊUTICO',
    school_logo: school?.logo_url,
    school_cnpj: school?.cnpj,
    school_address: fullAddress || undefined,
    director_name: school?.director_name,
    director_signature_url: school?.director_signature_url,
    issue_location: issueLocation,
    issue_day: now.getDate(),
    issue_month: MESES_EXTENSO[now.getMonth()],
    issue_year: now.getFullYear(),
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

function formatSchoolLocationText(
  school: SchoolSettings | null,
  issueLocation: string
): string {
  const street = school?.address?.trim();
  const city = school?.city?.trim() || issueLocation;
  if (street && city) return `${street} em ${city}`;
  if (street) return street;
  if (city) return city;
  return 'endereço não informado';
}

export async function buildTermoTrancamentoData(
  studentId: string,
  context?: DocumentContext,
  overrides?: TermoTrancamentoOverrides
): Promise<TermoTrancamentoData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const student = await getStudent(studentId);
  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();

  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');

  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;

  let enrollment: { data_inicio_prevista?: string; created_at?: string } | null = null;
  if (courseId && turmaId) {
    const { data: enrollmentData } = await supabase
      .from('student_enrollments')
      .select('data_inicio_prevista, created_at')
      .or(`student_id.eq.${studentId},user_id.eq.${studentId}`)
      .eq('course_id', courseId)
      .eq('turma_id', turmaId)
      .maybeSingle();
    if (enrollmentData) enrollment = enrollmentData;
  }

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);

  const { data: allDisc } = await supabase.from('disciplinas').select('*');
  const enrollmentMini = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMini ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDisc as SupabaseDisciplina[] | null) || [],
  });

  const dataInicioRaw = enrollment?.data_inicio_prevista || enrollment?.created_at;
  const enrollmentStartDate = formatRequerimentoDateBr(
    typeof dataInicioRaw === 'string' ? dataInicioRaw.slice(0, 10) : undefined
  );

  const now = new Date();
  const issueLocation = school?.city?.trim() || 'São Paulo';
  const schoolDisplayName = school?.name?.trim() || 'SOL INSTITUTO TERAPÊUTICO';
  const schoolLegalName =
    school?.name?.trim() || 'Sol Instituto - Escola de Formação Profissional LTDA.';

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    course_name: courseDisplayName,
    turma_name: turma?.name || 'Não informado',
    enrollment_start_date: enrollmentStartDate || undefined,
    periodo_trancamento: overrides?.periodo_trancamento?.trim() || undefined,
    motivo_trancamento: overrides?.motivo_trancamento?.trim() || undefined,
    school_name: schoolDisplayName,
    school_legal_name: schoolLegalName,
    school_cnpj: school?.cnpj,
    school_logo: school?.logo_url,
    school_location_text: formatSchoolLocationText(school, issueLocation),
    issue_location: issueLocation,
    issue_day: now.getDate(),
    issue_month: MESES_EXTENSO[now.getMonth()],
    issue_year: now.getFullYear(),
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

export async function buildAutorizacaoImagemData(studentId: string, context?: DocumentContext): Promise<AutorizacaoImagemData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();

  const { data: courses } = await supabase.from('courses').select('*');
  const { data: allDiscAut } = await supabase.from('disciplinas').select('*');
  
  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const studentAut = await getStudent(studentId);
  const enrollmentMiniAut = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayNameAut = resolveDocumentCourseNameFromEnrollment({
    student: studentAut,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniAut ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDiscAut as SupabaseDisciplina[] | null) || [],
  });

  const now = new Date();

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    student_rg: extraData?.rg || user.rg,
    student_birth_date: extraData?.birth_date || user.birth_date,
    guardian_name: extraData?.guardian_name,
    guardian_cpf: extraData?.guardian_cpf,
    course_name: courseDisplayNameAut,
    school_name: school?.name || '',
    school_cnpj: school?.cnpj,
    school_logo: school?.logo_url,
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

// =============================================
// DECLARAÇÃO DE CONCLUSÃO DE CURSO
// =============================================

export async function buildDeclaracaoConclusaoData(studentId: string, context?: DocumentContext): Promise<DeclaracaoConclusaoData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: allDisciplinas } = await supabase.from('disciplinas').select('*');
  const { data: grades } = await supabase.from('grades').select('*').eq('student_id', studentId);

  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);
  const studentDc = await getStudent(studentId);
  const enrollmentMiniDc = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);

  // Calcular carga horária total do curso
  let courseDisciplinas = (allDisciplinas as SupabaseDisciplina[] | null)?.filter(
    (d: SupabaseDisciplina) => d.course_id === courseId
  ) || [];
  courseDisciplinas = narrowCourseDisciplinasForStudentEnrollment(
    courseDisciplinas,
    courseId,
    turmaId,
    studentDc,
    enrollmentMiniDc
  );
  const courseDisplayNameDc = resolveDocumentCourseNameFromEnrollment({
    student: studentDc,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniDc ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDisciplinas as SupabaseDisciplina[] | null) || [],
  });
  const totalWorkload = resolveCourseWorkloadHours(
    course?.workload_hours,
    courseDisciplinas.reduce((sum, d) => sum + (d.hours || 0), 0)
  );

  // Calcular média geral
  const studentGrades = (grades || []).filter((g: SupabaseGrade) => 
    courseDisciplinas.some((d: SupabaseDisciplina) => d.id === g.disciplina_id)
  );
  const averageGrade = studentGrades.length > 0
    ? studentGrades.reduce((sum: number, g: SupabaseGrade) => sum + (g.score || 0), 0) / studentGrades.length
    : 0;

  const now = new Date();
  const fullAddress = school?.address
    ? [school.address, school?.city, school?.state].filter(Boolean).join(' - ')
    : '';

  return {
    student_id: user.id,
    student_name: user.name,
    student_cpf: extraData?.cpf || user.cpf,
    student_rg: extraData?.rg || user.rg,
    student_birth_date: extraData?.birth_date || user.birth_date,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    course_name: courseDisplayNameDc,
    turma_name: turma?.name || 'Não informado',
    course_duration: course?.duration_months ? `${course.duration_months} meses` : undefined,
    start_date: user.created_at ? new Date(user.created_at).toLocaleDateString('pt-BR') : undefined,
    end_date: now.toLocaleDateString('pt-BR'),
    total_workload: totalWorkload || 400,
    average_grade: Math.round(averageGrade * 10) / 10,
    school_name: school?.name || '',
    school_cnpj: school?.cnpj,
    school_address: fullAddress || undefined,
    school_logo: school?.logo_url,
    director_name: school?.director_name,
    director_signature_url: school?.director_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
    issue_location: school?.city || 'São Paulo',
  };
}

// =============================================
// CERTIFICADO DE CONCLUSÃO (FRENTE E VERSO)
// =============================================

export async function buildCertificadoConclusaoData(studentId: string, context?: DocumentContext): Promise<CertificadoConclusaoData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const school = await getSchoolSettings();
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: allDisciplinas } = await supabase.from('disciplinas').select('*');

  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);
  const studentCert = await getStudent(studentId);
  const enrollmentMiniCert = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);

  let courseDisciplinas = (allDisciplinas as SupabaseDisciplina[] | null)?.filter(
    (d: SupabaseDisciplina) => d.course_id === courseId
  ) || [];
  courseDisciplinas = narrowCourseDisciplinasForStudentEnrollment(
    courseDisciplinas,
    courseId,
    turmaId,
    studentCert,
    enrollmentMiniCert
  );
  const courseDisplayNameCert = resolveDocumentCourseNameFromEnrollment({
    student: studentCert,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniCert ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDisciplinas as SupabaseDisciplina[] | null) || [],
  });
  const totalWorkload = resolveCourseWorkloadHours(
    course?.workload_hours,
    courseDisciplinas.reduce((sum, d) => sum + (d.hours || 0), 0)
  );
  const program_contents = courseDisciplinas.map((d: SupabaseDisciplina) => ({
    content: d.name,
    workload: d.hours || 0,
  }));

  const now = new Date();
  const startDate = user.created_at ? new Date(user.created_at) : null;

  return {
    student_name: user.name,
    course_name: courseDisplayNameCert,
    period_start: startDate ? startDate.toLocaleDateString('pt-BR') : undefined,
    period_end: now.toLocaleDateString('pt-BR'),
    period_month: now.toLocaleDateString('pt-BR', { month: 'long' }),
    period_year: String(now.getFullYear()),
    total_hours: totalWorkload || 0,
    school_name: school?.name || '',
    school_logo: school?.logo_url,
    school_subtitle: school?.login_subtitle || undefined,
    campus_location: undefined,
    issue_city: school?.city || 'São Paulo',
    issue_date: now.toLocaleDateString('pt-BR'),
    instructor_name: undefined,
    instructor_signature_url: undefined,
    coordinator_name: school?.coordinator_name,
    coordinator_signature_url: school?.coordinator_signature_url,
    director_name: school?.director_name,
    director_signature_url: school?.director_signature_url,
    program_contents: program_contents.length > 0 ? program_contents : undefined,
    registration_city: school?.city,
    registration_date: now.toLocaleDateString('pt-BR'),
  };
}

// =============================================
// LISTA DE CHAMADA / REGISTRO DE PRESENÇA
// =============================================

export async function buildListaChamadaData(turmaId: string, disciplinaId?: string): Promise<ListaChamadaData | null> {
  const { data: turma } = await supabase
    .from('turmas')
    .select('*')
    .eq('id', turmaId)
    .single();
  if (!turma) return null;

  const school = await getSchoolSettings();
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: disciplinas } = await supabase.from('disciplinas').select('*');
  const { data: teachers } = await supabase.from('teachers').select('*');
  
  // Buscar alunos da turma
  const { data: students } = await supabase
    .from('students')
    .select('*')
    .contains('turma_ids', [turmaId])
    .order('name');
  
  // Se não encontrar com turma_ids, tentar com turma_id singular
  let studentList = students || [];
  if (studentList.length === 0) {
    const { data: studentsLegacy } = await supabase
      .from('students')
      .select('*')
      .eq('turma_id', turmaId)
      .order('name');
    studentList = studentsLegacy || [];
  }

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === turma.course_id);
  const disciplina = disciplinaId ? (disciplinas as SupabaseDisciplina[] | null)?.find((d: SupabaseDisciplina) => d.id === disciplinaId) : null;
  const professor = (teachers as SupabaseTeacher[] | null)?.[0];

  const now = new Date();

  return {
    school_name: school?.name || '',
    school_logo: school?.logo_url,
    coordinator_name: school?.coordinator_name,
    coordinator_signature_url: school?.coordinator_signature_url,
    course_name: course?.name || 'Não informado',
    turma_name: turma.name || 'Não informado',
    disciplina_name: disciplina?.name || 'Geral',
    professor_name: professor?.name || 'Professor',
    date: now.toLocaleDateString('pt-BR'),
    time_start: '08:00',
    time_end: '12:00',
    room_name: undefined,
    lesson_subject: undefined,
    students: studentList.map((s: SupabaseUser) => ({
      id: s.id,
      name: s.name,
      matricula: undefined,
    })),
    total_students: studentList.length,
  };
}

// =============================================
// PLANO DE ESTUDOS DO ALUNO
// =============================================

export async function buildPlanoEstudosData(studentId: string, context?: DocumentContext): Promise<PlanoEstudosData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: allDisciplinas } = await supabase.from('disciplinas').select('*');
  const { data: grades } = await supabase.from('grades').select('*').eq('student_id', studentId);

  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);

  // Buscar frequência
  const { data: studentRecord } = await supabase
    .from('students')
    .select('id')
    .eq('user_id', studentId)
    .maybeSingle();
  const studentIdForAttendance = studentRecord?.id || studentId;
  const { data: attendance } = await supabase
    .from('attendance')
    .select('*')
    .or(`student_id.eq.${studentIdForAttendance},user_id.eq.${studentId}`);

  const studentPlano = await getStudent(studentId);
  const enrollmentMiniPlano = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  let courseDisciplinas = (allDisciplinas as SupabaseDisciplina[] | null)?.filter(
    (d: SupabaseDisciplina) => d.course_id === courseId
  ) || [];
  courseDisciplinas = narrowCourseDisciplinasForStudentEnrollment(
    courseDisciplinas,
    courseId,
    turmaId,
    studentPlano,
    enrollmentMiniPlano
  );
  const courseDisplayNamePlano = resolveDocumentCourseNameFromEnrollment({
    student: studentPlano,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniPlano ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDisciplinas as SupabaseDisciplina[] | null) || [],
  });

  const totalWorkload = resolveCourseWorkloadHours(
    course?.workload_hours,
    courseDisciplinas.reduce((sum, d) => sum + (d.hours || 0), 0)
  );
  let completedWorkload = 0;

  const disciplinas = courseDisciplinas.map((disc: SupabaseDisciplina) => {
    const discGrades = (grades || []).filter((g: SupabaseGrade) => g.disciplina_id === disc.id);
    const discAttendance = (attendance as SupabaseAttendance[] | null)?.filter((a: SupabaseAttendance) => a.disciplina_id === disc.id) || [];
    
    const average = discGrades.length > 0
      ? discGrades.reduce((sum: number, g: SupabaseGrade) => sum + (g.score || 0), 0) / discGrades.length
      : undefined;
    
    const totalClasses = discAttendance.length;
    const presentClasses = discAttendance.filter((a: SupabaseAttendance) => a.status === 'presente' || a.status === 'atrasado').length;
    const frequency = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : undefined;

    // Determinar status
    let status: 'concluida' | 'em_andamento' | 'pendente' = 'pendente';
    if (average !== undefined && average >= 7) {
      status = 'concluida';
      completedWorkload += disc.hours || 0;
    } else if (discGrades.length > 0 || discAttendance.length > 0) {
      status = 'em_andamento';
    }

    return {
      id: disc.id,
      name: disc.name,
      workload: disc.hours || 60,
      grade: average,
      frequency,
      status,
    };
  });

  const now = new Date();

  return {
    student_id: user.id,
    student_name: user.name,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    course_name: courseDisplayNamePlano,
    turma_name: turma?.name || 'Não informado',
    total_workload: totalWorkload || 400,
    completed_workload: completedWorkload,
    disciplinas,
    school_name: school?.name || '',
    school_logo: school?.logo_url,
    coordinator_name: school?.coordinator_name,
    coordinator_signature_url: school?.coordinator_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
    observations: undefined,
  };
}

// =============================================
// GRADE DE HORÁRIOS / ESCALA DE AULAS
// =============================================

export async function buildGradeHorariosData(turmaId: string): Promise<GradeHorariosData | null> {
  const { data: turma } = await supabase
    .from('turmas')
    .select('*')
    .eq('id', turmaId)
    .single();
  if (!turma) return null;

  const school = await getSchoolSettings();
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: disciplinas } = await supabase.from('disciplinas').select('*');
  const { data: teachers } = await supabase.from('teachers').select('*');
  const { data: planningLessons } = await supabase
    .from('planning_lessons')
    .select('*')
    .eq('turma_id', turmaId);

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === turma.course_id);

  // Mapear aulas da grade
  const schedule = (planningLessons || []).map((lesson: { id: string; disciplina_id?: string; day_of_week?: string; time_start?: string; time_end?: string; room_id?: string }) => {
    const disc = (disciplinas as SupabaseDisciplina[] | null)?.find((d: SupabaseDisciplina) => d.id === lesson.disciplina_id);
    const teacher = (teachers as SupabaseTeacher[] | null)?.[0];
    return {
      day_of_week: lesson.day_of_week || 'Segunda',
      time_start: lesson.time_start || '08:00',
      time_end: lesson.time_end || '10:00',
      disciplina_name: disc?.name || 'Disciplina',
      professor_name: teacher?.name || 'Professor',
      room_name: undefined,
      color: course?.color,
    };
  });

  const now = new Date();
  const endOfYear = new Date(now.getFullYear(), 11, 31);

  return {
    school_name: school?.name || '',
    school_logo: school?.logo_url,
    course_name: course?.name || 'Não informado',
    turma_name: turma.name || 'Não informado',
    turno: turma.shift || 'Manhã',
    period_start: now.toLocaleDateString('pt-BR'),
    period_end: endOfYear.toLocaleDateString('pt-BR'),
    schedule,
    observations: undefined,
  };
}

// =============================================
// FICHA CADASTRAL DO ALUNO
// =============================================

export async function buildFichaCadastralData(studentId: string, context?: DocumentContext): Promise<FichaCadastralData | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', studentId)
    .single();
  if (!user) return null;

  const extraData = await getStudentExtraData(studentId);
  const school = await getSchoolSettings();
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');

  const courseId = context?.course_id ?? user.course_id;
  const turmaId = context?.turma_id ?? user.turma_id;
  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === courseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t: SupabaseTurma) => t.id === turmaId);

  const studentFc = await getStudent(studentId);
  const { data: allDiscFc } = await supabase.from('disciplinas').select('*');
  const enrollmentMiniFc = await fetchEnrollmentMiniForDocuments(studentId, courseId, turmaId, context?.enrollment_id);
  const courseDisplayNameFc = resolveDocumentCourseNameFromEnrollment({
    student: studentFc,
    courseId,
    turmaId,
    enrollmentMini: enrollmentMiniFc ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDiscFc as SupabaseDisciplina[] | null) || [],
  });

  const now = new Date();

  return {
    student_id: user.id,
    student_name: user.name,
    matricula: extraData?.matricula || generateMatricula(user.id, user.created_at),
    photo_url: user.photo_url,
    birth_date: extraData?.birth_date || user.birth_date,
    gender: extraData?.gender,
    nationality: extraData?.nationality || 'Brasileira',
    birth_place: extraData?.birth_place,
    marital_status: extraData?.marital_status,
    profession: extraData?.profession,
    cpf: extraData?.cpf || user.cpf,
    rg: extraData?.rg || user.rg,
    rg_issuer: extraData?.rg_issuer,
    email: user.email,
    phone: extraData?.phone || user.phone,
    mobile: extraData?.mobile,
    emergency_contact: extraData?.emergency_contact,
    emergency_phone: extraData?.emergency_phone,
    address: extraData?.address,
    address_number: extraData?.address_number,
    address_complement: extraData?.address_complement,
    neighborhood: extraData?.neighborhood,
    city: extraData?.city,
    state: extraData?.state,
    zip_code: extraData?.zip_code,
    course_name: courseDisplayNameFc,
    turma_name: turma?.name || 'Não informado',
    turno: turma?.shift,
    enrollment_date: user.created_at ? new Date(user.created_at).toLocaleDateString('pt-BR') : undefined,
    status: user.status === 'active' ? 'Ativo' : 'Inativo',
    escolaridade: extraData?.escolaridade,
    health_info: extraData?.health_info,
    observations: extraData?.observations,
    school_name: school?.name || '',
    school_logo: school?.logo_url,
    coordinator_name: school?.coordinator_name,
    coordinator_signature_url: school?.coordinator_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

// =============================================
// GRADE DO CURSO
// =============================================

export async function buildGradeCursoData(courseId: string): Promise<GradeCursoData | null> {
  const { data: course } = await supabase
    .from('courses')
    .select('*')
    .eq('id', courseId)
    .single();
  if (!course) return null;

  const school = await getSchoolSettings();
  const { data: allDisciplinas } = await supabase.from('disciplinas').select('*');
  const { data: teachers } = await supabase.from('teachers').select('*');

  const courseDisciplinas = (allDisciplinas as SupabaseDisciplina[] | null)?.filter(
    (d: SupabaseDisciplina) => d.course_id === courseId
  ) || [];

  const totalWorkload = resolveCourseWorkloadHours(
    course?.workload_hours,
    courseDisciplinas.reduce((sum, d) => sum + (d.hours || 0), 0)
  );

  const disciplinas = courseDisciplinas.map((disc: SupabaseDisciplina) => {
    const teacher = (teachers as SupabaseTeacher[] | null)?.find((t: SupabaseTeacher) => t.specialties?.includes(disc.id));
    return {
      id: disc.id,
      name: disc.name,
      workload: disc.hours || 60,
      description: disc.description || undefined,
      professor_name: teacher?.name,
    };
  });

  const now = new Date();

  return {
    course_id: course.id,
    course_name: course.name,
    course_description: course.description,
    total_workload: totalWorkload || 400,
    total_disciplinas: courseDisciplinas.length,
    duration: course.duration_months ? `${course.duration_months} meses` : undefined,
    modality: undefined,
    disciplinas,
    requirements: undefined,
    observations: undefined,
    school_name: school?.name || '',
    school_logo: school?.logo_url,
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

// =============================================
// DIÁRIO DE CLASSE
// =============================================

export async function buildDiarioClasseData(turmaId: string): Promise<DiarioClasseData | null> {
  const { data: turma } = await supabase
    .from('turmas')
    .select('*')
    .eq('id', turmaId)
    .single();
  if (!turma) return null;

  const school = await getSchoolSettings();
  const { data: courses } = await supabase.from('courses').select('*');
  const { data: allDisciplinas } = await supabase.from('disciplinas').select('*');
  const { data: teachers } = await supabase.from('teachers').select('*');
  
  // Buscar eventos/aulas da agenda para esta turma
  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('turma_id', turmaId)
    .order('start_time', { ascending: true });

  // Buscar alunos da turma
  const { data: students } = await supabase
    .from('students')
    .select('*')
    .contains('turma_ids', [turmaId]);
  
  // Se não encontrar com turma_ids, tentar com turma_id singular
  let studentList = students || [];
  if (studentList.length === 0) {
    const { data: studentsLegacy } = await supabase
      .from('students')
      .select('*')
      .eq('turma_id', turmaId)
      .order('name');
    studentList = studentsLegacy || [];
  }

  // Buscar dados extras dos alunos para matricula/phone
  const studentIds = studentList.map((s: SupabaseUser) => s.user_id || s.id);
  const { data: extraDataList } = studentIds.length > 0
    ? await supabase.from('student_extra_data').select('*').in('user_id', studentIds)
    : { data: [] };

  const course = (courses as SupabaseCourse[] | null)?.find((c: SupabaseCourse) => c.id === turma.course_id);

  // Obter IDs das disciplinas da turma
  const turmaDisciplinaIds: string[] = Array.isArray(turma.disciplina_ids) 
    ? turma.disciplina_ids 
    : (turma.disciplina_id ? [turma.disciplina_id] : []);

  // Agrupar eventos por disciplina
  const disciplinasMap = new Map<string, {
    id: string;
    name: string;
    teacher_name?: string;
    workload?: number;
    aulas: {
      id: string;
      date: string;
      time_start: string;
      time_end: string;
      title?: string;
      description?: string;
      modality: string;
      location?: string;
      online_link?: string;
      status: string;
    }[];
  }>();

  // Inicializar disciplinas da turma
  for (const discId of turmaDisciplinaIds) {
    const disc = (allDisciplinas as SupabaseDisciplina[] | null)?.find((d: SupabaseDisciplina) => d.id === discId);
    if (disc) {
      const teacher = (teachers as SupabaseTeacher[] | null)?.find((t: SupabaseTeacher) => t.specialties?.includes(disc.id));
      disciplinasMap.set(disc.id, {
        id: disc.id,
        name: disc.name,
        teacher_name: teacher?.name,
        workload: disc.hours,
        aulas: []
      });
    }
  }

  // Adicionar aulas aos respectivos disciplinas
  let totalAulas = 0;
  for (const event of (events || [])) {
    const discId = event.disciplina_id;
    if (discId && disciplinasMap.has(discId)) {
      const disc = disciplinasMap.get(discId)!;
      disc.aulas.push({
        id: event.id,
        date: event.start_time?.split('T')[0] || '',
        time_start: event.start_time?.split('T')[1]?.slice(0, 5) || '00:00',
        time_end: event.end_time?.split('T')[1]?.slice(0, 5) || '00:00',
        title: event.title,
        description: event.description,
        modality: event.type || 'presencial',
        location: event.location,
        online_link: event.meet_link,
        status: event.status || 'agendado',
      });
      totalAulas++;
    } else if (!discId) {
      // Evento sem disciplina específica - criar categoria "Geral"
      if (!disciplinasMap.has('_geral')) {
        disciplinasMap.set('_geral', {
          id: '_geral',
          name: 'Eventos Gerais',
          aulas: []
        });
      }
      disciplinasMap.get('_geral')!.aulas.push({
        id: event.id,
        date: event.start_time?.split('T')[0] || '',
        time_start: event.start_time?.split('T')[1]?.slice(0, 5) || '00:00',
        time_end: event.end_time?.split('T')[1]?.slice(0, 5) || '00:00',
        title: event.title,
        description: event.description,
        modality: event.type || 'presencial',
        location: event.location,
        online_link: event.meet_link,
        status: event.status || 'agendado',
      });
      totalAulas++;
    }
  }

  // Converter map para array e ordenar aulas por data (mais antiga primeiro)
  const disciplinas = Array.from(disciplinasMap.values())
    .filter(d => d.aulas.length > 0 || turmaDisciplinaIds.includes(d.id))
    .map(d => ({
      ...d,
      aulas: d.aulas.sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time_start}`);
        const dateB = new Date(`${b.date}T${b.time_start}`);
        return dateA.getTime() - dateB.getTime();
      })
    }));

  // Montar lista de alunos
  const studentsFormatted = studentList.map((s: SupabaseUser) => {
    const extra = (extraDataList as StudentExtraData[] | null)?.find((e: StudentExtraData) => e.user_id === (s.user_id || s.id));
    return {
      id: s.id,
      name: s.name,
      matricula: extra?.matricula || generateMatricula(s.id, s.created_at || ''),
      email: s.email,
      phone: extra?.phone || (s as { phone?: string }).phone,
      status: s.status === 'active' ? 'Ativo' : (s.status || '-'),
    };
  }).sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name));

  const now = new Date();
  const fullAddress = school?.address
    ? [school.address, school?.city, school?.state].filter(Boolean).join(' - ')
    : '';

  // Determinar turno label
  const shiftLabels: Record<string, string> = {
    manha: 'Manhã',
    tarde: 'Tarde',
    noite: 'Noite',
  };

  return {
    turma_id: turma.id,
    turma_name: turma.name,
    course_name: course?.name || 'Não informado',
    year: turma.year || now.getFullYear(),
    semester: turma.semester ? `${turma.semester}º Semestre` : '1º Semestre',
    shift: shiftLabels[turma.shift] || turma.shift || 'Não informado',
    start_date: turma.start_date ? new Date(turma.start_date).toLocaleDateString('pt-BR') : undefined,
    end_date: turma.end_date ? new Date(turma.end_date).toLocaleDateString('pt-BR') : undefined,
    disciplinas,
    total_aulas: totalAulas,
    students: studentsFormatted,
    total_students: studentsFormatted.length,
    school_name: school?.name || '',
    school_logo: school?.logo_url,
    school_address: fullAddress || undefined,
    coordinator_name: school?.coordinator_name,
    coordinator_signature_url: school?.coordinator_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
  };
}

export async function buildDocumentData(
  type: DocumentType, 
  studentId: string,
  options?: { modalidade?: string },
  context?: DocumentContext
): Promise<CarteirinhaData | BoletimData | HistoricoData | DeclaracaoData | AtestadoFrequenciaData | ContratoData | FichaMatriculaData | TermoQuitacaoData | RequerimentoCancelamentoData | TermoTrancamentoData | AutorizacaoImagemData | DeclaracaoConclusaoData | CertificadoConclusaoData | PlanoEstudosData | FichaCadastralData | null> {
  switch (type) {
    case 'carteirinha':
      return await buildCarteirinhaData(studentId, context);
    case 'boletim':
      return await buildBoletimData(studentId, undefined, context);
    case 'historico':
      return await buildHistoricoData(studentId, context);
    case 'declaracao':
      return await buildDeclaracaoData(studentId, context);
    case 'declaracao_matricula_pos':
      return null;
    case 'atestado':
      return await buildAtestadoData(studentId, context);
    case 'contrato':
      return await buildContratoData(studentId, options?.modalidade || 'Pós-Graduação', context);
    case 'ficha_matricula':
      return await buildFichaMatriculaData(studentId, context);
    case 'termo_quitacao':
      return await buildTermoQuitacaoData(studentId, context);
    case 'requerimento_cancelamento':
      return await buildRequerimentoCancelamentoData(studentId, context);
    case 'requerimento_cancelamento_tx_quitada':
      return await buildRequerimentoCancelamentoTxQuitadaData(studentId, context);
    case 'termo_trancamento':
    case 'termo_trancamento_ped_fin':
      return await buildTermoTrancamentoData(studentId, context);
    case 'autorizacao_imagem':
      return await buildAutorizacaoImagemData(studentId, context);
    case 'declaracao_conclusao':
      return await buildDeclaracaoConclusaoData(studentId, context);
    case 'certificado_conclusao':
      return await buildCertificadoConclusaoData(studentId, context);
    case 'plano_estudos':
      return await buildPlanoEstudosData(studentId, context);
    case 'ficha_cadastral':
      return await buildFichaCadastralData(studentId, context);
    default:
      console.error('Tipo de documento não suportado:', type);
      return null;
  }
}

