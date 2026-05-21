/**
 * API Vercel: gera boleto via Mercado Pago (bolbradesco) e registra em boleto_charges.
 * POST /api/gerar-boleto
 * Body: { userId?, enrollmentId, studentId, parcelaNumero, valor, ... }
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

function onlyDigits(s: string): string {
  return (s || '').replace(/\D/g, '');
}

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
  const useSantander = (process.env.FINANCE_PROVIDER || 'santander').trim().toLowerCase() !== 'mercado_pago';
  if (useSantander && !(process.env.MP_ACCESS_TOKEN || '').trim()) {
    return new Response(
      JSON.stringify({
        error:
          'Boleto via Santander ainda não implementado. No portal, adicione o produto "Emissão de Boletos (sandbox)" e informe o convênio. PIX já funciona com a app PixGerar.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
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
    studentCpf?: string;
    dataVencimento?: string;
    zipCode?: string;
    streetName?: string;
    streetNumber?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
  };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Body JSON inválido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const {
    userId,
    enrollmentId,
    studentId,
    parcelaNumero,
    valor,
    studentName,
    studentEmail,
    studentCpf,
    dataVencimento,
    zipCode,
    streetName,
    streetNumber,
    neighborhood,
    city,
    state,
  } = body;

  if (!studentId || parcelaNumero == null || valor == null || !studentEmail) {
    return new Response(JSON.stringify({ error: 'Campos obrigatórios: studentId, parcelaNumero, valor, studentEmail' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const authPayload = getAuthPayload(req);
  const effectiveUserId = (authPayload?.userId ?? (typeof userId === 'string' ? userId.trim() : '')).trim();
  if (!effectiveUserId) {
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
  const nameParts = (studentName || 'Cliente').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Cliente';
  const lastName = nameParts.slice(1).join(' ') || ' ';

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
  const isOwner = studentUserId === effectiveUserId || studentRow.id === effectiveUserId;
  if (!isStaff && !isOwner) {
    return new Response(JSON.stringify({ error: 'Sem permissão para gerar boleto para este aluno' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let userRow: Record<string, any> | null = null;
  if (studentUserId) {
    const { data } = await supabase
      .from('users')
      .select('cpf, address, street_number, complement, neighborhood, city, state, zip_code')
      .eq('id', studentUserId)
      .maybeSingle();
    userRow = data as Record<string, any> | null;
  }

  const cpf = onlyDigits(studentCpf || userRow?.cpf || '');
  const payer: Record<string, unknown> = {
    email: studentEmail,
    first_name: firstName,
    last_name: lastName,
  };
  if (cpf.length >= 11) {
    payer.identification = { type: 'CPF', number: cpf.slice(0, 11) };
  }

  const zip = onlyDigits(zipCode || userRow?.zip_code || '');
  payer.address = {
    zip_code: zip.slice(0, 8) || '00000000',
    street_name: streetName || userRow?.address || 'Não informado',
    street_number: String(streetNumber || userRow?.street_number || 'S/N').slice(0, 20),
    neighborhood: neighborhood || userRow?.neighborhood || 'Não informado',
    city: city || userRow?.city || 'Não informado',
    federal_unit: ((state || userRow?.state || 'SP') as string).slice(0, 2),
  };

  const { data: existingList } = await supabase
    .from('boleto_charges')
    .select('id, txid, digitable_line, pdf_url, status')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero)
    .eq('enrollment_id', enrollmentId || null)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1);

  const existing = Array.isArray(existingList) && existingList.length > 0 ? existingList[0] : null;
  if (existing) {
    return new Response(
      JSON.stringify({
        txid: (existing as { txid?: string }).txid,
        digitableLine: (existing as { digitable_line?: string }).digitable_line || '',
        pdfUrl: (existing as { pdf_url?: string }).pdf_url || '',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const now = new Date();
  const minExpDate = new Date(now);
  minExpDate.setDate(minExpDate.getDate() + 1);
  const maxExpDate = new Date(now);
  maxExpDate.setDate(maxExpDate.getDate() + 28);

  let expDate: Date;
  if (dataVencimento) {
    const requested = new Date(dataVencimento + 'T23:59:59');
    if (requested < minExpDate) {
      expDate = minExpDate;
    } else if (requested > maxExpDate) {
      expDate = maxExpDate;
    } else {
      expDate = requested;
    }
  } else {
    expDate = new Date(now);
    expDate.setDate(expDate.getDate() + 3);
  }

  const yyyy = expDate.getFullYear();
  const mmStr = String(expDate.getMonth() + 1).padStart(2, '0');
  const dd = String(expDate.getDate()).padStart(2, '0');
  const expirationDate = `${yyyy}-${mmStr}-${dd}T23:59:59.000-03:00`;

  const mpBody: Record<string, unknown> = {
    transaction_amount: amount,
    description,
    payment_method_id: 'bolbradesco',
    payer,
  };
  if (expirationDate) mpBody.date_of_expiration = expirationDate;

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
    const msg = mpData.message || mpData.error || 'Erro ao gerar boleto';
    return new Response(JSON.stringify({ error: msg, details: mpData }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const txid = String(mpData.id ?? '');
  const transactionDetails = mpData.transaction_details || {};
  const externalResourceUrl = transactionDetails.external_resource_url || mpData.external_resource_url || '';
  const barcode = mpData.barcode?.content || null;
  const digitableLine = (mpData.transaction_details?.bank_transfer_id ?? mpData.barcode?.content ?? mpData.additional_info?.barcode?.content ?? '') || '';

  const { error: insertError } = await supabase.from('boleto_charges').insert({
    enrollment_id: enrollmentId || null,
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor: amount,
    data_vencimento: dataVencimento || null,
    txid: txid || null,
    barcode,
    digitable_line: digitableLine || (barcode ?? null),
    pdf_url: externalResourceUrl || null,
    status: 'pending',
    expires_at: dataVencimento ? new Date(dataVencimento + 'T23:59:59').toISOString() : null,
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
    charge_type: 'boleto',
    student_id: studentId,
    enrollment_id: enrollmentId || null,
    parcela_numero: parcelaNumero,
    valor: amount,
    data_vencimento: dataVencimento || null,
    provider_charge_id: txid || null,
    provider_txid: txid || null,
    barcode: barcode ? String(barcode) : null,
    digitable_line: (digitableLine || (barcode ? String(barcode) : '')) || null,
    pdf_url: externalResourceUrl || null,
    request_payload: {
      transaction_amount: (mpBody as { transaction_amount?: number }).transaction_amount,
      description: (mpBody as { description?: string }).description,
      payment_method_id: (mpBody as { payment_method_id?: string }).payment_method_id,
      date_of_expiration: (mpBody as { date_of_expiration?: string }).date_of_expiration,
    },
    response_payload: mpData as Record<string, unknown>,
  });

  return new Response(
    JSON.stringify({
      txid,
      digitableLine: digitableLine || barcode || '',
      pdfUrl: externalResourceUrl || null,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}
