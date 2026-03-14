import { useState, useEffect, useRef } from 'react';

/** ISO (YYYY-MM-DD) → pt-BR (DD/MM/AAAA) */
export function formatDateToPtBr(iso: string): string {
  if (!iso || iso.length < 10) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

/** pt-BR (DD/MM/AAAA ou D/M/AA) → ISO (YYYY-MM-DD) ou null */
export function parsePtBrToIso(s: string): string | null {
  const t = s.trim().replace(/\D/g, '');
  if (t.length === 8) {
    const d = t.slice(0, 2);
    const m = t.slice(2, 4);
    const y = t.slice(4, 8);
    const day = parseInt(d, 10);
    const month = parseInt(m, 10) - 1;
    const year = parseInt(y, 10);
    if (year < 1900 || year > 2100 || month < 0 || month > 11 || day < 1 || day > 31) return null;
    const date = new Date(year, month, day);
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  if (t.length === 6) {
    const d = t.slice(0, 2);
    const m = t.slice(2, 4);
    const y = '20' + t.slice(4, 6);
    const day = parseInt(d, 10);
    const month = parseInt(m, 10) - 1;
    const year = parseInt(y, 10);
    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    const date = new Date(year, month, day);
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return null;
}

/** Seletor de data em pt-BR com calendário ao clicar e digitação livre */
export default function DatePickerPtBr({
  value,
  onChange,
  placeholder = 'dd/mm/aaaa',
  id,
  className = '',
}: {
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  id?: string;
  className?: string;
}) {
  const [displayStr, setDisplayStr] = useState('');
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    if (value) {
      const [y, m] = value.slice(0, 10).split('-').map(Number);
      return new Date(y, (m || 1) - 1, 1);
    }
    return new Date();
  });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDisplayStr(formatDateToPtBr(value));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const handleBlur = () => {
    const iso = parsePtBrToIso(displayStr);
    if (iso) onChange(iso);
    else setDisplayStr(formatDateToPtBr(value));
  };

  const selectDay = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const startOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
  const endOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
  const firstDay = startOfMonth.getDay();
  const daysInMonth = endOfMonth.getDate();
  const prevMonth = () => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const monthLabel = startOfMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  return (
    <div ref={ref} className="relative inline-block w-full">
      <div className="flex items-stretch rounded-lg border-2 border-gray-300 bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 w-full">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          placeholder={placeholder}
          value={displayStr}
          onChange={(e) => setDisplayStr(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={handleBlur}
          className={`flex-1 min-w-0 rounded-l-lg border-0 focus:ring-0 text-sm px-3 py-2 ${className}`}
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="px-2.5 rounded-r-lg bg-gray-100 text-gray-600 hover:bg-gray-200 border-l border-gray-300"
          title="Abrir calendário"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </button>
      </div>
      {open && (
        <div className="absolute z-50 mt-1 left-0 bg-white rounded-lg shadow-lg border border-gray-200 p-3 min-w-[260px]">
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={prevMonth} className="p-1 rounded hover:bg-gray-100 text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <span className="text-sm font-medium capitalize">{monthLabel}</span>
            <button type="button" onClick={nextMonth} className="p-1 rounded hover:bg-gray-100 text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-xs text-gray-500 mb-1">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
              <div key={d} className="py-0.5">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {days.map((d, i) => {
              if (d === null) return <div key={`e-${i}`} />;
              const iso = `${viewMonth.getFullYear()}-${String(viewMonth.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              const isSelected = iso === value;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => selectDay(iso)}
                  className={`py-1.5 rounded text-sm hover:bg-orange-100 ${isSelected ? 'bg-orange-500 text-white hover:bg-orange-600' : 'text-gray-900'}`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
