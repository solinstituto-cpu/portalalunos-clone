-- Histórico persistente ao REMOVER matrícula do cadastro (sem parcelas pagas)
-- Execute no SQL Editor do Supabase.

-- Status do sistema para exclusão definitiva do cadastro
INSERT INTO enrollment_statuses (name, color, is_system, order_index, requires_reason, requires_target_turma)
VALUES ('Removida', '#9CA3AF', true, 99, false, false)
ON CONFLICT (name) DO NOTHING;

-- Histórico não some quando a matrícula é excluída
ALTER TABLE enrollment_status_history
  ALTER COLUMN enrollment_id DROP NOT NULL;

ALTER TABLE enrollment_status_history
  DROP CONSTRAINT IF EXISTS enrollment_status_history_enrollment_id_fkey;

ALTER TABLE enrollment_status_history
  ADD CONSTRAINT enrollment_status_history_enrollment_id_fkey
  FOREIGN KEY (enrollment_id) REFERENCES student_enrollments(id) ON DELETE SET NULL;

-- Snapshot para exibir curso/turma mesmo após exclusão
ALTER TABLE enrollment_status_history
  ADD COLUMN IF NOT EXISTS course_id uuid;

ALTER TABLE enrollment_status_history
  ADD COLUMN IF NOT EXISTS course_name text;

ALTER TABLE enrollment_status_history
  ADD COLUMN IF NOT EXISTS turma_name text;

-- Cobranças PIX/boleto não bloqueiam exclusão da matrícula (apenas referência opcional)
ALTER TABLE pix_charges
  DROP CONSTRAINT IF EXISTS pix_charges_enrollment_id_fkey;

ALTER TABLE pix_charges
  ADD CONSTRAINT pix_charges_enrollment_id_fkey
  FOREIGN KEY (enrollment_id) REFERENCES student_enrollments(id) ON DELETE SET NULL;

ALTER TABLE boleto_charges
  DROP CONSTRAINT IF EXISTS boleto_charges_enrollment_id_fkey;

ALTER TABLE boleto_charges
  ADD CONSTRAINT boleto_charges_enrollment_id_fkey
  FOREIGN KEY (enrollment_id) REFERENCES student_enrollments(id) ON DELETE SET NULL;
