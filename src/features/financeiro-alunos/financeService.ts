/**
 * Serviço do gestor financeiro para alunos (parcelas e baixas).
 * Usado apenas quando isVercelPortal() === true.
 */
import {
  getStudent,
  getStudents,
  getCourses,
  getFinancePaymentsForStudent,
  insertFinancePayment,
  deleteFinancePayment,
  updateStudentFinanceCourseId,
  getEnrollmentsFromTable,
  getEnrollmentById,
  type StudentItem,
  type CourseItem,
  type StudentFinancePaymentRow,
  type StudentEnrollment,
} from '../../lib/supabaseService';
import { supabase } from '../../lib/supabase';
import { getBasePath } from '../../lib/basePath';
import { getAuthToken } from '../../lib/authToken';
import { getCurrentUser } from '../../lib/storage';

export type ParcelaStatus = 'pago' | 'pendente' | 'em_atraso';

export interface ParcelaItem {
  numero: number;
  data_vencimento: string; // YYYY-MM-DD
  valor_parcela: number;
  valor_pago: number | null;
  data_pagamento: string | null;
  status: ParcelaStatus;
}

export interface ParcelasSummary {
  total_parcelas: number;
  /** Total do curso com base no valor que será pago (com desconto se houver) */
  total_valor_curso: number;
  /** Total do curso sem desconto (valor cheio) */
  total_valor_cheio: number;
  /** Valor por parcela sem desconto */
  valor_parcela_cheio: number;
  /** Valor por parcela com desconto (ou igual ao cheio se não houver) */
  valor_parcela_desconto: number;
  /** Indica se há desconto aplicado */
  tem_desconto: boolean;
  total_pago: number;
  total_pendente: number;
  proximo_vencimento: string | null;
  parcelas: ParcelaItem[];
}

const HOJE = (): string => new Date().toISOString().slice(0, 10);

/** Adiciona N meses a uma data YYYY-MM-DD (evitando edge cases de dia do mês). */
function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T12:00:00');
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

/**
 * Gera a lista de parcelas a partir dos dados do contrato do aluno.
 * Valor sem/com desconto no cadastro são VALOR POR PARCELA (ex.: 12 x 490), não total — não divide por num_parcelas.
 */
export function computeParcelasFromStudent(student: StudentItem): ParcelaItem[] {
  const n = student.num_parcelas ?? 0;
  const valorParcela = Number(student.valor_com_desconto ?? student.valor_sem_desconto ?? 0);
  const primeiraData = student.data_vencimento?.slice(0, 10);
  if (n <= 0 || !primeiraData) return [];

  const parcelas: ParcelaItem[] = [];
  const hoje = HOJE();

  for (let i = 1; i <= n; i++) {
    const dataVenc = addMonths(primeiraData, i - 1);
    parcelas.push({
      numero: i,
      data_vencimento: dataVenc,
      valor_parcela: Math.round(valorParcela * 100) / 100,
      valor_pago: null,
      data_pagamento: null,
      status: dataVenc < hoje ? 'em_atraso' : 'pendente',
    });
  }
  return parcelas;
}

/**
 * Gera a lista de parcelas a partir dos dados do contrato de um enrollment (matrícula).
 * Valor sem/com desconto são VALOR POR PARCELA (ex.: 12 x 490), não total.
 */
export function computeParcelasFromEnrollment(enrollment: StudentEnrollment): ParcelaItem[] {
  const n = enrollment.num_parcelas ?? 0;
  const valorParcela = Number(enrollment.valor_com_desconto ?? enrollment.valor_sem_desconto ?? 0);
  const primeiraData = enrollment.data_vencimento?.slice(0, 10);
  if (n <= 0 || !primeiraData) return [];

  const parcelas: ParcelaItem[] = [];
  const hoje = HOJE();

  for (let i = 1; i <= n; i++) {
    const dataVenc = addMonths(primeiraData, i - 1);
    parcelas.push({
      numero: i,
      data_vencimento: dataVenc,
      valor_parcela: Math.round(valorParcela * 100) / 100,
      valor_pago: null,
      data_pagamento: null,
      status: dataVenc < hoje ? 'em_atraso' : 'pendente',
    });
  }
  return parcelas;
}

/** Busca overrides de renegociação para um enrollment. */
export async function getParcelaOverrides(enrollmentId: string): Promise<Map<number, { data_vencimento_override: string; valor_override: number }>> {
  const { data } = await supabase
    .from('enrollment_parcela_overrides')
    .select('parcela_numero, data_vencimento_override, valor_override')
    .eq('enrollment_id', enrollmentId);
  const map = new Map<number, { data_vencimento_override: string; valor_override: number }>();
  for (const row of (data || []) as { parcela_numero: number; data_vencimento_override: string; valor_override: number }[]) {
    map.set(row.parcela_numero, {
      data_vencimento_override: row.data_vencimento_override?.slice(0, 10) || '',
      valor_override: Number(row.valor_override),
    });
  }
  return map;
}

/** Busca overrides para múltiplos enrollments (batch). */
export async function getParcelaOverridesBatch(enrollmentIds: string[]): Promise<Map<string, Map<number, { data_vencimento_override: string; valor_override: number }>>> {
  if (enrollmentIds.length === 0) return new Map();
  const { data } = await supabase
    .from('enrollment_parcela_overrides')
    .select('enrollment_id, parcela_numero, data_vencimento_override, valor_override')
    .in('enrollment_id', enrollmentIds);
  const result = new Map<string, Map<number, { data_vencimento_override: string; valor_override: number }>>();
  for (const row of (data || []) as { enrollment_id: string; parcela_numero: number; data_vencimento_override: string; valor_override: number }[]) {
    let map = result.get(row.enrollment_id);
    if (!map) {
      map = new Map();
      result.set(row.enrollment_id, map);
    }
    map.set(row.parcela_numero, {
      data_vencimento_override: row.data_vencimento_override?.slice(0, 10) || '',
      valor_override: Number(row.valor_override),
    });
  }
  return result;
}

/** Aplica overrides às parcelas base. Recalcula status quando data é alterada. */
export function applyParcelaOverrides(
  parcelas: ParcelaItem[],
  overrides: Map<number, { data_vencimento_override: string; valor_override: number }>
): ParcelaItem[] {
  if (overrides.size === 0) return parcelas;
  const hoje = HOJE();
  return parcelas.map((p) => {
    const ov = overrides.get(p.numero);
    if (ov) {
      const status = ov.data_vencimento_override < hoje ? 'em_atraso' : 'pendente';
      return { ...p, data_vencimento: ov.data_vencimento_override, valor_parcela: ov.valor_override, status };
    }
    return p;
  });
}

/** Salva ou atualiza override de renegociação para uma parcela. */
export async function saveParcelaOverride(
  enrollmentId: string,
  parcelaNumero: number,
  novaData: string,
  novoValor: number,
  motivo?: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('enrollment_parcela_overrides')
    .upsert(
      {
        enrollment_id: enrollmentId,
        parcela_numero: parcelaNumero,
        data_vencimento_override: novaData,
        valor_override: novoValor,
        motivo: motivo || null,
      },
      { onConflict: 'enrollment_id,parcela_numero' }
    );
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Remove override de renegociação. */
export async function removeParcelaOverride(enrollmentId: string, parcelaNumero: number): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('enrollment_parcela_overrides')
    .delete()
    .eq('enrollment_id', enrollmentId)
    .eq('parcela_numero', parcelaNumero);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Busca aluno, pagamentos e monta lista de parcelas com status. */
export async function getParcelasWithStatus(studentId: string): Promise<{ summary: ParcelasSummary; student: StudentItem | null }> {
  const student = await getStudent(studentId);
  if (!student) return { summary: { total_parcelas: 0, total_valor_curso: 0, total_valor_cheio: 0, valor_parcela_cheio: 0, valor_parcela_desconto: 0, tem_desconto: false, total_pago: 0, total_pendente: 0, proximo_vencimento: null, parcelas: [] }, student: null };

  const parcelasBase = computeParcelasFromStudent(student);
  const payments = await getFinancePaymentsForStudent(studentId);
  const mapPag = new Map(payments.map((p) => [p.parcela_numero, p]));

  const parcelas: ParcelaItem[] = parcelasBase.map((p) => {
    const pag = mapPag.get(p.numero);
    if (pag) {
      return {
        ...p,
        valor_pago: Number(pag.valor_pago),
        data_pagamento: pag.data_pagamento?.slice(0, 10) ?? null,
        status: 'pago' as ParcelaStatus,
      };
    }
    const hoje = HOJE();
    const status: ParcelaStatus = p.data_vencimento < hoje ? 'em_atraso' : 'pendente';
    return { ...p, status };
  });

  const valorSemDesconto = Number(student.valor_sem_desconto ?? 0);
  const valorComDesconto = Number(student.valor_com_desconto ?? 0);
  // Valor efetivo: usa com desconto se existir, senão sem desconto
  const valorParcela = valorComDesconto > 0 ? valorComDesconto : valorSemDesconto;
  // Valor cheio: sempre o sem desconto (se existir), senão usa o com desconto
  const valorParcelaCheio = valorSemDesconto > 0 ? valorSemDesconto : valorComDesconto;
  
  const total_valor_curso = valorParcela * parcelas.length;
  const total_valor_cheio = valorParcelaCheio * parcelas.length;
  const tem_desconto = valorSemDesconto > 0 && valorComDesconto > 0 && valorComDesconto < valorSemDesconto;
  
  const total_pago = parcelas.filter((p) => p.status === 'pago').reduce((s, p) => s + (p.valor_pago ?? 0), 0);
  const total_pendente = total_valor_curso - total_pago;
  const proximo = parcelas.find((p) => p.status !== 'pago')?.data_vencimento ?? null;

  return {
    student,
    summary: {
      total_parcelas: parcelas.length,
      total_valor_curso,
      total_valor_cheio,
      valor_parcela_cheio: valorParcelaCheio,
      valor_parcela_desconto: valorParcela,
      tem_desconto,
      total_pago,
      total_pendente,
      proximo_vencimento: proximo,
      parcelas,
    },
  };
}

/** Lança baixa em uma parcela. */
export async function darBaixa(
  studentId: string,
  parcelaNumero: number,
  valorPago: number,
  dataPagamento: string,
  valorParcela: number
): Promise<boolean> {
  const student = await getStudent(studentId);
  if (!student) return false;
  const primeiraData = student.data_vencimento?.slice(0, 10);
  if (!primeiraData) return false;
  const dataVenc = addMonths(primeiraData, parcelaNumero - 1);
  const res = await insertFinancePayment({
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor_parcela: valorParcela,
    valor_pago: valorPago,
    data_vencimento: dataVenc,
    data_pagamento: dataPagamento.slice(0, 10),
  });
  return res != null;
}

/** Remove a baixa (pagamento) de uma parcela, voltando-a ao status pendente. */
export async function removerBaixa(
  studentId: string,
  parcelaNumero: number
): Promise<boolean> {
  return deleteFinancePayment(studentId, parcelaNumero);
}

/** Lista alunos que tenham dados de contrato (para gestão). */
export async function getStudentsWithContract(): Promise<StudentItem[]> {
  const all = await getStudents();
  return all.filter(
    (s) =>
      (s.num_parcelas != null && s.num_parcelas > 0) &&
      (s.data_vencimento != null && String(s.data_vencimento).trim() !== '') &&
      ((s.valor_com_desconto != null && s.valor_com_desconto > 0) || (s.valor_sem_desconto != null && s.valor_sem_desconto > 0))
  );
}

// ===================== ENROLLMENT-BASED FINANCING =====================

export interface EnrollmentWithContract extends StudentEnrollment {
  student_name?: string;
  course_name?: string;
}

/** Lista todas as matrículas que tenham dados de contrato. */
export async function getEnrollmentsWithContract(): Promise<EnrollmentWithContract[]> {
  const students = await getStudents();
  const courses = await getCourses();
  const allEnrollments: EnrollmentWithContract[] = [];
  
  for (const student of students) {
    const enrollments = await getEnrollmentsFromTable(student.id);
    for (const e of enrollments) {
      if (
        (e.num_parcelas != null && e.num_parcelas > 0) &&
        (e.data_vencimento != null && String(e.data_vencimento).trim() !== '') &&
        ((e.valor_com_desconto != null && e.valor_com_desconto > 0) || (e.valor_sem_desconto != null && e.valor_sem_desconto > 0))
      ) {
        const course = courses.find(c => c.id === e.course_id);
        allEnrollments.push({
          ...e,
          student_name: student.name,
          course_name: course?.name
        });
      }
    }
  }
  return allEnrollments;
}

/** Busca parcelas com status para um enrollment específico. */
export async function getParcelasWithStatusByEnrollment(
  enrollmentId: string, 
  studentId: string
): Promise<{ summary: ParcelasSummary; enrollment: StudentEnrollment | null }> {
  const enrollment = await getEnrollmentById(enrollmentId);
  if (!enrollment) {
    return { 
      summary: { total_parcelas: 0, total_valor_curso: 0, total_valor_cheio: 0, valor_parcela_cheio: 0, valor_parcela_desconto: 0, tem_desconto: false, total_pago: 0, total_pendente: 0, proximo_vencimento: null, parcelas: [] }, 
      enrollment: null 
    };
  }

  let parcelasBase = computeParcelasFromEnrollment(enrollment);
  const overrides = await getParcelaOverrides(enrollmentId);
  parcelasBase = applyParcelaOverrides(parcelasBase, overrides);
  // Buscar pagamentos filtrando por enrollment_id se disponível, senão por student_id e assumir por número
  const payments = await getFinancePaymentsForStudent(studentId);
  // Filtrar pagamentos que pertencem a este enrollment (pelo enrollment_id se existir)
  const relevantPayments = payments.filter(p => 
    (p as any).enrollment_id === enrollmentId || 
    // fallback: se enrollment_id não estiver definido nos pagamentos, usa os do student
    !(p as any).enrollment_id
  );
  const mapPag = new Map(relevantPayments.map((p) => [p.parcela_numero, p]));

  const parcelas: ParcelaItem[] = parcelasBase.map((p) => {
    const pag = mapPag.get(p.numero);
    if (pag) {
      return {
        ...p,
        valor_pago: Number(pag.valor_pago),
        data_pagamento: pag.data_pagamento?.slice(0, 10) ?? null,
        status: 'pago' as ParcelaStatus,
      };
    }
    const hoje = HOJE();
    const status: ParcelaStatus = p.data_vencimento < hoje ? 'em_atraso' : 'pendente';
    return { ...p, status };
  });

  const valorSemDesconto = Number(enrollment.valor_sem_desconto ?? 0);
  const valorComDesconto = Number(enrollment.valor_com_desconto ?? 0);
  const valorParcela = valorComDesconto > 0 ? valorComDesconto : valorSemDesconto;
  const valorParcelaCheio = valorSemDesconto > 0 ? valorSemDesconto : valorComDesconto;
  
  // Total do curso = soma dos valores reais de cada parcela (inclui overrides individuais)
  const total_valor_curso = parcelas.reduce((s, p) => s + p.valor_parcela, 0);
  const total_valor_cheio = valorParcelaCheio * parcelas.length;
  const tem_desconto = valorSemDesconto > 0 && valorComDesconto > 0 && valorComDesconto < valorSemDesconto;
  
  const total_pago = parcelas.filter((p) => p.status === 'pago').reduce((s, p) => s + (p.valor_pago ?? 0), 0);
  const total_pendente = total_valor_curso - total_pago;
  const proximo = parcelas.find((p) => p.status !== 'pago')?.data_vencimento ?? null;

  // Valor médio por parcela (reflete overrides quando existem)
  const valor_parcela_desconto = parcelas.length > 0 ? total_valor_curso / parcelas.length : valorParcela;

  return {
    enrollment,
    summary: {
      total_parcelas: parcelas.length,
      total_valor_curso,
      total_valor_cheio,
      valor_parcela_cheio: valorParcelaCheio,
      valor_parcela_desconto,
      tem_desconto,
      total_pago,
      total_pendente,
      proximo_vencimento: proximo,
      parcelas,
    },
  };
}

/**
 * Cancela cobrança PIX ou boleto via API (requer JWT de staff).
 */
export async function cancelarCobrancaViaApi(type: 'pix' | 'boleto', chargeId: string): Promise<boolean> {
  const base = getBasePath();
  const prefix = typeof window !== 'undefined' ? window.location.origin + (base || '') : '';
  const token = getAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${prefix}/api/financeiro/cancelar-cobranca`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ type, chargeId }),
  });
  const data = await res.json().catch(() => ({}));
  return res.ok && !!data.ok;
}

/**
 * Lança baixa via API (requer JWT de staff). Retorna true se sucesso.
 */
export interface DarBaixaApiResult {
  ok: boolean;
  error?: string;
  status?: number;
}

async function getApiAuthToken(): Promise<string | null> {
  const customToken = getAuthToken();
  if (customToken) return customToken;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function getSupabaseSessionToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

function joinApiBaseWithEndpoint(apiBase: string, endpoint: string): string {
  const base = apiBase.replace(/\/+$/, '');
  const ep = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (base.endsWith('/api') && ep.startsWith('/api/')) {
    return `${base}${ep.slice(4)}`;
  }
  return `${base}${ep}`;
}

function getFinanceApiCandidates(endpoint: string): string[] {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const basePath = getBasePath();
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const runtimeApiBase =
    typeof window !== 'undefined' && typeof (window as { __API_BASE_URL__?: unknown }).__API_BASE_URL__ === 'string'
      ? String((window as { __API_BASE_URL__?: string }).__API_BASE_URL__ || '').trim()
      : '';
  const envApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  const candidates = new Set<string>();

  if (runtimeApiBase) {
    candidates.add(joinApiBaseWithEndpoint(runtimeApiBase, endpoint));
  }
  if (envApiBase) {
    candidates.add(joinApiBaseWithEndpoint(envApiBase, endpoint));
  }
  // Fallback explícito para produção HostGator do Sol:
  // quando não houver API base configurada, tenta o backend Vercel conhecido.
  if (
    (hostname === 'solinstituto.com.br' || hostname === 'www.solinstituto.com.br') &&
    !runtimeApiBase &&
    !envApiBase
  ) {
    candidates.add(joinApiBaseWithEndpoint('https://portalalunos.vercel.app', endpoint));
  }
  if (origin) {
    candidates.add(`${origin}${basePath || ''}${endpoint}`);
    candidates.add(`${origin}${endpoint}`);
  } else {
    candidates.add(endpoint);
  }
  return Array.from(candidates);
}

async function postFinanceApiWithFallback(
  endpoint: string,
  payload: unknown,
  token?: string
): Promise<{ ok: boolean; status: number; data: { ok?: boolean; error?: string; payment?: unknown }; url?: string }> {
  const urls = getFinanceApiCandidates(endpoint);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let lastStatus = 0;
  let lastError = 'Erro ao acessar API.';

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      let data: { ok?: boolean; error?: string; payment?: unknown } = {};
      const rawText = await res.text().catch(() => '');
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      try {
        data = rawText ? (JSON.parse(rawText) as { ok?: boolean; error?: string }) : {};
      } catch {
        data = {};
      }

      // Em alguns ambientes a rota inexistente devolve HTML com 200.
      // Só tratamos como sucesso se a resposta for JSON.
      if (res.ok && contentType.includes('application/json')) return { ok: true, status: res.status, data, url };
      if (res.ok && !contentType.includes('application/json')) {
        const rawPreview = rawText ? rawText.slice(0, 220).replace(/\s+/g, ' ').trim() : '';
        return {
          ok: false,
          status: res.status,
          url,
          data: {
            error: rawPreview
              ? `Resposta inesperada da API (status ${res.status}): ${rawPreview}`
              : `Resposta inesperada da API (status ${res.status}).`,
          },
        };
      }

      lastStatus = res.status;
      const rawPreview = rawText ? rawText.slice(0, 220).replace(/\s+/g, ' ').trim() : '';
      lastError = data?.error || (rawPreview ? `HTTP ${res.status}: ${rawPreview}` : `Erro HTTP ${res.status}`);

      // Em 404 tentamos a próxima URL de fallback.
      if (res.status === 404 && i < urls.length - 1) continue;
      return { ok: false, status: res.status, data: { error: lastError }, url };
    } catch {
      if (i < urls.length - 1) continue;
      return { ok: false, status: lastStatus || 0, data: { error: lastError }, url };
    }
  }

  return { ok: false, status: lastStatus || 0, data: { error: lastError } };
}

export async function darBaixaEnrollmentViaApi(
  enrollmentId: string,
  studentId: string,
  parcelaNumero: number,
  valorPago: number,
  dataPagamento: string,
  valorParcela: number
): Promise<DarBaixaApiResult> {
  const payload = {
    enrollmentId,
    studentId,
    parcelaNumero,
    valorPago,
    dataPagamento: dataPagamento.slice(0, 10),
    valorParcela,
    requesterUserId: getCurrentUser()?.id || null,
  };

  const primaryToken = await getApiAuthToken();
  const supabaseToken = await getSupabaseSessionToken();
  const tokenCandidates = Array.from(new Set([primaryToken, supabaseToken].filter(Boolean))) as string[];

  let lastResult: { ok: boolean; status: number; data: { ok?: boolean; error?: string; payment?: unknown } } | null = null;

  // Tenta com todos os tokens disponíveis para cobrir cenários de sessão mista.
  for (const token of tokenCandidates) {
    const result = await postFinanceApiWithFallback('/api/financeiro/dar-baixa', payload, token);
    lastResult = result;
    if (result.ok && (result.data.ok === true || !!result.data.payment)) return { ok: true };
    if (result.status !== 401 && result.status !== 403) {
      return {
        ok: false,
        status: result.status,
        error: result.data?.error
          ? `${result.data.error}${result.url ? ` [URL: ${result.url}]` : ''}`
          : `Erro ao lançar baixa via API.${result.url ? ` [URL: ${result.url}]` : ''}`,
      };
    }
  }

  // Última tentativa sem token (para ambientes com auth de cookie/proxy).
  const noTokenResult = await postFinanceApiWithFallback('/api/financeiro/dar-baixa', payload, undefined);
  if (noTokenResult.ok && (noTokenResult.data.ok === true || !!noTokenResult.data.payment)) return { ok: true };
  lastResult = noTokenResult;

  return {
    ok: false,
    status: lastResult.status,
    error: lastResult.data?.error
      ? `${lastResult.data.error}${lastResult.url ? ` [URL: ${lastResult.url}]` : ''}`
      : `Erro ao lançar baixa via API (status ${lastResult.status || 0}).${lastResult.url ? ` [URL: ${lastResult.url}]` : ''}`,
  };
}

/** Lança baixa em uma parcela de um enrollment específico. */
export async function darBaixaEnrollment(
  enrollmentId: string,
  studentId: string,
  parcelaNumero: number,
  valorPago: number,
  dataPagamento: string,
  valorParcela: number
): Promise<boolean> {
  const enrollment = await getEnrollmentById(enrollmentId);
  if (!enrollment) return false;
  const primeiraData = enrollment.data_vencimento?.slice(0, 10);
  if (!primeiraData) return false;
  const dataVenc = addMonths(primeiraData, parcelaNumero - 1);
  const res = await insertFinancePayment({
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor_parcela: valorParcela,
    valor_pago: valorPago,
    data_vencimento: dataVenc,
    data_pagamento: dataPagamento.slice(0, 10),
    enrollment_id: enrollmentId,
  } as any); // enrollment_id pode ainda não estar no tipo
  return res != null;
}

/** Atualiza o curso ao qual a informação financeira pertence. */
export async function setFinanceCourseForStudent(studentId: string, courseId: string | null): Promise<boolean> {
  return updateStudentFinanceCourseId(studentId, courseId);
}

/** Retorna cursos do aluno (para dropdown). Se um só curso, retorna esse; senão course_ids ou course_id. */
export function getCoursesForStudent(student: StudentItem, allCourses: CourseItem[]): CourseItem[] {
  const ids = Array.isArray(student.course_ids) && student.course_ids.length > 0
    ? student.course_ids
    : student.course_id
      ? [student.course_id]
      : [];
  if (ids.length === 0) return [];
  return ids.map((id) => allCourses.find((c) => c.id === id)).filter(Boolean) as CourseItem[];
}

/** Curso “efetivo” do financeiro: finance_course_id se definido, senão primeiro curso do aluno. */
export function getEffectiveFinanceCourseId(student: StudentItem): string | null {
  if (student.finance_course_id) return student.finance_course_id;
  const ids = Array.isArray(student.course_ids) && student.course_ids.length > 0
    ? student.course_ids
    : student.course_id
      ? [student.course_id]
      : [];
  return ids[0] ?? null;
}

// --- Exportação CSV

export interface ExportRow {
  nome_aluno: string;
  cpf: string;
  total_parcelas: number;
  parcela: number;
  valor_parcela: number;
  valor_pago: number;
  data_vencimento: string;
  data_pagamento: string;
  status: string;
}

export async function buildExportRows(students?: StudentItem[]): Promise<ExportRow[]> {
  const list = students ?? (await getStudentsWithContract());
  const rows: ExportRow[] = [];
  for (const s of list) {
    const { summary } = await getParcelasWithStatus(s.id);
    const nome = s.name ?? '';
    const cpf = (s.cpf ?? '').replace(/\D/g, '');
    for (const p of summary.parcelas) {
      rows.push({
        nome_aluno: nome,
        cpf,
        total_parcelas: summary.total_parcelas,
        parcela: p.numero,
        valor_parcela: p.valor_parcela,
        valor_pago: p.valor_pago ?? 0,
        data_vencimento: p.data_vencimento,
        data_pagamento: p.data_pagamento ?? '',
        status: p.status === 'pago' ? 'Pago' : p.status === 'em_atraso' ? 'Em atraso' : 'Pendente',
      });
    }
  }
  return rows;
}

export function exportToCSV(rows: ExportRow[], filename = 'financeiro-alunos.csv'): void {
  const header = 'Nome;CPF;Total parcelas;Parcela;Valor parcela;Valor pago;Data venc.;Data pag.;Status';
  const body = rows
    .map(
      (r) =>
        `${escapeCSV(r.nome_aluno)};${escapeCSV(r.cpf)};${r.total_parcelas};${r.parcela};${r.valor_parcela.toFixed(2)};${r.valor_pago.toFixed(2)};${r.data_vencimento};${r.data_pagamento};${r.status}`
    )
    .join('\n');
  const blob = new Blob(['\uFEFF' + header + '\n' + body], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function escapeCSV(val: string): string {
  const s = String(val ?? '');
  if (/[;\n"]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

// --- Importação CSV

export interface ImportRow {
  nome_aluno: string;
  cpf: string;
  total_parcelas: number;
  parcela_paga: number;
  valor_parcela: number;
  valor_pago: number;
  data_pagamento: string;
}

export function parseCSVImport(text: string): ImportRow[] {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const header = lines[0].toLowerCase();
  const sep = header.includes(';') ? ';' : ',';
  const cols = lines[0].split(sep).map((c) => c.trim().toLowerCase().replace(/\s+/g, '_'));
  const rows: ImportRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCSVLine(lines[i], sep);
    const row: Record<string, string> = {};
    cols.forEach((c, j) => (row[c] = cells[j] ?? ''));
    const cpf = (row.cpf ?? '').replace(/\D/g, '');
    const total_parcelas = parseInt(row.total_parcelas ?? '0', 10) || 0;
    const parcela_paga = parseInt(row.parcela_paga ?? row.parcela ?? '0', 10) || 0;
    const valor_parcela = parseFloat(String(row.valor_parcela ?? '0').replace(',', '.')) || 0;
    const valor_pago = parseFloat(String(row.valor_pago ?? '0').replace(',', '.')) || 0;
    let data_pagamento = (row.data_pagamento ?? '').trim();
    if (data_pagamento && /^\d{2}\/\d{2}\/\d{4}$/.test(data_pagamento)) {
      const [d, m, y] = data_pagamento.split('/');
      data_pagamento = `${y}-${m}-${d}`;
    }
    if (row.nome_aluno || cpf || parcela_paga) {
      rows.push({
        nome_aluno: (row.nome_aluno ?? '').trim(),
        cpf,
        total_parcelas,
        parcela_paga,
        valor_parcela,
        valor_pago,
        data_pagamento,
      });
    }
  }
  return rows;
}

function parseCSVLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (inQuotes) {
      cur += c === '"' && line[i + 1] === '"' ? (i++, '"') : c;
    } else if (c === sep) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  out.push(cur.trim());
  return out;
}

/** Importa baixas: identifica aluno por CPF (ou nome), insere em student_finance_payments. Retorna { ok, errors }. */
export async function importBaixas(rows: ImportRow[]): Promise<{ ok: number; errors: string[] }> {
  const students = await getStudents();
  const errors: string[] = [];
  let ok = 0;
  for (const row of rows) {
    const aluno = students.find(
      (s) =>
        (row.cpf && (s.cpf ?? '').replace(/\D/g, '') === row.cpf) ||
        (row.nome_aluno && (s.name ?? '').toLowerCase().includes(row.nome_aluno.toLowerCase()))
    );
    if (!aluno) {
      errors.push(`Aluno não encontrado: ${row.nome_aluno || row.cpf}`);
      continue;
    }
    const primeiraData = aluno.data_vencimento?.slice(0, 10);
    if (!primeiraData) {
      errors.push(`Aluno ${aluno.name} sem data de vencimento`);
      continue;
    }
    const dataVenc = addMonths(primeiraData, row.parcela_paga - 1);
    const dataPag = row.data_pagamento?.slice(0, 10) || HOJE();
    const res = await insertFinancePayment({
      student_id: aluno.id,
      parcela_numero: row.parcela_paga,
      valor_parcela: row.valor_parcela,
      valor_pago: row.valor_pago,
      data_vencimento: dataVenc,
      data_pagamento: dataPag,
    });
    if (res) ok++;
    else errors.push(`Falha ao lançar parcela ${row.parcela_paga} para ${aluno.name}`);
  }
  return { ok, errors };
}
