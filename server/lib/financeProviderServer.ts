import { isSantanderFinanceEnabled } from './santander/config.js';

export type ServerFinanceProvider = 'santander' | 'mercado_pago';

export function getServerFinanceProvider(): ServerFinanceProvider {
  if (isSantanderFinanceEnabled()) return 'santander';
  if ((process.env.MP_ACCESS_TOKEN || '').trim()) return 'mercado_pago';
  return 'santander';
}
