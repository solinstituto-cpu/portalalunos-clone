// =============================================
// SERVIÇO: VARIÁVEIS DE MERGE PARA DOCUMENTOS
// =============================================

import { supabase } from '../../../lib/supabase';
import { getStudent } from '../../../lib/supabaseService';
import {
  applyDocumentPlaceholders,
  fetchEnrollmentMiniForDocuments,
  generateMatricula,
  getSchoolSettings,
  getStudentExtraData,
  resolveDocumentCourseNameFromEnrollment,
  type DocumentContext,
} from './documentService';
import type { DocumentCategoryConfig, GenericCategoryDocumentData, DocumentType } from '../types';
import { DOCUMENT_TYPE_LABELS } from '../types';

const MESES_EXTENSO = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function formatDateExtenso(date: Date): string {
  const d = date.getDate();
  const m = MESES_EXTENSO[date.getMonth()] ?? '';
  const y = date.getFullYear();
  return `${d} de ${m} de ${y}`;
}

function formatMoney(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
}

function shiftLabel(shift?: string): string {
  if (shift === 'manha') return 'Manhã';
  if (shift === 'tarde') return 'Tarde';
  if (shift === 'noite') return 'Noite';
  return shift || '';
}

interface SupabaseCourse {
  id: string;
  name: string;
  duration_months?: number;
  workload_hours?: number | null;
}

interface SupabaseTurma {
  id: string;
  name: string;
  shift?: string;
}

interface SupabaseDisciplina {
  id: string;
  name: string;
  course_id: string;
}

export async function buildDocumentMergeVariables(
  studentId: string | null,
  context?: DocumentContext,
  manualValues: Record<string, string> = {},
  options?: { turmaId?: string; courseId?: string; title?: string }
): Promise<Record<string, string>> {
  const school = await getSchoolSettings();
  const now = new Date();
  const issueDate = now.toLocaleDateString('pt-BR');
  const issueLocation =
    school?.city && school?.state ? `${school.city} - ${school.state}` : school?.city || '';

  const vars: Record<string, string> = {
    RAZAO_SOCIAL: school?.name || '',
    NOME_ESCOLA: school?.name || '',
    CNPJ_ESCOLA: school?.cnpj || '',
    ENDERECO_ESCOLA: school?.address
      ? `${school.address}${school.city ? `, ${school.city}` : ''}${school.state ? ` - ${school.state}` : ''}`
      : '',
    TELEFONE_ESCOLA: school?.phone || '',
    EMAIL_ESCOLA: school?.email || '',
    DIRETOR_NOME: school?.director_name || '',
    COORDENADOR_NOME: school?.coordinator_name || '',
    CIDADE_ESCOLA: school?.city || '',
    ESTADO_ESCOLA: school?.state || '',
    DATA_DOCUMENTO: issueDate,
    DATA_DOCUMENTO_EXTENSO: formatDateExtenso(now),
    LOCAL_DOCUMENTO: issueLocation,
    TITULO_DOCUMENTO: options?.title || '',
    PERIODO_LETIVO: `${now.getFullYear()}.${now.getMonth() < 6 ? 1 : 2}`,
    ...manualValues,
  };

  const courseId = options?.courseId ?? context?.course_id;
  const turmaId = options?.turmaId ?? context?.turma_id;

  if (courseId) {
    const { data: course } = await supabase.from('courses').select('*').eq('id', courseId).maybeSingle();
    if (course) {
      const c = course as unknown as SupabaseCourse;
      vars.CURSO_MATRICULADO = c.name || vars.CURSO_MATRICULADO || '';
      vars.CARGA_HORARIA = c.workload_hours != null ? `${c.workload_hours} horas` : '';
      vars.DURACAO_CURSO = c.duration_months != null ? `${c.duration_months} meses` : '';
    }
  }

  if (turmaId) {
    const { data: turma } = await supabase.from('turmas').select('*').eq('id', turmaId).maybeSingle();
    if (turma) {
      const t = turma as unknown as SupabaseTurma;
      vars.TURMA_NOME = t.name || '';
      vars.TURNO = shiftLabel(t.shift);
    }
  }

  if (!studentId) return vars;

  const { data: userRow } = await supabase.from('users').select('*').eq('id', studentId).single();
  if (!userRow) return vars;
  const user = userRow as Record<string, unknown>;

  const extraData = await getStudentExtraData(studentId);
  const student = await getStudent(studentId);

  const resolvedCourseId = String(
    context?.course_id ?? user.course_id ?? courseId ?? ''
  ) || undefined;
  const resolvedTurmaId = String(
    context?.turma_id ?? user.turma_id ?? turmaId ?? ''
  ) || undefined;

  const { data: courses } = await supabase.from('courses').select('*');
  const { data: turmas } = await supabase.from('turmas').select('*');
  const { data: allDisc } = await supabase.from('disciplinas').select('*');

  const course = (courses as SupabaseCourse[] | null)?.find((c) => c.id === resolvedCourseId);
  const turma = (turmas as SupabaseTurma[] | null)?.find((t) => t.id === resolvedTurmaId);
  const enrollmentMini = await fetchEnrollmentMiniForDocuments(
    studentId,
    resolvedCourseId,
    resolvedTurmaId,
    context?.enrollment_id
  );

  const courseDisplayName = resolveDocumentCourseNameFromEnrollment({
    student,
    courseId: resolvedCourseId,
    turmaId: resolvedTurmaId,
    enrollmentMini: enrollmentMini ?? { disciplina_ids: [], matricula_curso: null },
    course,
    allDisciplinas: (allDisc as SupabaseDisciplina[] | null) || [],
  });

  const disciplinaNames = ((allDisc as SupabaseDisciplina[] | null) || [])
    .filter((d) => enrollmentMini?.disciplina_ids?.includes(d.id))
    .map((d) => d.name)
    .join(', ');

  vars.NOME_ALUNO = String(user.name || '');
  vars.EMAIL_ALUNO = String(user.email || '');
  vars.CPF_ALUNO = String(extraData?.cpf || user.cpf || '');
  vars.RG_ALUNO = String(extraData?.rg || user.rg || '');
  vars.DATA_NASCIMENTO_ALUNO = extraData?.birth_date
    ? new Date(extraData.birth_date).toLocaleDateString('pt-BR')
    : '';
  vars.TELEFONE_CELULAR_ALUNO = String(user.phone || '');
  vars.ENDERECO_ALUNO = extraData?.address
    ? `${extraData.address}${extraData.city ? `, ${extraData.city}` : ''}${extraData.state ? ` - ${extraData.state}` : ''}`
    : '';
  vars.ENDERECO_ALUNO_CEP = extraData?.zip_code || '';
  vars.CODIGO_MATRICULA_ALUNO =
    extraData?.matricula ||
    generateMatricula(String(user.id), String(user.created_at || new Date().toISOString()));
  vars.CURSO_MATRICULADO = courseDisplayName || course?.name || '';
  vars.TURMA_NOME = turma?.name || vars.TURMA_NOME || '';
  vars.TURNO = shiftLabel(turma?.shift) || vars.TURNO || '';
  vars.CARGA_HORARIA =
    course?.workload_hours != null ? `${course.workload_hours} horas` : vars.CARGA_HORARIA || '';
  vars.DURACAO_CURSO =
    course?.duration_months != null ? `${course.duration_months} meses` : vars.DURACAO_CURSO || '';
  vars.DISCIPLINAS = disciplinaNames || vars.DISCIPLINAS || '';

  // Financeiro básico da matrícula
  if (enrollmentMini) {
    const em = enrollmentMini as Record<string, unknown>;
    if (em.valor_matricula != null) vars.VALOR_MATRICULA = formatMoney(Number(em.valor_matricula));
    if (em.valor_parcela != null) vars.VALOR_PARCELA = formatMoney(Number(em.valor_parcela));
    if (em.num_parcelas != null) vars.NUM_PARCELAS = String(em.num_parcelas);
    if (em.valor_total != null) vars.VALOR_TOTAL_CURSO = formatMoney(Number(em.valor_total));
    if (em.data_vencimento) {
      vars.DATA_VENCIMENTO = formatDateExtenso(new Date(String(em.data_vencimento)));
    }
  }

  return vars;
}

export async function buildGenericCategoryDocumentData(
  category: DocumentCategoryConfig,
  studentId: string | null,
  context?: DocumentContext,
  manualValues: Record<string, string> = {},
  scopeIds?: { turmaId?: string; courseId?: string }
): Promise<GenericCategoryDocumentData | null> {
  const school = await getSchoolSettings();
  if (!school) return null;

  const vars = await buildDocumentMergeVariables(studentId, context, manualValues, {
    turmaId: scopeIds?.turmaId,
    courseId: scopeIds?.courseId,
    title: category.title,
  });

  vars.TITULO_DOCUMENTO = category.title;

  const intro = applyDocumentPlaceholders(category.intro_text, vars);
  const body = category.body_sections.map((s) => applyDocumentPlaceholders(s, vars));
  const closing = applyDocumentPlaceholders(category.closing_text, vars);

  let studentName: string | undefined;
  let studentCpf: string | undefined;
  let studentRg: string | undefined;
  let matricula: string | undefined;

  if (studentId) {
    const { data: userRow } = await supabase.from('users').select('name').eq('id', studentId).single();
    const extra = await getStudentExtraData(studentId);
    studentName = userRow ? String((userRow as Record<string, unknown>).name || '') : undefined;
    studentCpf = extra?.cpf;
    studentRg = extra?.rg;
    matricula = extra?.matricula;
  }

  const now = new Date();
  const issueLocation =
    school.city && school.state ? `${school.city} - ${school.state}` : school.city;

  return {
    document_type: category.document_type,
    category_title: category.title || DOCUMENT_TYPE_LABELS[category.document_type],
    template_source: category.template_source,
    intro_html: intro,
    body_sections: body.filter((s) => s.trim().length > 0),
    closing_html: closing,
    student_name: studentName ?? vars.NOME_ALUNO,
    student_cpf: studentCpf ?? vars.CPF_ALUNO,
    student_rg: studentRg ?? vars.RG_ALUNO,
    matricula: matricula ?? vars.CODIGO_MATRICULA_ALUNO,
    course_name: vars.CURSO_MATRICULADO,
    turma_name: vars.TURMA_NOME,
    school_name: school.name || '',
    school_cnpj: school.cnpj,
    school_address: school.address
      ? `${school.address}${school.city ? `, ${school.city}` : ''}${school.state ? ` - ${school.state}` : ''}`
      : undefined,
    school_logo: school.logo_url,
    school_stamp_url: school.school_stamp_url,
    director_name: school.director_name,
    director_signature_url: school.director_signature_url,
    coordinator_name: school.coordinator_name,
    coordinator_signature_url: school.coordinator_signature_url,
    issue_date: now.toLocaleDateString('pt-BR'),
    issue_location: issueLocation,
  };
}

export async function buildMergeVariablesForWord(
  documentType: DocumentType,
  studentId: string | null,
  context?: DocumentContext,
  manualValues: Record<string, string> = {},
  scopeIds?: { turmaId?: string; courseId?: string }
): Promise<Record<string, string>> {
  const title = DOCUMENT_TYPE_LABELS[documentType];
  return buildDocumentMergeVariables(studentId, context, manualValues, {
    ...scopeIds,
    title,
  });
}
