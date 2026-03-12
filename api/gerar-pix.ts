/**
 * API Vercel: gera cobrança PIX via Mercado Pago e registra em pix_charges.
 * POST /api/gerar-pix
 * Body: { enrollmentId, studentId, parcelaNumero, valor, studentName, studentEmail, dataVencimento }
 */
import { createClient } from '@supabase/supabase-js';

const MP_API = 'https://api.mercadopago.com/v1/payments';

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

  const { enrollmentId, studentId, parcelaNumero, valor, studentName, studentEmail, dataVencimento } = body;
  if (!studentId || parcelaNumero == null || valor == null || !studentEmail) {
    return new Response(JSON.stringify({ error: 'Campos obrigatórios: studentId, parcelaNumero, valor, studentEmail' }), {
      status: 400,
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

  const mpBody = {
    transaction_amount: amount,
    description,
    payment_method_id: 'pix',
    payer: {
      email: studentEmail,
      first_name: (studentName || 'Cliente').split(' ')[0] || 'Cliente',
    },
  };

  const mpRes = await fetch(MP_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${mpToken}`,
      'Content-Type': 'application/json',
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
