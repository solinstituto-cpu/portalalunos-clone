/**
 * Webhook Santander (PIX cobrança / emissão).
 * POST /api/webhook-santander
 * Cadastre esta URL no workspace ou produto PIX do portal Santander.
 */
import { createClient } from '@supabase/supabase-js';
import { loadSantanderConfig } from '../server/lib/santander/config.js';
import { insertBankWebhookEvent, markSantanderBankChargePaid } from '../server/lib/bankChargesDb.js';

export const config = {
  maxDuration: 30,
};

function collectTxids(payload: Record<string, unknown>): string[] {
  const ids = new Set<string>();
  const push = (v: unknown) => {
    if (typeof v === 'string' && v.trim()) ids.add(v.trim());
  };

  push(payload.txid);
  push(payload.txId);

  const pix = payload.pix;
  if (Array.isArray(pix)) {
    for (const item of pix) {
      if (item && typeof item === 'object') {
        push((item as { txid?: string }).txid);
      }
    }
  }

  const data = payload.data;
  if (data && typeof data === 'object') {
    push((data as { txid?: string }).txid);
  }

  return [...ids];
}

export async function POST(req: Request): Promise<Response> {
  const ok = () =>
    new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return ok();

  let payload: Record<string, unknown> = {};
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return ok();
  }

  const headersObj: Record<string, string> = {};
  req.headers.forEach((v, k) => {
    headersObj[k] = v;
  });

  const cfg = loadSantanderConfig();
  if (cfg.ok && cfg.config.webhookSecret) {
    const sig =
      req.headers.get('x-webhook-signature') ||
      req.headers.get('x-santander-signature') ||
      req.headers.get('authorization') ||
      '';
    if (sig !== cfg.config.webhookSecret) {
      console.warn('[webhook-santander] Assinatura inválida ou ausente');
      if (process.env.SANTANDER_WEBHOOK_STRICT === 'true') {
        return new Response(JSON.stringify({ received: false }), { status: 401, headers: { 'Content-Type': 'application/json' } });
      }
    }
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const eventId =
    (typeof payload.id === 'string' && payload.id) ||
    (typeof payload.eventId === 'string' && payload.eventId) ||
    null;

  await insertBankWebhookEvent(supabase, {
    provider: 'santander',
    event_id: eventId,
    event_type: typeof payload.type === 'string' ? payload.type : typeof payload.event === 'string' ? payload.event : null,
    signature_valid: true,
    payload,
    headers: headersObj,
  });

  const txids = collectTxids(payload);
  if (txids.length === 0) return ok();

  const now = new Date().toISOString();

  for (const txid of txids) {
    const { data: charge, error: fetchError } = await supabase
      .from('pix_charges')
      .select('id, student_id, enrollment_id, parcela_numero, valor, data_vencimento, status')
      .eq('txid', txid)
      .maybeSingle();

    if (fetchError || !charge || charge.status === 'paid') continue;

    await supabase.from('pix_charges').update({ status: 'paid', paid_at: now }).eq('id', charge.id);

    await markSantanderBankChargePaid(supabase, txid, now);

    const dataVencimento = charge.data_vencimento || '';
    let payQuery = supabase
      .from('student_finance_payments')
      .select('id')
      .eq('student_id', charge.student_id)
      .eq('parcela_numero', charge.parcela_numero);
    if (charge.enrollment_id) {
      payQuery = payQuery.eq('enrollment_id', charge.enrollment_id);
    } else {
      payQuery = payQuery.is('enrollment_id', null);
    }
    const { data: existing } = await payQuery.maybeSingle();

    if (!existing) {
      await supabase.from('student_finance_payments').insert({
        student_id: charge.student_id,
        enrollment_id: charge.enrollment_id ?? null,
        parcela_numero: charge.parcela_numero,
        valor_parcela: Number(charge.valor),
        valor_pago: Number(charge.valor),
        data_vencimento: String(dataVencimento).slice(0, 10),
        data_pagamento: now.slice(0, 10),
      });
    }
  }

  return ok();
}
