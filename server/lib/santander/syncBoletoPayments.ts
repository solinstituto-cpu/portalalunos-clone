import type { SupabaseClient } from '@supabase/supabase-js';
import type { SantanderConfig } from './config.js';
import { getSantanderBankSlipDetail, listSantanderLiquidatedBankSlips } from './boletoStatus.js';
import { parseSantanderPaymentDate, settleBoletoChargeByBankRef } from '../financeSettlement.js';

export type SyncBoletoPaymentsResult = {
  checked: number;
  settled: number;
  alreadyPaid: number;
  notFound: number;
  errors: string[];
};

function dateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export async function syncPendingBoletoPaymentsWithBank(
  supabase: SupabaseClient,
  config: SantanderConfig,
  options: { days?: number; maxPending?: number } = {}
): Promise<SyncBoletoPaymentsResult> {
  const days = Math.min(Math.max(options.days ?? 30, 1), 120);
  const maxPending = Math.min(Math.max(options.maxPending ?? 200, 1), 500);
  const result: SyncBoletoPaymentsResult = {
    checked: 0,
    settled: 0,
    alreadyPaid: 0,
    notFound: 0,
    errors: [],
  };

  const paymentDateInitial = dateDaysAgo(days);
  const paymentDateFinal = new Date().toISOString().slice(0, 10);

  let liquidated: Awaited<ReturnType<typeof listSantanderLiquidatedBankSlips>> = [];
  try {
    liquidated = await listSantanderLiquidatedBankSlips(config, {
      paymentDateInitial,
      paymentDateFinal,
      limit: 500,
    });
  } catch (e) {
    result.errors.push(e instanceof Error ? e.message : String(e));
  }

  const settledRefs = new Set<string>();
  for (const slip of liquidated) {
    result.checked++;
    const paidAt = slip.paymentDate ? parseSantanderPaymentDate(slip.paymentDate) + 'T12:00:00.000Z' : new Date().toISOString();
    const res = await settleBoletoChargeByBankRef(supabase, slip.bankNumber, paidAt, slip.payedValue);
    if (res.ok) {
      settledRefs.add(slip.bankNumber);
      if (res.alreadyPaid) result.alreadyPaid++;
      else result.settled++;
    }
  }

  const { data: pendingRows, error: pendingErr } = await supabase
    .from('boleto_charges')
    .select('id, txid, created_at')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(maxPending);

  if (pendingErr) {
    result.errors.push(pendingErr.message);
    return result;
  }

  for (const row of pendingRows || []) {
    const txid = String((row as { txid?: string }).txid || '').trim();
    if (!txid || settledRefs.has(txid)) continue;

    result.checked++;
    try {
      const detail = await getSantanderBankSlipDetail(config, txid);
      if (!detail.paid || !detail.slip) {
        result.notFound++;
        continue;
      }
      const paidAt = detail.slip.paymentDate
        ? parseSantanderPaymentDate(detail.slip.paymentDate) + 'T12:00:00.000Z'
        : new Date().toISOString();
      const res = await settleBoletoChargeByBankRef(supabase, txid, paidAt, detail.slip.payedValue);
      if (res.ok) {
        if (res.alreadyPaid) result.alreadyPaid++;
        else result.settled++;
      } else {
        result.notFound++;
      }
    } catch (e) {
      result.errors.push(`txid ${txid}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return result;
}
