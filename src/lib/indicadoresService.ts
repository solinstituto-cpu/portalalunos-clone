/**
 * Serviço de indicadores para o dashboard de gestão.
 * Agrega: alunos ativos, faturamento, cursos mais vendidos, taxa de conclusão, alunos por curso/disciplina.
 */
import { supabase } from './supabase';
import {
  getStudents,
  getCourses,
  getDisciplinas,
  getEnrollmentStatuses,
  getMaterials,
  getAllEnrollments,
  getFinancePaymentsForStudent,
  type StudentItem,
  type CourseItem,
  type DisciplinaItem,
  type EnrollmentStatus,
  type StudentEnrollment,
} from './supabaseService';
import { getParcelaOverridesBatch, getParcelaExclusionsBatch, buildEnrollmentParcelasList } from '../features/financeiro-alunos/financeService';

const PAGE_SIZE = 1000;

export interface IndicadoresData {
  alunosAtivos: number;
  faturamentoTotal: number;
  faturamentoEsteMes: number;
  faturamentoAno: number;
  cursosMaisVendidos: { courseId: string; courseName: string; total: number }[];
  alunosPorCurso: { courseId: string; courseName: string; total: number }[];
  alunosPorDisciplina: { disciplinaId: string; disciplinaName: string; total: number }[];
  taxaConclusao: number; // 0-100, % de matrículas com status "concluído"
  totalMatriculas: number;
  matriculasConcluidas: number;
  totalTurmas: number;
  materiaisPublicados: number;
  // Matrículas
  matriculasNoMes: number;
  cancelamentos: number;
  turmasMaisCheias: { turmaId: string; turmaName: string; total: number }[];
  // Turmas
  turmasComPoucosAlunos: { turmaId: string; turmaName: string; total: number }[];
  turmasLotadas: { turmaId: string; turmaName: string; total: number; max: number }[];
  // Financeiro
  inadimplentesCount: number;
  inadimplenciaValor: number;
  parcelasVencendo7Dias: number;
}

/** Busca todos os registros de uma tabela com paginação. */
async function fetchAll<T>(table: string, select: string = '*'): Promise<T[]> {
  const all: T[] = [];
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select(select)
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      console.error(`Erro ao carregar ${table}:`, error);
      return all;
    }
    const page = (data || []) as T[];
    all.push(...page);
    if (page.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return all;
}

/** Retorna o mês atual em YYYY-MM. */
function mesAtual(): string {
  return new Date().toISOString().slice(0, 7);
}

/** Retorna o ano atual. */
function anoAtual(): string {
  return new Date().getFullYear().toString();
}

/** Carrega todos os indicadores para o dashboard. */
export async function getIndicadores(): Promise<IndicadoresData> {
  const [
    students,
    courses,
    disciplinas,
    statuses,
    enrollmentsRaw,
    paymentsRaw,
    turmasRaw,
    materialsList,
  ] = await Promise.all([
    getStudents(),
    getCourses(),
    getDisciplinas(),
    getEnrollmentStatuses(),
    fetchAll<{ id: string; student_id?: string; user_id?: string; course_id?: string; status_id?: string | null; disciplina_ids?: string[]; turma_id?: string | null; created_at?: string }>('student_enrollments'),
    fetchAll<{ valor_pago: number; data_pagamento?: string }>('student_finance_payments', 'valor_pago, data_pagamento'),
    fetchAll<{ id: string; name?: string; max_students?: number | null }>('turmas', 'id, name, max_students'),
    getMaterials(),
  ]);

  const activeStudents = students.filter(
    (s) => (s.status === 'ativo' || (s as { status?: string }).status === 'active')
  );

  const faturamentoTotal = (paymentsRaw as { valor_pago?: number }[]).reduce((s, p) => s + Number(p.valor_pago ?? 0), 0);
  const mes = mesAtual();
  const ano = anoAtual();
  const faturamentoEsteMes = (paymentsRaw as { valor_pago?: number; data_pagamento?: string }[]).reduce(
    (s, p) => (p.data_pagamento?.slice(0, 7) === mes ? s + Number(p.valor_pago ?? 0) : s),
    0
  );
  const faturamentoAno = (paymentsRaw as { valor_pago?: number; data_pagamento?: string }[]).reduce(
    (s, p) => (p.data_pagamento?.slice(0, 4) === ano ? s + Number(p.valor_pago ?? 0) : s),
    0
  );

  const courseNameById = new Map(courses.map((c) => [c.id, c.name]));
  const disciplinaNameById = new Map(disciplinas.map((d) => [d.id, d.name]));

  const enrollments = enrollmentsRaw as { course_id?: string; student_id?: string; user_id?: string; status_id?: string | null; disciplina_ids?: string[]; turma_id?: string | null; created_at?: string }[];
  const concluidoStatusIds = new Set(
    statuses
      .filter((s: EnrollmentStatus) => (s.name || '').toLowerCase().includes('conclu'))
      .map((s) => s.id)
  );
  const canceladoStatusIds = new Set(
    statuses
      .filter((s: EnrollmentStatus) => (s.name || '').toLowerCase().includes('cancel'))
      .map((s) => s.id)
  );
  const totalMatriculas = enrollments.length;
  const matriculasConcluidas = enrollments.filter((e) => e.status_id && concluidoStatusIds.has(e.status_id)).length;
  const matriculasNoMes = enrollments.filter((e) => e.created_at && e.created_at.slice(0, 7) === mes).length;
  const cancelamentos = enrollments.filter((e) => e.status_id && canceladoStatusIds.has(e.status_id)).length;
  const taxaConclusao = totalMatriculas > 0 ? Math.round((matriculasConcluidas / totalMatriculas) * 100) : 0;

  const cursoCount = new Map<string, number>();
  for (const e of enrollments) {
    const cid = e.course_id;
    if (cid) cursoCount.set(cid, (cursoCount.get(cid) ?? 0) + 1);
  }
  const cursosMaisVendidos = Array.from(cursoCount.entries())
    .map(([courseId, total]) => ({ courseId, courseName: courseNameById.get(courseId) ?? '—', total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  const alunosPorCursoMap = new Map<string, Set<string>>();
  for (const s of activeStudents) {
    const ids = new Set<string>();
    if (s.course_id) ids.add(s.course_id);
    const cids = Array.isArray(s.course_ids) ? s.course_ids : [];
    cids.forEach((id) => ids.add(id));
    const studentKey = s.id;
    ids.forEach((cid) => {
      if (!alunosPorCursoMap.has(cid)) alunosPorCursoMap.set(cid, new Set());
      alunosPorCursoMap.get(cid)!.add(studentKey);
    });
  }
  const alunosPorCurso = Array.from(alunosPorCursoMap.entries())
    .map(([courseId, set]) => ({ courseId, courseName: courseNameById.get(courseId) ?? '—', total: set.size }))
    .sort((a, b) => b.total - a.total);

  const alunosPorDisciplinaMap = new Map<string, Set<string>>();
  for (const e of enrollments) {
    const studentKey = e.student_id || e.user_id || '';
    const discIds = Array.isArray(e.disciplina_ids) ? e.disciplina_ids : [];
    discIds.forEach((did) => {
      if (!did) return;
      if (!alunosPorDisciplinaMap.has(did)) alunosPorDisciplinaMap.set(did, new Set());
      alunosPorDisciplinaMap.get(did)!.add(studentKey);
    });
  }
  const alunosPorDisciplina = Array.from(alunosPorDisciplinaMap.entries())
    .map(([disciplinaId, set]) => ({
      disciplinaId,
      disciplinaName: disciplinaNameById.get(disciplinaId) ?? '—',
      total: set.size,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 15);

  const totalTurmas = Array.isArray(turmasRaw) ? turmasRaw.length : 0;
  const materiaisPublicados = (materialsList || []).filter((m: { is_active?: boolean }) => (m as { is_active?: boolean }).is_active !== false).length;

  const turmaNameById = new Map((turmasRaw as { id: string; name?: string }[]).map((t) => [t.id, t.name ?? '—']));
  const turmaMaxById = new Map((turmasRaw as { id: string; max_students?: number | null }[]).map((t) => [t.id, t.max_students ?? null]));

  const alunosPorTurmaMap = new Map<string, Set<string>>();
  for (const e of enrollments) {
    const tid = e.turma_id;
    if (!tid) continue;
    const skey = e.student_id || e.user_id || '';
    if (!skey) continue;
    if (!alunosPorTurmaMap.has(tid)) alunosPorTurmaMap.set(tid, new Set());
    alunosPorTurmaMap.get(tid)!.add(skey);
  }
  for (const s of activeStudents) {
    const legacy = s as { turma_id?: string };
    const tid = legacy.turma_id ?? (Array.isArray(s.turma_ids) ? s.turma_ids[0] : null);
    if (!tid) continue;
    if (!alunosPorTurmaMap.has(tid)) alunosPorTurmaMap.set(tid, new Set());
    alunosPorTurmaMap.get(tid)!.add(s.id);
  }

  const turmasMaisCheias = Array.from(alunosPorTurmaMap.entries())
    .map(([turmaId, set]) => ({ turmaId, turmaName: turmaNameById.get(turmaId) ?? '—', total: set.size }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  const LIMITE_POUCOS = 5;
  const turmasComPoucosAlunos = Array.from(alunosPorTurmaMap.entries())
    .filter(([, set]) => set.size < LIMITE_POUCOS)
    .map(([turmaId, set]) => ({ turmaId, turmaName: turmaNameById.get(turmaId) ?? '—', total: set.size }))
    .sort((a, b) => a.total - b.total);

  const turmasLotadas = Array.from(alunosPorTurmaMap.entries())
    .map(([turmaId, set]) => ({ turmaId, total: set.size, max: turmaMaxById.get(turmaId) ?? 0 }))
    .filter(({ total, max }) => max != null && Number(max) > 0 && total >= Number(max))
    .map(({ turmaId, total, max }) => ({ turmaId, turmaName: turmaNameById.get(turmaId) ?? '—', total, max: Number(max) }));

  // Indicadores financeiros: inadimplência e parcelas vencendo
  let inadimplentesCount = 0;
  let inadimplenciaValor = 0;
  let parcelasVencendo7Dias = 0;
  try {
    const enrollmentsAll = await getAllEnrollments();
    const enrollmentIds = enrollmentsAll.map((e) => e.id);
    const [overridesAll, exclusionsAll] = await Promise.all([
      getParcelaOverridesBatch(enrollmentIds),
      getParcelaExclusionsBatch(enrollmentIds),
    ]);
    const hoje = new Date().toISOString().slice(0, 10);
    const daqui7 = new Date();
    daqui7.setDate(daqui7.getDate() + 7);
    const hoje7 = daqui7.toISOString().slice(0, 10);
    const inadSet = new Set<string>();

    for (const enrollment of enrollmentsAll) {
      const parcelas = buildEnrollmentParcelasList(
        enrollment,
        overridesAll.get(enrollment.id) ?? new Map(),
        exclusionsAll.get(enrollment.id) ?? new Set()
      );
      const payments = await getFinancePaymentsForStudent(enrollment.student_id);
      const paySet = new Set(
        payments
          .filter((p) => !p.enrollment_id || p.enrollment_id === enrollment.id)
          .map((p) => p.parcela_numero)
      );

      for (const p of parcelas) {
        if (paySet.has(p.numero)) continue;
        if (p.data_vencimento < hoje) {
          inadimplenciaValor += p.valor_parcela;
          inadSet.add(`${enrollment.student_id}-${enrollment.id}`);
        } else if (p.data_vencimento >= hoje && p.data_vencimento <= hoje7) {
          parcelasVencendo7Dias++;
        }
      }
    }
    inadimplentesCount = inadSet.size;
  } catch (e) {
    console.warn('Erro ao carregar indicadores financeiros:', e);
  }

  return {
    alunosAtivos: activeStudents.length,
    faturamentoTotal,
    faturamentoEsteMes,
    faturamentoAno,
    cursosMaisVendidos,
    alunosPorCurso,
    alunosPorDisciplina,
    taxaConclusao,
    totalMatriculas,
    matriculasConcluidas,
    totalTurmas,
    materiaisPublicados,
    matriculasNoMes,
    cancelamentos,
    turmasMaisCheias,
    turmasComPoucosAlunos,
    turmasLotadas,
    inadimplentesCount,
    inadimplenciaValor,
    parcelasVencendo7Dias,
  };
}
