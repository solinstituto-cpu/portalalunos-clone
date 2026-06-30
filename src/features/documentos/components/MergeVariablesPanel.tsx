// =============================================
// PAINEL: VARIÁVEIS DE MERGE PARA DOCUMENTOS
// =============================================

import { useState } from 'react';
import { ClipboardDocumentIcon, CheckIcon } from '@heroicons/react/24/outline';
import {
  DOCUMENT_MERGE_VARIABLES,
  getMergeVariablesByGroup,
  MERGE_VARIABLE_GROUPS,
  type MergeVariableGroup,
} from '../config/documentMergeVariables';

interface Props {
  compact?: boolean;
  className?: string;
}

export default function MergeVariablesPanel({ compact = false, className = '' }: Props) {
  const [copied, setCopied] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const grouped = getMergeVariablesByGroup();

  async function copyKey(key: string) {
    const text = `{{${key}}}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // fallback silencioso
    }
  }

  const q = filter.trim().toLowerCase();
  const groups = (Object.keys(MERGE_VARIABLE_GROUPS) as MergeVariableGroup[]).filter((g) => {
    const vars = grouped[g] || [];
    if (!q) return vars.length > 0;
    return vars.some(
      (v) =>
        v.key.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className={`bg-slate-50 border border-slate-200 rounded-xl p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="font-semibold text-gray-800 text-sm flex items-center gap-2">
          <ClipboardDocumentIcon className="w-5 h-5 text-slate-500" />
          Variáveis para preenchimento automático
        </h3>
        {!compact && (
          <span className="text-xs text-gray-500">Use no texto ou no Word: {'{{NOME_DA_VARIAVEL}}'}</span>
        )}
      </div>
      <input
        type="text"
        placeholder="Buscar variável..."
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="w-full mb-3 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-gray-900"
      />
      <div className={`space-y-4 ${compact ? 'max-h-64' : 'max-h-[420px]'} overflow-y-auto`}>
        {groups.map((group) => {
          const vars = (grouped[group] || []).filter(
            (v) =>
              !q ||
              v.key.toLowerCase().includes(q) ||
              v.description.toLowerCase().includes(q)
          );
          if (!vars.length) return null;
          return (
            <div key={group}>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                {MERGE_VARIABLE_GROUPS[group]}
              </p>
              <div className="space-y-1">
                {vars.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => copyKey(v.key)}
                    className="w-full text-left flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 transition-colors group"
                  >
                    <code className="text-xs font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded shrink-0">
                      {`{{${v.key}}}`}
                    </code>
                    <span className="text-xs text-gray-600 flex-1">{v.description}</span>
                    {copied === v.key ? (
                      <CheckIcon className="w-4 h-4 text-green-600 shrink-0" />
                    ) : (
                      <ClipboardDocumentIcon className="w-4 h-4 text-gray-300 group-hover:text-gray-500 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-gray-500 mt-3">
        {DOCUMENT_MERGE_VARIABLES.length} variáveis disponíveis. Clique para copiar.
      </p>
    </div>
  );
}
