import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

type ThemeType = 'dark' | 'light';

interface ThemeContextType {
  theme: ThemeType;
  isDark: boolean;
  setTheme: (theme: ThemeType) => void;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeType>(() => {
    const stored = localStorage.getItem('portal_theme');
    return (stored === 'light' || stored === 'dark') ? stored : 'light';
  });

  useEffect(() => {
    localStorage.setItem('portal_theme', theme);
  }, [theme]);

  const setTheme = (newTheme: ThemeType) => {
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    setThemeState(current => current === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// Classes CSS para cada tema
export const themeClasses = {
  dark: {
    // Layout
    background: 'bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900',
    sidebar: 'bg-white/10 backdrop-blur-xl border-white/10',
    header: 'bg-white/5 backdrop-blur-xl border-white/10',
    card: 'bg-white/10 backdrop-blur-xl border-white/20',
    cardHover: 'hover:bg-white/20',
    
    // Texto
    textPrimary: 'text-white',
    textSecondary: 'text-blue-300',
    textMuted: 'text-blue-400',
    
    // Botões
    buttonPrimary: 'bg-blue-500/30 text-blue-200 hover:bg-blue-500/50',
    buttonSecondary: 'bg-white/10 text-blue-200 hover:bg-white/20',
    
    // Inputs
    input: 'bg-white/10 border-white/20 text-white placeholder-blue-400',
    
    // Menu ativo/inativo
    menuActive: 'bg-white/20 text-white shadow-lg',
    menuInactive: 'text-blue-200 hover:bg-white/10 hover:text-white',
    
    // Loading
    loadingSpinner: 'border-blue-400',
    
    // Progresso
    progressBg: 'bg-white/10',
  },
  light: {
    // Layout
    background: 'bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50',
    sidebar: 'bg-white border-orange-200 shadow-lg',
    header: 'bg-white/90 backdrop-blur border-orange-200 shadow-sm',
    card: 'bg-white border-orange-100 shadow-md',
    cardHover: 'hover:shadow-xl',
    
    // Texto
    textPrimary: 'text-gray-900',
    textSecondary: 'text-orange-700',
    textMuted: 'text-gray-600',
    
    // Botões
    buttonPrimary: 'bg-orange-500 text-white hover:bg-orange-600',
    buttonSecondary: 'bg-orange-100 text-orange-700 hover:bg-orange-200',
    
    // Inputs
    input: 'bg-white border-orange-200 text-gray-900 placeholder-gray-400',
    
    // Menu ativo/inativo
    menuActive: 'bg-gradient-to-r from-orange-100 to-amber-100 text-orange-800 border border-orange-200',
    menuInactive: 'text-gray-700 hover:bg-orange-50 hover:text-orange-700',
    
    // Loading
    loadingSpinner: 'border-orange-500',
    
    // Progresso
    progressBg: 'bg-orange-100',
  }
};

// Hook para obter as classes do tema atual
export function useThemeClasses() {
  const { theme } = useTheme();
  return themeClasses[theme];
}
