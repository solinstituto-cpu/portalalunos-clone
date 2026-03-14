/**
 * Botão com cor suave baseada na cor primária do menu (login_primary_color).
 * Usado em Gestão, Secretaria e Financeiro para manter consistência visual.
 */
import { useMenuPrimaryColor } from '../hooks/useMenuPrimaryColor';
import { hexToRgba } from '../lib/menuColor';

type AccentButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'light' | 'link';
  children: React.ReactNode;
};

export function AccentButton({ variant = 'light', children, className = '', ...props }: AccentButtonProps) {
  const menuColor = useMenuPrimaryColor();

  if (variant === 'link') {
    return (
      <button
        type="button"
        className={`text-sm font-medium transition-colors ${className}`}
        style={{ color: menuColor }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = menuColor;
          e.currentTarget.style.backgroundColor = hexToRgba(menuColor, 0.08);
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = menuColor;
          e.currentTarget.style.backgroundColor = 'transparent';
        }}
        {...props}
      >
        {children}
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`text-sm py-1.5 px-3 rounded border-0 transition-colors ${className}`}
      style={{
        backgroundColor: hexToRgba(menuColor, 0.15),
        color: menuColor,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = hexToRgba(menuColor, 0.25);
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = hexToRgba(menuColor, 0.15);
      }}
      {...props}
    >
      {children}
    </button>
  );
}
