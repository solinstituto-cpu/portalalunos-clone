/**
 * API Vercel: gera cobrança PIX via Mercado Pago e registra em pix_charges.
 * POST /api/gerar-pix
 * Body: { userId?, enrollmentId, studentId, parcelaNumero, valor, studentName, studentEmail, dataVencimento }
 * Segurança: Origin; userId do JWT (Authorization) ou do body; studentId deve pertencer ao userId.
 */
import { createClient } from '@supabase/supabase-js';
import { getAuthPayload } from '../server/lib/requireAuth.js';
import { mirrorMercadoPagoBankCharge } from '../server/lib/mirrorMercadoPagoCharge.js';

const STAFF_ROLES = ['admin', 'funcionario', 'coordenador', 'secretaria', 'professor'];

const MP_API = 'https://api.mercadopago.com/v1/payments';

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://drmschool.com.br,https://portalalunos.vercel.app,http://localhost:5173,http://localhost:3000').split(',').map((o) => o.trim());

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.some((allowed) => origin === allowed || origin.startsWith(allowed.replace(/\/$/, '')));
}

export const config = {
  maxDuration: 30,
};

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Método não permitido' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const origin = req.headers.get('origin') || req.headers.get('referer');
  if (!isAllowedOrigin(origin)) {
    return new Response(JSON.stringify({ error: 'Origem não permitida' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const mpToken = process.env.MP_ACCESS_TOKEN;

  if (!supabaseUrl || !supabaseKey) {
    return new Response(JSON.stringify({ error: 'Supabase não configurado' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!mpToken) {
    return new Response(JSON.stringify({ error: 'Mercado Pago não configurado (MP_ACCESS_TOKEN)' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: {
    userId?: string;
    enrollmentId?: string;
    studentId: string;
    parcelaNumero: number;
    valor: number;
    studentName: string;
    studentEmail: string;
    dataVencimento?: string;
  };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Body JSON inválido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { userId: bodyUserId, enrollmentId, studentId, parcelaNumero, valor, studentName, studentEmail, dataVencimento } = body;
  if (!studentId || parcelaNumero == null || valor == null || !studentEmail) {
    return new Response(JSON.stringify({ error: 'Campos obrigatórios: studentId, parcelaNumero, valor, studentEmail' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const authPayload = getAuthPayload(req);
  const userId = (authPayload?.userId ?? (typeof bodyUserId === 'string' ? bodyUserId.trim() : '')).trim();
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Usuário não identificado (faça login ou envie userId)' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const amount = Number(valor);
  if (isNaN(amount) || amount <= 0) {
    return new Response(JSON.stringify({ error: 'Valor inválido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const description = `Parcela ${parcelaNumero} - ${studentName || 'Aluno'}`.slice(0, 255);

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: studentRow, error: studentError } = await supabase
    .from('students')
    .select('id, user_id')
    .eq('id', studentId)
    .maybeSingle();
  if (studentError || !studentRow) {
    return new Response(JSON.stringify({ error: 'Aluno não encontrado' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const studentUserId = (studentRow as { user_id?: string }).user_id;
  const isStaff = authPayload?.role && STAFF_ROLES.includes(String(authPayload.role).toLowerCase());
  const isOwner = studentUserId === userId.trim() || studentRow.id === userId.trim();
  if (!isStaff && !isOwner) {
    return new Response(JSON.stringify({ error: 'Sem permissão para gerar cobrança para este aluno' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let userCpf = '';
  if (studentUserId) {
    const { data: userRow } = await supabase
      .from('users')
      .select('cpf')
      .eq('id', studentUserId)
      .maybeSingle();
    userCpf = (userRow as any)?.cpf || '';
  }

  // Verificar se já existe cobrança PENDENTE para esta parcela
  const { data: existingList, error: existingError } = await supabase
    .from('pix_charges')
    .select('*')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero)
    .eq('enrollment_id', enrollmentId || null)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1);

  if (existingError) {
    console.error('Erro ao verificar cobranças PIX existentes:', existingError);
  }

  const existing = Array.isArray(existingList) && existingList.length > 0 ? (existingList[0] as any) : null;
  if (existing) {
    const now = new Date();
    const expires = existing.expires_at ? new Date(existing.expires_at as string) : null;
    if (expires && !Number.isNaN(expires.getTime()) && expires < now) {
      // Se a cobrança pendente já estiver vencida, marca como expirada e segue para criar uma nova
      await supabase
        .from('pix_charges')
        .update({ status: 'expired' })
        .eq('id', existing.id)
        .eq('status', 'pending');
    } else {
      // Reaproveita cobrança pendente ainda válida
      return new Response(
        JSON.stringify({
          qrCode: existing.qr_code || '',
          qrCodeText: existing.qr_code_text || '',
          expiresAt: existing.expires_at || null,
          txid: existing.txid || '',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
  }

  const nameParts = (studentName || 'Cliente').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Cliente';
  const lastName = nameParts.slice(1).join(' ') || ' ';
  const cpfClean = userCpf.replace(/\D/g, '');

  const payerObj: Record<string, unknown> = {
    email: studentEmail,
    first_name: firstName,
    last_name: lastName,
  };
  if (cpfClean.length >= 11) {
    payerObj.identification = { type: 'CPF', number: cpfClean.slice(0, 11) };
  }

  const mpBody = {
    transaction_amount: amount,
    description,
    payment_method_id: 'pix',
    payer: payerObj,
  };

  const idempotencyKey = crypto.randomUUID();
  const mpRes = await fetch(MP_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${mpToken}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(mpBody),
  });

  const mpData = await mpRes.json().catch(() => ({}));
  if (!mpRes.ok) {
    const msg = mpData.message || mpData.error || 'Erro ao criar cobrança PIX';
    return new Response(JSON.stringify({ error: msg, details: mpData }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const txid = String(mpData.id ?? '');
  const poi = mpData.point_of_interaction || {};
  const txData = poi.transaction_data || {};
  const qrCodeBase64 = txData.qr_code_base64 || '';
  const qrCodeText = txData.qr_code || '';
  const dateOfExpiration = mpData.date_of_expiration || null;

  const { error: insertError } = await supabase.from('pix_charges').insert({
    enrollment_id: enrollmentId || null,
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor: amount,
    data_vencimento: dataVencimento || null,
    txid: txid || null,
    qr_code: qrCodeBase64 || null,
    qr_code_text: qrCodeText || null,
    status: 'pending',
    expires_at: dateOfExpiration,
    gateway_response: mpData,
  });

  if (insertError) {
    return new Response(JSON.stringify({ error: 'Erro ao salvar cobrança', details: insertError.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  await mirrorMercadoPagoBankCharge({
    supabase,
    charge_type: 'pix',
    student_id: studentId,
    enrollment_id: enrollmentId || null,
    parcela_numero: parcelaNumero,
    valor: amount,
    data_vencimento: dataVencimento || null,
    provider_charge_id: txid || null,
    provider_txid: txid || null,
    request_payload: {
      transaction_amount: (mpBody as { transaction_amount?: number }).transaction_amount,
      description: (mpBody as { description?: string }).description,
      payment_method_id: (mpBody as { payment_method_id?: string }).payment_method_id,
    },
    response_payload: mpData as Record<string, unknown>,
  });

  return new Response(
    JSON.stringify({
      qrCode: qrCodeBase64,
      qrCodeText,
      expiresAt: dateOfExpiration,
      txid,
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
