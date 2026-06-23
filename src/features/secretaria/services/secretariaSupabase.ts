/**
 * Acesso Supabase do módulo Secretaria.
 * Tabelas esperadas: secretaria_cash_categories, secretaria_payment_methods,
 * secretaria_cash_movements, secretaria_schedule_config, secretaria_document_settings,
 * secretaria_products, secretaria_ambulatory_services, secretaria_sales, secretaria_product_sales,
 * secretaria_patients, secretaria_professionals, secretaria_appointments, secretaria_packages.
 */
import { supabase } from '../../../lib/supabase';
import type {
  CashMovement,
  CashFilters,
  CashSession,
  CashTransfer,
  CashTransferType,
  Product,
  AmbulatoryService,
  Sale,
  SaleItem,
  Patient,
  Professional,
  Appointment,
  Package,
  SalesFilters,
  AppointmentFilters,
} from '../types';

// Tipos exportados para secretariaService
export interface ScheduleConfig {
  start_time: string;
  end_time: string;
  interval_minutes: number;
  available_durations?: number[]; // Durações disponíveis para atendimento (em minutos)
}

export interface DocumentSettings {
  company_name: string;
  logo_base64: string | null;
  primary_color: string;
}

// Helpers: retorno seguro
async function safeSelect<T>(table: string): Promise<T[]> {
  const { data, error } = await supabase.from(table).select('*');
  if (error) {
    console.warn(`[secretariaSupabase] ${table}:`, error.message);
    return [];
  }
  return (data ?? []) as T[];
}

async function safeSingle<T>(table: string, id?: string): Promise<T | null> {
  const q = id ? supabase.from(table).select('*').eq('id', id).maybeSingle() : supabase.from(table).select('*').limit(1).maybeSingle();
  const { data, error } = await q;
  if (error || !data) return null;
  return data as T;
}

// Caixa — mapear snake_case do Supabase para camelCase do tipo CashMovement
function mapRowToCashMovement(r: Record<string, unknown>): CashMovement {
  return {
    id: String(r.id ?? ''),
    date: Number(r.date ?? 0),
    description: String(r.description ?? ''),
    type: (r.type as CashMovement['type']) ?? 'entrada',
    category: String(r.category ?? ''),
    amount: Number(r.amount ?? 0),
    paymentMethod: (r.payment_method as CashMovement['paymentMethod']) ?? 'dinheiro',
    userId: String(r.user_id ?? ''),
    userName: String(r.user_name ?? ''),
    clientName: r.client_name != null && r.client_name !== '' ? String(r.client_name) : undefined,
    observations: r.observations != null ? String(r.observations) : undefined,
    createdAt: Number(r.created_at ?? 0),
    sessionId: r.session_id != null ? String(r.session_id) : undefined,
  };
}

function mapRowToCashSession(r: Record<string, unknown>): CashSession {
  return {
    id: String(r.id ?? ''),
    openedAt: Number(r.opened_at ?? 0),
    closedAt: r.closed_at != null ? Number(r.closed_at) : undefined,
    openingBalance: Number(r.opening_balance ?? 0),
    closingBalance: r.closing_balance != null ? Number(r.closing_balance) : undefined,
    totalEntries: Number(r.total_entries ?? 0),
    totalExits: Number(r.total_exits ?? 0),
    openedBy: String(r.opened_by ?? ''),
    closedBy: r.closed_by != null ? String(r.closed_by) : undefined,
    observations: r.observations != null ? String(r.observations) : undefined,
    createdAt: Number(r.created_at ?? 0),
  };
}

function mapRowToCashTransfer(r: Record<string, unknown>): CashTransfer {
  return {
    id: String(r.id ?? ''),
    transferType: (r.transfer_type as CashTransferType) ?? 'caixa_to_cofre',
    amount: Number(r.amount ?? 0),
    sourceSessionId: r.source_session_id != null ? String(r.source_session_id) : undefined,
    targetSessionId: r.target_session_id != null ? String(r.target_session_id) : undefined,
    createdAt: Number(r.created_at ?? 0),
    createdBy: String(r.created_by ?? ''),
    observations: r.observations != null ? String(r.observations) : undefined,
  };
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export async function listCashMovements(filters?: CashFilters & { sessionId?: string }): Promise<CashMovement[]> {
  if (filters?.sessionId) {
    const session = await getSessionById(filters.sessionId);
    if (!session) return [];

    // Sessão já fechada: retornar SOMENTE as movimentações vinculadas a este fechamento (sem órfãs)
    if (session.closedAt != null) {
      let q = supabase.from('secretaria_cash_movements').select('*').eq('session_id', filters.sessionId);
      if (filters.startDate != null) q = q.gte('date', filters.startDate);
      if (filters.endDate != null) q = q.lte('date', (filters.endDate ?? 0) + ONE_DAY_MS - 1);
      if (filters.type && filters.type !== 'todos') q = q.eq('type', filters.type);
      if (filters.category) q = q.eq('category', filters.category);
      if (filters.paymentMethod) q = q.eq('payment_method', filters.paymentMethod);
      q = q.order('date', { ascending: false });
      const { data, error } = await q;
      if (error) return [];
      return ((data ?? []) as Record<string, unknown>[]).map(mapRowToCashMovement).sort((a, b) => b.date - a.date);
    }

    // Sessão aberta: buscar movimentações da sessão + órfãs (criadas após abertura) e vincular órfãs
    const sessionOpenedAt = session.openedAt ?? 0;
    let qSession = supabase.from('secretaria_cash_movements').select('*').eq('session_id', filters.sessionId);
    if (filters.startDate != null) qSession = qSession.gte('date', filters.startDate);
    if (filters.endDate != null) qSession = qSession.lte('date', (filters.endDate ?? 0) + ONE_DAY_MS - 1);
    if (filters.type && filters.type !== 'todos') qSession = qSession.eq('type', filters.type);
    if (filters.category) qSession = qSession.eq('category', filters.category);
    if (filters.paymentMethod) qSession = qSession.eq('payment_method', filters.paymentMethod);

    let qOrphan = supabase.from('secretaria_cash_movements').select('*').is('session_id', null).gte('created_at', sessionOpenedAt);
    if (filters.startDate != null) qOrphan = qOrphan.gte('date', filters.startDate);
    if (filters.endDate != null) qOrphan = qOrphan.lte('date', (filters.endDate ?? 0) + ONE_DAY_MS - 1);
    if (filters.type && filters.type !== 'todos') qOrphan = qOrphan.eq('type', filters.type);
    if (filters.category) qOrphan = qOrphan.eq('category', filters.category);
    if (filters.paymentMethod) qOrphan = qOrphan.eq('payment_method', filters.paymentMethod);

    const [r1, r2] = await Promise.all([qSession, qOrphan]);
    const rows = [...((r1.data ?? []) as Record<string, unknown>[]), ...((r2.data ?? []) as Record<string, unknown>[])];

    const orphanIds = ((r2.data ?? []) as Record<string, unknown>[]).map(r => r.id as string).filter(Boolean);
    if (orphanIds.length > 0) {
      await supabase.from('secretaria_cash_movements').update({ session_id: filters.sessionId }).in('id', orphanIds);
    }

    return rows.map(mapRowToCashMovement).sort((a, b) => b.date - a.date);
  }

  let q = supabase.from('secretaria_cash_movements').select('*');
  if (filters?.startDate != null) q = q.gte('date', filters.startDate);
  if (filters?.endDate != null) q = q.lte('date', filters.endDate + ONE_DAY_MS - 1);
  if (filters?.type && filters.type !== 'todos') q = q.eq('type', filters.type);
  if (filters?.category) q = q.eq('category', filters.category);
  if (filters?.paymentMethod) q = q.eq('payment_method', filters.paymentMethod);
  q = q.order('date', { ascending: false });
  const { data, error } = await q;
  if (error) return [];
  return ((data ?? []) as Record<string, unknown>[]).map(mapRowToCashMovement);
}

export async function addCashMovement(movement: Omit<CashMovement, 'id' | 'createdAt'> & { sessionId?: string }): Promise<CashMovement | null> {
  const createdAt = Date.now();
  let sessionId = movement.sessionId;
  if (!sessionId) {
    const openSess = await getOpenSession();
    if (openSess) sessionId = openSess.id;
  }
  const row: Record<string, unknown> = {
    date: movement.date,
    description: movement.description,
    type: movement.type,
    category: movement.category,
    amount: movement.amount,
    payment_method: movement.paymentMethod,
    user_id: movement.userId,
    user_name: movement.userName,
    client_name: movement.clientName ?? null,
    observations: movement.observations,
    created_at: createdAt,
  };
  if (sessionId) row.session_id = sessionId;
  const { data, error } = await supabase.from('secretaria_cash_movements').insert(row).select().single();
  if (error) {
    console.error('[addCashMovement] Erro ao inserir movimentação:', error.message, row);
    return null;
  }
  return data ? { ...movement, id: data.id, createdAt } : null;
}

export async function updateCashMovement(id: string, movement: Partial<Pick<CashMovement, 'date' | 'description' | 'type' | 'category' | 'amount' | 'paymentMethod' | 'clientName' | 'observations'>>): Promise<CashMovement | null> {
  const row: Record<string, unknown> = {};
  if (movement.date != null) row.date = movement.date;
  if (movement.description != null) row.description = movement.description;
  if (movement.type != null) row.type = movement.type;
  if (movement.category != null) row.category = movement.category;
  if (movement.amount != null) row.amount = movement.amount;
  if (movement.paymentMethod != null) row.payment_method = movement.paymentMethod;
  if (movement.clientName !== undefined) row.client_name = movement.clientName || null;
  if (movement.observations !== undefined) row.observations = movement.observations ?? null;
  if (Object.keys(row).length === 0) return null;
  const { data, error } = await supabase.from('secretaria_cash_movements').update(row).eq('id', id).select().single();
  if (error) return null;
  return mapRowToCashMovement((data ?? {}) as Record<string, unknown>);
}

export async function deleteCashMovement(id: string): Promise<boolean> {
  const { error } = await supabase.from('secretaria_cash_movements').delete().eq('id', id);
  return !error;
}

export async function getCashStats(): Promise<{ dailyBalance: number; dailyIncome: number; dailyExpense: number; monthlyBalance: number }> {
  // Buscar movimentações de caixa, consultas/pacotes (appointments) e pacotes para valor por sessão
  const [movements, appointments, packages] = await Promise.all([
    listCashMovements(),
    listAppointments(),
    listPackages(),
  ]);
  
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todayStart = startOfDay.getTime();
  const todayEnd = todayStart + 24 * 60 * 60 * 1000 - 1;
  const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1).getTime();
  const endOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth() + 1, 0, 23, 59, 59, 999).getTime();

  let dailyIncome = 0;
  let dailyExpense = 0;
  let monthlyIncome = 0;
  let monthlyExpense = 0;

  // Somar movimentações de caixa (excluindo categoria "Consultas" para não duplicar)
  for (const m of movements) {
    // Pular consultas - serão somadas abaixo diretamente
    if (m.category === 'Consultas') continue;
    const t = m.date;
    if (t >= todayStart && t <= todayEnd) {
      if (m.type === 'entrada') dailyIncome += m.amount;
      else dailyExpense += m.amount;
    }
    if (t >= startOfMonth && t <= endOfMonth) {
      if (m.type === 'entrada') monthlyIncome += m.amount;
      else monthlyExpense += m.amount;
    }
  }

  const packageById = new Map(packages.map(p => [p.id, p]));

  // Somar consultas e sessões de pacotes pagas diretamente (não depende de movimentação criada)
  for (const a of appointments) {
    if (a.paymentStatus !== 'paid' || a.status === 'cancelado') continue;
    let valor = 0;
    if (a.type === 'individual') {
      valor = a.selectedPrice?.value ?? 0;
    } else if (a.type === 'package' && a.packageId) {
      const pkg = packageById.get(a.packageId);
      if (pkg && pkg.sessions > 0) {
        valor = pkg.price / pkg.sessions;
      }
    }
    if (valor <= 0) continue;
    const t = a.date ?? a.createdAt ?? 0;
    if (t >= todayStart && t <= todayEnd) {
      dailyIncome += valor;
    }
    if (t >= startOfMonth && t <= endOfMonth) {
      monthlyIncome += valor;
    }
  }

  return {
    dailyBalance: dailyIncome - dailyExpense,
    dailyIncome,
    dailyExpense,
    monthlyBalance: monthlyIncome - monthlyExpense,
  };
}

// --- Sessões de caixa ---
export async function getOpenSession(): Promise<CashSession | null> {
  const { data, error } = await supabase
    .from('secretaria_cash_sessions')
    .select('*')
    .is('closed_at', null)
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return mapRowToCashSession(data as Record<string, unknown>);
}

export async function getSessionById(id: string): Promise<CashSession | null> {
  const { data, error } = await supabase.from('secretaria_cash_sessions').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;
  return mapRowToCashSession(data as Record<string, unknown>);
}

export async function openSession(openingBalance: number, openedBy: string): Promise<CashSession | null> {
  const existing = await getOpenSession();
  if (existing) return null; // já existe caixa aberto
  const now = Date.now();
  const row = {
    opened_at: now,
    opening_balance: openingBalance,
    total_entries: 0,
    total_exits: 0,
    opened_by: openedBy,
    created_at: now,
  };
  const { data, error } = await supabase.from('secretaria_cash_sessions').insert(row).select().single();
  if (error) return null;
  return data ? mapRowToCashSession(data as Record<string, unknown>) : null;
}

export async function closeSession(
  sessionId: string,
  closingBalance: number,
  totalEntries: number,
  totalExits: number,
  closedBy: string,
  observations?: string
): Promise<boolean> {
  const now = Date.now();
  const { error } = await supabase
    .from('secretaria_cash_sessions')
    .update({
      closed_at: now,
      closing_balance: closingBalance,
      total_entries: totalEntries,
      total_exits: totalExits,
      closed_by: closedBy,
      observations: observations ?? null,
    })
    .eq('id', sessionId);
  return !error;
}

export async function getLastClosedSessionBalance(): Promise<number> {
  const { data, error } = await supabase
    .from('secretaria_cash_sessions')
    .select('closing_balance')
    .not('closed_at', 'is', null)
    .order('closed_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return 0;
  return Number(data.closing_balance ?? 0);
}

export async function listClosedSessions(filters?: { startDate?: number; endDate?: number }): Promise<CashSession[]> {
  let q = supabase
    .from('secretaria_cash_sessions')
    .select('*')
    .not('closed_at', 'is', null)
    .order('opened_at', { ascending: false });
  if (filters?.startDate != null) q = q.gte('opened_at', filters.startDate);
  if (filters?.endDate != null) q = q.lte('opened_at', filters.endDate);
  const { data, error } = await q;
  if (error) return [];
  return ((data ?? []) as Record<string, unknown>[]).map(mapRowToCashSession);
}

// --- Cofre ---
export async function getCofreBalance(): Promise<number> {
  const { data, error } = await supabase.from('secretaria_cash_cofre').select('balance').limit(1).maybeSingle();
  if (error || !data) return 0;
  return Number(data.balance ?? 0);
}

export async function updateCofreBalance(delta: number): Promise<boolean> {
  const { data: row } = await supabase.from('secretaria_cash_cofre').select('id, balance').limit(1).maybeSingle();
  const now = Date.now();
  
  if (!row) {
    // Criar registro inicial se não existe
    const { error: insertError } = await supabase.from('secretaria_cash_cofre').insert({ balance: Math.max(0, delta) });
    console.log('[updateCofreBalance] Criando registro inicial com balance:', Math.max(0, delta), 'error:', insertError);
    return !insertError;
  }
  
  const balance = Number(row.balance ?? 0);
  const newBalance = Math.max(0, balance + delta);
  const { error } = await supabase.from('secretaria_cash_cofre').update({ balance: newBalance }).eq('id', row.id);
  console.log('[updateCofreBalance] Atualizando balance de', balance, 'para', newBalance, 'error:', error);
  return !error;
}

// --- Transferências ---
export async function transferCaixaToCofre(sessionId: string, amount: number, createdBy: string, observations?: string): Promise<CashTransfer | null> {
  const session = await getSessionById(sessionId);
  if (!session || session.closedAt != null) return null;
  
  // listCashMovements já retorna movimentações da sessão + órfãs criadas após abertura
  const movements = await listCashMovements({ sessionId });
  let entries = 0, exits = 0;
  for (const m of movements) {
    if (m.type === 'entrada') entries += m.amount;
    else exits += m.amount;
  }
  const saldo = session.openingBalance + entries - exits;
  console.log('[transferCaixaToCofre] openingBalance:', session.openingBalance, 'entries:', entries, 'exits:', exits, 'saldo:', saldo, 'amount:', amount);
  if (amount > saldo) return null;
  const cofreBalance = await getCofreBalance();
  console.log('[transferCaixaToCofre] cofreBalance:', cofreBalance);
  if (cofreBalance < 0) return null; // sanity
  const now = Date.now();
  const row = {
    transfer_type: 'caixa_to_cofre',
    amount,
    source_session_id: sessionId,
    target_session_id: null,
    created_at: now,
    created_by: createdBy,
    observations: observations ?? null,
  };
  const { data: transferData, error: transferError } = await supabase.from('secretaria_cash_transfers').insert(row).select().single();
  console.log('[transferCaixaToCofre] insert result:', transferData, 'error:', transferError);
  if (transferError || !transferData) return null;
  const okCofre = await updateCofreBalance(amount);
  console.log('[transferCaixaToCofre] updateCofreBalance result:', okCofre);
  if (!okCofre) return null;
  await addCashMovement({
    date: now,
    description: 'Transferência para Cofre',
    type: 'saida',
    category: 'Transferência para Cofre',
    amount,
    paymentMethod: 'dinheiro',
    userId: createdBy,
    userName: createdBy,
    observations,
    sessionId,
  });
  return mapRowToCashTransfer(transferData as Record<string, unknown>);
}

export async function transferCofreToCaixa(sessionId: string, amount: number, createdBy: string, observations?: string): Promise<CashTransfer | null> {
  const session = await getSessionById(sessionId);
  if (!session || session.closedAt != null) return null;
  const cofreBalance = await getCofreBalance();
  if (amount > cofreBalance) return null;
  const now = Date.now();
  const row = {
    transfer_type: 'cofre_to_caixa',
    amount,
    source_session_id: null,
    target_session_id: sessionId,
    created_at: now,
    created_by: createdBy,
    observations: observations ?? null,
  };
  const { data: transferData, error: transferError } = await supabase.from('secretaria_cash_transfers').insert(row).select().single();
  if (transferError || !transferData) return null;
  const okCofre = await updateCofreBalance(-amount);
  if (!okCofre) return null;
  await addCashMovement({
    date: now,
    description: 'Transferência do Cofre',
    type: 'entrada',
    category: 'Transferência do Cofre',
    amount,
    paymentMethod: 'dinheiro',
    userId: createdBy,
    userName: createdBy,
    observations,
    sessionId,
  });
  return mapRowToCashTransfer(transferData as Record<string, unknown>);
}

export async function transferCaixaToCaixa(
  sourceSessionId: string,
  targetSessionId: string,
  amount: number,
  createdBy: string,
  observations?: string
): Promise<CashTransfer | null> {
  const targetSession = await getSessionById(targetSessionId);
  if (!targetSession || targetSession.closedAt != null) return null;
  const sourceSession = await getSessionById(sourceSessionId);
  if (!sourceSession) return null;
  let sourceSaldo = sourceSession.openingBalance + sourceSession.totalEntries - sourceSession.totalExits;
  if (sourceSession.closedAt == null) {
    const movements = await listCashMovements({ sessionId: sourceSessionId });
    let entries = 0, exits = 0;
    for (const m of movements) {
      if (m.type === 'entrada') entries += m.amount;
      else exits += m.amount;
    }
    sourceSaldo = sourceSession.openingBalance + entries - exits;
  }
  if (amount > sourceSaldo) return null;
  const now = Date.now();
  const row = {
    transfer_type: 'caixa_to_caixa',
    amount,
    source_session_id: sourceSessionId,
    target_session_id: targetSessionId,
    created_at: now,
    created_by: createdBy,
    observations: observations ?? null,
  };
  const { data: transferData, error: transferError } = await supabase.from('secretaria_cash_transfers').insert(row).select().single();
  if (transferError || !transferData) return null;
  await addCashMovement({
    date: now,
    description: 'Transferência de outro Caixa',
    type: 'entrada',
    category: 'Transferência entre Caixas',
    amount,
    paymentMethod: 'dinheiro',
    userId: createdBy,
    userName: createdBy,
    observations,
    sessionId: targetSessionId,
  });
  return mapRowToCashTransfer(transferData as Record<string, unknown>);
}

export async function listTransfers(filters?: { startDate?: number; endDate?: number; transferType?: CashTransferType }): Promise<CashTransfer[]> {
  let q = supabase.from('secretaria_cash_transfers').select('*').order('created_at', { ascending: false });
  if (filters?.startDate != null) q = q.gte('created_at', filters.startDate);
  if (filters?.endDate != null) q = q.lte('created_at', filters.endDate);
  if (filters?.transferType) q = q.eq('transfer_type', filters.transferType);
  const { data, error } = await q;
  if (error) return [];
  const transfers = ((data ?? []) as Record<string, unknown>[]).map(mapRowToCashTransfer);
  for (const t of transfers) {
    if (t.sourceSessionId) t.sourceSession = await getSessionById(t.sourceSessionId) ?? undefined;
    if (t.targetSessionId) t.targetSession = await getSessionById(t.targetSessionId) ?? undefined;
  }
  return transfers;
}

export async function closeCashDay(closedBy: string, _date?: number): Promise<{ summary: { totalEntries: number; totalExits: number; balance: number } }> {
  const session = await getOpenSession();
  if (!session) return { summary: { totalEntries: 0, totalExits: 0, balance: 0 } };
  // Buscar movimentações da sessão + orfãs (sem session_id)
  const bySession = await listCashMovements({ sessionId: session.id });
  const allMov = await listCashMovements({});
  const ids = new Set(bySession.map(m => m.id));
  const orphans = allMov.filter(m => !ids.has(m.id) && !m.sessionId);
  // Vincular orfãs à sessão antes de fechar
  for (const o of orphans) {
    await supabase.from('secretaria_cash_movements').update({ session_id: session.id }).eq('id', o.id);
  }
  const movements = [...bySession, ...orphans];
  let totalEntries = 0, totalExits = 0;
  for (const m of movements) {
    if (m.type === 'entrada') totalEntries += m.amount;
    else totalExits += m.amount;
  }
  const balance = session.openingBalance + totalEntries - totalExits;
  const closed = await closeSession(session.id, balance, totalEntries, totalExits, closedBy);
  if (!closed) return { summary: { totalEntries: 0, totalExits: 0, balance: 0 } };
  return { summary: { totalEntries, totalExits, balance } };
}

// Categorias (snake_case no banco)
export async function getCashCategories(): Promise<{ id: string; name: string; type: string; is_default: boolean }[]> {
  return safeSelect('secretaria_cash_categories');
}

export async function createCashCategory(cat: { name: string; type: string; is_default: boolean }): Promise<{ id: string; name: string; type: string; is_default: boolean } | null> {
  const { data, error } = await supabase.from('secretaria_cash_categories').insert({ name: cat.name, type: cat.type, is_default: cat.is_default }).select().single();
  return error ? null : (data as { id: string; name: string; type: string; is_default: boolean });
}

export async function updateCashCategory(id: string, updates: { name?: string; type?: string }): Promise<boolean> {
  const { error } = await supabase.from('secretaria_cash_categories').update(updates).eq('id', id);
  return !error;
}

export async function deleteCashCategory(id: string): Promise<boolean> {
  const { error } = await supabase.from('secretaria_cash_categories').delete().eq('id', id);
  return !error;
}

// Formas de pagamento
export async function getPaymentMethods(): Promise<{ id: string; name: string; label?: string; is_default?: boolean }[]> {
  return safeSelect('secretaria_payment_methods');
}

export async function createPaymentMethod(p: { name: string; label?: string; is_default?: boolean }): Promise<{ id: string; name: string; label?: string; is_default?: boolean } | null> {
  const { data, error } = await supabase.from('secretaria_payment_methods').insert({ name: p.name, label: p.label ?? p.name, is_default: p.is_default ?? false }).select().single();
  return error ? null : (data as { id: string; name: string; label?: string; is_default?: boolean });
}

export async function updatePaymentMethod(id: string, updates: { name?: string; label?: string }): Promise<boolean> {
  const { error } = await supabase.from('secretaria_payment_methods').update(updates).eq('id', id);
  return !error;
}

export async function deletePaymentMethod(id: string): Promise<boolean> {
  const { error } = await supabase.from('secretaria_payment_methods').delete().eq('id', id);
  return !error;
}

// Horários e documentos
export async function getScheduleConfig(): Promise<(ScheduleConfig & { id: string }) | null> {
  // Buscar o único registro (garantido pelo SQL de limpeza)
  const { data, error } = await supabase
    .from('secretaria_schedule_config')
    .select('*')
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return data as (ScheduleConfig & { id: string });
}

export async function upsertScheduleConfig(config: ScheduleConfig): Promise<boolean> {
  // Buscar registro existente
  const existing = await getScheduleConfig();
  
  if (existing && existing.id) {
    // Atualizar registro existente (mesmo ID sempre)
    const { error } = await supabase
      .from('secretaria_schedule_config')
      .update({
        start_time: config.start_time,
        end_time: config.end_time,
        interval_minutes: config.interval_minutes,
        available_durations: config.available_durations,
      })
      .eq('id', existing.id);
    if (error) {
      console.warn('[upsertScheduleConfig] update error:', error.message);
      return false;
    }
    return true;
  } else {
    // Inserir novo registro
    const { error } = await supabase
      .from('secretaria_schedule_config')
      .insert({
        start_time: config.start_time,
        end_time: config.end_time,
        interval_minutes: config.interval_minutes,
        available_durations: config.available_durations,
      });
    if (error) {
      console.warn('[upsertScheduleConfig] insert error:', error.message);
      return false;
    }
    return true;
  }
}

export async function getDocumentSettings(): Promise<DocumentSettings | null> {
  const data = await safeSingle<DocumentSettings>('secretaria_document_settings');
  return data;
}

export async function upsertDocumentSettings(settings: DocumentSettings): Promise<boolean> {
  const { error } = await supabase.from('secretaria_document_settings').upsert(settings, { onConflict: 'id' });
  return !error;
}

// Produtos
export async function listProducts(): Promise<Product[]> {
  const { data, error } = await supabase.from('secretaria_products').select('*').order('name');
  if (error) return [];
  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    name: r.name as string,
    code: r.code as string | undefined,
    description: r.description as string | undefined,
    price: Number(r.price),
    category: (r.category as string) ?? '',
    stockQuantity: Number(r.stock_quantity ?? r.stockQuantity ?? 0),
    isActive: Boolean(r.is_active ?? r.isActive ?? true),
    createdAt: Number(r.created_at ?? r.createdAt ?? 0),
  }));
}

export async function createProduct(p: Omit<Product, 'id' | 'createdAt'>): Promise<Product | null> {
  const row = { name: p.name, code: p.code, description: p.description, price: p.price, category: p.category, stock_quantity: p.stockQuantity, is_active: p.isActive, created_at: Date.now() };
  const { data, error } = await supabase.from('secretaria_products').insert(row).select().single();
  if (error) return null;
  return data ? { ...p, id: data.id, createdAt: Number(data.created_at ?? Date.now()) } : null;
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<boolean> {
  const u: Record<string, unknown> = {};
  if (updates.name !== undefined) u.name = updates.name;
  if (updates.price !== undefined) u.price = updates.price;
  if (updates.stockQuantity !== undefined) u.stock_quantity = updates.stockQuantity;
  if (updates.isActive !== undefined) u.is_active = updates.isActive;
  if (Object.keys(u).length === 0) return true;
  const { error } = await supabase.from('secretaria_products').update(u).eq('id', id);
  return !error;
}

export async function deleteProduct(id: string): Promise<boolean> {
  const { error } = await supabase.from('secretaria_products').delete().eq('id', id);
  return !error;
}

export async function updateProductStock(id: string, delta: number): Promise<boolean> {
  const { data: row } = await supabase.from('secretaria_products').select('stock_quantity').eq('id', id).single();
  if (!row) return false;
  const current = Number(row.stock_quantity ?? 0);
  const newQty = Math.max(0, current + delta);
  const { error } = await supabase.from('secretaria_products').update({ stock_quantity: newQty }).eq('id', id);
  return !error;
}

// Serviços ambulatoriais
export async function listAmbulatoryServices(): Promise<AmbulatoryService[]> {
  const { data, error } = await supabase.from('secretaria_ambulatory_services').select('*');
  if (error) return [];
  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    name: r.name as string,
    description: r.description as string | undefined,
    price: Number(r.price),
    duration: Number(r.duration),
    professionalRequired: Boolean(r.professional_required ?? false),
    isActive: Boolean(r.is_active ?? true),
    createdAt: Number(r.created_at ?? 0),
  }));
}

// Vendas
export async function listSales(_filters?: SalesFilters): Promise<Sale[]> {
  return [];
}

export async function listProductSales(): Promise<(Sale & { createdAt: number })[]> {
  const { data, error } = await supabase.from('secretaria_product_sales').select('*').order('created_at', { ascending: false });
  if (error) return [];
  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    type: 'produto' as const,
    items: (r.items as SaleItem[]) ?? [],
    customerName: r.customer_name as string | undefined,
    customerDocument: r.customer_document as string | undefined,
    totalAmount: Number(r.total_amount ?? 0),
    paymentMethod: (r.payment_method as Sale['paymentMethod']) ?? 'dinheiro',
    date: Number(r.date ?? 0),
    soldBy: (r.sold_by as string) ?? '',
    status: (r.status as Sale['status']) ?? 'pendente',
    createdAt: Number(r.created_at ?? 0),
  }));
}

export async function createSale(_sale: Omit<Sale, 'id'>): Promise<Sale | null> {
  return null;
}

export async function createProductSale(sale: { items: SaleItem[]; customerName?: string; customerDocument?: string; totalAmount: number; paymentMethod: string; soldBy?: string; cashCategory?: string }): Promise<Sale | null> {
  const row = {
    type: 'produto',
    items: sale.items,
    customer_name: sale.customerName,
    customer_document: sale.customerDocument,
    total_amount: sale.totalAmount,
    payment_method: sale.paymentMethod,
    date: Date.now(),
    sold_by: sale.soldBy ?? localStorage.getItem('userId') ?? 'unknown',
    status: 'pago',
    created_at: Date.now(),
  };
  const { data, error } = await supabase.from('secretaria_product_sales').insert(row).select().single();
  if (error) return null;
  if (!data) return null;
  for (const item of sale.items) {
    if (item.productId) {
      await updateProductStock(item.productId, -(item.quantity || 1));
    }
  }
  // NOTA: A movimentação de caixa é criada pelo frontend (VendasPage) após o retorno
  return { ...sale, id: data.id, type: 'produto', date: Date.now(), soldBy: row.sold_by, status: 'pago', createdAt: Date.now() } as Sale;
}

export async function updateSaleStatus(_id: string, _status: Sale['status']): Promise<boolean> {
  return true;
}

export async function refundSale(_id: string, _reason?: string): Promise<boolean> {
  return true;
}

export async function getSalesStats(): Promise<{ dailyTotal: number; weeklyTotal: number; monthlyTotal: number }> {
  // Buscar vendas de produtos, consultas/pacotes (appointments) e pacotes para valor por sessão
  const [sales, appointments, packages] = await Promise.all([
    listProductSales(),
    listAppointments(),
    listPackages(),
  ]);
  
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todayStart = startOfDay.getTime();
  const todayEnd = todayStart + 24 * 60 * 60 * 1000 - 1;
  const weekStart = todayStart - 6 * 24 * 60 * 60 * 1000;
  const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1).getTime();
  const endOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth() + 1, 0, 23, 59, 59, 999).getTime();

  const packageById = new Map(packages.map(p => [p.id, p]));

  let dailyTotal = 0;
  let weeklyTotal = 0;
  let monthlyTotal = 0;

  // Somar vendas de produtos
  for (const s of sales) {
    if (s.status === 'cancelado' || s.status === 'estornado') continue;
    const t = s.date ?? s.createdAt ?? 0;
    if (t >= todayStart && t <= todayEnd) dailyTotal += s.totalAmount ?? 0;
    if (t >= weekStart && t <= todayEnd) weeklyTotal += s.totalAmount ?? 0;
    if (t >= startOfMonth && t <= endOfMonth) monthlyTotal += s.totalAmount ?? 0;
  }

  // Somar consultas PAGAS (individual com selectedPrice) e sessões de PACOTES (valor por sessão)
  for (const a of appointments) {
    if (a.paymentStatus !== 'paid' || a.status === 'cancelado') continue;
    let valor = 0;
    if (a.type === 'individual') {
      valor = a.selectedPrice?.value ?? 0;
    } else if (a.type === 'package' && a.packageId) {
      const pkg = packageById.get(a.packageId);
      if (pkg && pkg.sessions > 0) {
        valor = pkg.price / pkg.sessions;
      }
    }
    if (valor <= 0) continue;
    const t = a.date ?? a.createdAt ?? 0;
    if (t >= todayStart && t <= todayEnd) dailyTotal += valor;
    if (t >= weekStart && t <= todayEnd) weeklyTotal += valor;
    if (t >= startOfMonth && t <= endOfMonth) monthlyTotal += valor;
  }

  return { dailyTotal, weeklyTotal, monthlyTotal };
}

// Pacientes — mapear snake_case do Supabase para camelCase (evitar undefined em documentType/createdAt)
function mapRowToPatient(r: Record<string, unknown>): Patient {
  const docType = (r.document_type ?? r.documentType ?? 'cpf') as 'cpf' | 'rg';
  const createdAt = r.created_at != null ? Number(r.created_at) : (r.createdAt != null ? Number(r.createdAt) : Date.now());
  const birthDate = r.birth_date != null ? Number(r.birth_date) : (r.birthDate != null ? Number(r.birthDate) : undefined);
  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? ''),
    document: String(r.document ?? ''),
    documentType: docType === 'rg' ? 'rg' : 'cpf',
    phone: String(r.phone ?? ''),
    email: r.email != null ? String(r.email) : undefined,
    birthDate,
    address: r.address != null ? String(r.address) : undefined,
    observations: r.observations != null ? String(r.observations) : undefined,
    isActive: Boolean(r.is_active ?? r.isActive ?? true),
    createdAt,
  };
}

export async function listPatients(searchTermOrFilters?: string | { searchTerm?: string }): Promise<Patient[]> {
  const rows = await safeSelect<Record<string, unknown>>('secretaria_patients');
  let list = rows.map(mapRowToPatient);
  const term = typeof searchTermOrFilters === 'string' ? searchTermOrFilters : searchTermOrFilters?.searchTerm ?? '';
  if (term.trim()) {
    const t = term.toLowerCase().trim();
    list = list.filter(
      (p) =>
        (p.name && p.name.toLowerCase().includes(t)) ||
        (p.document && p.document.includes(t)) ||
        (p.phone && p.phone.includes(t)) ||
        (p.email && p.email.toLowerCase().includes(t))
    );
  }
  return list;
}

export async function createPatient(p: Omit<Patient, 'id' | 'createdAt'>): Promise<Patient | null> {
  const createdAt = Date.now();
  const row = {
    name: p.name,
    document: p.document ?? '',
    document_type: p.documentType ?? 'cpf',
    phone: p.phone ?? '',
    email: p.email ?? null,
    birth_date: p.birthDate ?? null,
    address: p.address ?? null,
    observations: p.observations ?? null,
    is_active: p.isActive ?? true,
    created_at: createdAt,
  };
  const { data, error } = await supabase.from('secretaria_patients').insert(row).select().single();
  if (error) {
    console.warn('[secretariaSupabase] createPatient:', error.message);
    return null;
  }
  return data ? mapRowToPatient(data as Record<string, unknown>) : null;
}

export async function updatePatient(id: string, updates: Partial<Patient>): Promise<boolean> {
  const row: Record<string, unknown> = {};
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.document !== undefined) row.document = updates.document;
  if (updates.documentType !== undefined) row.document_type = updates.documentType;
  if (updates.phone !== undefined) row.phone = updates.phone;
  if (updates.email !== undefined) row.email = updates.email;
  if (updates.birthDate !== undefined) row.birth_date = updates.birthDate;
  if (updates.address !== undefined) row.address = updates.address;
  if (updates.observations !== undefined) row.observations = updates.observations;
  if (updates.isActive !== undefined) row.is_active = updates.isActive;
  if (Object.keys(row).length === 0) return true;
  const { error } = await supabase.from('secretaria_patients').update(row).eq('id', id);
  if (error) {
    console.warn('[secretariaSupabase] updatePatient:', error.message);
    return false;
  }
  return true;
}

export async function deletePatient(id: string): Promise<boolean> {
  // Remover agendamentos do paciente primeiro (FK secretaria_appointments_patient_id_fkey)
  const { error: delAppointmentsError } = await supabase
    .from('secretaria_appointments')
    .delete()
    .eq('patient_id', id);
  if (delAppointmentsError) {
    console.warn('[secretariaSupabase] deletePatient (appointments):', delAppointmentsError.message);
  }
  const { error } = await supabase.from('secretaria_patients').delete().eq('id', id);
  if (error) {
    console.warn('[secretariaSupabase] deletePatient:', error.message);
    return false;
  }
  return true;
}

export async function getPatientStats(): Promise<{ total: number; newThisWeek: number; newThisMonth: number }> {
  const rows = await safeSelect<Record<string, unknown>>('secretaria_patients');
  const now = Date.now();
  const weekStart = now - 7 * 24 * 60 * 60 * 1000;
  const monthStart = now - 30 * 24 * 60 * 60 * 1000;
  let newThisWeek = 0;
  let newThisMonth = 0;
  for (const r of rows) {
    const created = r.created_at != null ? Number(r.created_at) : (r.createdAt != null ? Number(r.createdAt) : 0);
    if (created >= weekStart) newThisWeek++;
    if (created >= monthStart) newThisMonth++;
  }
  return { total: rows.length, newThisWeek, newThisMonth };
}

// Profissionais (tabela secretaria_professionals: id, name, specialty, crm_or_equivalent, is_active, prices)
function mapRowToProfessional(r: Record<string, unknown>): Professional {
  let prices: Professional['prices'] | undefined;
  if (Array.isArray(r.prices) && r.prices.length > 0) {
    prices = r.prices.map((p: any) => ({
      id: String(p?.id ?? ''),
      value: Number(p?.value ?? 0),
      description: String(p?.description ?? ''),
    }));
  }
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    specialty: String(r.specialty ?? ''),
    crmOrEquivalent: r.crm_or_equivalent != null ? String(r.crm_or_equivalent) : undefined,
    isActive: Boolean(r.is_active ?? r.isActive ?? true),
    prices,
  };
}

export async function listProfessionals(): Promise<Professional[]> {
  const rows = await safeSelect<Record<string, unknown>>('secretaria_professionals');
  return rows.map(mapRowToProfessional);
}

export async function createProfessional(p: Omit<Professional, 'id'>): Promise<Professional | null> {
  const row = {
    name: p.name,
    specialty: p.specialty,
    crm_or_equivalent: p.crmOrEquivalent ?? null,
    is_active: p.isActive ?? true,
    prices: p.prices ?? [],
  };
  const { data, error } = await supabase.from('secretaria_professionals').insert(row).select().single();
  if (error) {
    console.warn('[secretariaSupabase] createProfessional:', error.message);
    return null;
  }
  return data ? mapRowToProfessional(data as Record<string, unknown>) : null;
}

export async function updateProfessional(id: string, updates: Partial<Professional>): Promise<boolean> {
  const row: Record<string, unknown> = {};
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.specialty !== undefined) row.specialty = updates.specialty;
  if (updates.crmOrEquivalent !== undefined) row.crm_or_equivalent = updates.crmOrEquivalent;
  if (updates.isActive !== undefined) row.is_active = updates.isActive;
  if (updates.prices !== undefined) row.prices = Array.isArray(updates.prices) ? updates.prices : [];
  if (Object.keys(row).length === 0) return true;
  const { error } = await supabase.from('secretaria_professionals').update(row).eq('id', id);
  if (error) console.warn('[secretariaSupabase] updateProfessional:', error.message);
  return !error;
}

export async function deleteProfessional(id: string): Promise<boolean> {
  const { error } = await supabase.from('secretaria_professionals').delete().eq('id', id);
  return !error;
}

// Agendamentos (tabela secretaria_appointments)
function parseSelectedPrice(value: unknown): Appointment['selectedPrice'] | undefined {
  if (value == null) return undefined;
  // Se já for objeto, retornar direto
  if (typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>;
    if ('value' in obj && typeof obj.value === 'number') {
      return { id: String(obj.id ?? 'manual'), value: obj.value, description: String(obj.description ?? '') };
    }
    return undefined;
  }
  // Se for string (JSON), tentar parsear
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed.value === 'number') {
        return { id: String(parsed.id ?? 'manual'), value: parsed.value, description: String(parsed.description ?? '') };
      }
    } catch {
      // Ignora erro de parse
    }
  }
  return undefined;
}

function mapRowToAppointment(r: Record<string, unknown>): Appointment {
  return {
    id: String(r.id),
    patientId: String(r.patient_id ?? ''),
    patientName: String(r.patient_name ?? ''),
    professionalId: r.professional_id != null ? String(r.professional_id) : undefined,
    professionalName: r.professional_name != null ? String(r.professional_name) : undefined,
    packageId: r.package_id != null ? String(r.package_id) : undefined,
    packageName: r.package_name != null ? String(r.package_name) : undefined,
    roomId: String(r.room_id ?? ''),
    roomName: String(r.room_name ?? ''),
    date: Number(r.date ?? 0),
    duration: Number(r.duration ?? 30),
    status: (r.status as Appointment['status']) ?? 'agendado',
    type: (r.type as Appointment['type']) ?? 'individual',
    selectedPrice: parseSelectedPrice(r.selected_price),
    paymentStatus: (r.payment_status as Appointment['paymentStatus']) ?? 'pending',
    paymentMethod: r.payment_method != null ? (r.payment_method as Appointment['paymentMethod']) : undefined,
    packageSessionsUsed: r.package_sessions_used != null ? Number(r.package_sessions_used) : undefined,
    observations: r.observations != null ? String(r.observations) : undefined,
    createdBy: String(r.created_by ?? ''),
    createdAt: Number(r.created_at ?? 0),
  };
}

export async function listAppointments(filters?: AppointmentFilters): Promise<Appointment[]> {
  let q = supabase.from('secretaria_appointments').select('*').order('date', { ascending: true });
  if (filters?.startDate != null) q = q.gte('date', filters.startDate);
  if (filters?.endDate != null) q = q.lte('date', filters.endDate);
  if (filters?.status) q = q.eq('status', filters.status);
  if (filters?.professionalId) q = q.eq('professional_id', filters.professionalId);
  const { data, error } = await q;
  if (error) {
    console.warn('[secretariaSupabase] listAppointments:', error.message);
    return [];
  }
  return (data ?? []).map((r: Record<string, unknown>) => mapRowToAppointment(r));
}

export async function createAppointment(a: Omit<Appointment, 'id' | 'createdAt'>): Promise<Appointment | null> {
  console.log('[createAppointment] Dados recebidos:', JSON.stringify(a, null, 2));
  const now = Date.now();
  const row = {
    patient_id: a.patientId,
    patient_name: a.patientName,
    professional_id: a.professionalId ?? null,
    professional_name: a.professionalName ?? null,
    package_id: a.packageId ?? null,
    package_name: a.packageName ?? null,
    room_id: a.roomId,
    room_name: a.roomName,
    date: a.date,
    duration: a.duration,
    status: a.status ?? 'agendado',
    type: a.type,
    selected_price: a.selectedPrice ?? null,
    payment_status: a.paymentStatus ?? 'pending',
    payment_method: a.paymentMethod ?? null,
    package_sessions_used: a.packageSessionsUsed ?? null,
    observations: a.observations ?? null,
    created_by: a.createdBy,
    created_at: now,
  };
  // cash_category é opcional — só incluir se o campo existir (evita erro se coluna não foi criada)
  if ((a as Record<string, unknown>).cashCategory) {
    row.cash_category = (a as Record<string, unknown>).cashCategory as string;
  }
  let { data, error } = await supabase.from('secretaria_appointments').insert(row).select().single();
  if (error && row.cash_category !== undefined) {
    // Se falhou e tem cash_category, tentar sem (coluna pode não existir)
    delete row.cash_category;
    const retry = await supabase.from('secretaria_appointments').insert(row).select().single();
    data = retry.data;
    error = retry.error;
  }
  if (error) {
    console.warn('[secretariaSupabase] createAppointment:', error.message);
    return null;
  }
  
  const appointment = data ? mapRowToAppointment(data as Record<string, unknown>) : null;
  
  // Se a consulta foi criada já como "pago", criar entrada no caixa
  console.log('[createAppointment] paymentStatus:', a.paymentStatus, 'type:', a.type, 'selectedPrice:', a.selectedPrice, 'packageId:', a.packageId);
  if (appointment && a.paymentStatus === 'paid') {
    let valor = 0;
    if (a.type === 'individual') {
      if (a.selectedPrice) {
        valor = a.selectedPrice.value;
        console.log('[createAppointment] Usando selectedPrice:', valor);
      } else if (a.professionalId) {
        // Fallback: buscar primeiro preço do profissional
        console.log('[createAppointment] Buscando preço do profissional:', a.professionalId);
        const { data: profData } = await supabase
          .from('secretaria_professionals')
          .select('prices')
          .eq('id', a.professionalId)
          .single();
        console.log('[createAppointment] profData:', profData);
        if (profData && profData.prices && Array.isArray(profData.prices) && profData.prices.length > 0) {
          valor = profData.prices[0].value || 0;
        }
      }
    } else if (a.type === 'package' && a.packageId) {
      // Só criar movimentação de caixa na PRIMEIRA sessão do pacote
      // (packageSessionsUsed === 1 ou undefined/null)
      const isFirstSession = !a.packageSessionsUsed || a.packageSessionsUsed === 1;
      if (isFirstSession) {
        const { data: pkgData } = await supabase
          .from('secretaria_packages')
          .select('price')
          .eq('id', a.packageId)
          .single();
        if (pkgData) {
          valor = pkgData.price || 0;
        }
      }
    }
    
    console.log('[createAppointment] Valor final para movimentação:', valor);
    if (valor > 0) {
      const dateStr = new Date(a.date).toLocaleDateString('pt-BR');
      const category = (a as any).cashCategory || 'Consultas';
      const description =
        a.type === 'package' && a.packageName
          ? `Pacote — ${a.packageName} — ${a.patientName} (${dateStr})`
          : `Consulta — ${a.patientName} (${dateStr})`;
      const result = await addCashMovement({
        date: Date.now(),
        description,
        amount: valor,
        type: 'entrada',
        category,
        paymentMethod: a.paymentMethod || 'Não informado',
        userId: a.createdBy || 'system',
        userName: a.professionalName || 'Sistema',
        clientName: a.patientName,
      });
      console.log('[createAppointment] Movimentação criada:', result);
    } else {
      console.log('[createAppointment] Valor = 0, não criando movimentação');
    }
  }
  
  return appointment;
}

export async function updateAppointmentStatus(id: string, status: Appointment['status']): Promise<boolean> {
  const { error } = await supabase.from('secretaria_appointments').update({ status }).eq('id', id);
  return !error;
}

export async function updateAppointmentPaymentStatus(id: string, status: Appointment['paymentStatus'], paymentMethod?: string): Promise<boolean> {
  // Buscar dados da consulta antes de atualizar
  const { data: appointmentData } = await supabase
    .from('secretaria_appointments')
    .select('*')
    .eq('id', id)
    .single();
  
  const oldPaymentStatus = appointmentData?.payment_status;
  
  const row: Record<string, unknown> = { payment_status: status };
  // Só gravar método quando status for "pago"; senão limpar para não ficar fixo na tela
  row.payment_method = status === 'paid' && paymentMethod != null ? paymentMethod : null;
  const { error } = await supabase.from('secretaria_appointments').update(row).eq('id', id);
  
  if (error) return false;
  
  // Se mudou para "pago" e antes não estava pago, criar entrada no caixa
  console.log('[updatePaymentStatus] status:', status, 'oldStatus:', oldPaymentStatus, 'appointment.selectedPrice:', appointmentData?.selected_price);
  if (status === 'paid' && oldPaymentStatus !== 'paid' && appointmentData) {
    const appointment = mapRowToAppointment(appointmentData as Record<string, unknown>);
    console.log('[updatePaymentStatus] appointment.selectedPrice parsed:', appointment.selectedPrice);
    const savedCategory = (appointmentData as Record<string, unknown>).cash_category as string | null;
    
    let valor = 0;
    if (appointment.type === 'individual') {
      if (appointment.selectedPrice) {
        valor = appointment.selectedPrice.value;
      } else if (appointment.professionalId) {
        // Fallback: buscar primeiro preço do profissional
        const { data: profData } = await supabase
          .from('secretaria_professionals')
          .select('prices')
          .eq('id', appointment.professionalId)
          .single();
        if (profData && profData.prices && Array.isArray(profData.prices) && profData.prices.length > 0) {
          valor = profData.prices[0].value || 0;
        }
      }
    } else if (appointment.type === 'package' && appointment.packageId) {
      // Só criar movimentação de caixa na PRIMEIRA sessão do pacote
      const isFirstSession = !appointment.packageSessionsUsed || appointment.packageSessionsUsed === 1;
      if (isFirstSession) {
        const { data: pkgData } = await supabase
          .from('secretaria_packages')
          .select('price')
          .eq('id', appointment.packageId)
          .single();
        if (pkgData) {
          valor = pkgData.price || 0;
        }
      }
    }
    
    if (valor > 0) {
      const dateStr = new Date(appointment.date).toLocaleDateString('pt-BR');
      const category = savedCategory || 'Consultas';
      const description =
        appointment.type === 'package' && appointment.packageName
          ? `Pacote — ${appointment.packageName} — ${appointment.patientName} (${dateStr})`
          : `Consulta — ${appointment.patientName} (${dateStr})`;
      await addCashMovement({
        date: Date.now(),
        description,
        amount: valor,
        type: 'entrada',
        category,
        paymentMethod: paymentMethod || 'Não informado',
        userId: appointment.createdBy || 'system',
        userName: appointment.professionalName || 'Sistema',
        clientName: appointment.patientName,
      });
    }
  }
  
  return true;
}

export async function checkRoomConflict(roomId: string, date: number, duration: number, excludeId?: string): Promise<boolean> {
  const endTime = date + duration * 60 * 1000;
  let q = supabase
    .from('secretaria_appointments')
    .select('id, date, duration')
    .eq('room_id', roomId)
    .neq('status', 'cancelado');
  if (excludeId) q = q.neq('id', excludeId);
  const { data } = await q;
  const overlapping = (data ?? []).filter((row: { date: number; duration: number }) => {
    const rowEnd = row.date + (row.duration || 30) * 60 * 1000;
    return date < rowEnd && endTime > row.date;
  });
  const room = (await listSecretariaRooms()).find(r => r.id === roomId);
  const capacity = room?.capacity ?? 1;
  return overlapping.length >= capacity;
}

export async function getAppointmentStats(): Promise<{ today: number; tomorrow: number; thisWeek: number; pending: number; paidTodayValue: number; pendingValue: number }> {
  const now = Date.now();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);
  const todayStart = startOfDay.getTime();
  const todayEnd = endOfDay.getTime();
  const tomorrowStart = todayStart + 24 * 60 * 60 * 1000;
  const tomorrowEnd = todayEnd + 24 * 60 * 60 * 1000;
  const weekEnd = todayStart + 7 * 24 * 60 * 60 * 1000;
  const [todayList, tomorrowList, weekList, pendingList] = await Promise.all([
    listAppointments({ startDate: todayStart, endDate: todayEnd }),
    listAppointments({ startDate: tomorrowStart, endDate: tomorrowEnd }),
    listAppointments({ startDate: todayStart, endDate: weekEnd }),
    listAppointments({ startDate: now, endDate: now + 365 * 24 * 60 * 60 * 1000 }),
  ]);
  const pending = pendingList.filter(a => a.status === 'agendado' || a.status === 'confirmado').length;
  
  // Calcular valores monetários
  let paidTodayValue = 0;
  let pendingValue = 0;
  
  for (const a of todayList) {
    if (a.status === 'cancelado') continue;
    const valor = a.selectedPrice?.value ?? 0;
    if (a.paymentStatus === 'paid') {
      paidTodayValue += valor;
    } else if (a.paymentStatus === 'pending') {
      pendingValue += valor;
    }
  }
  
  return { today: todayList.length, tomorrow: tomorrowList.length, thisWeek: weekList.length, pending, paidTodayValue, pendingValue };
}

export async function deleteAppointment(id: string): Promise<boolean> {
  const { error } = await supabase.from('secretaria_appointments').delete().eq('id', id);
  return !error;
}

// Pacotes (tabela secretaria_packages: id, name, description, price, sessions, category, stock_quantity, is_active, created_at)
function mapRowToPackage(r: Record<string, unknown>): Package {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    description: String(r.description ?? ''),
    price: Number(r.price ?? 0),
    sessions: Number(r.sessions ?? 0),
    category: String(r.category ?? ''),
    stockQuantity: Number(r.stock_quantity ?? r.stockQuantity ?? 0),
    isActive: Boolean(r.is_active ?? r.isActive ?? true),
    createdAt: Number(r.created_at ?? r.createdAt ?? 0),
  };
}

export async function listPackages(): Promise<Package[]> {
  const rows = await safeSelect<Record<string, unknown>>('secretaria_packages');
  return rows.map(mapRowToPackage);
}

export async function createPackage(p: Omit<Package, 'id' | 'createdAt'>): Promise<Package | null> {
  const now = Date.now();
  const row = {
    name: p.name,
    description: p.description ?? '',
    price: p.price,
    sessions: p.sessions ?? 0,
    category: p.category ?? '',
    stock_quantity: p.stockQuantity ?? 0,
    is_active: p.isActive ?? true,
    created_at: now,
  };
  const { data, error } = await supabase.from('secretaria_packages').insert(row).select().single();
  if (error) {
    console.warn('[secretariaSupabase] createPackage:', error.message);
    return null;
  }
  return data ? mapRowToPackage(data as Record<string, unknown>) : null;
}

export async function updatePackage(id: string, updates: Partial<Package>): Promise<boolean> {
  const row: Record<string, unknown> = {};
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.description !== undefined) row.description = updates.description;
  if (updates.price !== undefined) row.price = updates.price;
  if (updates.sessions !== undefined) row.sessions = updates.sessions;
  if (updates.category !== undefined) row.category = updates.category;
  if (updates.stockQuantity !== undefined) row.stock_quantity = updates.stockQuantity;
  if (updates.isActive !== undefined) row.is_active = updates.isActive;
  if (Object.keys(row).length === 0) return true;
  const { error } = await supabase.from('secretaria_packages').update(row).eq('id', id);
  if (error) console.warn('[secretariaSupabase] updatePackage:', error.message);
  return !error;
}

export async function deletePackage(id: string): Promise<boolean> {
  const { error } = await supabase.from('secretaria_packages').delete().eq('id', id);
  return !error;
}

export async function findPackageById(id: string): Promise<Package | null> {
  const { data, error } = await supabase.from('secretaria_packages').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;
  return mapRowToPackage(data as Record<string, unknown>);
}

export async function updatePackageStock(id: string, delta: number): Promise<boolean> {
  const pkg = await findPackageById(id);
  if (!pkg) return false;
  const newQty = Math.max(0, pkg.stockQuantity + delta);
  const { error } = await supabase.from('secretaria_packages').update({ stock_quantity: newQty }).eq('id', id);
  return !error;
}

// Salas de atendimento (Configurações > Salas; usadas no agendamento de consultas)
export interface SecretariaRoomItem {
  id: string;
  name: string;
  status: 'ativo' | 'inativo';
  capacity?: number;
}

function mapRowToSecretariaRoom(r: Record<string, unknown>): SecretariaRoomItem {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    status: (r.status === 'inativo' ? 'inativo' : 'ativo') as 'ativo' | 'inativo',
    capacity: r.capacity != null ? Number(r.capacity) : 1,
  };
}

export async function listSecretariaRooms(): Promise<SecretariaRoomItem[]> {
  const { data, error } = await supabase.from('secretaria_rooms').select('*').order('name');
  if (error) {
    console.warn('[secretariaSupabase] listSecretariaRooms:', error.message);
    return [];
  }
  return (data ?? []).map((r: Record<string, unknown>) => mapRowToSecretariaRoom(r));
}

export async function upsertSecretariaRoom(room: Partial<SecretariaRoomItem>): Promise<SecretariaRoomItem | null> {
  const row: Record<string, unknown> = {
    name: room.name,
    status: room.status ?? 'ativo',
    capacity: room.capacity ?? 1,
  };
  if (room.id) {
    const { data, error } = await supabase.from('secretaria_rooms').update(row).eq('id', room.id).select().single();
    if (error) return null;
    return data ? mapRowToSecretariaRoom(data as Record<string, unknown>) : null;
  }
  const { data, error } = await supabase.from('secretaria_rooms').insert(row).select().single();
  if (error) return null;
  return data ? mapRowToSecretariaRoom(data as Record<string, unknown>) : null;
}

export async function deleteSecretariaRoom(id: string): Promise<boolean> {
  const { error } = await supabase.from('secretaria_rooms').delete().eq('id', id);
  return !error;
}
