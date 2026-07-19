import type { SupabaseClient } from '@supabase/supabase-js';

export type AtrasoConfig = {
  habilitado: boolean;
  jurosTipo: 'porcentagem' | 'valor';
  jurosValor: number;
  multaTipo: 'porcentagem' | 'valor';
  multaValor: number;
};

const FINANCEIRO_ATRASO_CONFIG_KEY = '__financeiro_atraso_config';

const DEFAULT_ATRASO_CONFIG: AtrasoConfig = {
  habilitado: true,
  jurosTipo: 'porcentagem',
  jurosValor: 0.0333,
  multaTipo: 'porcentagem',
  multaValor: 2,
};

export type ResolvedChargeParams = {
  valorCobranca: number;
  dataVencimentoEfetiva: string;
  dataVencimentoOriginal: string;
  valorBase: number;
  diasAtraso: number;
  juros: number;
  multa: number;
  ajustado: boolean;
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

function parseAtrasoConfig(raw: unknown): AtrasoConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_ATRASO_CONFIG;
  return { ...DEFAULT_ATRASO_CONFIG, ...(raw as Partial<AtrasoConfig>) };
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function diffDaysLate(vencimentoIso: string, refIso: string): number {
  const d1 = new Date(vencimentoIso + 'T00:00:00').getTime();
  const d2 = new Date(refIso + 'T00:00:00').getTime();
  if (Number.isNaN(d1) || Number.isNaN(d2)) return 0;
  return Math.max(0, Math.floor((d2 - d1) / 86400000));
}

function computeParcelaDate(primeiraData: string, parcelaIndex0: number, diaVencimento: number | null): string {
  if (parcelaIndex0 === 0) return primeiraData;
  const base = new Date(primeiraData + 'T12:00:00');
  const targetYear = base.getFullYear();
  const targetMonth = base.getMonth() + parcelaIndex0;
  const ultimoDia = new Date(targetYear, targetMonth + 1, 0).getDate();
  const diaAlvo =
    diaVencimento && Number.isFinite(diaVencimento) && diaVencimento >= 1 && diaVencimento <= 31
      ? Math.min(diaVencimento, ultimoDia)
      : Math.min(base.getDate(), ultimoDia);
  const d = new Date(targetYear, targetMonth, diaAlvo, 12, 0, 0);
  return d.toISOString().slice(0, 10);
}

function computeParcelaDueFromEnrollment(
  enrollment: Record<string, unknown>,
  parcelaNumero: number
): string | null {
  if (parcelaNumero === 0) {
    const fromInicio = String(enrollment.data_inicio_prevista || '').slice(0, 10);
    if (fromInicio) return fromInicio;
    return String(enrollment.data_vencimento || '').slice(0, 10) || null;
  }
  const primeiraData = String(enrollment.data_vencimento || '').slice(0, 10);
  if (!primeiraData || parcelaNumero < 1) return null;
  const diaVenc = enrollment.dia_vencimento_parcelas != null ? Number(enrollment.dia_vencimento_parcelas) : null;
  return computeParcelaDate(primeiraData, parcelaNumero - 1, diaVenc);
}

export async function loadAtrasoConfig(supabase: SupabaseClient): Promise<AtrasoConfig> {
  const { data, error } = await supabase
    .from('school_settings')
    .select('contract_templates')
    .limit(1)
    .maybeSingle();
  if (error || !data) return DEFAULT_ATRASO_CONFIG;
  const contractTemplates = parseObject((data as { contract_templates?: unknown }).contract_templates);
  return parseAtrasoConfig(contractTemplates[FINANCEIRO_ATRASO_CONFIG_KEY]);
}

async function fetchParcelaFinanceiroBase(
  supabase: SupabaseClient,
  enrollmentId: string | null | undefined,
  parcelaNumero: number
): Promise<{ valorDesconto: number; valorCheio: number; dataVencimento: string } | null> {
  if (!enrollmentId) return null;

  const { data: enrollment } = await supabase
    .from('student_enrollments')
    .select(
      'data_vencimento, dia_vencimento_parcelas, valor_sem_desconto, valor_com_desconto, valor_matricula, data_inicio_prevista, num_parcelas'
    )
    .eq('id', enrollmentId)
    .maybeSingle();
  if (!enrollment) return null;

  const row = enrollment as Record<string, unknown>;
  const { data: override } = await supabase
    .from('enrollment_parcela_overrides')
    .select('data_vencimento_override, valor_override, valor_sem_desconto_override')
    .eq('enrollment_id', enrollmentId)
    .eq('parcela_numero', parcelaNumero)
    .maybeSingle();

  let valorDesconto = 0;
  let valorCheio = 0;
  if (parcelaNumero === 0) {
    valorDesconto = Number(row.valor_matricula ?? 0);
    valorCheio = valorDesconto;
  } else {
    const valorCom = Number(row.valor_com_desconto ?? 0);
    const valorSem = Number(row.valor_sem_desconto ?? 0);
    valorDesconto = valorCom > 0 ? valorCom : valorSem;
    valorCheio = valorSem > 0 ? valorSem : valorDesconto;
  }
  if (override?.valor_override != null) {
    const ov = Number(override.valor_override);
    if (Number.isFinite(ov) && ov > 0) valorDesconto = ov;
  }
  if (override?.valor_sem_desconto_override != null) {
    const ovCheio = Number(override.valor_sem_desconto_override);
    if (Number.isFinite(ovCheio) && ovCheio > 0) valorCheio = ovCheio;
  }
  if (valorCheio < valorDesconto) valorCheio = valorDesconto;

  let dataVenc =
    override?.data_vencimento_override != null
      ? String(override.data_vencimento_override).slice(0, 10)
      : computeParcelaDueFromEnrollment(row, parcelaNumero);

  if (!dataVenc || !Number.isFinite(valorDesconto) || valorDesconto <= 0) return null;
  return {
    valorDesconto: round2(valorDesconto),
    valorCheio: round2(valorCheio),
    dataVencimento: dataVenc,
  };
}

/** Vencimento original da parcela (plano + overrides), para baixa e relatórios. */
export async function resolveParcelaDataVencimento(
  supabase: SupabaseClient,
  enrollmentId: string | null | undefined,
  parcelaNumero: number
): Promise<string | null> {
  const base = await fetchParcelaFinanceiroBase(supabase, enrollmentId, parcelaNumero);
  return base?.dataVencimento ?? null;
}

export function calculateOverdueChargeFromBase(
  valorBase: number,
  diasAtraso: number,
  config: AtrasoConfig
): { valorCorrigido: number; juros: number; multa: number } {
  if (!config.habilitado || diasAtraso <= 0 || valorBase <= 0) {
    return { valorCorrigido: round2(valorBase), juros: 0, multa: 0 };
  }
  const juros =
    config.jurosTipo === 'porcentagem'
      ? valorBase * (Number(config.jurosValor || 0) / 100) * diasAtraso
      : Number(config.jurosValor || 0) * diasAtraso;
  const multa =
    config.multaTipo === 'porcentagem'
      ? valorBase * (Number(config.multaValor || 0) / 100)
      : Number(config.multaValor || 0);
  return {
    valorCorrigido: round2(valorBase + juros + multa),
    juros: round2(juros),
    multa: round2(multa),
  };
}

/** Ajusta valor e vencimento para cobrança (PIX/boleto), inclusive parcelas em atraso. */
export async function resolveChargeForPayment(
  supabase: SupabaseClient,
  input: {
    studentId: string;
    enrollmentId?: string | null;
    parcelaNumero: number;
    valorInformado: number;
    dataVencimentoInformada?: string | null;
  }
): Promise<ResolvedChargeParams> {
  const config = await loadAtrasoConfig(supabase);
  const today = todayIso();
  const fromDb = await fetchParcelaFinanceiroBase(supabase, input.enrollmentId, input.parcelaNumero);

  const valorDesconto = fromDb?.valorDesconto ?? round2(Number(input.valorInformado) || 0);
  const valorCheio = fromDb?.valorCheio ?? valorDesconto;
  const vencOriginal = (fromDb?.dataVencimento ?? input.dataVencimentoInformada ?? today).slice(0, 10);
  const diasAtraso = diffDaysLate(vencOriginal, today);
  const dataVencimentoEfetiva = vencOriginal < today ? today : vencOriginal;

  // Se o valor informado foi passado explicitamente e é diferente do valor padrão do DB,
  // damos preferência a ele como o valor base de cobrança.
  const valorBaseUso = (input.valorInformado && input.valorInformado > 0 && Math.abs(input.valorInformado - valorDesconto) > 0.01) 
    ? round2(input.valorInformado) 
    : valorDesconto;

  if (diasAtraso > 0 && config.habilitado && valorBaseUso > 0) {
    // Se o valor base de uso for explicitamente o valor com desconto (ou valor informado),
    // calculamos o atraso em cima dele. Caso contrário, usamos o valor cheio padrão.
    const valorBase = (valorBaseUso === valorDesconto && valorCheio > valorDesconto + 0.001) 
      ? valorCheio 
      : valorBaseUso;

    const { valorCorrigido, juros, multa } = calculateOverdueChargeFromBase(valorBase, diasAtraso, config);
    return {
      valorCobranca: valorCorrigido,
      dataVencimentoEfetiva,
      dataVencimentoOriginal: vencOriginal,
      valorBase,
      diasAtraso,
      juros,
      multa,
      ajustado: true,
    };
  }

  const valorCobranca = round2(Math.max(Number(input.valorInformado) || 0, valorDesconto));
  return {
    valorCobranca,
    dataVencimentoEfetiva,
    dataVencimentoOriginal: vencOriginal,
    valorBase: valorDesconto,
    diasAtraso: 0,
    juros: 0,
    multa: 0,
    ajustado: vencOriginal < today,
  };
}

/** Garante data de vencimento >= data de emissão (exigência Santander). */
export function clampDueDateToIssueDate(dueDate: string, issueDate: string = todayIso()): string {
  const due = dueDate.slice(0, 10);
  const issue = issueDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return issue;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issue)) return due;
  return due < issue ? issue : due;
}
