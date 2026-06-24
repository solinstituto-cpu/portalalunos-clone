import { supabase } from './supabase';
import {
  deleteStudentEnrollment,
  deleteFinancePaymentsByEnrollment,
  getEnrollmentById,
  getEnrollmentStatuses,
  getEnrollmentsFromTable,
  getFinancePaymentsForEnrollments,
  getGradesByStudent,
  getCourses,
  getTurmas,
  updateEnrollmentStatus,
  insertEnrollmentRemovalHistory,
  upsertStudent,
  upsertTurma,
  type StudentEnrollment,
} from './supabaseService';
import {
  buildEnrollmentStatusNameMap,
  isEnrollmentStatusCanceled,
} from './enrollmentLaunchFilter';
import {
  cancelarCobrancaViaApi,
} from '../features/financeiro-alunos/financeService';
import { logGestaoAuditoria } from './storage';
import { normalizeDisciplinaIds } from './enrollmentDisciplinaUtils';

export interface EnrollmentLifecycleAssessment {
  canRemove: boolean;
  canDeactivate: boolean;
  hasPaidFinance: boolean;
  hasGrades: boolean;
  hasPendingFinance: boolean;
  blockingReasons: string[];
}

function isValidEnrollmentUuid(id?: string | null): boolean {
  return !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

async function getTurmaDisciplinaIds(turmaId: string): Promise<string[]> {
  const turmas = await getTurmas();
  const turma = turmas.find((t) => t.id === turmaId);
  if (!turma) return [];
  const ids = turma.disciplina_ids?.length
    ? turma.disciplina_ids
    : turma.disciplina_id
      ? [turma.disciplina_id]
      : [];
  return normalizeDisciplinaIds(ids);
}

async function enrollmentHasGrades(
  studentId: string,
  turmaId: string,
  disciplinaIds: string[]
): Promise<boolean> {
  const scopeIds =
    disciplinaIds.length > 0 ? disciplinaIds : await getTurmaDisciplinaIds(turmaId);

  const grades = await getGradesByStudent(studentId);
  const gradeHit = grades.some((g) => {
    if (!g.disciplina_id) return scopeIds.length === 0;
    return scopeIds.length === 0 || scopeIds.includes(g.disciplina_id);
  });
  if (gradeHit) return true;

  let pq = supabase.from('practical_grades').select('id').eq('student_id', studentId).eq('turma_id', turmaId);
  if (scopeIds.length > 0) pq = pq.in('disciplina_id', scopeIds);
  const { data: practical } = await pq.limit(1);
  return (practical?.length || 0) > 0;
}

async function enrollmentHasPaidFinance(enrollmentId: string, _studentId: string): Promise<boolean> {
  const payments = await getFinancePaymentsForEnrollments([enrollmentId]);
  if (payments.some((p) => Number(p.valor_pago) > 0)) return true;

  const [{ data: pixPaid }, { data: boletoPaid }] = await Promise.all([
    supabase
      .from('pix_charges')
      .select('id')
      .eq('enrollment_id', enrollmentId)
      .eq('status', 'paid')
      .limit(1),
    supabase
      .from('boleto_charges')
      .select('id')
      .eq('enrollment_id', enrollmentId)
      .eq('status', 'paid')
      .limit(1),
  ]);
  return (pixPaid?.length || 0) > 0 || (boletoPaid?.length || 0) > 0;
}

async function enrollmentHasPendingFinance(enrollmentId: string): Promise<boolean> {
  const [{ data: pix }, { data: boleto }] = await Promise.all([
    supabase
      .from('pix_charges')
      .select('id')
      .eq('enrollment_id', enrollmentId)
      .in('status', ['pending', 'expired'])
      .limit(1),
    supabase
      .from('boleto_charges')
      .select('id')
      .eq('enrollment_id', enrollmentId)
      .eq('status', 'pending')
      .limit(1),
  ]);
  return (pix?.length || 0) > 0 || (boleto?.length || 0) > 0;
}

export async function assessEnrollmentLifecycle(
  enrollmentId: string | undefined,
  studentId: string,
  turmaId: string,
  disciplinaIds: string[]
): Promise<EnrollmentLifecycleAssessment> {
  const blockingReasons: string[] = [];
  if (!isValidEnrollmentUuid(enrollmentId)) {
    return {
      canRemove: true,
      canDeactivate: false,
      hasPaidFinance: false,
      hasGrades: false,
      hasPendingFinance: false,
      blockingReasons: [],
    };
  }

  const [hasPaidFinance, hasGrades, hasPendingFinance] = await Promise.all([
    enrollmentHasPaidFinance(enrollmentId!, studentId),
    enrollmentHasGrades(studentId, turmaId, normalizeDisciplinaIds(disciplinaIds)),
    enrollmentHasPendingFinance(enrollmentId!),
  ]);

  if (hasPaidFinance) blockingReasons.push('Existem parcelas pagas nesta matrícula.');
  if (hasGrades) blockingReasons.push('Existem notas lançadas para esta matrícula (use Desativar matrícula).');

  const canRemove = !hasPaidFinance;
  const canDeactivate = hasPaidFinance || hasGrades;

  return {
    canRemove,
    canDeactivate,
    hasPaidFinance,
    hasGrades,
    hasPendingFinance,
    blockingReasons,
  };
}

export async function cancelPendingFinanceForEnrollment(enrollmentId: string): Promise<string[]> {
  const errors: string[] = [];
  const [{ data: pixRows }, { data: boletoRows }] = await Promise.all([
    supabase.from('pix_charges').select('id, status').eq('enrollment_id', enrollmentId).in('status', ['pending', 'expired']),
    supabase.from('boleto_charges').select('id, status').eq('enrollment_id', enrollmentId).eq('status', 'pending'),
  ]);

  for (const row of pixRows || []) {
    const res = await cancelarCobrancaViaApi('pix', row.id);
    if (!res.ok) {
      const upd = await supabase.from('pix_charges').update({ status: 'cancelled' }).eq('id', row.id);
      if (upd.error) errors.push(`PIX ${row.id}: ${res.error || upd.error.message}`);
    }
  }
  for (const row of boletoRows || []) {
    const res = await cancelarCobrancaViaApi('boleto', row.id);
    if (!res.ok) {
      const upd = await supabase.from('boleto_charges').update({ status: 'cancelled' }).eq('id', row.id);
      if (upd.error) errors.push(`Boleto ${row.id}: ${res.error || upd.error.message}`);
    }
  }
  return errors;
}

/** Cancela cobranças e remove parcelas não pagas do módulo financeiro desta matrícula. */
async function purgeUnpaidEnrollmentFinance(enrollmentId: string): Promise<string[]> {
  const errors: string[] = [];
  const cancelErrors = await cancelPendingFinanceForEnrollment(enrollmentId);
  errors.push(...cancelErrors);

  const [{ error: pixDelErr }, { error: boletoDelErr }, { error: overridesErr }, { error: linksErr }] =
    await Promise.all([
      supabase
        .from('pix_charges')
        .delete()
        .eq('enrollment_id', enrollmentId)
        .neq('status', 'paid'),
      supabase
        .from('boleto_charges')
        .delete()
        .eq('enrollment_id', enrollmentId)
        .neq('status', 'paid'),
      supabase.from('enrollment_parcela_overrides').delete().eq('enrollment_id', enrollmentId),
      supabase.from('enrollment_parcela_exclusions').delete().eq('enrollment_id', enrollmentId),
      supabase.from('parcela_payment_links').delete().eq('enrollment_id', enrollmentId),
    ]);

  if (pixDelErr) errors.push(`PIX: ${pixDelErr.message}`);
  if (boletoDelErr) errors.push(`Boleto: ${boletoDelErr.message}`);
  if (overridesErr) errors.push(`Ajustes de parcela: ${overridesErr.message}`);
  if (linksErr) errors.push(`Links de pagamento: ${linksErr.message}`);

  const paymentsOk = await deleteFinancePaymentsByEnrollment(enrollmentId);
  if (!paymentsOk) errors.push('Não foi possível limpar baixas financeiras da matrícula.');

  return errors;
}

async function syncStudentArraysFromEnrollments(studentId: string, userId: string): Promise<void> {
  const rows = await getEnrollmentsFromTable(studentId);
  const courseIds = rows.map((e) => e.course_id).filter(Boolean);
  const turmaIds = rows.map((e) => e.turma_id).filter(Boolean);
  const enrollmentsExtra = rows.map((e) => ({
    disciplina_ids: normalizeDisciplinaIds(e.disciplina_ids),
    enrollment_type: (e.disciplina_ids?.length ? 'by_disciplina' : 'complete') as 'complete' | 'by_disciplina',
    enrollment_program_type: e.enrollment_program_type || 'curso_livre',
    enrollment_attendance_type: e.enrollment_attendance_type || 'presencial',
  }));

  await upsertStudent({
    id: studentId,
    user_id: userId,
    course_ids: courseIds.length ? courseIds : null,
    turma_ids: turmaIds.length ? turmaIds : null,
    enrollments_extra: enrollmentsExtra,
    course_id: courseIds[0] ?? null,
    turma_id: turmaIds[0] ?? null,
  });

  const firstDisciplinas = rows[0]?.disciplina_ids ?? [];
  await supabase.from('users').update({
    course_id: courseIds[0] ?? null,
    turma_id: turmaIds[0] ?? null,
    enrolled_disciplinas: firstDisciplinas,
  }).eq('id', userId);
}

async function syncTurmaStudentIds(studentId: string, userId: string, turmaId: string): Promise<void> {
  const statuses = await getEnrollmentStatuses();
  const nameMap = buildEnrollmentStatusNameMap(statuses);
  const rows = await getEnrollmentsFromTable(studentId);
  const hasActive = rows.some(
    (e) => e.turma_id === turmaId && !isEnrollmentStatusCanceled(e.status_id, nameMap)
  );

  const turmas = await getTurmas();
  const turma = turmas.find((t) => t.id === turmaId);
  if (!turma) return;
  const ids = turma.student_ids ?? [];
  const uid = userId || studentId;
  const shouldHave = hasActive;
  const hasUser = ids.includes(uid);

  if (shouldHave && !hasUser) {
    await upsertTurma({ ...turma, student_ids: [...ids, uid] });
  } else if (!shouldHave && hasUser) {
    await upsertTurma({ ...turma, student_ids: ids.filter((id) => id !== uid) });
  }
}

async function syncPortalAccessAfterLifecycle(studentId: string, userId: string): Promise<void> {
  const statuses = await getEnrollmentStatuses();
  const nameMap = buildEnrollmentStatusNameMap(statuses);
  const rows = await getEnrollmentsFromTable(studentId);
  const active = rows.filter((e) => !isEnrollmentStatusCanceled(e.status_id, nameMap));

  if (active.length === 0) {
    await supabase.from('users').update({ status: 'inactive' }).eq('id', userId);
    await supabase.from('students').update({ status: 'inativo', materials_access: false }).eq('id', studentId);
  }
}

export async function removeEnrollmentCompletely(params: {
  enrollmentId: string;
  studentId: string;
  userId: string;
  turmaId: string;
  disciplinaIds: string[];
  courseId?: string;
  courseName?: string;
  turmaName?: string;
  actorName?: string;
  reason?: string;
}): Promise<{ ok: boolean; message?: string }> {
  const {
    enrollmentId,
    studentId,
    userId,
    turmaId,
    disciplinaIds,
    courseId,
    courseName,
    turmaName,
    actorName,
    reason,
  } = params;

  const enrollment = await getEnrollmentById(enrollmentId);
  const realStudentId = enrollment?.student_id || studentId;

  const assessment = await assessEnrollmentLifecycle(
    enrollmentId,
    realStudentId,
    turmaId,
    disciplinaIds
  );
  if (!assessment.canRemove) {
    return {
      ok: false,
      message:
        assessment.blockingReasons.join(' ') ||
        'Não é possível remover esta matrícula. Use "Desativar matrícula" se houver parcelas pagas.',
    };
  }

  const [courses, turmas] = await Promise.all([getCourses(), getTurmas()]);
  const resolvedCourseName =
    courseName ||
    courses.find((c) => c.id === (courseId || enrollment?.course_id))?.name ||
    'Curso não informado';
  const resolvedTurmaName =
    turmaName || turmas.find((t) => t.id === turmaId)?.name || 'Turma não informada';

  const financeErrors = await purgeUnpaidEnrollmentFinance(enrollmentId);

  const historyOk = await insertEnrollmentRemovalHistory({
    enrollmentId,
    studentId: realStudentId,
    turmaId,
    courseId: courseId || enrollment?.course_id,
    courseName: resolvedCourseName,
    turmaName: resolvedTurmaName,
    oldStatusId: enrollment?.status_id,
    removedByName: actorName,
    reason,
  });

  const deleted = await deleteStudentEnrollment(enrollmentId);
  if (!deleted) {
    return {
      ok: false,
      message:
        financeErrors.length > 0
          ? `Não foi possível excluir a matrícula. ${financeErrors.join(' ')} Execute supabase-enrollment-removal-history.sql no Supabase se o erro persistir.`
          : 'Não foi possível excluir a matrícula. Verifique vínculos no banco ou execute supabase-enrollment-removal-history.sql.',
    };
  }

  await syncStudentArraysFromEnrollments(realStudentId, userId);
  await syncTurmaStudentIds(realStudentId, userId, turmaId);
  await syncPortalAccessAfterLifecycle(realStudentId, userId);

  logGestaoAuditoria(
    'Exclusão',
    'Matrículas',
    `${actorName || 'Usuário'} removeu matrícula de ${resolvedCourseName} / ${resolvedTurmaName}${
      financeErrors.length ? ` — avisos financeiros: ${financeErrors.join('; ')}` : ''
    }${!historyOk ? ' — histórico não gravado (rode supabase-enrollment-removal-history.sql)' : ''}`
  );

  return {
    ok: true,
    message: assessment.hasGrades
      ? 'Matrícula removida. As notas lançadas permanecem no histórico acadêmico do aluno.'
      : undefined,
  };
}

export async function deactivateEnrollment(params: {
  enrollmentId: string;
  studentId: string;
  userId: string;
  turmaId: string;
  reason: string;
  actorName?: string;
}): Promise<{ ok: boolean; message?: string }> {
  const { enrollmentId, studentId, userId, turmaId, reason, actorName } = params;
  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    return { ok: false, message: 'Informe o motivo da desativação.' };
  }

  const enrollment = await getEnrollmentById(enrollmentId);
  if (!enrollment) return { ok: false, message: 'Matrícula não encontrada.' };

  const assessment = await assessEnrollmentLifecycle(
    enrollmentId,
    studentId,
    turmaId,
    enrollment.disciplina_ids || []
  );
  if (!assessment.canDeactivate) {
    return {
      ok: false,
      message:
        'Não há parcelas pagas nem notas nesta matrícula. Use "Remover matrícula" para excluir o vínculo e limpar o financeiro pendente.',
    };
  }

  const statuses = await getEnrollmentStatuses();
  const canceled = statuses.find((s) => s.name.trim().toLowerCase() === 'cancelado');
  if (!canceled) {
    return { ok: false, message: 'Status "Cancelado" não encontrado em Gestão → Status.' };
  }

  const cancelErrors = await cancelPendingFinanceForEnrollment(enrollmentId);
  const ok = await updateEnrollmentStatus(
    enrollmentId,
    canceled.id,
    trimmedReason,
    undefined,
    actorName
  );
  if (!ok) {
    return { ok: false, message: 'Erro ao desativar matrícula.' };
  }

  await syncTurmaStudentIds(studentId, userId, turmaId);
  await syncPortalAccessAfterLifecycle(studentId, userId);

  logGestaoAuditoria(
    'Edição',
    'Matrículas',
    `${actorName || 'Usuário'} desativou matrícula (turma ${turmaId}): ${trimmedReason}${
      cancelErrors.length ? ` | Avisos financeiros: ${cancelErrors.join('; ')}` : ''
    }`
  );

  return { ok: true };
}

export async function assessEnrollmentsBatch(
  studentId: string,
  items: Array<{ key: string; enrollmentId?: string; turmaId: string; disciplinaIds: string[] }>
): Promise<Record<string, EnrollmentLifecycleAssessment>> {
  const out: Record<string, EnrollmentLifecycleAssessment> = {};
  await Promise.all(
    items.map(async (item) => {
      out[item.key] = await assessEnrollmentLifecycle(
        item.enrollmentId,
        studentId,
        item.turmaId,
        item.disciplinaIds
      );
    })
  );
  return out;
}
