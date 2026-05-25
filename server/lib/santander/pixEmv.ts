/**
 * Payload EMV BR Code (Pix copia e cola) válido para apps de pagamento.
 * Pix dinâmico carrega URL do payload (com `.`, `/`, `-`, `+`) — só rejeita espaços e quebra de linha.
 */
export function isPixEmvCopiaECola(text: string): boolean {
  const t = text.trim();
  if (!t.startsWith('000201')) return false;
  if (t.length < 80 || t.length > 1024) return false;
  if (/\s/.test(t)) return false;
  return /^[\x20-\x7E]+$/.test(t);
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
