/**
 * Provedor de cobrança exibido no cliente (Mercado Pago por padrão).
 * Santander só entra após credenciais e `VITE_FINANCE_PROVIDER=santander`.
 */
export type ClientFinanceProvider = 'mercado_pago' | 'santander';

export function getClientFinanceProvider(): ClientFinanceProvider {
  const v = (import.meta.env.VITE_FINANCE_PROVIDER as string | undefined)?.trim().toLowerCase();
  return v === 'santander' ? 'santander' : 'mercado_pago';
}
