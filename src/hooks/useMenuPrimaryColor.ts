/**
 * Hook para cor do menu/início do portal.
 * Lê do cache (localStorage) na inicialização para evitar flash,
 * depois atualiza com getSchoolSettings().
 */
import { useState, useEffect } from 'react';
import { getCachedMenuPrimary } from '../lib/menuColor';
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

  return color;
}
