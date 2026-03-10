import { useState, useEffect } from 'react';
import { 
  getEnrollmentStatuses, 
  upsertEnrollmentStatus, 
  deleteEnrollmentStatus,
  type EnrollmentStatus 
} from '../lib/supabaseService';
import { invalidateStatusCache } from './EnrollmentStatusBadge';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_COLORS = [
  '#3B82F6', // blue
  '#10B981', // green
  '#EF4444', // red
  '#F59E0B', // amber
  '#8B5CF6', // purple
  '#EC4899', // pink
  '#6366F1', // indigo
  '#14B8A6', // teal
  '#F97316', // orange
  '#6B7280', // gray
];

export default function EnrollmentStatusSettings({ isOpen, onClose }: Props) {
  const [statuses, setStatuses] = useState<EnrollmentStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingStatus, setEditingStatus] = useState<EnrollmentStatus | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [color, setColor] = useState(DEFAULT_COLORS[0]);
  const [requiresReason, setRequiresReason] = useState(false);
  const [requiresTargetTurma, setRequiresTargetTurma] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadStatuses();
    }
  }, [isOpen]);

  const loadStatuses = async () => {
    setLoading(true);
    try {
      const list = await getEnrollmentStatuses();
      setStatuses(list);
    } catch (e) {
      console.error('Erro ao carregar status:', e);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName('');
    setColor(DEFAULT_COLORS[0]);
    setRequiresReason(false);
    setRequiresTargetTurma(false);
    setEditingStatus(null);
    setIsCreating(false);
  };

  const handleEdit = (status: EnrollmentStatus) => {
    setEditingStatus(status);
    setName(status.name);
    setColor(status.color);
    setRequiresReason(status.requires_reason || false);
    setRequiresTargetTurma(status.requires_target_turma || false);
    setIsCreating(false);
  };

  const handleCreate = () => {
    resetForm();
    setIsCreating(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Nome do status é obrigatório.');
      return;
    }

    setSaving(true);
    try {
      const result = await upsertEnrollmentStatus({
        id: editingStatus?.id,
        name: name.trim(),
        color,
        is_system: false,
        requires_reason: requiresReason,
        requires_target_turma: requiresTargetTurma
      });

      if (result) {
        invalidateStatusCache();
        await loadStatuses();
        resetForm();
      } else {
        alert('Erro ao salvar status.');
      }
    } catch (e) {
      console.error('Erro:', e);
      alert('Erro ao salvar status.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (status: EnrollmentStatus) => {
    if (status.is_system) {
      alert('Não é possível excluir status do sistema.');
      return;
    }

    if (!confirm(`Deseja excluir o status "${status.name}"?`)) return;

    try {
      const success = await deleteEnrollmentStatus(status.id);
      if (success) {
        invalidateStatusCache();
        await loadStatuses();
        if (editingStatus?.id === status.id) {
          resetForm();
        }
      } else {
        alert('Erro ao excluir. O status pode estar em uso.');
      }
    } catch (e) {
      console.error('Erro:', e);
      alert('Erro ao excluir status.');
    }
  };

  if (!isOpen) return null;

  const isEditing = editingStatus !== null || isCreating;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            Configurar Status de Matrícula
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Lista de status */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-700 dark:text-gray-300">Status Cadastrados</h4>
                <button
                  type="button"
                  onClick={handleCreate}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  + Novo
                </button>
              </div>

              {loading ? (
                <div className="text-center py-8 text-gray-500">Carregando...</div>
              ) : (
                <div className="space-y-2">
                  {statuses.map(status => (
                    <div
                      key={status.id}
                      className={`flex items-center justify-between p-3 rounded-lg border-2 transition-all ${
                        editingStatus?.id === status.id
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: status.color }}
                        />
                        <span className="font-medium text-gray-800 dark:text-white">
                          {status.name}
                        </span>
                        {status.is_system && (
                          <span className="px-1.5 py-0.5 text-xs bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300 rounded">
                            Sistema
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEdit(status)}
                          className="p-1 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded"
                          title="Editar"
                        >
                          ✏️
                        </button>
                        {!status.is_system && (
                          <button
                            type="button"
                            onClick={() => handleDelete(status)}
                            className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                            title="Excluir"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {statuses.length === 0 && (
                    <p className="text-center py-4 text-gray-500">
                      Nenhum status cadastrado
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Formulário de edição */}
            <div>
              {isEditing ? (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-4">
                    {editingStatus ? 'Editar Status' : 'Novo Status'}
                  </h4>

                  <div className="space-y-4">
                    {/* Nome */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Nome *
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Ex: Em análise"
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm 
                                   bg-white dark:bg-gray-800 text-gray-800 dark:text-white
                                   focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled={editingStatus?.is_system}
                      />
                    </div>

                    {/* Cor */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Cor
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {DEFAULT_COLORS.map(c => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setColor(c)}
                            className={`w-8 h-8 rounded-full border-2 ${
                              color === c ? 'border-gray-800 dark:border-white ring-2 ring-offset-2 ring-blue-500' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <label className="text-sm text-gray-600 dark:text-gray-400">Ou escolha:</label>
                        <input
                          type="color"
                          value={color}
                          onChange={e => setColor(e.target.value)}
                          className="w-8 h-8 rounded cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Opções */}
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requiresReason}
                          onChange={e => setRequiresReason(e.target.checked)}
                          className="rounded border-gray-300"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          Exigir motivo ao alterar para este status
                        </span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requiresTargetTurma}
                          onChange={e => setRequiresTargetTurma(e.target.checked)}
                          className="rounded border-gray-300"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          Exigir turma de destino (transferência)
                        </span>
                      </label>
                    </div>

                    {/* Botões */}
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={resetForm}
                        className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 
                                   bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="flex-1 px-3 py-2 text-sm font-medium text-white 
                                   bg-blue-600 rounded-lg hover:bg-blue-700
                                   disabled:opacity-50"
                      >
                        {saving ? 'Salvando...' : 'Salvar'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                  <p className="text-center">
                    Selecione um status para editar<br />
                    ou clique em "Novo" para criar
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 
                       bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
