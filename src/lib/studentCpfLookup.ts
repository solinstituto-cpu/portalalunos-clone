// =============================================
// CPF do aluno — múltiplas fontes (students, users, student_extra_data)
// =============================================

import { supabase } from './supabase';
import type { StudentItem } from './supabaseService';

const PAGE_SIZE = 1000;
const BATCH_SIZE = 100;

export type StudentCpfEnrollmentHint = {
  student_id?: string | null;
  user_id?: string | null;
};

export function formatCpfBr(cpf?: string | null): string {
  if (!cpf?.trim()) return '';
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) return cpf.trim();
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export async function loadStudentExtraCpfByUserId(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from('student_extra_data')
      .select('user_id, cpf')
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      console.error('Erro ao carregar CPF de student_extra_data:', error);
      break;
    }
    const rows = data || [];
    for (const row of rows) {
      const userId = String((row as { user_id?: string }).user_id || '');
      const cpf = String((row as { cpf?: string }).cpf || '').trim();
      if (userId && cpf) map.set(userId, cpf);
    }
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return map;
}

export async function loadUsersCpfByIds(ids: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = Array.from(new Set(ids.filter(Boolean)));
  for (let i = 0; i < unique.length; i += BATCH_SIZE) {
    const batch = unique.slice(i, i + BATCH_SIZE);
    const { data, error } = await supabase.from('users').select('id, cpf').in('id', batch);
    if (error) {
      console.error('Erro ao carregar CPF de users:', error);
      continue;
    }
    for (const row of data || []) {
      const id = String((row as { id?: string }).id || '');
      const cpf = String((row as { cpf?: string }).cpf || '').trim();
      if (id && cpf) map.set(id, cpf);
    }
  }
  return map;
}

function buildStudentIdToUserId(
  students: StudentItem[],
  enrollmentHints?: StudentCpfEnrollmentHint[]
): Map<string, string> {
  const map = new Map<string, string>();
  for (const s of students) {
    if (s.user_id) map.set(s.id, s.user_id);
  }
  for (const e of enrollmentHints ?? []) {
    const studentId = e.student_id?.trim();
    const userId = e.user_id?.trim();
    if (studentId && userId) map.set(studentId, userId);
  }
  return map;
}

function collectCpfLookupIds(
  students: StudentItem[],
  studentIdToUserId: Map<string, string>
): string[] {
  const ids = new Set<string>();
  for (const s of students) {
    ids.add(s.id);
    if (s.user_id) ids.add(s.user_id);
    const linked = studentIdToUserId.get(s.id);
    if (linked) ids.add(linked);
  }
  return Array.from(ids);
}

function resolveCpfForStudent(
  student: Pick<StudentItem, 'cpf' | 'user_id' | 'id' | 'email'>,
  studentIdToUserId: Map<string, string>,
  cpfByKey: Map<string, string>,
  usersCpfById: Map<string, string>,
  extraCpfByUserId: Map<string, string>,
  cpfByEmail: Map<string, string>
): string | undefined {
  const direct = student.cpf?.trim();
  if (direct) return direct;

  const tryKeys = [student.id, student.user_id, studentIdToUserId.get(student.id)].filter(
    Boolean
  ) as string[];
  const uniqueKeys = Array.from(new Set(tryKeys));

  for (const key of uniqueKeys) {
    const fromKey = cpfByKey.get(key);
    if (fromKey) return fromKey;

    const userId = studentIdToUserId.get(key) || key;
    const fromExtra = extraCpfByUserId.get(userId) || extraCpfByUserId.get(key);
    if (fromExtra) return fromExtra;

    const fromUser = usersCpfById.get(userId) || usersCpfById.get(key);
    if (fromUser) return fromUser;
  }

  const email = student.email?.trim().toLowerCase();
  if (email) {
    const fromEmail = cpfByEmail.get(email);
    if (fromEmail) return fromEmail;
  }

  return undefined;
}

/** Enriquece lista de alunos com CPF de users, student_extra_data e outras instâncias do mesmo aluno. */
export async function enrichStudentsWithCpf(
  students: StudentItem[],
  enrollmentHints?: StudentCpfEnrollmentHint[]
): Promise<StudentItem[]> {
  if (!students.length) return students;

  const studentIdToUserId = buildStudentIdToUserId(students, enrollmentHints);
  const cpfByKey = new Map<string, string>();
  const cpfByEmail = new Map<string, string>();

  for (const s of students) {
    const cpf = s.cpf?.trim();
    if (!cpf) continue;
    cpfByKey.set(s.id, cpf);
    if (s.user_id) cpfByKey.set(s.user_id, cpf);
    const email = s.email?.trim().toLowerCase();
    if (email) cpfByEmail.set(email, cpf);
  }

  const lookupIds = collectCpfLookupIds(students, studentIdToUserId);
  const [usersCpfById, extraCpfByUserId] = await Promise.all([
    loadUsersCpfByIds(lookupIds),
    loadStudentExtraCpfByUserId(),
  ]);

  for (const [id, cpf] of usersCpfById) cpfByKey.set(id, cpf);
  for (const [id, cpf] of extraCpfByUserId) cpfByKey.set(id, cpf);

  return students.map((s) => {
    const cpf = resolveCpfForStudent(
      s,
      studentIdToUserId,
      cpfByKey,
      usersCpfById,
      extraCpfByUserId,
      cpfByEmail
    );
    if (!cpf || cpf === s.cpf) return s;
    return { ...s, cpf };
  });
}

/** Enriquece um único aluno (consulta pontual em users + student_extra_data). */
export async function enrichStudentWithCpf(
  student: StudentItem | null,
  enrollmentHints?: StudentCpfEnrollmentHint[]
): Promise<StudentItem | null> {
  if (!student) return null;
  const [enriched] = await enrichStudentsWithCpf([student], enrollmentHints);
  return enriched ?? null;
}
