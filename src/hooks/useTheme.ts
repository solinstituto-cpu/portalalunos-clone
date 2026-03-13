/**
 * Hook de tema - usa ThemeContext para garantir tema unificado em todos os módulos
 * (Gestão, Secretaria, Financeiro). Alterar em qualquer lugar altera em todos.
 */
import { useContext } from 'react';
import { ThemeContext } from '../contexts/ThemeContext';

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return {
    theme: context.theme,
    isDark: context.isDark,
    setTheme: context.setTheme,
    toggleTheme: context.toggleTheme,
  };
}
