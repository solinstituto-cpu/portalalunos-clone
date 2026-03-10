/**
 * Módulo financeiro (gestor financeiro alunos) está disponível apenas na
 * versão publicada no Vercel. No Hostinger/outros hosts o comportamento
 * do portal financeiro permanece o original (ClipEscola / mock).
 */
export function isVercelPortal(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.includes('vercel.app');
}
