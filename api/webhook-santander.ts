/**
 * Webhook Santander (PIX + boleto — Hub de Cobrança).
 * POST /api/webhook-santander
 * Cadastre esta URL no workspace com bankSlipBillingWebhookActive e pixBillingWebhookActive.
 */
import { createClient } from '@supabase/supabase-js';
import { loadSantanderConfig } from '../server/lib/santander/config.js';
import { insertBankWebhookEvent } from '../server/lib/bankChargesDb.js';
import {
  parseSantanderPaymentDate,
  settleBoletoChargeByBankRef,
  settlePixChargeByTxid,
} from '../server/lib/financeSettlement.js';
import {
  collectLegacyPixTxids,
  extractSantanderPaymentNotifications,
} from '../server/lib/santander/webhookParse.js';

export const config = {
  maxDuration: 30,
};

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
        return new Response(JSON.stringify({ received: false }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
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
    event_type:
      typeof payload.type === 'string'
        ? payload.type
        : typeof payload.event === 'string'
          ? payload.event
          : typeof payload.function === 'string'
            ? payload.function
            : null,
    signature_valid: true,
    payload,
    headers: headersObj,
  });

  const notifications = extractSantanderPaymentNotifications(payload);
  for (const note of notifications) {
    const paidAt = note.paymentDate
      ? `${parseSantanderPaymentDate(note.paymentDate)}T12:00:00.000Z`
      : new Date().toISOString();

    if (note.bankNumber) {
      await settleBoletoChargeByBankRef(supabase, note.bankNumber, paidAt, note.payedValue || undefined);
    }

    if (note.txId) {
      const pixRes = await settlePixChargeByTxid(supabase, note.txId, paidAt, note.payedValue || undefined);
      if (!pixRes.ok && note.bankNumber) {
        await settleBoletoChargeByBankRef(supabase, note.txId, paidAt, note.payedValue || undefined);
      }
    }
  }

  const legacyTxids = collectLegacyPixTxids(payload);
  const now = new Date().toISOString();
  for (const txid of legacyTxids) {
    await settlePixChargeByTxid(supabase, txid, now);
  }

  return ok();
}
