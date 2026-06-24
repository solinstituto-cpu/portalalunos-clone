/**
 * Serviço do Radar de Riscos de Cancelamento.
 * Calcula pontuação de risco por aluno com base em: faltas, atraso financeiro, acesso ao portal e (opcional) notas.
 */
import { supabase } from './supabase';
import {
  getStudents,
  getAttendanceByStudent,
  getEnrollmentsFromTable,
  getFinancePaymentsForStudent,
  type StudentItem,
  type StudentEnrollment,
} from './supabaseService';
import { getParcelaOverridesBatch, getParcelaExclusionsBatch, buildEnrollmentParcelasList } from '../features/financeiro-alunos/financeService';

// Constantes do algoritmo (ajustáveis)
const PONTOS_FALTAS_ALTAS = 40;
const PONTOS_MENSALIDADE_ATRASADA = 30;
const PONTOS_SEM_ACESSO_15_DIAS = 15;
const PONTOS_NOTA_BAIXA = 15;
const PERCENTUAL_FALTA_LIMITE = 30;
const DIAS_SEM_ACESSO_LIMITE = 15;
const NOTA_MINIMA_MEDIA = 6;
const FAIXA_ALTO = 55;
const FAIXA_MEDIO = 15;

export type RiskLevel = 'alto' | 'medio' | 'baixo';

export interface StudentRiskResult {
  student: StudentItem & { user_id?: string };
  score: number;
  level: RiskLevel;
  reasons: string[];
  /** Detalhes opcionais para exibição */
  detalhes?: {
    percentualFaltas?: number;
    totalAulas?: number;
    totalFaltas?: number;
    parcelasEmAtraso?: number;
    diasSemAcesso?: number | null;
    mediaNotas?: number | null;
  };
}

function hoje(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Retorna % de faltas (ausentes / total de registros de chamada). Justificado e atrasado contam como "não falta". */
function percentualFaltas(attendance: { status: string }[]): { percentual: number; total: number; faltas: number } {
  if (attendance.length === 0) return { percentual: 0, total: 0, faltas: 0 };
  const faltas = attendance.filter((a) => a.status === 'ausente' || (a.status as string).toLowerCase() === 'falta').length;
  const total = attendance.length;
  const percentual = total > 0 ? Math.round((faltas / total) * 100) : 0;
  return { percentual, total, faltas };
}

/** Verifica se há parcela em atraso (não paga e vencida) a partir de enrollments e pagamentos. Considera overrides. */
async function temParcelaEmAtraso(
  enrollments: StudentEnrollment[],
  payments: { parcela_numero: number; enrollment_id?: string }[],
  studentId: string
): Promise<{ emAtraso: boolean; quantidade: number }> {
  const paidSet = new Set(payments.map((p) => `${p.enrollment_id || ''}_${p.parcela_numero}`));
  let quantidade = 0;
  const enrollmentIds = enrollments.map((e) => e.id);
  const [overridesAll, exclusionsAll] = await Promise.all([
    getParcelaOverridesBatch(enrollmentIds),
    getParcelaExclusionsBatch(enrollmentIds),
  ]);
  const hoje = new Date().toISOString().slice(0, 10);
  for (const enr of enrollments) {
    const parcelas = buildEnrollmentParcelasList(
      enr,
      overridesAll.get(enr.id) ?? new Map(),
      exclusionsAll.get(enr.id) ?? new Set()
    );
    for (const p of parcelas) {
      const key = `${enr.id}_${p.numero}`;
      if (!paidSet.has(key) && p.data_vencimento < hoje) quantidade++;
    }
  }
  return { emAtraso: quantidade > 0, quantidade };
}

/** Dias desde a data (ISO string ou null). Retorna null se não houver data. */
function diasDesde(dataIso: string | null | undefined): number | null {
  if (!dataIso) return null;
  const d = new Date(dataIso);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  return Math.floor(diff / (24 * 60 * 60 * 1000));
}

/** Calcula risco para um aluno (dados já carregados). */
export async function computeRiskForStudent(
  student: StudentItem & { user_id?: string },
  attendance: { status: string }[],
  enrollments: StudentEnrollment[],
  payments: { parcela_numero: number; enrollment_id?: string }[],
  lastLoginIso: string | null | undefined,
  mediaNotas: number | null
): Promise<StudentRiskResult> {
  const reasons: string[] = [];
  let score = 0;
  const detalhes: StudentRiskResult['detalhes'] = {};

  // 1) Faltas > 30%
  const { percentual, total, faltas } = percentualFaltas(attendance);
  detalhes.percentualFaltas = percentual;
  detalhes.totalAulas = total;
  detalhes.totalFaltas = faltas;
  if (percentual > PERCENTUAL_FALTA_LIMITE) {
    score += PONTOS_FALTAS_ALTAS;
    reasons.push('faltas altas');
  }

  // 2) Mensalidade atrasada (enrollments + parcelas)
  const { emAtraso, quantidade } = await temParcelaEmAtraso(enrollments, payments, student.id);
  detalhes.parcelasEmAtraso = quantidade;
  if (emAtraso) {
    score += PONTOS_MENSALIDADE_ATRASADA;
    reasons.push('atraso financeiro');
  }

  // 3) Sem acessar portal há 15+ dias (last_login em users)
  const diasSemAcesso = diasDesde(lastLoginIso);
  detalhes.diasSemAcesso = diasSemAcesso;
  if (diasSemAcesso !== null && diasSemAcesso >= DIAS_SEM_ACESSO_LIMITE) {
    score += PONTOS_SEM_ACESSO_15_DIAS;
    reasons.push('baixo acesso ao portal');
  }

  // 4) Nota baixa (média < limiar) — opcional
  detalhes.mediaNotas = mediaNotas ?? null;
  if (mediaNotas !== null && mediaNotas < NOTA_MINIMA_MEDIA) {
    score += PONTOS_NOTA_BAIXA;
    reasons.push('notas baixas');
  }

  let level: RiskLevel = 'baixo';
  if (score >= FAIXA_ALTO) level = 'alto';
  else if (score >= FAIXA_MEDIO) level = 'medio';

  if (reasons.length === 0) reasons.push('situação normal');

  return {
    student,
    score,
    level,
    reasons,
    detalhes,
  };
}

/** Busca last_login de vários usuários de uma vez. */
async function getLastLoginMap(userIds: string[]): Promise<Record<string, string | null>> {
  const unique = [...new Set(userIds)].filter(Boolean);
  if (unique.length === 0) return {};
  const { data, error } = await supabase
    .from('users')
    .select('id, last_login')
    .in('id', unique);
  if (error) {
    console.warn('Erro ao buscar last_login:', error);
    return {};
  }
  const map: Record<string, string | null> = {};
  for (const row of data || []) {
    const id = (row as { id: string }).id;
    const last = (row as { last_login?: string | null }).last_login;
    map[id] = last ?? null;
  }
  return map;
}

/** Carrega dados em lote e calcula risco para todos os alunos ativos. */
export async function computeRiskForAllStudents(): Promise<StudentRiskResult[]> {
  const students = await getStudents();
  const active = students.filter(
    (s) => (s.status === 'ativo' || (s as { status?: string }).status === 'active')
  ) as (StudentItem & { user_id?: string })[];
  if (active.length === 0) return [];

  const studentIds = active.map((s) => s.id);
  const userIds = active.map((s) => s.user_id).filter(Boolean) as string[];

  const [lastLoginMap] = await Promise.all([getLastLoginMap(userIds)]);

  const results: StudentRiskResult[] = [];
  for (const student of active) {
    const userId = student.user_id || student.id;
    const [attendance, enrollments, payments] = await Promise.all([
      getAttendanceByStudent(student.id),
      getEnrollmentsFromTable(student.id, userId),
      getFinancePaymentsForStudent(student.id),
    ]);
    const lastLogin = lastLoginMap[userId] ?? null;
    const risk = await computeRiskForStudent(student, attendance, enrollments, payments, lastLogin, null);
    results.push(risk);
  }

  return results.sort((a, b) => b.score - a.score);
}

/** Carrega alunos e calcula risco em lotes (para não travar a UI). Retorna resultados ordenados por score decrescente. */
export async function computeRiskForAllStudentsBatched(
  onProgress?: (loaded: number, total: number) => void
): Promise<StudentRiskResult[]> {
  const students = await getStudents();
  const active = students.filter(
    (s) => (s.status === 'ativo' || (s as { status?: string }).status === 'active')
  ) as (StudentItem & { user_id?: string })[];
  const total = active.length;
  if (total === 0) return [];

  const userIds = active.map((s) => s.user_id).filter(Boolean) as string[];
  const lastLoginMap = await getLastLoginMap(userIds);

  const results: StudentRiskResult[] = [];
  const BATCH = 20;
  for (let i = 0; i < active.length; i += BATCH) {
    const batch = active.slice(i, i + BATCH);
    const batchResults = await Promise.all(
      batch.map(async (student) => {
        const userId = student.user_id || student.id;
        const [attendance, enrollments, payments] = await Promise.all([
          getAttendanceByStudent(student.id),
          getEnrollmentsFromTable(student.id, userId),
          getFinancePaymentsForStudent(student.id),
        ]);
        const lastLogin = lastLoginMap[userId] ?? null;
        return await computeRiskForStudent(student, attendance, enrollments, payments, lastLogin, null);
      })
    );
    results.push(...batchResults);
    onProgress?.(Math.min(i + BATCH, total), total);
  }

  return results.sort((a, b) => b.score - a.score);
}
