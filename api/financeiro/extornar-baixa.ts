/**
 * POST /api/financeiro/extornar-baixa
 * Body: { enrollmentId?, studentId, parcelaNumero, requesterUserId? }
 * Remove baixa manual de student_finance_payments (service_role).
 */
import { createClient } from '@supabase/supabase-js';
import { requireStaff } from '../../server/lib/requireAuth.js';

const STAFF_ROLES = ['admin', 'funcionario', 'coordenador', 'secretaria', 'professor'];
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ||
  'https://drmschool.com.br,https://portalalunos.vercel.app,https://solinstituto.com.br,https://www.solinstituto.com.br,http://localhost:5173,http://localhost:3000'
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

function pickPaymentRow(
  rows: { id: string; enrollment_id?: string | null }[],
  enrollmentId?: string | null
): { id: string; enrollment_id?: string | null } | null {
  if (!rows.length) return null;
  if (enrollmentId) {
    const exact = rows.find((r) => r.enrollment_id === enrollmentId);
    if (exact) return exact;
    const legacy = rows.find((r) => !r.enrollment_id);
    if (legacy) return legacy;
  }
  if (rows.length === 1) return rows[0];
  return null;
}

export async function POST(req: Request): Promise<Response> {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return withCors(req, { error: 'Supabase não configurado' }, 500);
  }

  let body: {
    enrollmentId?: string | null;
    studentId?: string;
    parcelaNumero?: number;
    requesterUserId?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return withCors(req, { error: 'Body JSON inválido' }, 400);
  }

  const auth = requireStaff(req);
  if (!auth.ok) {
    const staffBySupabase = await hasStaffRoleBySupabaseToken(req, supabaseUrl, supabaseKey);
    const staffByRequesterUser = await hasStaffRoleByUserId(body.requesterUserId || undefined, supabaseUrl, supabaseKey);
    if (!staffBySupabase && !staffByRequesterUser) {
      const fail = auth as { ok: false; status: number; body: { error: string } };
      return withCors(req, fail.body, fail.status);
    }
  }

  const studentId = (body.studentId || '').trim();
  const parcelaNumero = body.parcelaNumero;
  const enrollmentId = body.enrollmentId?.trim() || null;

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

  const target = pickPaymentRow((rows || []) as { id: string; enrollment_id?: string | null }[], enrollmentId);
  if (!target) {
    return withCors(req, { error: 'Pagamento não encontrado para esta matrícula/parcela.' }, 404);
  }

  const { data: deleted, error: deleteErr } = await supabase
    .from('student_finance_payments')
    .delete()
    .eq('id', target.id)
    .select('id');

  if (deleteErr) {
    return withCors(req, { error: deleteErr.message || 'Erro ao estornar pagamento' }, 500);
  }
  if (!deleted?.length) {
    return withCors(req, { error: 'Nenhum registro foi removido.' }, 404);
  }

  return withCors(req, { ok: true, deletedId: target.id });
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
