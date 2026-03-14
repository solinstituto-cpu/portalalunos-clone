import type { ReactNode } from 'react';
import { useTheme } from '../hooks/useTheme';

const MAX_WIDTH_CLASS: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl'
};

export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidth = '2xl'
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Largura máxima do modal: sm, md, lg, xl, 2xl. Reduz espaços vazios em formulários estreitos. */
  maxWidth?: keyof typeof MAX_WIDTH_CLASS;
}) {
  const { isDark } = useTheme();
  if (!open) return null;
  const maxWidthClass = MAX_WIDTH_CLASS[maxWidth] ?? 'max-w-2xl';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`relative w-full ${maxWidthClass} rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col ${
          isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-orange-100'
        } border`}
      >
        <div className="flex items-center justify-between shrink-0 p-4 pb-0">
          <h3
            className={`font-bold text-xl bg-clip-text text-transparent pr-2 min-w-0 ${
              isDark ? 'bg-gradient-to-r from-orange-400 to-amber-400' : 'bg-gradient-to-r from-orange-600 to-amber-600'
            }`}
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className={`shrink-0 w-9 h-9 flex items-center justify-center rounded-lg transition-colors text-xl leading-none ${
              isDark ? 'text-gray-400 hover:text-orange-400 hover:bg-gray-700' : 'text-gray-500 hover:text-orange-600 hover:bg-orange-50'
            }`}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>
        <div className="p-6 pt-4 overflow-y-auto flex-1">{children}</div>
        {footer && <div className={`shrink-0 pt-4 px-6 pb-6 border-t ${isDark ? 'border-gray-600' : 'border-orange-100'}`}>{footer}</div>}
      </div>
    </div>
  );
}
