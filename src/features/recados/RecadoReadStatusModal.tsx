// =============================================
// MODAL: Status de Leitura do Recado
// =============================================

import { useState, useEffect } from 'react';
import { 
  XMarkIcon, 
  CheckCircleIcon, 
  ExclamationCircleIcon,
  ClockIcon,
  UserIcon,
  EnvelopeIcon 
} from '@heroicons/react/24/outline';
import { getRecadoReadStatus, type RecadoReadSummary } from './recadosService';

interface Props {
  recadoId: string;
  recadoTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function RecadoReadStatusModal({ recadoId, recadoTitle, isOpen, onClose }: Props) {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<RecadoReadSummary | null>(null);
  const [filter, setFilter] = useState<'all' | 'read' | 'unread'>('all');

  useEffect(() => {
    if (isOpen && recadoId) {
      loadStatus();
    }
  }, [isOpen, recadoId]);

  async function loadStatus() {
    setLoading(true);
    try {
      const data = await getRecadoReadStatus(recadoId);
      setSummary(data);
    } finally {
      setLoading(false);
    }
  }

  function formatDateTime(isoString: string | null): string {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  if (!isOpen) return null;

  const filteredReaders = summary?.readers.filter(r => {
    if (filter === 'read') return r.is_read;
    if (filter === 'unread') return !r.is_read;
    return true;
  }) || [];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Status de Leitura
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-md">
              {recadoTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Resumo */}
        {!loading && summary && (
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-center gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {summary.total_recipients}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Destinatários</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {summary.total_read}
                </div>
                <div className="text-xs text-green-600">Leram</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {summary.total_unread}
                </div>
                <div className="text-xs text-orange-600">Não leram</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {summary.total_recipients > 0 
                    ? Math.round((summary.total_read / summary.total_recipients) * 100) 
                    : 0}%
                </div>
                <div className="text-xs text-blue-600">Taxa de leitura</div>
              </div>
            </div>
          </div>
        )}

        {/* Filtros */}
        <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === 'all' 
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300'
              }`}
            >
              Todos ({summary?.total_recipients || 0})
            </button>
            <button
              type="button"
              onClick={() => setFilter('read')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === 'read' 
                  ? 'bg-green-600 text-white' 
                  : 'bg-green-100 text-green-700 hover:bg-green-200'
              }`}
            >
              <CheckCircleIcon className="w-4 h-4 inline mr-1" />
              Leram ({summary?.total_read || 0})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === 'unread' 
                  ? 'bg-orange-600 text-white' 
                  : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
              }`}
            >
              <ExclamationCircleIcon className="w-4 h-4 inline mr-1" />
              Não leram ({summary?.total_unread || 0})
            </button>
          </div>
        </div>

        {/* Lista de leitores */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
            </div>
          ) : filteredReaders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {summary?.total_recipients === 0 
                ? 'Nenhum destinatário encontrado para este recado.'
                : 'Nenhum usuário corresponde ao filtro selecionado.'}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredReaders.map(reader => (
                <div
                  key={reader.user_id}
                  className={`flex items-center justify-between p-3 rounded-lg border ${
                    reader.is_read 
                      ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' 
                      : 'bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
                      reader.is_read ? 'bg-green-500' : 'bg-orange-500'
                    }`}>
                      {reader.user_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {reader.user_name}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        {reader.user_email && (
                          <span className="flex items-center gap-1">
                            <EnvelopeIcon className="w-3 h-3" />
                            {reader.user_email}
                          </span>
                        )}
                        {reader.user_role && (
                          <span className="flex items-center gap-1">
                            <UserIcon className="w-3 h-3" />
                            {reader.user_role === 'teacher' ? 'Professor' : 'Aluno'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {reader.is_read ? (
                      <div>
                        <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
                          <CheckCircleIcon className="w-4 h-4" />
                          Lido
                        </div>
                        {reader.first_read_at && (
                          <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                            <ClockIcon className="w-3 h-3" />
                            Primeira leitura: {formatDateTime(reader.first_read_at)}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-orange-600 text-sm font-medium">
                        <ExclamationCircleIcon className="w-4 h-4" />
                        Não lido
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
