import { useState } from 'react';
import Modal from './Modal';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
  studentName: string;
  turmaLabel?: string;
  loading?: boolean;
}

export default function DeactivateEnrollmentModal({
  isOpen,
  onClose,
  onConfirm,
  studentName,
  turmaLabel,
  loading = false,
}: Props) {
  const [reason, setReason] = useState('');

  const handleClose = () => {
    if (loading) return;
    setReason('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      alert('Informe o motivo da desativação.');
      return;
    }
    await onConfirm(reason.trim());
    setReason('');
  };

  return (
    <Modal open={isOpen} onClose={handleClose} title="Desativar matrícula">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <p className="text-sm text-gray-600">
          O aluno <strong>{studentName}</strong>
          {turmaLabel ? <> na turma <strong>{turmaLabel}</strong></> : null} terá esta matrícula
          cancelada. Parcelas não pagas serão canceladas e o aluno sairá das chamadas, agenda e acesso
          vinculado a esta matrícula.
        </p>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Motivo / observação *
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500"
            placeholder="Descreva o motivo da desativação (ficará registrado no histórico)."
            disabled={loading}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="px-4 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50"
          >
            Voltar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? 'Desativando…' : 'Confirmar desativação'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
