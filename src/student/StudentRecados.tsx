import { useState, useEffect } from 'react';
import { getCurrentUser } from '../lib/storage';
import { getRecadosForUser, markRecadoAsReadAdvanced, getRecadosReadIds, getRecadoAttachmentUrl, type SchoolRecado } from '../features/recados/recadosService';
import { MegaphoneIcon, PaperClipIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../contexts/ThemeContext';

type ParsedLink = { label: string; url: string };

function parseBodyAndLinks(body: string): { text: string; links: ParsedLink[] } {
  const marker = '\n\nLinks úteis:\n';
  const idx = body.indexOf(marker);
  if (idx < 0) return { text: body, links: [] };
  const text = body.slice(0, idx).trimEnd();
  const block = body.slice(idx + marker.length);
  const links: ParsedLink[] = [];
  for (const raw of block.split('\n')) {
    const line = raw.trim();
    if (!line.startsWith('- ')) continue;
    const rest = line.slice(2);
    const sep = rest.indexOf(': ');
    if (sep <= 0) continue;
    const label = rest.slice(0, sep).trim();
    const url = rest.slice(sep + 2).trim();
    if (/^https?:\/\//i.test(url)) links.push({ label, url });
  }
  return { text, links };
}

function renderTextWithLinks(text: string, className: string) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return (
    <p className={className}>
      {parts.map((part, i) => {
        if (/^https?:\/\//i.test(part)) {
          return (
            <a
              key={i}
              href={part}
              target="_blank"
              rel="noopener noreferrer"
              className="underline break-all text-orange-500 hover:text-orange-600"
            >
              {part}
            </a>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </p>
  );
}

export default function StudentRecados() {
  const [recados, setRecados] = useState<SchoolRecado[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [openingAttachment, setOpeningAttachment] = useState<string | null>(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  useEffect(() => {
    loadRecados();
  }, []);

  async function loadRecados() {
    setLoading(true);
    const user = getCurrentUser();
    if (!user?.id) {
      setLoading(false);
      return;
    }
    const list = await getRecadosForUser(user.id, 'student');
    let readSet = new Set<string>();
    if (list.length > 0) {
      readSet = await getRecadosReadIds(user.id, list.map((r) => r.id));
      setRecados(list);
      setReadIds(readSet);
      // Marcar todos como lidos (com first_read_at)
      for (const recado of list) {
        if (!readSet.has(recado.id)) {
          await markRecadoAsReadAdvanced(recado.id, user.id);
        }
      }
      window.dispatchEvent(new CustomEvent('recados-read'));
    } else {
      setRecados(list);
      setReadIds(readSet);
    }
    setLoading(false);
  }

  async function handleOpenAttachment(recadoId: string) {
    setOpeningAttachment(recadoId);
    try {
      const url = await getRecadoAttachmentUrl(recadoId);
      if (url) window.open(url, '_blank');
    } finally {
      setOpeningAttachment(null);
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className={`text-2xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
        <MegaphoneIcon className="w-8 h-8 text-orange-500" />
        Recados da Escola
      </h1>
      <p className={`mt-1 ${isDark ? 'text-orange-200' : 'text-gray-600'}`}>
        Avisos e mensagens enviados pela escola para os alunos.
      </p>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className={`animate-spin rounded-full h-10 w-10 border-2 ${isDark ? 'border-orange-400' : 'border-orange-500'} border-t-transparent`} />
        </div>
      ) : recados.length === 0 ? (
        <div className={`mt-8 p-8 rounded-xl text-center ${isDark ? 'bg-white/10 text-orange-200' : 'bg-orange-50 text-gray-600 border border-orange-100'}`}>
          Nenhum recado no momento.
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {recados.map((r) => {
            const isRead = readIds.has(r.id);
            const parsed = parseBodyAndLinks(r.body || '');
            return (
              <li
                key={r.id}
                className={`p-5 rounded-xl border ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-100 shadow-sm'} ${!isRead ? (isDark ? 'ring-1 ring-orange-400/50' : 'ring-1 ring-orange-300') : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>{r.title}</h2>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-medium ${
                      isRead
                        ? isDark ? 'bg-white/20 text-orange-200' : 'bg-orange-100 text-orange-700'
                        : isDark ? 'bg-orange-500/40 text-orange-100' : 'bg-orange-200 text-orange-800'
                    }`}
                  >
                    {isRead ? 'Lido' : 'Não lido'}
                  </span>
                </div>
                {renderTextWithLinks(parsed.text, `mt-2 whitespace-pre-wrap text-sm ${isDark ? 'text-orange-100' : 'text-gray-600'}`)}
                {parsed.links.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {parsed.links.map((l, i) => (
                      <a
                        key={`${l.url}-${i}`}
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium border ${
                          isDark
                            ? 'bg-white/10 border-white/20 text-orange-200 hover:bg-white/20'
                            : 'bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100'
                        }`}
                      >
                        🔗 {l.label || `Link ${i + 1}`}
                      </a>
                    ))}
                  </div>
                )}
                {r.attachment_name && (
                  <p className="mt-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAttachment(r.id)}
                      disabled={openingAttachment === r.id}
                      className={`inline-flex items-center gap-1 text-sm ${isDark ? 'text-orange-300 hover:underline' : 'text-orange-600 hover:underline'} disabled:opacity-50`}
                    >
                      <PaperClipIcon className="w-4 h-4" />
                      {openingAttachment === r.id ? 'Abrindo...' : (r.attachment_name || 'Anexo')}
                    </button>
                  </p>
                )}
                <p className={`mt-3 text-xs ${isDark ? 'text-orange-300/80' : 'text-gray-400'}`}>
                  {formatDate(r.created_at)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
