/**
 * Provedor de cobrança no cliente (padrão: Santander).
 */
export type ClientFinanceProvider = 'mercado_pago' | 'santander';

export function getClientFinanceProvider(): ClientFinanceProvider {
  const v = (import.meta.env.VITE_FINANCE_PROVIDER as string | undefined)?.trim().toLowerCase();
  if (v === 'mercado_pago') return 'mercado_pago';
  return 'santander';
}
