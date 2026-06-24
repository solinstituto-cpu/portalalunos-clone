import { useCallback, useEffect, useState } from 'react';
import {
  getStudentFinanceAuditHistory,
  FINANCE_HISTORY_EVENT_LABELS,
  type FinanceHistoryRow,
} from '../features/financeiro-alunos/financeHistoryService';
import { formatParcelaLabel } from '../features/financeiro-alunos/financeService';

interface Props {
  studentId: string;
  enrollmentId?: string;
  compact?: boolean;
}

const EVENT_STYLE: Record<string, { bg: string; text: string; dot: string }> = {
  extorno: { bg: 'bg-orange-100', text: 'text-orange-800', dot: '#ea580c' },
  exclusao_parcela: { bg: 'bg-rose-100', text: 'text-rose-800', dot: '#e11d48' },
};

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

export default function StudentFinanceHistory({ studentId, enrollmentId, compact = false }: Props) {
  const [history, setHistory] = useState<FinanceHistoryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(!compact);

  const loadHistory = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const rows = await getStudentFinanceAuditHistory(studentId, { enrollmentId, limit: 300 });
      setHistory(rows);
    } catch (e) {
      console.error('Erro ao carregar histórico financeiro:', e);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [studentId, enrollmentId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const refresh = () => void loadHistory();
    window.addEventListener('enrollment-finance-changed', refresh);
    return () => window.removeEventListener('enrollment-finance-changed', refresh);
  }, [loadHistory]);

  if (!studentId) return null;

  if (loading) {
    return (
      <div className="text-center py-3 text-gray-500 text-sm">
        Carregando histórico financeiro…
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-3 text-gray-400 text-sm bg-gray-50 rounded-lg border border-gray-100">
        Nenhum extorno ou exclusão de parcela registrado.
      </div>
    );
  }

  if (compact && !expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="w-full text-left px-3 py-2 text-sm bg-amber-50 rounded-lg hover:bg-amber-100 border border-amber-200 text-amber-900"
      >
        💰 Ver histórico financeiro — extornos e exclusões ({history.length} registro
        {history.length > 1 ? 's' : ''})
      </button>
    );
  }

  return (
    <div className="space-y-2">
      {compact && (
        <div className="flex items-center justify-between mb-1">
          <h4 className="text-sm font-medium text-gray-700">Extornos e exclusões de parcelas</h4>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="text-xs text-gray-500 hover:text-gray-700"
          >
            Recolher
          </button>
        </div>
      )}

      <p className="text-xs text-gray-500 mb-2">
        Registro permanente — não pode ser apagado pela gestão. Também visível em Financeiro → Histórico.
      </p>

      <div className="relative max-h-72 overflow-y-auto pr-1">
        <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gray-200" />
        <div className="space-y-3">
          {history.map((item) => {
            const style = EVENT_STYLE[item.event_type] || {
              bg: 'bg-gray-100',
              text: 'text-gray-800',
              dot: '#6b7280',
            };
            const label =
              FINANCE_HISTORY_EVENT_LABELS[item.event_type] || item.event_type || 'Evento';
            return (
              <div key={item.id} className="relative pl-8">
                <div
                  className="absolute left-1.5 top-1 w-3 h-3 rounded-full border-2 border-white"
                  style={{ backgroundColor: style.dot }}
                />
                <div className="bg-white rounded-lg p-3 border border-gray-200 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${style.bg} ${style.text}`}>
                      {label}
                      {item.parcela_numero != null
                        ? ` · ${formatParcelaLabel(item.parcela_numero)}`
                        : ''}
                    </span>
                    <span className="text-xs text-gray-500">
                      {item.created_at ? formatDateTime(item.created_at) : '—'}
                    </span>
                  </div>
                  {item.detalhes && (
                    <p className="text-sm text-gray-700 mt-1.5 leading-snug">{item.detalhes}</p>
                  )}
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 text-xs text-gray-500">
                    {item.valor != null && Number(item.valor) > 0 && (
                      <span>Valor: {formatCurrency(Number(item.valor))}</span>
                    )}
                    {item.actor_name && <span>Por: {item.actor_name}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
