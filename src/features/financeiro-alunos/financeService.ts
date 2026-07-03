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
import { postApiJson } from '../../lib/apiBase';
import { logFinanceHistory } from './financeHistoryService';

export type ParcelaStatus = 'pago' | 'pendente' | 'em_atraso';

/** Número da parcela correspondente à taxa de matrícula (valor_matricula). */
export const PARCELA_NUMERO_TAXA_MATRICULA = 0;

export interface ParcelaItem {
  numero: number;
  data_vencimento: string; // YYYY-MM-DD
  valor_parcela: number;
  /** Valor cheio (s/ desconto) desta parcela, quando diferente do valor cobrado. */
  valor_parcela_cheio?: number;
  valor_pago: number | null;
  data_pagamento: string | null;
  /** ID em student_finance_payments quando status === pago */
  payment_id?: string;
  status: ParcelaStatus;
}

export interface AtrasoConfig {
  habilitado: boolean;
  jurosTipo: 'porcentagem' | 'valor';
  jurosValor: number;
  multaTipo: 'porcentagem' | 'valor';
  multaValor: number;
}

export const LATE_FEE_STORAGE_KEY = 'financeiro_atraso_config_v1';
export const DEFAULT_LATE_FEE_CONFIG: AtrasoConfig = {
  habilitado: true,
  jurosTipo: 'porcentagem',
  jurosValor: 0.0333,
  multaTipo: 'porcentagem',
  multaValor: 2,
};
const FINANCEIRO_ATRASO_CONFIG_KEY = '__financeiro_atraso_config';

export function getAtrasoConfigFromStorage(): AtrasoConfig {
  try {
    if (typeof window === 'undefined') return DEFAULT_LATE_FEE_CONFIG;
    const raw = window.localStorage.getItem(LATE_FEE_STORAGE_KEY);
    if (!raw) return DEFAULT_LATE_FEE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AtrasoConfig>;
    return { ...DEFAULT_LATE_FEE_CONFIG, ...parsed };
  } catch {
    return DEFAULT_LATE_FEE_CONFIG;
  }
}

type SchoolSettingsLite = {
  id: string;
  contract_templates?: unknown;
};

function parseObject(value: unknown): Record<string, unknown> {
  if (!value) return {};
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function parseAtrasoConfig(raw: unknown): AtrasoConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Partial<AtrasoConfig>;
  return {
    ...DEFAULT_LATE_FEE_CONFIG,
    ...o,
  };
}

export async function getAtrasoConfigFromDatabase(): Promise<AtrasoConfig | null> {
  const { data, error } = await supabase
    .from('school_settings')
    .select('id, contract_templates')
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as SchoolSettingsLite;
  const contractTemplates = parseObject(row.contract_templates);
  return parseAtrasoConfig(contractTemplates[FINANCEIRO_ATRASO_CONFIG_KEY]);
}

export async function getAtrasoConfigEffective(): Promise<AtrasoConfig> {
  const db = await getAtrasoConfigFromDatabase();
  if (db) return db;
  return getAtrasoConfigFromStorage();
}

export async function saveAtrasoConfigToDatabase(config: AtrasoConfig): Promise<boolean> {
  const { data, error } = await supabase
    .from('school_settings')
    .select('id, contract_templates')
    .limit(1)
    .maybeSingle();
  if (error || !data) return false;
  const row = data as SchoolSettingsLite;
  const contractTemplates = parseObject(row.contract_templates);
  contractTemplates[FINANCEIRO_ATRASO_CONFIG_KEY] = config;
  const { error: upErr } = await supabase
    .from('school_settings')
    .update({ contract_templates: contractTemplates })
    .eq('id', row.id);
  return !upErr;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function diffDaysLate(vencimentoIso: string, refIso: string): number {
  const d1 = new Date(vencimentoIso + 'T00:00:00').getTime();
  const d2 = new Date(refIso + 'T00:00:00').getTime();
  if (Number.isNaN(d1) || Number.isNaN(d2)) return 0;
  const days = Math.floor((d2 - d1) / 86400000);
  return Math.max(0, days);
}

/** Valor base para juros/multa em parcela em atraso (valor cheio, sem desconto). */
export function valorBaseParcelaAtraso(
  parcela: Pick<ParcelaItem, 'valor_parcela' | 'valor_parcela_cheio'>
): number {
  const comDesconto = Number(parcela.valor_parcela || 0);
  const cheio = Number(parcela.valor_parcela_cheio ?? 0);
  if (cheio > comDesconto + 0.001) return cheio;
  return comDesconto;
}

/**
 * Calcula valor corrigido para parcela em atraso.
 * Juros: aplicado por dia de atraso.
 * Multa: aplicada uma única vez quando há atraso.
 * Após o vencimento, a base é o valor cheio (sem desconto), não o valor com desconto.
 */
export function calculateParcelaComAtraso(
  parcela: ParcelaItem,
  config: AtrasoConfig,
  refDateIso: string = HOJE()
): { valorCorrigido: number; juros: number; multa: number; diasAtraso: number } {
  const comDesconto = Number(parcela.valor_parcela || 0);
  if (!config.habilitado || parcela.status !== 'em_atraso' || comDesconto <= 0) {
    return { valorCorrigido: round2(comDesconto), juros: 0, multa: 0, diasAtraso: 0 };
  }
  const diasAtraso = diffDaysLate(parcela.data_vencimento, refDateIso);
  if (diasAtraso <= 0) {
    return { valorCorrigido: round2(comDesconto), juros: 0, multa: 0, diasAtraso: 0 };
  }
  const base = valorBaseParcelaAtraso(parcela);
  const juros =
    config.jurosTipo === 'porcentagem'
      ? base * (Number(config.jurosValor || 0) / 100) * diasAtraso
      : Number(config.jurosValor || 0) * diasAtraso;
  const multa =
    config.multaTipo === 'porcentagem'
      ? base * (Number(config.multaValor || 0) / 100)
      : Number(config.multaValor || 0);
  const valorCorrigido = round2(base + juros + multa);
  return {
    valorCorrigido,
    juros: round2(juros),
    multa: round2(multa),
    diasAtraso,
  };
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
 * Gera data da N-ésima parcela considerando o "dia de vencimento" fixo (1–31).
 * - Parcela 1: mantém a `primeiraData` original.
 * - Parcelas 2..N: mês N-1 à frente, dia = `diaVencimento` (se válido) ou o dia da `primeiraData`.
 * - Se o dia alvo > último dia do mês (ex.: 31 em fevereiro), cai para o último dia do mês.
 */
export function getEnrollmentValorMatricula(
  enrollment: Pick<StudentEnrollment, 'valor_matricula'>
): number {
  const v = Number(enrollment.valor_matricula ?? 0);
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
}

export function hasTaxaMatriculaParcela(
  enrollment: Pick<StudentEnrollment, 'valor_matricula'>
): boolean {
  return getEnrollmentValorMatricula(enrollment) > 0;
}

/** Vencimento da taxa de matrícula: data prevista de início ou, se vazia, vencimento da 1ª parcela. */
export function getTaxaMatriculaVencimento(
  enrollment: Pick<StudentEnrollment, 'data_inicio_prevista' | 'data_vencimento'>
): string | null {
  const fromInicio = enrollment.data_inicio_prevista?.slice(0, 10);
  if (fromInicio) return fromInicio;
  return enrollment.data_vencimento?.slice(0, 10) ?? null;
}

/** Rótulo exibido na UI (parcela 0 = taxa de matrícula). */
export function formatParcelaLabel(numero: number): string {
  if (numero === PARCELA_NUMERO_TAXA_MATRICULA) return 'Taxa de matrícula';
  return `Parcela ${numero}`;
}

/** Data de vencimento de uma parcela a partir dos dados da matrícula. */
export function getParcelaVencimentoFromEnrollment(
  enrollment: StudentEnrollment,
  parcelaNumero: number
): string | null {
  if (parcelaNumero === PARCELA_NUMERO_TAXA_MATRICULA) {
    return getTaxaMatriculaVencimento(enrollment);
  }
  const primeiraData = enrollment.data_vencimento?.slice(0, 10);
  if (!primeiraData || parcelaNumero < 1) return null;
  const diaVenc = enrollment.dia_vencimento_parcelas ?? null;
  return computeParcelaDate(primeiraData, parcelaNumero - 1, diaVenc);
}

function computeParcelaDate(primeiraData: string, parcelaIndex0: number, diaVencimento: number | null | undefined): string {
  if (parcelaIndex0 === 0) return primeiraData;
  const base = new Date(primeiraData + 'T12:00:00');
  const targetYear = base.getFullYear();
  const targetMonth = base.getMonth() + parcelaIndex0;
  const ultimoDia = new Date(targetYear, targetMonth + 1, 0).getDate();
  const diaAlvo =
    diaVencimento && Number.isFinite(Number(diaVencimento)) && Number(diaVencimento) >= 1 && Number(diaVencimento) <= 31
      ? Math.min(Number(diaVencimento), ultimoDia)
      : Math.min(base.getDate(), ultimoDia);
  const d = new Date(targetYear, targetMonth, diaAlvo, 12, 0, 0);
  return d.toISOString().slice(0, 10);
}

/** Gera datas de vencimento para N parcelas a partir da 1ª data e do dia fixo de vencimento. */
export function computeParcelaDatesBatch(
  primeiraData: string,
  count: number,
  diaVencimento: number | null | undefined
): string[] {
  const n = Math.max(0, Math.trunc(count));
  const dates: string[] = [];
  for (let i = 0; i < n; i++) {
    dates.push(computeParcelaDate(primeiraData, i, diaVencimento));
  }
  return dates;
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

  const diaVenc = (student as { dia_vencimento_parcelas?: number | null }).dia_vencimento_parcelas ?? null;
  const parcelas: ParcelaItem[] = [];
  const hoje = HOJE();

  for (let i = 1; i <= n; i++) {
    const dataVenc = computeParcelaDate(primeiraData, i - 1, diaVenc);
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
  const diaVenc = enrollment.dia_vencimento_parcelas ?? null;
  const parcelas: ParcelaItem[] = [];
  const hoje = HOJE();

  const valorMatricula = getEnrollmentValorMatricula(enrollment);
  if (valorMatricula > 0) {
    const dataTaxa = getTaxaMatriculaVencimento(enrollment);
    if (dataTaxa) {
      parcelas.push({
        numero: PARCELA_NUMERO_TAXA_MATRICULA,
        data_vencimento: dataTaxa,
        valor_parcela: valorMatricula,
        valor_pago: null,
        data_pagamento: null,
        status: dataTaxa < hoje ? 'em_atraso' : 'pendente',
      });
    }
  }

  if (n <= 0 || !primeiraData) return parcelas;

  for (let i = 1; i <= n; i++) {
    const dataVenc = computeParcelaDate(primeiraData, i - 1, diaVenc);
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

/** Converte valor vindo do banco/UI (número ou string pt-BR/US) para número finito. */
export function coerceFinanceNumber(value: unknown): number {
  if (value == null || value === '') return NaN;
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (typeof value === 'string') {
    let t = value.trim().replace(/\u00A0/g, '');
    t = t.replace(/R\$\s?/gi, '').trim().replace(/\s/g, '');
    if (!t) return NaN;
    // Inteiro ou decimal US simples
    if (/^-?\d+(\.\d+)?$/.test(t)) {
      const n = Number(t);
      return Number.isFinite(n) ? n : NaN;
    }
    // Decimal BR simples: 344,84
    if (/^-?\d+,\d+$/.test(t)) {
      const n = Number(t.replace(',', '.'));
      return Number.isFinite(n) ? n : NaN;
    }
    const lastComma = t.lastIndexOf(',');
    const lastDot = t.lastIndexOf('.');
    if (lastComma >= 0 && lastDot >= 0) {
      if (lastComma > lastDot) {
        // 1.344,84 → 1344.84
        const intPart = t.slice(0, lastComma).replace(/\./g, '').replace(/[^\d-]/g, '');
        const decPart = t.slice(lastComma + 1).replace(/[^\d]/g, '');
        const n = Number(`${intPart}.${decPart}`);
        return Number.isFinite(n) ? n : NaN;
      }
      // 1,344.84 → 1344.84
      const intPart = t.slice(0, lastDot).replace(/,/g, '').replace(/[^\d-]/g, '');
      const decPart = t.slice(lastDot + 1).replace(/[^\d]/g, '');
      const n = Number(`${intPart}.${decPart}`);
      return Number.isFinite(n) ? n : NaN;
    }
    if (lastComma >= 0) {
      const parts = t.split(',');
      if (parts.length === 2) {
        const intPart = parts[0].replace(/\./g, '').replace(/[^\d-]/g, '');
        const decPart = parts[1].replace(/[^\d]/g, '');
        const n = Number(`${intPart}.${decPart}`);
        return Number.isFinite(n) ? n : NaN;
      }
      const n = Number(t.replace(/,/g, ''));
      return Number.isFinite(n) ? n : NaN;
    }
    if (lastDot >= 0) {
      const parts = t.split('.');
      const lastSeg = parts[parts.length - 1] ?? '';
      if (parts.length === 2 && lastSeg.length <= 2) {
        const n = Number(t);
        return Number.isFinite(n) ? n : NaN;
      }
      const n = Number(parts.join('').replace(/[^\d-]/g, ''));
      return Number.isFinite(n) ? n : NaN;
    }
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
  }
  const n = Number(value as number);
  return Number.isFinite(n) ? n : NaN;
}

export type ParcelaOverrideEntry = {
  data_vencimento_override: string;
  valor_override: number;
  valor_sem_desconto_override?: number | null;
};

/** Resolve override mesmo se a chave do Map vier inconsistente (número vs string). */
export function getParcelaOverrideEntry(
  overrides: Map<number, ParcelaOverrideEntry>,
  parcelaNumero: number
): ParcelaOverrideEntry | undefined {
  const n = Math.trunc(Number(parcelaNumero));
  if (!Number.isFinite(n) || n < 0) return undefined;
  const direct = overrides.get(n);
  if (direct) return direct;
  for (const [k, v] of overrides.entries()) {
    if (Math.trunc(Number(k)) === n) return v;
  }
  return undefined;
}

/** Busca overrides de renegociação para um enrollment. */
export async function getParcelaOverrides(enrollmentId: string): Promise<Map<number, ParcelaOverrideEntry>> {
  const { data } = await supabase
    .from('enrollment_parcela_overrides')
    .select('parcela_numero, data_vencimento_override, valor_override, valor_sem_desconto_override')
    .eq('enrollment_id', enrollmentId);
  const map = new Map<number, ParcelaOverrideEntry>();
  for (const row of (data || []) as {
    parcela_numero: number;
    data_vencimento_override: string;
    valor_override: number;
    valor_sem_desconto_override?: number | null;
  }[]) {
    const pn = Math.trunc(Number(row.parcela_numero));
    if (!Number.isFinite(pn) || pn < 0) continue;
    const v = coerceFinanceNumber(row.valor_override);
    if (!Number.isFinite(v)) continue;
    const cheioRaw = row.valor_sem_desconto_override;
    const cheio =
      cheioRaw != null && cheioRaw !== '' ? coerceFinanceNumber(cheioRaw) : NaN;
    map.set(pn, {
      data_vencimento_override: row.data_vencimento_override?.slice(0, 10) || '',
      valor_override: v,
      valor_sem_desconto_override:
        Number.isFinite(cheio) && cheio > 0 ? cheio : null,
    });
  }
  return map;
}

const ENROLLMENT_ID_BATCH_SIZE = 60;
const SUPABASE_ROW_PAGE = 1000;

function chunkEnrollmentIds(ids: string[]): string[][] {
  const unique = [...new Set(ids)];
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += ENROLLMENT_ID_BATCH_SIZE) {
    chunks.push(unique.slice(i, i + ENROLLMENT_ID_BATCH_SIZE));
  }
  return chunks;
}

/** Busca overrides para múltiplos enrollments (batch, paginado). */
export async function getParcelaOverridesBatch(enrollmentIds: string[]): Promise<Map<string, Map<number, ParcelaOverrideEntry>>> {
  if (enrollmentIds.length === 0) return new Map();
  const result = new Map<string, Map<number, ParcelaOverrideEntry>>();
  try {
    for (const chunk of chunkEnrollmentIds(enrollmentIds)) {
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from('enrollment_parcela_overrides')
          .select('enrollment_id, parcela_numero, data_vencimento_override, valor_override, valor_sem_desconto_override')
          .in('enrollment_id', chunk)
          .range(from, from + SUPABASE_ROW_PAGE - 1);
        if (error) throw error;
        const rows = (data || []) as {
          enrollment_id: string;
          parcela_numero: number;
          data_vencimento_override: string;
          valor_override: number;
          valor_sem_desconto_override?: number | null;
        }[];
        for (const row of rows) {
          const pn = Math.trunc(Number(row.parcela_numero));
          if (!Number.isFinite(pn) || pn < 0) continue;
          const v = coerceFinanceNumber(row.valor_override);
          if (!Number.isFinite(v)) continue;
          const cheioRaw = row.valor_sem_desconto_override;
          const cheio =
            cheioRaw != null && cheioRaw !== '' ? coerceFinanceNumber(cheioRaw) : NaN;
          let map = result.get(row.enrollment_id);
          if (!map) {
            map = new Map();
            result.set(row.enrollment_id, map);
          }
          map.set(pn, {
            data_vencimento_override: row.data_vencimento_override?.slice(0, 10) || '',
            valor_override: v,
            valor_sem_desconto_override:
              Number.isFinite(cheio) && cheio > 0 ? cheio : null,
          });
        }
        if (rows.length < SUPABASE_ROW_PAGE) break;
        from += SUPABASE_ROW_PAGE;
      }
    }
  } catch (e) {
    console.warn('enrollment_parcela_overrides (batch):', e);
  }
  return result;
}

/** Monta lista de parcelas da matrícula (plano + extras − excluídas). */
export function buildEnrollmentParcelasList(
  enrollment: StudentEnrollment,
  overrides: Map<number, ParcelaOverrideEntry> = new Map(),
  exclusions: Set<number> = new Set()
): ParcelaItem[] {
  return applyEnrollmentParcelaAdjustments(
    computeParcelasFromEnrollment(enrollment),
    overrides,
    exclusions
  );
}

/** Conta parcelas vencidas e não pagas. */
export function countUnpaidOverdueParcelas(
  parcelas: ParcelaItem[],
  paidNumeros: Set<number>,
  hoje: string = HOJE()
): number {
  return parcelas.filter((p) => !paidNumeros.has(p.numero) && p.data_vencimento < hoje).length;
}

export interface EnrollmentFinanceSnapshot {
  totalParcelas: number;
  parcelasEmAtraso: number;
  valorSemDesconto: number;
  valorComDesconto: number;
  temDesconto: boolean;
}

/** Aplica pagamentos às parcelas (mesma regra da tela de detalhe). */
export function mergePaymentsIntoParcelas(
  parcelas: ParcelaItem[],
  payments: StudentFinancePaymentRow[],
  enrollmentId: string,
  studentId: string
): ParcelaItem[] {
  const relevantPayments = payments.filter(
    (p) =>
      p.student_id === studentId &&
      (p.enrollment_id === enrollmentId || !p.enrollment_id)
  );
  const mapPag = new Map(relevantPayments.map((p) => [p.parcela_numero, p]));
  const hoje = HOJE();
  return parcelas.map((p) => {
    const pag = mapPag.get(p.numero);
    if (pag) {
      return {
        ...p,
        valor_parcela:
          Number.isFinite(Number(pag.valor_parcela)) && Number(pag.valor_parcela) > 0
            ? Number(pag.valor_parcela)
            : p.valor_parcela,
        valor_pago: Number(pag.valor_pago),
        data_pagamento: pag.data_pagamento?.slice(0, 10) ?? null,
        payment_id: pag.id,
        status: 'pago' as ParcelaStatus,
      };
    }
    const status: ParcelaStatus = p.data_vencimento < hoje ? 'em_atraso' : 'pendente';
    return { ...p, status };
  });
}

/** Totais financeiros de uma matrícula (overrides + exclusões + pagamentos). */
export function computeEnrollmentFinanceSnapshot(
  enrollment: StudentEnrollment,
  enrollmentId: string,
  studentId: string,
  overrides: Map<number, ParcelaOverrideEntry>,
  exclusions: Set<number>,
  payments: StudentFinancePaymentRow[]
): EnrollmentFinanceSnapshot {
  const parcelasBase = buildEnrollmentParcelasList(enrollment, overrides, exclusions);
  const parcelas = mergePaymentsIntoParcelas(parcelasBase, payments, enrollmentId, studentId);
  const valorComDesconto = parcelasBase.reduce((s, p) => s + p.valor_parcela, 0);
  const unitSemDesconto = enrollment.valor_sem_desconto ?? enrollment.valor_com_desconto ?? 0;
  const valorSemDesconto = unitSemDesconto * parcelasBase.length;
  const parcelasEmAtraso = parcelas.filter((p) => p.status === 'em_atraso').length;
  return {
    totalParcelas: parcelasBase.length,
    parcelasEmAtraso,
    valorSemDesconto,
    valorComDesconto,
    temDesconto: valorSemDesconto > valorComDesconto + 0.01,
  };
}

/** Rótulo único para distinguir matrículas (mesmo curso, turmas/disciplinas diferentes). */
export function formatEnrollmentFinanceLabel(
  enrollment: StudentEnrollment,
  opts: {
    courseName?: string;
    turmaName?: string;
    disciplinaNames?: string[];
    statusName?: string;
  } = {}
): string {
  const parts: string[] = [];
  const course = opts.courseName?.trim() || 'Curso';
  parts.push(course);
  if (opts.turmaName?.trim()) parts.push(opts.turmaName.trim());
  const discs = opts.disciplinaNames?.filter(Boolean) ?? [];
  if (discs.length > 0) parts.push(discs.join(', '));
  else if (Array.isArray(enrollment.disciplina_ids) && enrollment.disciplina_ids.length === 0) {
    parts.push('Todas as disciplinas');
  }
  if (opts.statusName?.trim()) parts.push(`[${opts.statusName.trim()}]`);
  const base = parts.join(' · ');
  const shortId = enrollment.id.slice(0, 8);
  return `${base} (#${shortId})`;
}

/** Matrícula entra no financeiro (plano, taxa ou parcelas extras via override). */
export function enrollmentHasFinanceiroData(
  enrollment: StudentEnrollment,
  overrideCount = 0
): boolean {
  const hasValor =
    (enrollment.valor_com_desconto != null && enrollment.valor_com_desconto > 0) ||
    (enrollment.valor_sem_desconto != null && enrollment.valor_sem_desconto > 0) ||
    (enrollment.valor_matricula != null && enrollment.valor_matricula > 0);
  const hasPlano = (enrollment.num_parcelas ?? 0) > 0 && Boolean(enrollment.data_vencimento);
  const hasExtras = overrideCount > 0;
  return Boolean(hasValor && (hasPlano || hasExtras || getEnrollmentValorMatricula(enrollment) > 0));
}

/** Parcelas do plano marcadas como excluídas (não aparecem no financeiro). */
export async function getParcelaExclusions(enrollmentId: string): Promise<Set<number>> {
  const { data, error } = await supabase
    .from('enrollment_parcela_exclusions')
    .select('parcela_numero')
    .eq('enrollment_id', enrollmentId);
  if (error) {
    console.warn('enrollment_parcela_exclusions:', error.message);
    return new Set();
  }
  const set = new Set<number>();
  for (const row of (data || []) as { parcela_numero: number }[]) {
    const n = Math.trunc(Number(row.parcela_numero));
    if (Number.isFinite(n) && n >= 0) set.add(n);
  }
  return set;
}

export async function getParcelaExclusionsBatch(enrollmentIds: string[]): Promise<Map<string, Set<number>>> {
  if (enrollmentIds.length === 0) return new Map();
  const result = new Map<string, Set<number>>();
  try {
    for (const chunk of chunkEnrollmentIds(enrollmentIds)) {
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from('enrollment_parcela_exclusions')
          .select('enrollment_id, parcela_numero')
          .in('enrollment_id', chunk)
          .range(from, from + SUPABASE_ROW_PAGE - 1);
        if (error) throw error;
        const rows = (data || []) as { enrollment_id: string; parcela_numero: number }[];
        for (const row of rows) {
          const n = Math.trunc(Number(row.parcela_numero));
          if (!Number.isFinite(n) || n < 0) continue;
          let set = result.get(row.enrollment_id);
          if (!set) {
            set = new Set();
            result.set(row.enrollment_id, set);
          }
          set.add(n);
        }
        if (rows.length < SUPABASE_ROW_PAGE) break;
        from += SUPABASE_ROW_PAGE;
      }
    }
  } catch (e) {
    console.warn('enrollment_parcela_exclusions (batch):', e);
  }
  return result;
}

export function filterParcelaExclusions(parcelas: ParcelaItem[], exclusions: Set<number>): ParcelaItem[] {
  if (!exclusions.size) return parcelas;
  return parcelas.filter((p) => !exclusions.has(p.numero));
}

/** Aplica overrides e remove parcelas excluídas do plano. */
export function applyEnrollmentParcelaAdjustments(
  parcelas: ParcelaItem[],
  overrides: Map<number, ParcelaOverrideEntry>,
  exclusions?: Set<number>
): ParcelaItem[] {
  return filterParcelaExclusions(applyParcelaOverrides(parcelas, overrides), exclusions ?? new Set());
}

/** Parcela extra = número acima do plano ou (plano 0 parcelas e número > 0, vinda de override). */
export function isExtraParcelaNumero(parcelaNumero: number, planNumParcelas: number): boolean {
  if (parcelaNumero === PARCELA_NUMERO_TAXA_MATRICULA) return false;
  if (planNumParcelas <= 0) return parcelaNumero > 0;
  return parcelaNumero > planNumParcelas;
}

/** Remove vários overrides de uma vez. */
export async function removeParcelaOverridesBatch(
  enrollmentId: string,
  parcelaNumeros: number[]
): Promise<{ ok: boolean; error?: string }> {
  const nums = [...new Set(parcelaNumeros.map((n) => Math.trunc(n)).filter((n) => Number.isFinite(n) && n >= 0))];
  if (nums.length === 0) return { ok: true };
  const { error } = await supabase
    .from('enrollment_parcela_overrides')
    .delete()
    .eq('enrollment_id', enrollmentId)
    .in('parcela_numero', nums);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function addParcelaExclusionsBatch(
  enrollmentId: string,
  parcelaNumeros: number[],
  motivo?: string
): Promise<{ ok: boolean; error?: string }> {
  const nums = [...new Set(parcelaNumeros.map((n) => Math.trunc(n)).filter((n) => Number.isFinite(n) && n >= 0))];
  if (nums.length === 0) return { ok: true };
  const rows = nums.map((parcela_numero) => ({
    enrollment_id: enrollmentId,
    parcela_numero,
    motivo: motivo?.trim() || null,
  }));
  const { error } = await supabase
    .from('enrollment_parcela_exclusions')
    .upsert(rows, { onConflict: 'enrollment_id,parcela_numero' });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/**
 * Exclui parcelas não pagas: extras removem override; parcelas do plano entram em exclusões.
 * Reflete imediatamente no Financeiro > Alunos (mesma fonte de dados).
 */
export async function deleteEnrollmentParcelas(
  enrollmentId: string,
  parcelaNumeros: number[],
  planNumParcelas: number,
  paidNumeros: number[]
): Promise<{ ok: boolean; error?: string; removed: number[]; blocked: number[] }> {
  const paidSet = new Set(paidNumeros.map((n) => Math.trunc(n)));
  const unique = [...new Set(parcelaNumeros.map((n) => Math.trunc(n)).filter((n) => Number.isFinite(n) && n >= 0))];
  const blocked = unique.filter((n) => paidSet.has(n));
  const toProcess = unique.filter((n) => !paidSet.has(n));

  if (toProcess.length === 0) {
    return {
      ok: false,
      error: blocked.length
        ? 'Parcelas pagas não podem ser excluídas.'
        : 'Selecione ao menos uma parcela.',
      removed: [],
      blocked,
    };
  }

  const extraNums: number[] = [];
  const planNums: number[] = [];
  for (const n of toProcess) {
    if (isExtraParcelaNumero(n, planNumParcelas)) extraNums.push(n);
    else planNums.push(n);
  }

  if (extraNums.length > 0) {
    const res = await removeParcelaOverridesBatch(enrollmentId, extraNums);
    if (!res.ok) return { ok: false, error: res.error, removed: [], blocked };
  }
  if (planNums.length > 0) {
    await removeParcelaOverridesBatch(enrollmentId, planNums);
    const res = await addParcelaExclusionsBatch(enrollmentId, planNums, 'Excluída no ajuste financeiro');
    if (!res.ok) return { ok: false, error: res.error, removed: [], blocked };
  }

  return { ok: true, removed: toProcess, blocked };
}

/** Define valor cheio exibido por parcela (override ou plano da matrícula). */
export function attachValorParcelaCheio(
  parcelas: ParcelaItem[],
  overrides: Map<number, ParcelaOverrideEntry>,
  enrollment: Pick<StudentEnrollment, 'valor_sem_desconto' | 'valor_com_desconto' | 'num_parcelas'>
): ParcelaItem[] {
  const cheioPlano = Number(enrollment.valor_sem_desconto ?? 0);
  const numPlano = enrollment.num_parcelas ?? 0;

  return parcelas.map((p) => {
    const ov = getParcelaOverrideEntry(overrides, p.numero);
    let cheio: number | undefined;

    if (ov?.valor_sem_desconto_override != null && ov.valor_sem_desconto_override > 0) {
      cheio = ov.valor_sem_desconto_override;
    } else if (cheioPlano > 0 && p.numero >= 1 && p.numero <= numPlano) {
      cheio = cheioPlano;
    }

    if (cheio != null && cheio > p.valor_parcela + 0.001) {
      return { ...p, valor_parcela_cheio: cheio };
    }
    return { ...p, valor_parcela_cheio: undefined };
  });
}

/** Aplica overrides às parcelas base e inclui parcelas extras (número acima do plano). */
export function applyParcelaOverrides(
  parcelas: ParcelaItem[],
  overrides: Map<number, ParcelaOverrideEntry>
): ParcelaItem[] {
  if (overrides.size === 0) return parcelas;
  const hoje = HOJE();
  const existingNums = new Set(parcelas.map((p) => p.numero));
  const updated = parcelas.map((p) => {
    const ov = getParcelaOverrideEntry(overrides, p.numero);
    if (ov) {
      const status = ov.data_vencimento_override < hoje ? 'em_atraso' : 'pendente';
      const cheio =
        ov.valor_sem_desconto_override != null && ov.valor_sem_desconto_override > ov.valor_override
          ? ov.valor_sem_desconto_override
          : undefined;
      return {
        ...p,
        data_vencimento: ov.data_vencimento_override,
        valor_parcela: ov.valor_override,
        valor_parcela_cheio: cheio,
        status,
      };
    }
    return p;
  });

  for (const [num, ov] of overrides.entries()) {
    if (existingNums.has(num)) continue;
    const status = ov.data_vencimento_override < hoje ? 'em_atraso' : 'pendente';
    const cheio =
      ov.valor_sem_desconto_override != null && ov.valor_sem_desconto_override > ov.valor_override
        ? ov.valor_sem_desconto_override
        : ov.valor_sem_desconto_override != null && ov.valor_sem_desconto_override > 0
          ? ov.valor_sem_desconto_override
          : undefined;
    updated.push({
      numero: num,
      data_vencimento: ov.data_vencimento_override,
      valor_parcela: ov.valor_override,
      valor_parcela_cheio:
        cheio != null && cheio > ov.valor_override + 0.001 ? cheio : undefined,
      valor_pago: null,
      data_pagamento: null,
      status,
    });
  }

  return updated.sort((a, b) => a.numero - b.numero);
}

/** Sugere data da próxima parcela extra (1 mês após a última da lista). */
export function suggestNextParcelaDate(parcelas: ParcelaItem[], fallbackDate?: string): string {
  const sorted = [...parcelas].sort((a, b) => a.numero - b.numero);
  const last = sorted[sorted.length - 1];
  const base = last?.data_vencimento || fallbackDate?.slice(0, 10);
  if (!base) return HOJE();
  return addMonths(base, 1);
}

/** Salva ou atualiza override de renegociação para uma parcela. */
export async function saveParcelaOverride(
  enrollmentId: string,
  parcelaNumero: number,
  novaData: string,
  novoValor: number,
  motivo?: string,
  valorSemDescontoOverride?: number | null
): Promise<{ ok: boolean; error?: string }> {
  const row: Record<string, unknown> = {
    enrollment_id: enrollmentId,
    parcela_numero: parcelaNumero,
    data_vencimento_override: novaData,
    valor_override: novoValor,
    motivo: motivo || null,
  };
  if (valorSemDescontoOverride !== undefined) {
    row.valor_sem_desconto_override =
      valorSemDescontoOverride != null && valorSemDescontoOverride > 0
        ? valorSemDescontoOverride
        : null;
  }
  const { error } = await supabase
    .from('enrollment_parcela_overrides')
    .upsert(row, { onConflict: 'enrollment_id,parcela_numero' });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Salva vários overrides de uma vez (parcelas extras em lote). */
export async function saveParcelaOverridesBatch(
  enrollmentId: string,
  items: {
    parcelaNumero: number;
    novaData: string;
    novoValor: number;
    motivo?: string;
    valorSemDescontoOverride?: number | null;
  }[]
): Promise<{ ok: boolean; error?: string }> {
  if (items.length === 0) return { ok: true };
  const rows = items.map((item) => ({
    enrollment_id: enrollmentId,
    parcela_numero: item.parcelaNumero,
    data_vencimento_override: item.novaData,
    valor_override: item.novoValor,
    valor_sem_desconto_override:
      item.valorSemDescontoOverride != null && item.valorSemDescontoOverride > 0
        ? item.valorSemDescontoOverride
        : null,
    motivo: item.motivo || null,
  }));
  const { error } = await supabase
    .from('enrollment_parcela_overrides')
    .upsert(rows, { onConflict: 'enrollment_id,parcela_numero' });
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
        valor_parcela:
          Number.isFinite(Number(pag.valor_parcela)) && Number(pag.valor_parcela) > 0
            ? Number(pag.valor_parcela)
            : p.valor_parcela,
        valor_pago: Number(pag.valor_pago),
        data_pagamento: pag.data_pagamento?.slice(0, 10) ?? null,
        payment_id: pag.id,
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
  const diaVenc = (student as { dia_vencimento_parcelas?: number | null }).dia_vencimento_parcelas ?? null;
  const dataVenc = computeParcelaDate(primeiraData, parcelaNumero - 1, diaVenc);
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

/** Remove a baixa (pagamento) de uma parcela. Preferir extornarBaixaEnrollment com enrollment_id. */
export async function removerBaixa(
  studentId: string,
  parcelaNumero: number,
  enrollmentId?: string | null
): Promise<boolean> {
  return deleteFinancePayment(studentId, parcelaNumero, enrollmentId);
}

export type ExtornarBaixaApiResult = { ok: boolean; status?: number; error?: string };

export async function extornarBaixaEnrollmentViaApi(
  enrollmentId: string,
  studentId: string,
  parcelaNumero: number,
  paymentId?: string | null,
  studentName?: string
): Promise<ExtornarBaixaApiResult> {
  const payload = {
    action: 'extornar-baixa',
    enrollmentId,
    studentId,
    parcelaNumero,
    paymentId: paymentId || null,
    studentName: studentName || null,
    requesterUserId: getCurrentUser()?.id || null,
  };

  const primaryToken = await getApiAuthToken();
  const supabaseToken = await getSupabaseSessionToken();
  const tokenCandidates = Array.from(new Set([primaryToken, supabaseToken].filter(Boolean))) as string[];

  let lastResult: { ok: boolean; status: number; data: { ok?: boolean; error?: string } } | null = null;

  for (const token of tokenCandidates) {
    const result = await postFinanceApiWithFallback('/api/financeiro/dar-baixa', payload, token);
    lastResult = result;
    if (result.ok && result.data.ok === true) return { ok: true };
    if (result.status !== 401 && result.status !== 403) {
      return {
        ok: false,
        status: result.status,
        error: result.data?.error
          ? `${result.data.error}${result.url ? ` [URL: ${result.url}]` : ''}`
          : `Erro ao estornar via API.${result.url ? ` [URL: ${result.url}]` : ''}`,
      };
    }
  }

  const noTokenResult = await postFinanceApiWithFallback('/api/financeiro/dar-baixa', payload, undefined);
  if (noTokenResult.ok && noTokenResult.data.ok === true) return { ok: true };
  lastResult = noTokenResult;

  return {
    ok: false,
    status: lastResult?.status,
    error: lastResult?.data?.error
      ? `${lastResult.data.error}${lastResult.url ? ` [URL: ${lastResult.url}]` : ''}`
      : `Erro ao estornar via API (status ${lastResult?.status || 0}).${lastResult?.url ? ` [URL: ${lastResult.url}]` : ''}`,
  };
}

/** Estorna pagamento de uma parcela da matrícula e registra no histórico. */
export async function extornarBaixaEnrollment(params: {
  enrollmentId: string;
  studentId: string;
  parcelaNumero: number;
  paymentId?: string | null;
  valorPago?: number;
  dataPagamento?: string;
  studentName?: string;
  enrollmentLabel?: string;
}): Promise<{ ok: boolean; error?: string; status?: number }> {
  const apiResult = await extornarBaixaEnrollmentViaApi(
    params.enrollmentId,
    params.studentId,
    params.parcelaNumero,
    params.paymentId,
    params.studentName
  );
  if (!apiResult.ok) {
    return {
      ok: false,
      status: apiResult.status,
      error: apiResult.error || 'Não foi possível estornar o pagamento.',
    };
  }

  const labelParts = [
    params.studentName?.trim(),
    params.enrollmentLabel?.trim(),
  ].filter(Boolean);
  await logFinanceHistory({
    studentId: params.studentId,
    enrollmentId: params.enrollmentId,
    eventType: 'extorno',
    parcelaNumero: params.parcelaNumero,
    valor: params.valorPago,
    detalhes: `Extorno ${formatParcelaLabel(params.parcelaNumero)}${params.dataPagamento ? ` · pago em ${params.dataPagamento.slice(0, 10)}` : ''}${labelParts.length ? ` · ${labelParts.join(' · ')}` : ''}`,
  });
  return { ok: true };
}

/** Exclui parcela(s) não pagas e registra no histórico financeiro. */
export async function excluirParcelasEnrollmentComHistorico(params: {
  enrollmentId: string;
  studentId: string;
  parcelaNumeros: number[];
  planNumParcelas: number;
  paidNumeros: number[];
  studentName?: string;
  enrollmentLabel?: string;
  motivo?: string;
}): Promise<{ ok: boolean; error?: string; removed: number[]; blocked: number[] }> {
  const res = await deleteEnrollmentParcelas(
    params.enrollmentId,
    params.parcelaNumeros,
    params.planNumParcelas,
    params.paidNumeros
  );
  if (res.ok && res.removed.length > 0) {
    const labelParts = [params.studentName?.trim(), params.enrollmentLabel?.trim()].filter(Boolean);
    await logFinanceHistory({
      studentId: params.studentId,
      enrollmentId: params.enrollmentId,
      eventType: 'exclusao_parcela',
      parcelaNumero: res.removed.length === 1 ? res.removed[0] : undefined,
      detalhes: `Exclusão ${res.removed.map((n) => formatParcelaLabel(n)).join(', ')}${labelParts.length ? ` · ${labelParts.join(' · ')}` : ''}${params.motivo ? ` · ${params.motivo}` : ''}`,
    });
  }
  return res;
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

/**
 * Números de parcela pagas para uma matrícula.
 * Inclui baixas legadas sem enrollment_id (mesma regra da tela de parcelas).
 */
export function getPaidParcelaNumerosForEnrollment(
  enrollmentId: string,
  studentId: string,
  payments: StudentFinancePaymentRow[]
): Set<number> {
  const nums = new Set<number>();
  for (const p of payments) {
    if (p.student_id !== studentId) continue;
    if (p.enrollment_id === enrollmentId || !p.enrollment_id) {
      nums.add(p.parcela_numero);
    }
  }
  return nums;
}

export async function getLockedPaidParcelasForEnrollment(
  enrollmentId: string,
  studentId: string
): Promise<number[]> {
  const payments = await getFinancePaymentsForStudent(studentId);
  const paidSet = getPaidParcelaNumerosForEnrollment(enrollmentId, studentId, payments);
  return Array.from(paidSet).sort((a, b) => a - b);
}

export async function adjustEnrollmentFinancialPlan(params: {
  enrollmentId: string;
  studentId: string;
  numParcelas: number;
  dataVencimento: string;
  diaVencimentoParcelas: number | null;
  valorSemDesconto: number;
  valorComDesconto: number;
  valorMatricula: number;
}): Promise<{ ok: boolean; error?: string; paidParcelasLocked: number[] }> {
  const enrollment = await getEnrollmentById(params.enrollmentId);
  if (!enrollment) return { ok: false, error: 'Matrícula não encontrada.', paidParcelasLocked: [] };

  const payments = await getFinancePaymentsForStudent(params.studentId);
  const paidSet = getPaidParcelaNumerosForEnrollment(params.enrollmentId, params.studentId, payments);
  const paidParcelasLocked = Array.from(paidSet).sort((a, b) => a - b);
  const maxPaidParcela = paidParcelasLocked.filter((n) => n > 0).reduce((m, n) => Math.max(m, n), 0);

  if (params.numParcelas < maxPaidParcela) {
    return {
      ok: false,
      error: `Não é possível reduzir para ${params.numParcelas} parcela(s): já existem pagamentos até a parcela ${maxPaidParcela}.`,
      paidParcelasLocked,
    };
  }

  const updated = await upsertStudentEnrollment({
    id: params.enrollmentId,
    num_parcelas: params.numParcelas,
    data_vencimento: params.dataVencimento,
    dia_vencimento_parcelas: params.diaVencimentoParcelas,
    valor_sem_desconto: params.valorSemDesconto,
    valor_com_desconto: params.valorComDesconto,
    valor_matricula: params.valorMatricula,
  });
  if (!updated) {
    return { ok: false, error: 'Não foi possível salvar o ajuste financeiro.', paidParcelasLocked };
  }

  return { ok: true, paidParcelasLocked };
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
  const exclusions = await getParcelaExclusions(enrollmentId);
  parcelasBase = applyEnrollmentParcelaAdjustments(parcelasBase, overrides, exclusions);
  const payments = await getFinancePaymentsForStudent(studentId);
  const parcelas = mergePaymentsIntoParcelas(parcelasBase, payments, enrollmentId, studentId);

  const parcelasFinal = attachValorParcelaCheio(parcelas, overrides, enrollment);

  const valorSemDesconto = Number(enrollment.valor_sem_desconto ?? 0);
  const valorComDesconto = Number(enrollment.valor_com_desconto ?? 0);
  const valorParcela = valorComDesconto > 0 ? valorComDesconto : valorSemDesconto;
  const valorParcelaCheioPlano = valorSemDesconto > 0 ? valorSemDesconto : valorComDesconto;

  const total_valor_curso = parcelasFinal.reduce((s, p) => s + p.valor_parcela, 0);
  const total_valor_cheio = parcelasFinal.reduce(
    (s, p) => s + (p.valor_parcela_cheio ?? p.valor_parcela),
    0
  );
  const tem_desconto = parcelasFinal.some(
    (p) => (p.valor_parcela_cheio ?? 0) > p.valor_parcela + 0.001
  );

  const total_pago = parcelasFinal.filter((p) => p.status === 'pago').reduce((s, p) => s + (p.valor_pago ?? 0), 0);
  const total_pendente = total_valor_curso - total_pago;
  const proximo = parcelasFinal.find((p) => p.status !== 'pago')?.data_vencimento ?? null;

  const valor_parcela_desconto =
    parcelasFinal.length > 0 ? total_valor_curso / parcelasFinal.length : valorParcela;

  return {
    enrollment,
    summary: {
      total_parcelas: parcelasFinal.length,
      total_valor_curso,
      total_valor_cheio,
      valor_parcela_cheio: valorParcelaCheioPlano,
      valor_parcela_desconto,
      tem_desconto,
      total_pago,
      total_pendente,
      proximo_vencimento: proximo,
      parcelas: parcelasFinal,
    },
  };
}

/**
 * Cancela cobrança PIX ou boleto via API (requer JWT de staff).
 */
export type SyncBoletosComBancoResult = {
  ok: boolean;
  checked?: number;
  settled?: number;
  alreadyPaid?: number;
  notFound?: number;
  errors?: string[];
  error?: string;
};

/**
 * Reconcilia boletos pendentes com o Santander (LIQUIDADO) e aplica baixa automática.
 */
export async function sincronizarBoletosComBanco(options?: {
  days?: number;
  maxPending?: number;
}): Promise<SyncBoletosComBancoResult> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const result = await postApiJson<SyncBoletosComBancoResult>(
    '/financeiro/dar-baixa',
    { action: 'sincronizar-boletos', ...(options || {}) },
    headers
  );
  if (!result.ok) {
    return { ok: false, error: result.data.error || `Erro HTTP ${result.status}` };
  }
  return { ...result.data, ok: !!result.data.ok };
}

export async function cancelarCobrancaViaApi(
  type: 'pix' | 'boleto',
  chargeId: string
): Promise<{ ok: boolean; error?: string }> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const result = await postApiJson<{ ok?: boolean; error?: string }>(
    '/financeiro/cancelar-cobranca',
    { type, chargeId },
    headers
  );
  if (!result.ok) {
    return { ok: false, error: result.data.error || `Erro HTTP ${result.status}` };
  }
  return { ok: !!result.data.ok };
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
      // Só tratamos como sucesso se a resposta for JSON com ok explícito.
      if (res.ok && contentType.includes('application/json')) {
        if (data?.ok === true) return { ok: true, status: res.status, data, url };
        if (res.status !== 401 && res.status !== 403) {
          return {
            ok: false,
            status: res.status,
            data: { error: data?.error || `Erro ao acessar API (status ${res.status}).` },
            url,
          };
        }
        lastStatus = res.status;
        lastError = data?.error || `Erro HTTP ${res.status}`;
        if (i < urls.length - 1) continue;
        return { ok: false, status: res.status, data: { error: lastError }, url };
      }
      if (res.ok && !contentType.includes('application/json')) {
        const rawPreview = rawText ? rawText.slice(0, 220).replace(/\s+/g, ' ').trim() : '';
        lastStatus = res.status;
        lastError = rawPreview
          ? `Resposta inesperada da API (status ${res.status}): ${rawPreview}`
          : `Resposta inesperada da API (status ${res.status}).`;
        if (i < urls.length - 1) continue;
        return { ok: false, status: res.status, url, data: { error: lastError } };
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
  valorParcela: number,
  dataVencimentoParcela?: string,
  paymentMethod?: string
): Promise<DarBaixaApiResult> {
  const payload = {
    enrollmentId,
    studentId,
    parcelaNumero,
    valorPago,
    dataPagamento: dataPagamento.slice(0, 10),
    valorParcela,
    dataVencimento: dataVencimentoParcela?.slice(0, 10) || undefined,
    paymentMethod: paymentMethod || 'dinheiro',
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
  valorParcela: number,
  dataVencimentoParcela?: string
): Promise<boolean> {
  const enrollment = await getEnrollmentById(enrollmentId);
  if (!enrollment) return false;
  const dataVenc =
    dataVencimentoParcela?.slice(0, 10) ||
    getParcelaVencimentoFromEnrollment(enrollment, parcelaNumero);
  if (!dataVenc) return false;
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
  const atrasoConfig = getAtrasoConfigFromStorage();
  const rows: ExportRow[] = [];
  for (const s of list) {
    const { summary } = await getParcelasWithStatus(s.id);
    const nome = s.name ?? '';
    const cpf = (s.cpf ?? '').replace(/\D/g, '');
    for (const p of summary.parcelas) {
      const calcAtraso = calculateParcelaComAtraso(p, atrasoConfig);
      rows.push({
        nome_aluno: nome,
        cpf,
        total_parcelas: summary.total_parcelas,
        parcela: p.numero,
        valor_parcela: calcAtraso.valorCorrigido,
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
    const diaVencAluno = (aluno as { dia_vencimento_parcelas?: number | null }).dia_vencimento_parcelas ?? null;
    const dataVenc = computeParcelaDate(primeiraData, row.parcela_paga - 1, diaVencAluno);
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
