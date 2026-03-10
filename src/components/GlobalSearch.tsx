import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { MagnifyingGlassIcon, DocumentTextIcon, CalendarIcon, AcademicCapIcon, MegaphoneIcon } from '@heroicons/react/24/outline';
import type { GlobalSearchResult, GlobalSearchResultItem } from '../features/globalSearch/globalSearchService';

const CATEGORY_LABEL: Record<GlobalSearchResultItem['type'], string> = {
  material: 'Materiais',
  event: 'Agenda',
  exam: 'Provas',
  recado: 'Recados',
};

const CATEGORY_ICON: Record<GlobalSearchResultItem['type'], React.ComponentType<{ className?: string }>> = {
  material: DocumentTextIcon,
  event: CalendarIcon,
  exam: AcademicCapIcon,
  recado: MegaphoneIcon,
};

type Props = {
  onSearch: (query: string) => Promise<GlobalSearchResult>;
  isDark: boolean;
  placeholder?: string;
};

export default function GlobalSearch({ onSearch, isDark, placeholder = 'Buscar em materiais, agenda, provas...' }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GlobalSearchResult | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResult(null);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setLoading(true);
    debounceRef.current = setTimeout(() => {
      onSearch(query)
        .then((r) => {
          setResult(r);
          setLoading(false);
        })
        .catch(() => setLoading(false));
      debounceRef.current = null;
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, onSearch]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const allItems: { type: GlobalSearchResultItem['type']; items: GlobalSearchResultItem[] }[] = [];
  if (result) {
    if (result.materials.length) allItems.push({ type: 'material', items: result.materials });
    if (result.events.length) allItems.push({ type: 'event', items: result.events });
    if (result.exams.length) allItems.push({ type: 'exam', items: result.exams });
    if (result.recados.length) allItems.push({ type: 'recado', items: result.recados });
  }

  return (
    <div className="relative w-full max-w-md" ref={containerRef}>
      <div className={`relative rounded-xl border overflow-hidden ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
        <MagnifyingGlassIcon className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${isDark ? 'text-orange-300' : 'text-orange-500'}`} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className={`w-full pl-10 pr-4 py-2.5 text-sm outline-none ${isDark ? 'bg-transparent text-white placeholder:text-orange-400/70' : 'text-gray-800 placeholder:text-gray-400'}`}
          aria-label="Pesquisa global"
        />
      </div>

      {open && query.trim() && (
        <div
          className={`absolute left-0 right-0 top-full mt-1 rounded-xl border shadow-xl overflow-hidden z-50 max-h-[70vh] overflow-y-auto ${
            isDark ? 'bg-slate-800 border-white/20' : 'bg-white border-orange-200'
          }`}
        >
          {loading ? (
            <div className={`px-4 py-6 text-center text-sm ${isDark ? 'text-orange-300' : 'text-gray-500'}`}>
              Buscando...
            </div>
          ) : allItems.length === 0 ? (
            <div className={`px-4 py-6 text-center text-sm ${isDark ? 'text-orange-300' : 'text-gray-500'}`}>
              Nenhum resultado para &quot;{query}&quot;
            </div>
          ) : (
            <ul className="py-2">
              {allItems.map(({ type, items }) => {
                const Icon = CATEGORY_ICON[type];
                return (
                  <li key={type}>
                    <div className={`px-4 py-1.5 text-xs font-semibold ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
                      {CATEGORY_LABEL[type]}
                    </div>
                    {items.map((item) => (
                      <Link
                        key={`${item.type}-${item.id}`}
                        to={item.href}
                        onClick={() => setOpen(false)}
                        className={`flex gap-3 px-4 py-2.5 text-sm transition-colors ${
                          isDark ? 'text-orange-100 hover:bg-white/10' : 'text-gray-700 hover:bg-orange-50'
                        }`}
                      >
                        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${isDark ? 'text-orange-400' : 'text-orange-500'}`} />
                        <div className="min-w-0 flex-1">
                          <div className="font-medium truncate">{item.title}</div>
                          {item.subtitle && (
                            <div className={`text-xs truncate mt-0.5 ${isDark ? 'text-orange-300/80' : 'text-gray-500'}`}>
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      </Link>
                    ))}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
