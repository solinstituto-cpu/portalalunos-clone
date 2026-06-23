import Modal from './Modal';
import EnrollmentStatusHistory from './EnrollmentStatusHistory';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  userId?: string;
  studentId?: string;
  enrollmentId?: string;
  turmaName?: string;
}

export default function EnrollmentLifecycleHistoryModal({
  isOpen,
  onClose,
  userId,
  studentId,
  enrollmentId,
  turmaName,
}: Props) {
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={turmaName ? `Histórico — ${turmaName}` : 'Histórico de matrícula'}
    >
      <p className="text-sm text-gray-500 mb-4">
        Registro de alterações de status, desativações e motivos informados pela equipe.
      </p>
      <EnrollmentStatusHistory
        userId={userId}
        studentId={studentId}
        enrollmentId={enrollmentId}
        compact={false}
      />
      <div className="flex justify-end mt-4">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50"
        >
          Fechar
        </button>
      </div>
    </Modal>
  );
}
