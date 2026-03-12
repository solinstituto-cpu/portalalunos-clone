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
  type StudentItem,
  type CourseItem,
  type DisciplinaItem,
  type EnrollmentStatus,
} from './supabaseService';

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
    fetchAll<{ id: string; student_id?: string; user_id?: string; course_id?: string; status_id?: string | null; disciplina_ids?: string[] }>('student_enrollments'),
    fetchAll<{ valor_pago: number; data_pagamento?: string }>('student_finance_payments', 'valor_pago, data_pagamento'),
    fetchAll<{ id: string }>('turmas', 'id'),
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

  const enrollments = enrollmentsRaw as { course_id?: string; student_id?: string; user_id?: string; status_id?: string | null; disciplina_ids?: string[] }[];
  const concluidoStatusIds = new Set(
    statuses
      .filter((s: EnrollmentStatus) => (s.name || '').toLowerCase().includes('conclu'))
      .map((s) => s.id)
  );
  const totalMatriculas = enrollments.length;
  const matriculasConcluidas = enrollments.filter((e) => e.status_id && concluidoStatusIds.has(e.status_id)).length;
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
  };
}
