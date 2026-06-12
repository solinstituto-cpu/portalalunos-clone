/** Limites do pagador na API Hub de Cobrança Santander (boleto/PIX). */
export const SANTANDER_PAYER_ADDRESS_LIMITS = {
  name: 40,
  address: 40,
  neighborhood: 30,
  city: 20,
  state: 2,
} as const;

export function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function toSantanderAlphanumeric(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Texto de endereço aceito pelo Santander: sem acentos e truncado. */
export function safeSantanderAddressText(
  value: string | null | undefined,
  fallback: string,
  maxLen: number,
  options?: { alphanumericOnly?: boolean }
): string {
  const raw = stripAccents((value || '').trim() || fallback);
  const normalized = options?.alphanumericOnly ? toSantanderAlphanumeric(raw) : raw;
  const out = normalized.slice(0, maxLen).trim();
  if (out) return out;

  const fbRaw = stripAccents(fallback);
  const fb = options?.alphanumericOnly ? toSantanderAlphanumeric(fbRaw) : fbRaw;
  return fb.slice(0, maxLen).trim() || 'Centro';
}
