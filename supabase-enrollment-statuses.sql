-- =============================================
-- SISTEMA DE STATUS DE MATRÍCULA POR TURMA
-- =============================================
-- Execute no Supabase SQL Editor

-- 1) Tabela de status de enrollment (matricula)
CREATE TABLE IF NOT EXISTS enrollment_statuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL UNIQUE,
  color VARCHAR(7) DEFAULT '#6B7280',
  is_system BOOLEAN DEFAULT false,
  order_index INTEGER DEFAULT 0,
  requires_reason BOOLEAN DEFAULT false,
  requires_target_turma BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE enrollment_statuses IS 'Status de matrícula (Pré-Matrícula, Confirmado, Cancelado, etc.)';
COMMENT ON COLUMN enrollment_statuses.is_system IS 'Status do sistema não podem ser excluídos';
COMMENT ON COLUMN enrollment_statuses.requires_reason IS 'Ao mudar para este status, pede motivo';
COMMENT ON COLUMN enrollment_statuses.requires_target_turma IS 'Ao mudar para este status, pede turma de destino (transferência)';

-- 2) Inserir status padrão do sistema
INSERT INTO enrollment_statuses (name, color, is_system, order_index, requires_reason, requires_target_turma) VALUES
  ('Pré-Matrícula', '#F59E0B', true, 1, false, false),
  ('Confirmado', '#10B981', true, 2, false, false),
  ('Cancelado', '#EF4444', true, 3, true, false),
  ('Transferido', '#8B5CF6', true, 4, true, true),
  ('Trancado', '#6B7280', true, 5, true, false)
ON CONFLICT (name) DO NOTHING;

-- 3) Adicionar colunas na tabela student_enrollments
ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS status_id uuid REFERENCES enrollment_statuses(id);

ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMPTZ;

ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS status_reason TEXT;

ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS transferred_to_turma_id uuid REFERENCES turmas(id);

COMMENT ON COLUMN student_enrollments.status_id IS 'Status atual da matrícula nesta turma';
COMMENT ON COLUMN student_enrollments.status_changed_at IS 'Data/hora da última mudança de status';
COMMENT ON COLUMN student_enrollments.status_reason IS 'Motivo da mudança de status (cancelamento, trancamento, etc.)';
COMMENT ON COLUMN student_enrollments.transferred_to_turma_id IS 'Turma de destino quando status é Transferido';

-- 4) Tabela de histórico de status
CREATE TABLE IF NOT EXISTS enrollment_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES student_enrollments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL,
  turma_id uuid NOT NULL,
  old_status_id uuid REFERENCES enrollment_statuses(id),
  new_status_id uuid REFERENCES enrollment_statuses(id),
  reason TEXT,
  transferred_to_turma_id uuid REFERENCES turmas(id),
  changed_by_name VARCHAR(100),
  changed_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enrollment_status_history_enrollment_id 
  ON enrollment_status_history(enrollment_id);

CREATE INDEX IF NOT EXISTS idx_enrollment_status_history_student_id 
  ON enrollment_status_history(student_id);

COMMENT ON TABLE enrollment_status_history IS 'Histórico de mudanças de status de matrícula';

-- 5) RLS para enrollment_statuses
ALTER TABLE enrollment_statuses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view enrollment statuses" ON enrollment_statuses;
CREATE POLICY "Anyone can view enrollment statuses"
  ON enrollment_statuses FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Staff can manage enrollment statuses" ON enrollment_statuses;
CREATE POLICY "Staff can manage enrollment statuses"
  ON enrollment_statuses FOR ALL
  USING (true)
  WITH CHECK (true);

-- 6) RLS para enrollment_status_history
ALTER TABLE enrollment_status_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view status history" ON enrollment_status_history;
CREATE POLICY "Anyone can view status history"
  ON enrollment_status_history FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Staff can insert status history" ON enrollment_status_history;
CREATE POLICY "Staff can insert status history"
  ON enrollment_status_history FOR INSERT
  WITH CHECK (true);

-- 7) Definir status padrão para matrículas existentes (Pré-Matrícula)
UPDATE student_enrollments 
SET status_id = (SELECT id FROM enrollment_statuses WHERE name = 'Pré-Matrícula' LIMIT 1)
WHERE status_id IS NULL;
