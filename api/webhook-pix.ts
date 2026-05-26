/**
 * Webhook Mercado Pago: confirma pagamento PIX e dá baixa na parcela.
 * POST /api/webhook-pix
 * Configurar no painel MP: https://drmschool.com.br/api/webhook-pix (ou sua URL)
 */
import { createClient } from '@supabase/supabase-js';
import { markMercadoPagoBankChargePaid } from '../server/lib/bankChargesDb.js';

export const config = {
  maxDuration: 30,
};

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ received: false }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  let payload: { type?: string; data?: { id?: string } };
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  const paymentId = payload.data?.id;
  if (!paymentId) {
    return new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const mpToken = process.env.MP_ACCESS_TOKEN;
  let paymentMethod = 'pix';
  if (mpToken) {
    const payRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${mpToken}` },
    });
    const pay = await payRes.json().catch(() => ({}));
    if (pay.status !== 'approved') {
      return new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    paymentMethod = (pay.payment_method_id || pay.payment_type_id || '').toLowerCase();
  }

  const table = paymentMethod.includes('bol') || paymentMethod === 'boleto' ? 'boleto_charges' : 'pix_charges';
  const { data: charge, error: fetchError } = await supabase
    .from(table)
    .select('id, student_id, enrollment_id, parcela_numero, valor, data_vencimento')
    .eq('txid', String(paymentId))
    .eq('status', 'pending')
    .maybeSingle();

  if (fetchError || !charge) {
    return new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  const now = new Date().toISOString();
  await supabase
    .from(table)
    .update({ status: 'paid', paid_at: now })
    .eq('id', charge.id);

  await markMercadoPagoBankChargePaid(supabase, String(paymentId), now);

  const dataVencimento = charge.data_vencimento || '';
  const paymentRow = {
    student_id: charge.student_id,
    enrollment_id: charge.enrollment_id || undefined,
    parcela_numero: charge.parcela_numero,
    valor_parcela: Number(charge.valor),
    valor_pago: Number(charge.valor),
    data_vencimento: dataVencimento.slice(0, 10),
    data_pagamento: now.slice(0, 10),
  };

  await supabase
    .from('student_finance_payments')
    .upsert(
      {
        student_id: paymentRow.student_id,
        enrollment_id: paymentRow.enrollment_id ?? null,
        parcela_numero: paymentRow.parcela_numero,
        valor_parcela: paymentRow.valor_parcela,
        valor_pago: paymentRow.valor_pago,
        data_vencimento: paymentRow.data_vencimento,
        data_pagamento: paymentRow.data_pagamento,
      },
      { onConflict: 'student_id,enrollment_id,parcela_numero' }
    );

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
