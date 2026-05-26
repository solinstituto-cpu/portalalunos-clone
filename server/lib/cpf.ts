/**
 * Utilitários de CPF (validação e formatação).
 * Validação completa com dígitos verificadores — Santander em produção
 * rejeita CPF inválido (errorCode 1001) mesmo quando tem 11 dígitos.
 */
export function onlyCpfDigits(raw: string | null | undefined): string {
  return (raw || '').replace(/\D/g, '').slice(0, 11);
}

/**
 * Retorna `true` se for um CPF válido pelo cálculo de DV.
 * Rejeita CPFs com 11 dígitos repetidos (00000000000, 11111111111, …)
 * porque a Receita também rejeita esses casos.
 */
export function isValidCpf(raw: string | null | undefined): boolean {
  const digits = onlyCpfDigits(raw);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const nums = digits.split('').map(Number);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += nums[i] * (10 - i);
  let dv1 = (sum * 10) % 11;
  if (dv1 === 10) dv1 = 0;
  if (dv1 !== nums[9]) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += nums[i] * (11 - i);
  let dv2 = (sum * 10) % 11;
  if (dv2 === 10) dv2 = 0;
  if (dv2 !== nums[10]) return false;

  return true;
}
