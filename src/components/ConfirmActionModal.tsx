import type { ReactNode } from 'react';

export const DEFAULT_CONFIRM_MESSAGE = 'Esta ação não poderá ser desfeita. Deseja continuar?';

interface ConfirmActionModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
}

export default function ConfirmActionModal({
  open,
  onClose,
  title = 'Confirmar ação',
  message = DEFAULT_CONFIRM_MESSAGE,
  confirmLabel = 'Continuar',
  cancelLabel = 'Cancelar',
  onConfirm,
  loading = false
}: ConfirmActionModalProps) {
  if (!open) return null;

  async function handleConfirm() {
    await onConfirm();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-md rounded-xl shadow-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-lg text-gray-900 mb-2">{title}</h3>
        <div className="text-gray-600 text-sm mb-6">
          {typeof message === 'string' ? <p>{message}</p> : message}
        </div>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50"
          >
            {loading ? 'Aguarde...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
