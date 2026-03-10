import { useState, useEffect } from 'react';
import { 
  getEnrollmentStatuses, 
  updateEnrollmentStatus, 
  getTurmas,
  getCourses,
  type EnrollmentStatus, 
  type TurmaItem,
  type CourseItem
} from '../lib/supabaseService';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import { invalidateStatusCache } from './EnrollmentStatusBadge';

interface TurmaStatusOption {
  value: string;
  label: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  enrollmentId: string;
  studentName: string;
  currentStatusId?: string | null;
  currentTurmaId: string;
  changedByName?: string;
}

export default function ChangeEnrollmentStatusModal({
  isOpen,
  onClose,
  onSuccess,
  enrollmentId,
  studentName,
  currentStatusId,
  currentTurmaId,
  changedByName
}: Props) {
  const [statuses, setStatuses] = useState<EnrollmentStatus[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [turmaStatuses, setTurmaStatuses] = useState<TurmaStatusOption[]>([
    { value: 'ativa', label: 'Ativa' },
    { value: 'inativa', label: 'Inativa' },
    { value: 'concluida', label: 'Concluída' },
  ]);
  const [selectedStatusId, setSelectedStatusId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [targetTurmaId, setTargetTurmaId] = useState('');
  
  // Filtros para seleção de turma destino
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [selectedTurmaStatus, setSelectedTurmaStatus] = useState<string>('ativa');
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Buscar dados ao abrir
  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  // Reset form quando fecha
  useEffect(() => {
    if (!isOpen) {
      setSelectedStatusId('');
      setReason('');
      setTargetTurmaId('');
      setSelectedCourseId('');
      setSelectedTurmaStatus('ativa');
    }
  }, [isOpen]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statusList, turmaList, courseList, schoolSettings] = await Promise.all([
        getEnrollmentStatuses(),
        getTurmas(),
        getCourses(),
        getSchoolSettings()
      ]);
      setStatuses(statusList);
      // Filtrar turmas diferentes da atual
      setTurmas(turmaList.filter(t => t.id !== currentTurmaId));
      setCourses(courseList);
      
      // Carregar status de turma das configurações da escola
      if (schoolSettings?.turma_statuses && Array.isArray(schoolSettings.turma_statuses) && schoolSettings.turma_statuses.length > 0) {
        setTurmaStatuses(schoolSettings.turma_statuses);
      }
    } catch (e) {
      console.error('Erro ao carregar dados:', e);
    } finally {
      setLoading(false);
    }
  };

  const selectedStatus = statuses.find(s => s.id === selectedStatusId);
  
  // Turmas filtradas por curso e status
  const filteredTurmas = turmas.filter(t => {
    // Filtrar por curso se selecionado
    if (selectedCourseId && t.course_id !== selectedCourseId) return false;
    // Filtrar por status da turma se selecionado
    if (selectedTurmaStatus && t.status !== selectedTurmaStatus) return false;
    return true;
  });
  
  // Obter nome do curso
  const getCourseName = (courseId?: string) => {
    if (!courseId) return '';
    return courses.find(c => c.id === courseId)?.name || '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStatusId) return;

    // Validações
    if (selectedStatus?.requires_reason && !reason.trim()) {
      alert('Por favor, informe o motivo.');
      return;
    }
    if (selectedStatus?.requires_target_turma && !targetTurmaId) {
      alert('Por favor, selecione a turma de destino.');
      return;
    }

    setSaving(true);
    try {
      const success = await updateEnrollmentStatus(
        enrollmentId,
        selectedStatusId,
        reason.trim() || undefined,
        targetTurmaId || undefined,
        changedByName
      );

      if (success) {
        invalidateStatusCache();
        onSuccess();
        onClose();
      } else {
        alert('Erro ao atualizar status. Tente novamente.');
      }
    } catch (e) {
      console.error('Erro:', e);
      alert('Erro ao atualizar status.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            Alterar Status
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Nome do aluno */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
            <p className="text-sm text-gray-500 dark:text-gray-400">Aluno</p>
            <p className="font-medium text-gray-800 dark:text-white">{studentName}</p>
          </div>

          {loading ? (
            <div className="text-center py-4 text-gray-500">Carregando...</div>
          ) : (
            <>
              {/* Seleção de status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Novo Status *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {statuses.map(status => (
                    <button
                      key={status.id}
                      type="button"
                      onClick={() => setSelectedStatusId(status.id)}
                      disabled={status.id === currentStatusId}
                      className={`px-3 py-2 rounded-lg text-sm font-medium border-2 transition-all ${
                        selectedStatusId === status.id
                          ? 'ring-2 ring-offset-2 ring-blue-500'
                          : ''
                      } ${
                        status.id === currentStatusId
                          ? 'opacity-50 cursor-not-allowed'
                          : 'hover:opacity-80 cursor-pointer'
                      }`}
                      style={{
                        backgroundColor: status.color + '20',
                        borderColor: status.color,
                        color: status.color
                      }}
                    >
                      {status.name}
                      {status.id === currentStatusId && ' (atual)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campo de motivo (quando necessário) */}
              {selectedStatus?.requires_reason && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Motivo *
                  </label>
                  <textarea
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    placeholder={`Informe o motivo ${selectedStatus.name === 'Cancelado' ? 'do cancelamento' : selectedStatus.name === 'Trancado' ? 'do trancamento' : 'da mudança'}...`}
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm 
                               bg-white dark:bg-gray-700 text-gray-800 dark:text-white
                               focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    required
                  />
                </div>
              )}

              {/* Seleção de turma destino (transferência) */}
              {selectedStatus?.requires_target_turma && (
                <div className="space-y-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-300">
                    🏫 Turma de Destino
                  </p>
                  
                  {/* Filtro por Curso */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Curso
                    </label>
                    <select
                      value={selectedCourseId}
                      onChange={e => {
                        setSelectedCourseId(e.target.value);
                        setTargetTurmaId(''); // Reset turma ao mudar curso
                      }}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm 
                                 bg-white dark:bg-gray-700 text-gray-800 dark:text-white
                                 focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    >
                      <option value="">Todos os cursos</option>
                      {courses.map(course => (
                        <option key={course.id} value={course.id}>
                          {course.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {/* Filtro por Status da Turma */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Status da Turma
                    </label>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => { setSelectedTurmaStatus(''); setTargetTurmaId(''); }}
                        className={`px-2 py-1 text-xs rounded-full border transition-all ${
                          selectedTurmaStatus === ''
                            ? 'bg-gray-800 text-white border-gray-800'
                            : 'bg-white dark:bg-gray-600 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-500 hover:bg-gray-100'
                        }`}
                      >
                        Todos
                      </button>
                      {turmaStatuses.map(status => (
                        <button
                          key={status.value}
                          type="button"
                          onClick={() => { setSelectedTurmaStatus(status.value); setTargetTurmaId(''); }}
                          className={`px-2 py-1 text-xs rounded-full border transition-all ${
                            selectedTurmaStatus === status.value
                              ? 'bg-purple-600 text-white border-purple-600'
                              : 'bg-white dark:bg-gray-600 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-500 hover:bg-gray-100'
                          }`}
                        >
                          {status.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Seleção da Turma */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Selecionar Turma *
                    </label>
                    <select
                      value={targetTurmaId}
                      onChange={e => setTargetTurmaId(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm 
                                 bg-white dark:bg-gray-700 text-gray-800 dark:text-white
                                 focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      required
                    >
                      <option value="">Selecione a turma...</option>
                      {filteredTurmas.map(turma => (
                        <option key={turma.id} value={turma.id}>
                          {turma.name} {selectedCourseId ? '' : `(${getCourseName(turma.course_id)})`}
                        </option>
                      ))}
                    </select>
                    {filteredTurmas.length === 0 && (
                      <p className="text-xs text-amber-600 mt-1">
                        Nenhuma turma encontrada com os filtros selecionados.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Botões */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 
                         bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!selectedStatusId || saving || loading}
              className="flex-1 px-4 py-2 text-sm font-medium text-white 
                         bg-blue-600 rounded-lg hover:bg-blue-700
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Salvando...' : 'Confirmar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
