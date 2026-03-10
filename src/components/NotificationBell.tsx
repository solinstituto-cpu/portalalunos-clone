import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { BellIcon } from '@heroicons/react/24/outline';

export type NotificationItem = {
  label: string;
  count: number;
  href: string;
};

type Props = {
  totalCount: number;
  items: NotificationItem[];
  isDark: boolean;
};

export default function NotificationBell({ totalCount, items, isDark }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const visibleItems = items.filter((i) => i.count > 0);

  return (
    <div className="relative ml-auto" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`relative p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-white/10 text-orange-200' : 'hover:bg-orange-100 text-orange-600'}`}
        aria-label={totalCount > 0 ? `${totalCount} notificação(ões)` : 'Notificações'}
      >
        <BellIcon className="w-6 h-6" />
        {totalCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[1.25rem] h-5 px-1 flex items-center justify-center rounded-full text-xs font-bold bg-red-500 text-white">
            {totalCount > 99 ? '99+' : totalCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute right-0 top-full mt-2 w-72 rounded-xl shadow-xl border overflow-hidden z-50 ${
            isDark ? 'bg-slate-800 border-white/20' : 'bg-white border-orange-200'
          }`}
        >
          <div className={`px-4 py-3 border-b ${isDark ? 'border-white/10' : 'border-orange-100'}`}>
            <h3 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>
              Notificações
            </h3>
          </div>
          <ul className="max-h-64 overflow-y-auto">
            {visibleItems.length === 0 ? (
              <li className={`px-4 py-4 text-sm ${isDark ? 'text-orange-300' : 'text-gray-500'}`}>
                Nenhuma notificação nova.
              </li>
            ) : (
              visibleItems.map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between gap-2 px-4 py-3 text-sm transition-colors ${
                      isDark
                        ? 'text-orange-100 hover:bg-white/10'
                        : 'text-gray-700 hover:bg-orange-50'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`shrink-0 min-w-[1.5rem] h-6 px-1.5 flex items-center justify-center rounded-full text-xs font-bold ${
                        isDark ? 'bg-red-500/80 text-white' : 'bg-red-500 text-white'
                      }`}
                    >
                      {item.count > 99 ? '99+' : item.count}
                    </span>
                  </Link>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
