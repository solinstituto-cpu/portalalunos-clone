/**
 * Módulo financeiro (gestor financeiro alunos) está disponível apenas na
 * versão publicada no Vercel (ou no domínio principal drmschool.com.br que
 * aponta para o mesmo deploy). No HostGator/outros hosts o comportamento
 * do portal financeiro permanece o original (ClipEscola / mock).
 */
export function isVercelPortal(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host.includes('vercel.app') || host === 'drmschool.com.br';
}
