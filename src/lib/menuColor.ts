/**
 * Cor do menu e início do portal (Gestão, Secretaria, Financeiro).
 * Definida em Configurações da Escola (login_primary_color).
 * Cache em localStorage para carregamento imediato sem flash.
 */

export const STORAGE_MENU_PRIMARY = 'school_login_primary_color';
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
export const DEFAULT_MENU_COLOR = '#ea580c';

export function getCachedMenuPrimary(): string | null {
  try {
    const c = localStorage.getItem(STORAGE_MENU_PRIMARY);
    return c && HEX_COLOR.test(c) ? c : null;
  } catch {
    return null;
  }
}

export function hexToRgba(hex: string, alpha: number): string {
  const num = parseInt(hex.slice(1), 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
