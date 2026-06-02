import { createClient } from '@supabase/supabase-js';
import { requireStaff, jsonResponse } from '../../server/lib/requireAuth.js';
import { generatePaymentLinkToken } from '../../server/lib/paymentLink.js';

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') return jsonResponse({ error: 'Método não permitido' }, 405);

  const auth = requireStaff(req);
  if (!auth.ok) return jsonResponse(auth.body, auth.status);

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return jsonResponse({ error: 'Supabase não configurado' }, 500);

  let body: {
    enrollmentId?: string | null;
    studentId?: string;
    parcelaNumero?: number;
    valor?: number;
    valorCheio?: number | null;
    desconto?: number | null;
    dataVencimento?: string | null;
    studentName?: string;
    studentEmail?: string;
    courseName?: string | null;
    expiresInDays?: number | null;
  };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }

  const studentId = String(body.studentId || '').trim();
  const studentEmail = String(body.studentEmail || '').trim();
  const parcelaNumero = Number(body.parcelaNumero);
  const valor = Number(body.valor);
  if (!studentId || !studentEmail || !Number.isFinite(parcelaNumero) || !Number.isFinite(valor) || valor <= 0) {
    return jsonResponse(
      { error: 'Campos obrigatórios: studentId, studentEmail, parcelaNumero, valor' },
      400
    );
  }

  const enrollmentId = body.enrollmentId ? String(body.enrollmentId).trim() : null;
  const token = generatePaymentLinkToken();
  const expiresInDays = Number(body.expiresInDays ?? 30);
  const expiresAt = Number.isFinite(expiresInDays) && expiresInDays > 0
    ? new Date(Date.now() + expiresInDays * 86400000).toISOString()
    : null;

  const supabase = createClient(supabaseUrl, supabaseKey);
  const payload = {
    token,
    enrollment_id: enrollmentId,
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor_cobranca: Math.round(valor * 100) / 100,
    valor_cheio: body.valorCheio != null ? Math.round(Number(body.valorCheio) * 100) / 100 : null,
    desconto: body.desconto != null ? Math.round(Number(body.desconto) * 100) / 100 : null,
    data_vencimento: body.dataVencimento ? String(body.dataVencimento) : null,
    course_name: body.courseName ? String(body.courseName) : null,
    student_display_name: body.studentName ? String(body.studentName) : null,
    student_email: studentEmail,
    created_by: auth.payload.userId || null,
    expires_at: expiresAt,
  };

  const { error } = await supabase.from('parcela_payment_links').insert(payload);
  if (error) return jsonResponse({ error: `Erro ao criar link: ${error.message}` }, 500);

  const appUrl = (process.env.PORTAL_PUBLIC_URL || process.env.VITE_APP_URL || 'https://portalalunos.vercel.app').replace(/\/+$/, '');
  const payUrl = `${appUrl}/pagar/${token}`;
  return jsonResponse({ ok: true, token, url: payUrl, expiresAt }, 200);
}
