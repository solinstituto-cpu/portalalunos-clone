import type { ReactNode } from 'react';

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
  if (!open) return null;
  const maxWidthClass = MAX_WIDTH_CLASS[maxWidth] ?? 'max-w-2xl';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white dark:bg-gray-800 w-full ${maxWidthClass} rounded-2xl shadow-2xl border border-orange-100 dark:border-gray-600 max-h-[90vh] overflow-hidden flex flex-col`}>
        <div className="flex items-center justify-between shrink-0 p-4 pb-0">
          <h3 className="font-bold text-xl bg-gradient-to-r from-orange-600 to-amber-600 dark:from-orange-400 dark:to-amber-400 bg-clip-text text-transparent pr-2 min-w-0">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg text-gray-500 hover:text-orange-600 hover:bg-orange-50 dark:text-gray-400 dark:hover:text-orange-400 dark:hover:bg-gray-700 transition-colors text-xl leading-none"
            aria-label="Fechar"
          >
            ×
          </button>
        </div>
        <div className="p-6 pt-4 overflow-y-auto flex-1">{children}</div>
        {footer && <div className="shrink-0 pt-4 px-6 pb-6 border-t border-orange-100 dark:border-gray-600">{footer}</div>}
      </div>
    </div>
  );
}
