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

/** Texto de endereço aceito pelo Santander: sem acentos e truncado. */
export function safeSantanderAddressText(
  value: string | null | undefined,
  fallback: string,
  maxLen: number
): string {
  const raw = stripAccents((value || '').trim() || fallback);
  const out = raw.slice(0, maxLen).trim();
  return out || stripAccents(fallback).slice(0, maxLen);
}
