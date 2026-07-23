/**
 * POST /api/financeiro/dar-baixa
 * Baixa manual: { enrollmentId, studentId, parcelaNumero, valorPago, dataPagamento, valorParcela }
 * Sincronizar boletos: { action: "sincronizar-boletos", days?, maxPending? }
 * Extornar baixa: { action: "extornar-baixa", enrollmentId?, studentId, parcelaNumero, paymentId? }
 * Requer: Authorization Bearer (JWT) com role de staff (admin, funcionario, coordenador, etc.).
 */
import { createClient } from '@supabase/supabase-js';
import { requireStaff } from '../../server/lib/requireAuth.js';
import { syncBoletoChargesAfterManualBaixa, syncPixChargesAfterManualBaixa } from '../../server/lib/financeSettlement.js';
import { loadSantanderConfig } from '../../server/lib/santander/config.js';
import { syncPendingBoletoPaymentsWithBank } from '../../server/lib/santander/syncBoletoPayments.js';
import { resolveParcelaDataVencimento } from '../../server/lib/parcelaChargeAdjust.js';
import {
  normalizeFinancePaymentMethod,
  syncFinanceEstornoToCashbox,
  syncFinancePaymentToCashbox,
} from '../../server/lib/financeCashbox.js';

export const config = { maxDuration: 60 };

function isCronAuthorized(req: Request): boolean {
  const secret = (
    process.env.BOLETO_SYNC_CRON_SECRET ||
    process.env.CRON_SECRET ||
    process.env.NOTIFICATION_CRON_SECRET ||
    ''
  ).trim();
  if (!secret) return false;
  const headerSecret = (req.headers.get('x-cron-secret') || '').trim();
  if (headerSecret && headerSecret === secret) return true;
  const auth = (req.headers.get('authorization') || '').trim();
  if (auth === `Bearer ${secret}`) return true;
  return false;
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

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

const STAFF_ROLES = ['admin', 'administrador', 'funcionario', 'coordenador', 'secretaria', 'professor'];
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ||
  'https://portal.solinstituto.com.br,https://drmschool.com.br,https://portal.drmschool.com.br,https://portalalunos.vercel.app,https://solinstituto.com.br,https://www.solinstituto.com.br,http://localhost:5173,http://localhost:3000'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function resolveCorsOrigin(req: Request): string {
  const origin = req.headers.get('origin');
  if (!origin) return ALLOWED_ORIGINS[0] || '*';
  return ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || '*';
}

function withCors(req: Request, body: object, status = 200): Response {
  const allowedOrigin = resolveCorsOrigin(req);
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      Vary: 'Origin',
    },
  });
}

async function hasStaffRoleBySupabaseToken(
  req: Request,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<boolean> {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data: userData, error: userErr } = await admin.auth.getUser(token);
  const authUser = userData?.user;
  if (userErr || !authUser?.id) return false;

  const { data: profile, error: profileErr } = await admin
    .from('users')
    .select('role')
    .eq('id', authUser.id)
    .maybeSingle();
  if (profileErr) return false;

  const role = String((profile as { role?: string } | null)?.role || '').toLowerCase();
  return STAFF_ROLES.includes(role);
}

async function hasStaffRoleByUserId(
  userId: string | undefined,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<boolean> {
  const uid = (userId || '').trim();
  if (!uid) return false;
  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data: profile, error } = await admin
    .from('users')
    .select('role')
    .eq('id', uid)
    .maybeSingle();
  if (error || !profile) return false;
  const role = String((profile as { role?: string }).role || '').toLowerCase();
  return STAFF_ROLES.includes(role);
}

type PaymentRow = { id: string; enrollment_id?: string | null };

/** Mesma regra da tela: baixa da matrícula + legadas sem enrollment_id. */
function paymentRowsForExtorno(
  rows: PaymentRow[],
  enrollmentId?: string | null,
  paymentId?: string | null
): PaymentRow[] {
  if (paymentId) {
    const one = rows.find((r) => r.id === paymentId);
    return one ? [one] : [];
  }
  if (!rows.length) return [];
  if (enrollmentId) {
    return rows.filter((r) => r.enrollment_id === enrollmentId || !r.enrollment_id);
  }
  if (rows.length === 1) return rows;
  const legacy = rows.filter((r) => !r.enrollment_id);
  return legacy.length ? legacy : rows;
}

async function handleExtornarBaixa(
  req: Request,
  supabaseUrl: string,
  supabaseKey: string,
  body: {
    enrollmentId?: string | null;
    studentId?: string;
    parcelaNumero?: number;
    paymentId?: string | null;
    requesterUserId?: string | null;
    studentName?: string | null;
  }
): Promise<Response> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('[extornar-baixa] SUPABASE_SERVICE_ROLE_KEY ausente — delete pode falhar por RLS.');
  }

  const studentId = (body.studentId || '').trim();
  const parcelaNumero = body.parcelaNumero;
  const enrollmentId = body.enrollmentId?.trim() || null;
  const paymentId = body.paymentId?.trim() || null;

  if (!studentId || parcelaNumero == null || !Number.isFinite(Number(parcelaNumero))) {
    return withCors(req, { error: 'Campos obrigatórios: studentId, parcelaNumero' }, 400);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { data: rows, error: selectErr } = await supabase
    .from('student_finance_payments')
    .select('id, enrollment_id')
    .eq('student_id', studentId)
    .eq('parcela_numero', Math.trunc(Number(parcelaNumero)));

  if (selectErr) {
    return withCors(req, { error: selectErr.message || 'Erro ao buscar pagamento' }, 500);
  }

  const targets = paymentRowsForExtorno((rows || []) as PaymentRow[], enrollmentId, paymentId);
  if (!targets.length) {
    return withCors(req, { error: 'Pagamento não encontrado para esta matrícula/parcela.' }, 404);
  }

  const targetId = targets[0].id;
  const { data: paymentRow } = await supabase
    .from('student_finance_payments')
    .select('id, valor_pago, payment_method, data_pagamento')
    .eq('id', targetId)
    .maybeSingle();

  const ids = targets.map((t) => t.id);
  const { data: deleted, error: deleteErr } = await supabase
    .from('student_finance_payments')
    .delete()
    .in('id', ids)
    .select('id');

  if (deleteErr) {
    return withCors(req, { error: deleteErr.message || 'Erro ao estornar pagamento' }, 500);
  }
  if (!deleted?.length) {
    return withCors(req, { error: 'Nenhum registro foi removido (verifique permissões da API).' }, 404);
  }

  if (paymentRow) {
    await syncFinanceEstornoToCashbox(supabase, {
      paymentId: targetId,
      studentId,
      studentName: body.studentName || undefined,
      parcelaNumero: Math.trunc(Number(parcelaNumero)),
      valorPago: Number((paymentRow as { valor_pago?: number }).valor_pago),
      paymentMethod: (paymentRow as { payment_method?: string }).payment_method,
      dataPagamentoOriginal: (paymentRow as { data_pagamento?: string }).data_pagamento,
      requesterUserId: body.requesterUserId,
      enrollmentId,
    });
  }

  return withCors(req, { ok: true, deletedIds: deleted.map((d) => d.id) });
}

async function handleSyncBoletos(req: Request, supabaseUrl: string, supabaseKey: string, options: { days?: number; maxPending?: number }): Promise<Response> {
  const auth = requireStaff(req);
  if (!auth.ok && !isCronAuthorized(req)) {
    const fail = auth as { ok: false; status: number; body: { error: string } };
    return withCors(req, fail.body, fail.status);
  }
  const cfg = loadSantanderConfig({ requireChargeFields: true });
  if (!cfg.ok) {
    return withCors(req, { error: cfg.error }, 503);
  }
  const supabase = createClient(supabaseUrl, supabaseKey);
  try {
    const result = await syncPendingBoletoPaymentsWithBank(supabase, cfg.config, options);
    return withCors(req, { ok: true, ...result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return withCors(req, { ok: false, error: msg }, 502);
  }
}

/** Cron Vercel (GET) e staff (POST action) — reconcilia boletos com Santander. */
export async function GET(req: Request): Promise<Response> {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return withCors(req, { error: 'Supabase não configurado' }, 500);
  }
  const url = new URL(req.url);
  const days = url.searchParams.get('days');
  const maxPending = url.searchParams.get('maxPending');
  return handleSyncBoletos(req, supabaseUrl, supabaseKey, {
    days: days ? Number(days) : undefined,
    maxPending: maxPending ? Number(maxPending) : undefined,
  });
}

export async function POST(req: Request): Promise<Response> {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return withCors(req, { error: 'Supabase não configurado' }, 500);
  }

  let body: {
    action?: string;
    days?: number;
    maxPending?: number;
    enrollmentId?: string | null;
    studentId?: string;
    parcelaNumero?: number;
    valorPago?: number;
    dataPagamento?: string;
    valorParcela?: number;
    dataVencimento?: string;
    paymentMethod?: string;
    paymentId?: string | null;
    requesterUserId?: string | null;
    studentName?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return withCors(req, { error: 'Body JSON inválido' }, 400);
  }

  const isSyncAction = body.action === 'sincronizar-boletos';
  const isExtornoAction = body.action === 'extornar-baixa';

  // 1) Tenta autenticação JWT interna atual
  const auth = requireStaff(req);
  if (!auth.ok && !(isSyncAction && isCronAuthorized(req))) {
    // 2) Fallback seguro: token de sessão Supabase
    const staffBySupabase = await hasStaffRoleBySupabaseToken(req, supabaseUrl, supabaseKey);
    // 3) Fallback controlado para HostGator: valida requesterUserId no banco como staff
    const staffByRequesterUser = await hasStaffRoleByUserId(body.requesterUserId || undefined, supabaseUrl, supabaseKey);
    if (!staffBySupabase && !staffByRequesterUser) {
      const fail = auth as { ok: false; status: number; body: { error: string } };
      return withCors(req, fail.body, fail.status);
    }
  }

  if (isSyncAction) {
    return handleSyncBoletos(req, supabaseUrl, supabaseKey, {
      days: body.days,
      maxPending: body.maxPending,
    });
  }

  if (isExtornoAction) {
    return handleExtornarBaixa(req, supabaseUrl, supabaseKey, body);
  }

  const {
    enrollmentId,
    studentId,
    parcelaNumero,
    valorPago,
    dataPagamento,
    valorParcela,
    dataVencimento: dataVencimentoInformada,
    paymentMethod,
    requesterUserId,
  } = body;
  if (!studentId || parcelaNumero == null || valorPago == null || !dataPagamento || valorParcela == null) {
    return withCors(req, {
      error: 'Campos obrigatórios: studentId, parcelaNumero, valorPago, dataPagamento, valorParcela',
    }, 400);
  }

  const normalizedPaymentMethod = normalizeFinancePaymentMethod(paymentMethod);

  const supabase = createClient(supabaseUrl, supabaseKey);
  const fromClient = String(dataVencimentoInformada || '').slice(0, 10);
  let dataVencimento: string;

  if (isIsoDate(fromClient)) {
    // Preserva o vencimento exibido na parcela (inclui overrides/renegociação).
    dataVencimento = fromClient;
  } else if (enrollmentId) {
    const resolved = await resolveParcelaDataVencimento(supabase, enrollmentId, parcelaNumero);
    if (!resolved) {
      return withCors(req, { error: 'Não foi possível determinar o vencimento da parcela' }, 404);
    }
    dataVencimento = resolved;
  } else {
    const { data: student, error: stErr } = await supabase
      .from('students')
      .select('data_vencimento, dia_vencimento_parcelas')
      .eq('id', studentId)
      .maybeSingle();
    if (stErr || !student?.data_vencimento) {
      return withCors(req, { error: 'Aluno não encontrado' }, 404);
    }
    const primeiraData = String(student.data_vencimento).slice(0, 10);
    const diaVenc =
      student.dia_vencimento_parcelas != null ? Number(student.dia_vencimento_parcelas) : null;
    if (parcelaNumero === 0) {
      dataVencimento = primeiraData;
    } else {
      dataVencimento = computeParcelaDate(primeiraData, parcelaNumero - 1, diaVenc);
    }
  }

  const insertPayload: Record<string, unknown> = {
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor_parcela: Number(valorParcela),
    valor_pago: Number(valorPago),
    data_vencimento: dataVencimento,
    data_pagamento: String(dataPagamento).slice(0, 10),
    payment_method: normalizedPaymentMethod,
    baixa_origem: 'manual',
  };
  if (enrollmentId) insertPayload.enrollment_id = enrollmentId;

  // Buscar se o pagamento já existe para a mesma combinação
  let query = supabase
    .from('student_finance_payments')
    .select('id')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero);

  if (enrollmentId) {
    query = query.eq('enrollment_id', enrollmentId);
  } else {
    query = query.is('enrollment_id', null);
  }

  const { data: existingPayment } = await query.maybeSingle();

  let data, error;
  if (existingPayment?.id) {
    // Atualizar
    const res = await supabase
      .from('student_finance_payments')
      .update(insertPayload)
      .eq('id', existingPayment.id)
      .select('id, student_id, enrollment_id, parcela_numero, valor_pago, payment_method, data_pagamento')
      .single();
    data = res.data;
    error = res.error;
  } else {
    // Inserir novo
    const res = await supabase
      .from('student_finance_payments')
      .insert(insertPayload)
      .select('id, student_id, enrollment_id, parcela_numero, valor_pago, payment_method, data_pagamento')
      .single();
    data = res.data;
    error = res.error;
  }

  if (error) {
    return withCors(req, { error: error.message || 'Erro ao registrar baixa' }, 500);
  }

  const payment = data as {
    id: string;
    student_id: string;
    enrollment_id?: string | null;
    parcela_numero: number;
    valor_pago: number;
    payment_method?: string;
    data_pagamento: string;
  };

  await syncFinancePaymentToCashbox(supabase, {
    paymentId: payment.id,
    studentId: payment.student_id,
    parcelaNumero: payment.parcela_numero,
    valorPago: Number(valorPago),
    paymentMethod: String(payment.payment_method || normalizedPaymentMethod),
    baixaOrigem: 'manual',
    dataPagamento: String(dataPagamento).slice(0, 10),
    requesterUserId: requesterUserId || null,
    enrollmentId: payment.enrollment_id || enrollmentId || null,
  });

  await syncBoletoChargesAfterManualBaixa(
    supabase,
    studentId,
    enrollmentId || null,
    parcelaNumero,
    String(dataPagamento).slice(0, 10) + 'T12:00:00.000Z',
    Number(valorPago)
  );

  await syncPixChargesAfterManualBaixa(
    supabase,
    studentId,
    enrollmentId || null,
    parcelaNumero,
    String(dataPagamento).slice(0, 10) + 'T12:00:00.000Z',
    Number(valorPago)
  );

  return withCors(req, { ok: true, payment: data });
}

export async function OPTIONS(req: Request): Promise<Response> {
  const allowedOrigin = resolveCorsOrigin(req);
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    },
  });
}
