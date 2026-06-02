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

/** Status permitidos para lançamento de notas (sem Concluído — curso já encerrado). */
export const NOTAS_LAUNCH_ALLOWED_ENROLLMENT_STATUS_NAMES = [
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

/** Matrícula com status "Cancelado" (nome cadastrado em Gestão → Status). */
export function isEnrollmentStatusCanceled(
  statusId: string | null | undefined,
  statusIdToName: Map<string, string>
): boolean {
  if (!statusId) return false;
  const name = statusIdToName.get(statusId) || '';
  return normalizeStatusLabel(name) === normalizeStatusLabel('Cancelado');
}

/**
 * Regras específicas de lista de chamada / frequência:
 * - Concluído: nunca entra na lista.
 * - Transferido / Cancelado: entra só para aulas com data **anterior** ao dia em que o status foi registrado (`status_changed_at`).
 * - `disciplina_ids` da matrícula: matrícula completa (lista vazia) entra em qualquer disciplina;
 *   matrícula por disciplina só entra em chamadas das disciplinas listadas.
 *   Isso evita que um aluno em reposição de "Florais" apareça na chamada de "Meditação" da mesma turma mista.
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
  const { eventDisciplinaId, eventDate, statusIdToName, allowedStatusIds } = opts;

  if (eventDisciplinaId && !enrollmentCoversDisciplineAccess(e, eventDisciplinaId)) {
    return false;
  }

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
  typeConfig?: EnrollmentAttendanceTypeConfigLite[] | null,
  studentItem?: Pick<StudentItem, 'id' | 'user_id'>
): string {
  if (!turmaId) return '';
  const ownerIds = new Set(
    [studentId, studentItem?.id, studentItem?.user_id].filter(Boolean) as string[]
  );
  const mine = enrollments.filter(
    (e) =>
      e.turma_id === turmaId &&
      (!courseId || !e.course_id || e.course_id === courseId) &&
      ((e.student_id && ownerIds.has(e.student_id)) || (e.user_id && ownerIds.has(e.user_id)))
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

export type TurmaStudentLite = { id: string; name: string };

export function mergeTurmaStudentLists(...lists: TurmaStudentLite[][]): TurmaStudentLite[] {
  const merged = new Map<string, TurmaStudentLite>();
  for (const list of lists) {
    for (const s of list) merged.set(s.id, s);
  }
  return sortTurmaStudentsByName(Array.from(merged.values()));
}

/** Ordem alfabética (pt-BR) para listas de alunos em agenda, frequência e turmas. */
export function sortTurmaStudentsByName(list: TurmaStudentLite[]): TurmaStudentLite[] {
  return [...list].sort((a, b) =>
    (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' })
  );
}

export function sortStudentNamesAlphabetically(names: string[]): string[] {
  return [...names].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
}

/** Alunos vinculados à turma só pelo cadastro legado (`students.turma_id` / `turma.student_ids`). */
export function getStudentsForTurmaLegacy(
  turmaId: string,
  students: StudentItem[],
  turmas: { id: string; student_ids?: string[] | null }[]
): TurmaStudentLite[] {
  const turma = turmas.find((t) => t.id === turmaId);
  return students
    .filter(
      (s) =>
        s.turma_id === turmaId ||
        (turma?.student_ids?.length && turma.student_ids.includes(s.id))
    )
    .map((s) => ({ id: s.id, name: s.name }));
}

/** Alunos da turma pelas matrículas formais (`student_enrollments`), incluindo 2ª/3ª matrícula. */
export function getStudentsForTurmaFromEnrollments(
  turmaId: string,
  enrollments: StudentEnrollment[],
  students: StudentItem[],
  options?: { studentUsers?: { id: string; name: string }[] }
): TurmaStudentLite[] {
  const out = new Map<string, TurmaStudentLite>();
  for (const e of enrollments) {
    if (e.turma_id !== turmaId) continue;
    const full = students.find((s) => enrollmentBelongsToStudent(e, s));
    if (full?.name) {
      out.set(full.id, { id: full.id, name: full.name });
      continue;
    }
    const uid = e.user_id || e.student_id;
    if (!uid) continue;
    const byUserId = students.find((s) => s.user_id === uid || s.id === uid);
    if (byUserId?.name) {
      out.set(byUserId.id, { id: byUserId.id, name: byUserId.name });
      continue;
    }
    const user = options?.studentUsers?.find((u) => u.id === uid);
    if (user?.name) out.set(uid, { id: uid, name: user.name });
  }
  return Array.from(out.values());
}

function enrollmentMatchesStudentInTurmaFrequency(
  e: StudentEnrollment,
  studentLite: TurmaStudentLite,
  turmaId: string,
  courseId: string | undefined,
  allStudents?: StudentItem[]
): boolean {
  if (e.turma_id !== turmaId) return false;
  if (courseId && e.course_id && e.course_id !== courseId) return false;
  const full = allStudents?.find((s) => s.id === studentLite.id);
  if (full) return enrollmentBelongsToStudent(e, full);
  return e.student_id === studentLite.id || e.user_id === studentLite.id;
}

export function filterStudentsForTurmaFrequency(
  baseStudents: TurmaStudentLite[],
  enrollments: StudentEnrollment[],
  turmaId: string,
  courseId: string | undefined,
  opts: {
    eventDate: string;
    eventDisciplinaId?: string | null;
    statusIdToName: Map<string, string>;
    allowedStatusIds: Set<string>;
  },
  allStudents?: StudentItem[]
): TurmaStudentLite[] {
  return baseStudents.filter((s) => {
    const mine = enrollments.filter((e) =>
      enrollmentMatchesStudentInTurmaFrequency(e, s, turmaId, courseId, allStudents)
    );
    if (mine.length === 0) return opts.allowedStatusIds.size === 0;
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

/** Lista unificada para agenda/frequência: matrículas + legado, depois filtro de status/data. */
export function buildTurmaStudentsForFrequency(
  turmaId: string,
  courseId: string | undefined,
  students: StudentItem[],
  enrollments: StudentEnrollment[],
  turmas: { id: string; student_ids?: string[] | null }[],
  opts: {
    eventDate: string;
    eventDisciplinaId?: string | null;
    statusIdToName: Map<string, string>;
    allowedStatusIds: Set<string>;
  },
  options?: { studentUsers?: { id: string; name: string }[]; activeOnly?: boolean }
): TurmaStudentLite[] {
  let merged = mergeTurmaStudentLists(
    getStudentsForTurmaFromEnrollments(turmaId, enrollments, students, options),
    getStudentsForTurmaLegacy(turmaId, students, turmas)
  );
  if (options?.activeOnly) {
    const activeIds = new Set(
      students.filter((s) => s.status === 'ativo').map((s) => s.id)
    );
    merged = merged.filter((s) => activeIds.has(s.id));
  }
  return sortTurmaStudentsByName(
    filterStudentsForTurmaFrequency(merged, enrollments, turmaId, courseId, opts, students)
  );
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
  const allowedIds = filterStudentsForTurmaFrequency(
    baseStudents.map((s) => ({ id: s.id, name: s.name })),
    enrollments,
    turmaId,
    courseId,
    opts,
    baseStudents
  ).map((s) => s.id);
  const idSet = new Set(allowedIds);
  return baseStudents.filter((s) => idSet.has(s.id));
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

/** IDs de status permitidos para lançamento de notas (exclui Concluído). */
export function resolveNotasLaunchAllowedStatusIds(statuses: { id: string; name: string }[]): {
  ids: Set<string>;
  resolved: boolean;
} {
  const wanted = new Set(NOTAS_LAUNCH_ALLOWED_ENROLLMENT_STATUS_NAMES.map((n) => normalizeStatusLabel(n)));
  const ids = new Set<string>();
  for (const st of statuses) {
    if (wanted.has(normalizeStatusLabel(st.name))) ids.add(st.id);
  }
  return { ids, resolved: ids.size > 0 };
}

export function enrollmentBelongsToStudent(e: StudentEnrollment, student: StudentItem): boolean {
  const ownerIds = new Set([student.id, student.user_id].filter(Boolean) as string[]);
  if (e.student_id && ownerIds.has(e.student_id)) return true;
  if (e.user_id && ownerIds.has(e.user_id)) return true;
  return false;
}

/** Com turma selecionada, o curso efetivo é o da turma (evita conflito com outra matrícula no filtro de curso). */
export function resolveEffectiveNotasCursoId(
  selectedCurso: string,
  selectedTurma: string,
  turmas: { id: string; course_id?: string | null }[]
): string {
  if (selectedTurma) {
    const turma = turmas.find((t) => t.id === selectedTurma);
    if (turma?.course_id) return turma.course_id;
  }
  return selectedCurso;
}

/** `disciplina_ids` vazio = matrícula completa (todas); senão só as listadas. */
export function enrollmentCoversDisciplineAccess(e: StudentEnrollment, disciplinaId: string): boolean {
  const discs = Array.isArray(e.disciplina_ids) ? e.disciplina_ids : [];
  if (discs.length === 0) return true;
  return discs.includes(disciplinaId);
}

export function enrollmentMatchesNotasDisciplinaScope(
  e: StudentEnrollment,
  disciplinaId: string,
  cursoId: string,
  turmaFilterId: string,
  turmas: { id: string; course_id?: string | null }[] = []
): boolean {
  if (turmaFilterId && e.turma_id !== turmaFilterId) return false;
  const effectiveCursoId = resolveEffectiveNotasCursoId(cursoId, turmaFilterId, turmas);
  if (effectiveCursoId && e.course_id && e.course_id !== effectiveCursoId) return false;
  return enrollmentCoversDisciplineAccess(e, disciplinaId);
}

/** Matrícula do aluno que vale para o filtro atual (turma/curso/disciplina). */
export function findEnrollmentForNotasFilter(
  student: StudentItem,
  enrollments: StudentEnrollment[],
  ctx: {
    disciplinaId: string;
    selectedCurso: string;
    selectedTurma: string;
    turmas: { id: string; course_id?: string | null }[];
    statusIdToName: Map<string, string>;
    allowedStatusIds: Set<string>;
  }
): StudentEnrollment | undefined {
  const launchOpts = {
    disciplinaId: ctx.disciplinaId,
    statusIdToName: ctx.statusIdToName,
    allowedStatusIds: ctx.allowedStatusIds,
  };
  const mine = enrollments.filter((e) => enrollmentBelongsToStudent(e, student));
  if (ctx.selectedTurma) {
    return mine.find(
      (e) =>
        e.turma_id === ctx.selectedTurma &&
        enrollmentMatchesNotasDisciplinaScope(
          e,
          ctx.disciplinaId,
          ctx.selectedCurso,
          ctx.selectedTurma,
          ctx.turmas
        ) &&
        enrollmentRowPassesNotasLaunch(e, launchOpts)
    );
  }
  return mine.find(
    (e) =>
      enrollmentMatchesNotasDisciplinaScope(
        e,
        ctx.disciplinaId,
        ctx.selectedCurso,
        '',
        ctx.turmas
      ) && enrollmentRowPassesNotasLaunch(e, launchOpts)
  );
}

/** Matrícula elegível para notas: status ativo + acesso à disciplina (nunca Concluído). */
export function enrollmentRowPassesNotasLaunch(
  e: StudentEnrollment,
  opts: {
    disciplinaId: string;
    statusIdToName: Map<string, string>;
    allowedStatusIds: Set<string>;
  }
): boolean {
  if (!enrollmentCoversDisciplineAccess(e, opts.disciplinaId)) return false;

  const name = (e.status_id && opts.statusIdToName.get(e.status_id)) || '';
  if (normalizeStatusLabel(name) === normalizeStatusLabel('Concluído')) return false;

  if (opts.allowedStatusIds.size === 0) return true;
  if (!e.status_id) return true;
  return opts.allowedStatusIds.has(e.status_id);
}

export type NotasPraticasStudentFilterCtx = {
  selectedDisciplina: string;
  selectedCurso: string;
  selectedTurma: string;
  allEnrollments: StudentEnrollment[];
  turmas: { id: string; course_id?: string | null }[];
  launchAllowedStatusIds: Set<string>;
  statusIdToName: Map<string, string>;
  filterText: string;
};

function practicalGradeMatchesStudent(
  g: { student_id: string },
  student: StudentItem
): boolean {
  if (g.student_id === student.id) return true;
  if (student.user_id && g.student_id === student.user_id) return true;
  return false;
}

function gradeRowMatchesCursoTurma(
  g: { turma_id?: string | null },
  selectedCurso: string,
  selectedTurma: string,
  turmas: { id: string; course_id?: string | null }[]
): boolean {
  if (selectedTurma) {
    if (!g.turma_id || g.turma_id !== selectedTurma) return false;
  }
  if (!selectedCurso) return true;
  if (!g.turma_id) return true;
  const t = turmas.find((x) => x.id === g.turma_id);
  if (!t?.course_id) return true;
  return t.course_id === selectedCurso;
}

/** Nome da turma exibido na lista (matrícula do filtro atual, não só a primeira do cadastro). */
export function getStudentTurmaLabelForNotasFilter(
  student: StudentItem,
  turmasList: { id: string; name?: string; course_id?: string | null }[],
  filterCtx: NotasPraticasStudentFilterCtx
): string {
  if (filterCtx.selectedTurma) {
    return turmasList.find((t) => t.id === filterCtx.selectedTurma)?.name || '-';
  }
  const enr = findEnrollmentForNotasFilter(student, filterCtx.allEnrollments, {
    disciplinaId: filterCtx.selectedDisciplina,
    selectedCurso: filterCtx.selectedCurso,
    selectedTurma: filterCtx.selectedTurma,
    turmas: filterCtx.turmas,
    statusIdToName: filterCtx.statusIdToName,
    allowedStatusIds: filterCtx.launchAllowedStatusIds,
  });
  if (enr?.turma_id) {
    return turmasList.find((t) => t.id === enr.turma_id)?.name || '-';
  }
  const fallbackId = student.turma_id || (student.turma_ids && student.turma_ids[0]);
  return turmasList.find((t) => t.id === fallbackId)?.name || '-';
}

/** Lista de alunos para notas práticas: matrícula na disciplina + status (sem Concluído). */
export function filterNotasPraticasStudentsList(
  students: StudentItem[],
  practicalGradesIn: { student_id: string; disciplina_id: string; turma_id?: string | null }[],
  ctx: NotasPraticasStudentFilterCtx
): StudentItem[] {
  const {
    selectedDisciplina,
    selectedCurso,
    selectedTurma,
    allEnrollments,
    turmas,
    launchAllowedStatusIds,
    statusIdToName,
    filterText,
  } = ctx;

  if (!selectedDisciplina) return [];

  const notasLaunchOpts = {
    disciplinaId: selectedDisciplina,
    statusIdToName,
    allowedStatusIds: launchAllowedStatusIds,
  };

  let filtered = students.filter((student) => {
    const byEnrollment = allEnrollments.some(
      (e) =>
        enrollmentBelongsToStudent(e, student) &&
        enrollmentMatchesNotasDisciplinaScope(
          e,
          selectedDisciplina,
          selectedCurso,
          selectedTurma,
          turmas
        ) &&
        enrollmentRowPassesNotasLaunch(e, notasLaunchOpts)
    );
    if (byEnrollment) return true;

    return practicalGradesIn.some(
      (g) =>
        practicalGradeMatchesStudent(g, student) &&
        g.disciplina_id === selectedDisciplina &&
        gradeRowMatchesCursoTurma(g, selectedCurso, selectedTurma, turmas)
    );
  });

  if (launchAllowedStatusIds.size > 0) {
    filtered = filtered.filter((s) => {
      const hasEligibleEnrollment = allEnrollments.some(
        (e) =>
          enrollmentBelongsToStudent(e, s) &&
          enrollmentMatchesNotasDisciplinaScope(
            e,
            selectedDisciplina,
            selectedCurso,
            selectedTurma,
            turmas
          ) &&
          enrollmentRowPassesNotasLaunch(e, notasLaunchOpts)
      );
      if (hasEligibleEnrollment) return true;
      return practicalGradesIn.some(
        (g) =>
          practicalGradeMatchesStudent(g, s) &&
          g.disciplina_id === selectedDisciplina &&
          gradeRowMatchesCursoTurma(g, selectedCurso, selectedTurma, turmas)
      );
    });
  }

  if (filterText.trim()) {
    const search = filterText.toLowerCase();
    filtered = filtered.filter(
      (s) =>
        s.name?.toLowerCase().includes(search) ||
        s.cpf?.includes(search) ||
        s.email?.toLowerCase().includes(search)
    );
  }

  return filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

/** Filtra matrículas da turma para lançamento manual de nota de prova. */
export function filterEnrollmentsForManualProvaGrade(
  enrollments: StudentEnrollment[],
  opts: {
    disciplinaId: string;
    courseId: string;
    turmaId: string;
    statusIdToName: Map<string, string>;
    allowedStatusIds: Set<string>;
  }
): StudentEnrollment[] {
  const launchOpts = {
    disciplinaId: opts.disciplinaId,
    statusIdToName: opts.statusIdToName,
    allowedStatusIds: opts.allowedStatusIds,
  };
  return enrollments.filter(
    (e) =>
      enrollmentMatchesNotasDisciplinaScope(
        e,
        opts.disciplinaId,
        opts.courseId,
        opts.turmaId,
        []
      ) &&
      enrollmentRowPassesNotasLaunch(e, launchOpts)
  );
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
  allowedStatusIds: Set<string>,
  opts?: {
    disciplinaId?: string;
    courseId?: string;
    statusIdToName?: Map<string, string>;
  }
): boolean {
  const statusIdToName = opts?.statusIdToName ?? new Map<string, string>();
  const disciplinaId = opts?.disciplinaId ?? '';
  const courseId = opts?.courseId ?? '';

  const sid = student.id;
  const mine = enrollments.filter((e) => enrollmentBelongsToStudent(e, student));
  if (mine.length === 0) return false;

  const matchesScope = (e: StudentEnrollment) => {
    if (selectedTurmaId && e.turma_id !== selectedTurmaId) return false;
    if (
      disciplinaId &&
      !enrollmentMatchesNotasDisciplinaScope(e, disciplinaId, courseId, selectedTurmaId, [])
    ) {
      return false;
    }
    return enrollmentRowPassesNotasLaunch(e, {
      disciplinaId: disciplinaId || '',
      statusIdToName,
      allowedStatusIds,
    });
  };

  if (allowedStatusIds.size === 0) {
    return mine.some((e) => {
      if (selectedTurmaId && e.turma_id !== selectedTurmaId) return false;
      if (disciplinaId && !enrollmentCoversDisciplineAccess(e, disciplinaId)) return false;
      const name = (e.status_id && statusIdToName.get(e.status_id)) || '';
      return normalizeStatusLabel(name) !== normalizeStatusLabel('Concluído');
    });
  }

  return mine.some(matchesScope);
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
