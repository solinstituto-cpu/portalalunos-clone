/**
 * POST /api/financeiro/dar-baixa
 * Body: { enrollmentId, studentId, parcelaNumero, valorPago, dataPagamento, valorParcela }
 * Requer: Authorization Bearer (JWT) com role de staff (admin, funcionario, coordenador, etc.).
 */
import { createClient } from '@supabase/supabase-js';
import { requireStaff, jsonResponse } from '../../server/lib/requireAuth.js';

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T12:00:00');
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido' }, 405);
  }

  const auth = requireStaff(req);
  if (!auth.ok) {
    const fail = auth as { ok: false; status: number; body: { error: string } };
    return jsonResponse(fail.body, fail.status);
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return jsonResponse({ error: 'Supabase não configurado' }, 500);
  }

  let body: {
    enrollmentId?: string;
    studentId: string;
    parcelaNumero: number;
    valorPago: number;
    dataPagamento: string;
    valorParcela: number;
  };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }

  const { enrollmentId, studentId, parcelaNumero, valorPago, dataPagamento, valorParcela } = body;
  if (!studentId || parcelaNumero == null || valorPago == null || !dataPagamento || valorParcela == null) {
    return jsonResponse({
      error: 'Campos obrigatórios: studentId, parcelaNumero, valorPago, dataPagamento, valorParcela',
    }, 400);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  let dataVencimento: string;

  if (enrollmentId) {
    const { data: enrollment, error: enErr } = await supabase
      .from('student_enrollments')
      .select('data_vencimento')
      .eq('id', enrollmentId)
      .maybeSingle();
    if (enErr || !enrollment?.data_vencimento) {
      return jsonResponse({ error: 'Matrícula não encontrada' }, 404);
    }
    const primeiraData = String(enrollment.data_vencimento).slice(0, 10);
    dataVencimento = addMonths(primeiraData, parcelaNumero - 1);
  } else {
    const { data: student, error: stErr } = await supabase
      .from('students')
      .select('data_vencimento')
      .eq('id', studentId)
      .maybeSingle();
    if (stErr || !student?.data_vencimento) {
      return jsonResponse({ error: 'Aluno não encontrado' }, 404);
    }
    const primeiraData = String(student.data_vencimento).slice(0, 10);
    dataVencimento = addMonths(primeiraData, parcelaNumero - 1);
  }

  const insertPayload: Record<string, unknown> = {
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor_parcela: Number(valorParcela),
    valor_pago: Number(valorPago),
    data_vencimento: dataVencimento,
    data_pagamento: String(dataPagamento).slice(0, 10),
  };
  if (enrollmentId) insertPayload.enrollment_id = enrollmentId;

  const { data, error } = await supabase
    .from('student_finance_payments')
    .insert(insertPayload)
    .select()
    .single();

  if (error) {
    return jsonResponse({ error: error.message || 'Erro ao registrar baixa' }, 500);
  }
  return jsonResponse({ ok: true, payment: data });
}
