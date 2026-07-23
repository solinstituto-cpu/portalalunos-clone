/**
 * Webhook Mercado Pago: confirma pagamento PIX e dá baixa na parcela.
 * POST /api/webhook-pix
 * Configurar no painel MP: https://drmschool.com.br/api/webhook-pix (ou sua URL)
 */
import { createClient } from '@supabase/supabase-js';
import { settleBoletoChargeRecord, settlePixChargeRecord } from '../server/lib/financeSettlement.js';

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
    .select('id, student_id, enrollment_id, parcela_numero, valor, data_vencimento, status, txid')
    .eq('txid', String(paymentId))
    .eq('status', 'pending')
    .maybeSingle();

  if (fetchError || !charge) {
    return new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  const now = new Date().toISOString();
  if (table === 'boleto_charges') {
    await settleBoletoChargeRecord(supabase, charge as any, now, Number(charge.valor), 'mercado_pago');
  } else {
    await settlePixChargeRecord(supabase, charge as any, now, Number(charge.valor));
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
