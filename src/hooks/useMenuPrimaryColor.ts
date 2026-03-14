/**
 * Hook para cor do menu/início do portal.
 * Lê do cache (localStorage) na inicialização para evitar flash,
 * depois atualiza com getSchoolSettings().
 * Define variáveis CSS --menu-primary, --menu-primary-light, --menu-primary-hover para uso em botões.
 */
import { useState, useEffect } from 'react';
import { getCachedMenuPrimary, hexToRgba, darkenHex } from '../lib/menuColor';
import { getSchoolSettings } from '../features/documentos/services/documentService';

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

export function useMenuPrimaryColor(): string {
  const [color, setColor] = useState<string>(() => {
    const cached = getCachedMenuPrimary();
    return cached ?? '#ea580c';
  });

  useEffect(() => {
    getSchoolSettings().then((s) => {
      const hex = s?.login_primary_color?.trim();
      if (hex && HEX_COLOR.test(hex)) {
        try {
          localStorage.setItem('school_login_primary_color', hex);
        } catch {}
        setColor(hex);
      }
    }).catch(() => {});
  }, []);

  // Definir variáveis CSS para botões e acentos em todos os módulos
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--menu-primary', color);
    root.style.setProperty('--menu-primary-light', hexToRgba(color, 0.15));
    root.style.setProperty('--menu-primary-light-hover', hexToRgba(color, 0.25));
    root.style.setProperty('--menu-primary-hover', darkenHex(color, 0.1));
  }, [color]);

  return color;
}
