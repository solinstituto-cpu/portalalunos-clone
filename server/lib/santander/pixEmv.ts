/**
 * Payload EMV BR Code (Pix copia e cola).
 * Pix dinâmico carrega URL no payload (com `.`, `/`, `-`). Mantemos a validação propositalmente
 * permissiva: começa com `000201` e tem comprimento mínimo. O cliente Pix do banco faz a checagem final.
 */
export function isPixEmvCopiaECola(text: string): boolean {
  const t = text.trim();
  if (!t.startsWith('000201')) return false;
  if (t.length < 80 || t.length > 2048) return false;
  if (/\s/.test(t)) return false;
  return true;
}

export function extractPixEmvFromPayload(parsed: Record<string, unknown>): string {
  const bs = (parsed.bankslipData || parsed.bankSlipData) as Record<string, unknown> | undefined;
  const candidates = [
    parsed.pixCopiaECola,
    parsed.pix_copia_ecola,
    parsed.emv,
    parsed.emvCode,
    parsed.qrCodePix,
    parsed.qr_code_pix,
    parsed.copyPaste,
    parsed.brCode,
    bs?.pixCopiaECola,
    bs?.emv,
    bs?.qrCodePix,
    bs?.qr_code_pix,
  ];
  for (const c of candidates) {
    const s = String(c || '').trim();
    if (isPixEmvCopiaECola(s)) return s;
  }
  return '';
}

export function buildSantanderBillId(
  parsed: Record<string, unknown>,
  covenantCode: string,
  bankNumber: string
): string {
  const direct = [parsed.billId, parsed.bill_id, parsed.id].find((v) => typeof v === 'string' && String(v).includes('.'));
  if (direct) return String(direct).trim();
  const cov = String(parsed.covenantCode || covenantCode).trim();
  const bn = String(parsed.bankNumber || bankNumber).trim();
  if (cov && bn) return `${cov}.${bn}`;
  return '';
}
