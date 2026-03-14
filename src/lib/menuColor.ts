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

/** Escurece uma cor hex para hover (amount 0–1, ex: 0.1 = 10% mais escuro) */
export function darkenHex(hex: string, amount: number): string {
  const num = parseInt(hex.slice(1), 16);
  let r = (num >> 16) & 255;
  let g = (num >> 8) & 255;
  let b = num & 255;
  r = Math.max(0, Math.floor(r * (1 - amount)));
  g = Math.max(0, Math.floor(g * (1 - amount)));
  b = Math.max(0, Math.floor(b * (1 - amount)));
  return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
}
