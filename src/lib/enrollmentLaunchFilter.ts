/**
 * Filtro de alunos para lançamento de frequência e notas:
 * apenas matrículas com estes status (nomes como cadastrados em Gestão → Status).
 * Inclui Reposição para aparecer em chamadas, agenda (frequência no evento) e listagens de lançamento.
 */
import type { StudentEnrollment, StudentItem } from './supabaseService';

export const LAUNCH_ALLOWED_ENROLLMENT_STATUS_NAMES = [
  'Concluído',
  'Curso rápido',
  'Confirmado',
  'Reposição',
] as const;

function normalizeStatusLabel(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

export function buildEnrollmentStatusNameMap(statuses: { id: string; name: string }[]): Map<string, string> {
  return new Map(statuses.map((s) => [s.id, s.name]));
}

/**
 * Regras específicas de lista de chamada / frequência:
 * - Concluído: nunca entra na lista.
 * - Transferido / Cancelado: entra só para aulas com data **anterior** ao dia em que o status foi registrado (`status_changed_at`).
 * - Tipo de matrícula: não restringe por `disciplina_ids` para não excluir alunos de matrícula por disciplina
 *   em chamadas/frequência (pedido da escola: qualquer tipo de matrícula deve aparecer).
 * - Reposição / Confirmado / Curso rápido: entram quando o `status_id` está em `allowedStatusIds` (whitelist LAUNCH).
 * - Demais status: se `allowedStatusIds` estiver vazio, libera; senão exige status_id permitido.
 * - Migração/legado: quando não há `status_id`, considera permitido para não sumir aluno válido em aulas antigas.
 */
export function enrollmentRowPassesFrequencyAccess(
  e: StudentEnrollment,
  opts: {
    eventDisciplinaId: string | undefined;
    eventDate: string;
    statusIdToName: Map<string, string>;
    allowedStatusIds: Set<string>;
  }
): boolean {
  const { eventDate, statusIdToName, allowedStatusIds } = opts;

  const name = (e.status_id && statusIdToName.get(e.status_id)) || '';
  const n = normalizeStatusLabel(name);
  const concl = normalizeStatusLabel('Concluído');
  const transf = normalizeStatusLabel('Transferido');
  const canc = normalizeStatusLabel('Cancelado');

  if (n === concl) return false;

  const changedRaw = e.status_changed_at;
  const changedDay = changedRaw ? String(changedRaw).slice(0, 10) : null;
  if (n === transf || n === canc) {
    if (!changedDay) return false;
    if (eventDate >= changedDay) return false;
    return true;
  }

  if (allowedStatusIds.size === 0) return true;
  if (!e.status_id) return true;
  return allowedStatusIds.has(e.status_id);
}

/** Config mínima para mapear `enrollment_attendance_type` → nome exibido na chamada. */
export type EnrollmentAttendanceTypeConfigLite = { id: string; name: string };

const DEFAULT_ENROLLMENT_ATTENDANCE_LABELS: Record<string, string> = {
  presencial: 'Presencial',
  online: 'Online',
  hibrido: 'Híbrido',
};

function normalizeAttendanceTypeId(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

/**
 * Rótulo do formato da matrícula (Presencial / Online / Híbrido) para lista de frequência.
 * Usa a matrícula na turma; se o evento tiver `course_id`, prioriza linha com o mesmo curso.
 */
export function resolveEnrollmentAttendanceDisplayLabel(
  studentId: string,
  enrollments: StudentEnrollment[],
  turmaId: string | undefined,
  courseId: string | undefined,
  typeConfig?: EnrollmentAttendanceTypeConfigLite[] | null
): string {
  if (!turmaId) return '';
  const mine = enrollments.filter(
    (e) =>
      (e.student_id === studentId || e.user_id === studentId) &&
      e.turma_id === turmaId &&
      (!courseId || !e.course_id || e.course_id === courseId)
  );
  if (mine.length === 0) return '';
  const exact = courseId ? mine.find((e) => e.course_id === courseId) : undefined;
  const row = exact || mine[0];
  const rawId = String(row.enrollment_attendance_type || 'presencial').trim();
  const idNorm = normalizeAttendanceTypeId(rawId);
  if (typeConfig?.length) {
    const found = typeConfig.find((t) => normalizeAttendanceTypeId(t.id) === idNorm);
    if (found?.name?.trim()) return found.name.trim();
  }
  return (
    DEFAULT_ENROLLMENT_ATTENDANCE_LABELS[idNorm] ||
    (rawId ? rawId.charAt(0).toUpperCase() + rawId.slice(1) : 'Presencial')
  );
}

export function filterStudentsForTurmaFrequency(
  baseStudents: { id: string; name: string }[],
  enrollments: StudentEnrollment[],
  turmaId: string,
  courseId: string | undefined,
  opts: {
    eventDate: string;
    eventDisciplinaId?: string | null;
    statusIdToName: Map<string, string>;
    allowedStatusIds: Set<string>;
  }
): { id: string; name: string }[] {
  return baseStudents.filter((s) => {
    const mine = enrollments.filter(
      (e) =>
        (e.student_id === s.id || e.user_id === s.id) &&
        e.turma_id === turmaId &&
        (!courseId || !e.course_id || e.course_id === courseId)
    );
    // Sem matrícula em student_enrollments: mantém compatibilidade só quando não há whitelist de status (ex.: professor).
    if (mine.length === 0) return allowedStatusIds.size === 0;
    return mine.some((e) =>
      enrollmentRowPassesFrequencyAccess(e, {
        eventDisciplinaId: opts.eventDisciplinaId || undefined,
        eventDate: opts.eventDate,
        statusIdToName: opts.statusIdToName,
        allowedStatusIds: opts.allowedStatusIds,
      })
    );
  });
}

export function filterStudentItemsForTurmaFrequency(
  baseStudents: StudentItem[],
  enrollments: StudentEnrollment[],
  turmaId: string,
  courseId: string | undefined,
  opts: {
    eventDate: string;
    eventDisciplinaId?: string | null;
    statusIdToName: Map<string, string>;
    allowedStatusIds: Set<string>;
  }
): StudentItem[] {
  return baseStudents.filter((s) => {
    const mine = enrollments.filter(
      (e) =>
        (e.student_id === s.id || e.user_id === s.id) &&
        e.turma_id === turmaId &&
        (!courseId || !e.course_id || e.course_id === courseId)
    );
    if (mine.length === 0) return allowedStatusIds.size === 0;
    return mine.some((e) =>
      enrollmentRowPassesFrequencyAccess(e, {
        eventDisciplinaId: opts.eventDisciplinaId || undefined,
        eventDate: opts.eventDate,
        statusIdToName: opts.statusIdToName,
        allowedStatusIds: opts.allowedStatusIds,
      })
    );
  });
}

/** Resolve IDs dos status permitidos a partir da lista cadastrada no banco. */
export function resolveLaunchAllowedStatusIds(statuses: { id: string; name: string }[]): {
  ids: Set<string>;
  resolved: boolean;
} {
  const wanted = new Set(LAUNCH_ALLOWED_ENROLLMENT_STATUS_NAMES.map((n) => normalizeStatusLabel(n)));
  const ids = new Set<string>();
  for (const st of statuses) {
    if (wanted.has(normalizeStatusLabel(st.name))) ids.add(st.id);
  }
  return { ids, resolved: ids.size > 0 };
}

/** Lista base (id + name) filtrada por matrículas na turma com status permitido. */
export function filterStudentsForTurmaLaunch(
  baseStudents: { id: string; name: string }[],
  enrollments: StudentEnrollment[],
  turmaId: string,
  courseId: string | undefined,
  allowedStatusIds: Set<string>
): { id: string; name: string }[] {
  if (allowedStatusIds.size === 0) return baseStudents;

  const allowedStudentIds = new Set<string>();
  for (const e of enrollments) {
    if (e.turma_id !== turmaId || !e.student_id) continue;
    if (courseId && e.course_id && e.course_id !== courseId) continue;
    if (e.status_id && allowedStatusIds.has(e.status_id)) allowedStudentIds.add(e.student_id);
  }

  return baseStudents.filter((s) => {
    const hasFormal = enrollments.some((e) => e.student_id === s.id && e.turma_id === turmaId);
    if (!hasFormal) return false;
    return allowedStudentIds.has(s.id);
  });
}

/** Portal professor / gestão: aluno entra na lista de notas se tiver matrícula com status permitido. */
export function studentAllowedForNotasLaunch(
  student: StudentItem,
  enrollments: StudentEnrollment[],
  selectedTurmaId: string,
  allowedStatusIds: Set<string>
): boolean {
  if (allowedStatusIds.size === 0) return true;

  const sid = student.id;
  const mine = enrollments.filter((e) => e.student_id === sid);
  if (mine.length === 0) return false;

  if (selectedTurmaId) {
    return mine.some(
      (e) =>
        e.turma_id === selectedTurmaId && e.status_id && allowedStatusIds.has(e.status_id)
    );
  }

  const turmasAluno = new Set<string>(
    [student.turma_id, ...(student.turma_ids || [])].filter(Boolean) as string[]
  );
  return mine.some(
    (e) => turmasAluno.has(e.turma_id) && e.status_id && allowedStatusIds.has(e.status_id)
  );
}

/** Frequência: mesma regra que filterStudentsForTurmaLaunch, com StudentItem[]. */
export function filterStudentItemsForTurmaLaunch(
  baseStudents: StudentItem[],
  enrollments: StudentEnrollment[],
  turmaId: string,
  courseId: string | undefined,
  allowedStatusIds: Set<string>
): StudentItem[] {
  if (allowedStatusIds.size === 0) return baseStudents;

  const allowedStudentIds = new Set<string>();
  for (const e of enrollments) {
    if (e.turma_id !== turmaId || !e.student_id) continue;
    if (courseId && e.course_id && e.course_id !== courseId) continue;
    if (e.status_id && allowedStatusIds.has(e.status_id)) allowedStudentIds.add(e.student_id);
  }

  return baseStudents.filter((s) => {
    const hasFormal = enrollments.some((e) => e.student_id === s.id && e.turma_id === turmaId);
    if (!hasFormal) return false;
    return allowedStudentIds.has(s.id);
  });
}
