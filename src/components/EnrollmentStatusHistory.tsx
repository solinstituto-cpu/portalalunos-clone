import { useState, useEffect } from 'react';
import { 
  getEnrollmentStatusHistoryByStudent, 
  getEnrollmentStatuses,
  getTurmas,
  type EnrollmentStatusHistory as HistoryItem,
  type EnrollmentStatus,
  type TurmaItem
} from '../lib/supabaseService';

interface Props {
  userId?: string;
  studentId?: string;
  enrollmentId?: string;
  compact?: boolean;
}

export default function EnrollmentStatusHistory({ userId, studentId, enrollmentId, compact = false }: Props) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [statuses, setStatuses] = useState<Record<string, EnrollmentStatus>>({});
  const [turmas, setTurmas] = useState<Record<string, TurmaItem>>({});
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(!compact);

  useEffect(() => {
    if (userId || studentId) {
      loadHistory();
    }
  }, [userId, studentId, enrollmentId]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const [historyData, statusList, turmaList] = await Promise.all([
        getEnrollmentStatusHistoryByStudent(userId, studentId),
        getEnrollmentStatuses(),
        getTurmas()
      ]);
      
      const filtered = enrollmentId
        ? historyData.filter((h) => h.enrollment_id === enrollmentId)
        : historyData;
      setHistory(filtered);
      
      // Criar dicionários para lookup rápido
      const statusMap: Record<string, EnrollmentStatus> = {};
      statusList.forEach(s => { statusMap[s.id] = s; });
      setStatuses(statusMap);
      
      const turmaMap: Record<string, TurmaItem> = {};
      turmaList.forEach(t => { turmaMap[t.id] = t; });
      setTurmas(turmaMap);
    } catch (e) {
      console.error('Erro ao carregar histórico:', e);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('pt-BR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusName = (statusId?: string | null) => {
    if (!statusId) return 'Sem status';
    return statuses[statusId]?.name || 'Status desconhecido';
  };

  const getStatusColor = (statusId?: string | null) => {
    if (!statusId) return '#6B7280';
    return statuses[statusId]?.color || '#6B7280';
  };

  const getTurmaName = (turmaId?: string | null) => {
    if (!turmaId) return null;
    return turmas[turmaId]?.name || 'Turma desconhecida';
  };

  if (!userId && !studentId) {
    return null;
  }

  if (loading) {
    return (
      <div className="text-center py-4 text-gray-500 text-sm">
        Carregando histórico...
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-4 text-gray-400 text-sm">
        Nenhum histórico de status encontrado.
      </div>
    );
  }

  if (compact && !expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="w-full text-left px-3 py-2 text-sm bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 text-blue-600 dark:text-blue-400"
      >
        📋 Ver histórico de status ({history.length} registro{history.length > 1 ? 's' : ''})
      </button>
    );
  }

  return (
    <div className="space-y-2">
      {compact && (
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Histórico de Status
          </h4>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            Recolher
          </button>
        </div>
      )}
      
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-600" />
        
        <div className="space-y-3">
          {history.map((item) => {
            const targetTurma = getTurmaName(item.transferred_to_turma_id);
            const statusColor = getStatusColor(item.new_status_id);
            
            return (
              <div key={item.id} className="relative pl-8">
                {/* Timeline dot */}
                <div 
                  className="absolute left-1.5 top-1 w-3 h-3 rounded-full border-2 border-white dark:border-gray-800"
                  style={{ backgroundColor: statusColor }}
                />
                
                <div className="bg-white dark:bg-gray-700 rounded-lg p-3 border border-gray-200 dark:border-gray-600 shadow-sm">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      {item.old_status_id && (
                        <>
                          <span 
                            className="px-2 py-0.5 text-xs rounded-full"
                            style={{ 
                              backgroundColor: getStatusColor(item.old_status_id) + '30',
                              color: getStatusColor(item.old_status_id)
                            }}
                          >
                            {getStatusName(item.old_status_id)}
                          </span>
                          <span className="text-gray-400">→</span>
                        </>
                      )}
                      <span 
                        className="px-2 py-0.5 text-xs rounded-full font-medium"
                        style={{ 
                          backgroundColor: statusColor + '30',
                          color: statusColor
                        }}
                      >
                        {getStatusName(item.new_status_id)}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(item.changed_at)}
                    </span>
                  </div>
                  
                  {targetTurma && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      🏫 Transferido para: <strong>{targetTurma}</strong>
                    </p>
                  )}

                  {(item.course_name || item.turma_name) && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      📚 {item.course_name || 'Curso'}{item.turma_name ? ` · ${item.turma_name}` : ''}
                    </p>
                  )}
                  
                  {item.reason && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 italic">
                      💬 {item.reason}
                    </p>
                  )}
                  
                  {item.changed_by_name && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Por: {item.changed_by_name}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
