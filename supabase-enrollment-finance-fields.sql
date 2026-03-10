-- Migração: Adicionar campos financeiros em student_enrollments
-- Permite que cada matrícula tenha seus próprios dados de contrato

-- Adicionar colunas financeiras na tabela student_enrollments
ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS num_parcelas INTEGER,
  ADD COLUMN IF NOT EXISTS data_vencimento DATE,
  ADD COLUMN IF NOT EXISTS valor_sem_desconto DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS valor_com_desconto DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS vendido_por TEXT;

-- Comentários
COMMENT ON COLUMN student_enrollments.num_parcelas IS 'Número de parcelas do contrato desta matrícula';
COMMENT ON COLUMN student_enrollments.data_vencimento IS 'Data de vencimento da 1ª parcela';
COMMENT ON COLUMN student_enrollments.valor_sem_desconto IS 'Valor por parcela sem desconto (R$)';
COMMENT ON COLUMN student_enrollments.valor_com_desconto IS 'Valor por parcela com desconto (R$)';
COMMENT ON COLUMN student_enrollments.vendido_por IS 'Nome do vendedor/responsável pela matrícula';

-- Atualizar tabela de pagamentos para incluir enrollment_id
ALTER TABLE student_finance_payments
  ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES student_enrollments(id) ON DELETE CASCADE;

-- Índice para busca por enrollment
CREATE INDEX IF NOT EXISTS idx_student_finance_payments_enrollment_id 
  ON student_finance_payments(enrollment_id);

COMMENT ON COLUMN student_finance_payments.enrollment_id IS 'Referência à matrícula (para alunos com múltiplos cursos)';

-- Migrar dados existentes: copiar dados do students para enrollments (se enrollment não tiver dados)
-- Esta query atualiza enrollments que não têm dados financeiros, usando os dados do student
UPDATE student_enrollments e
SET 
  num_parcelas = COALESCE(e.num_parcelas, s.num_parcelas),
  data_vencimento = COALESCE(e.data_vencimento, s.data_vencimento),
  valor_sem_desconto = COALESCE(e.valor_sem_desconto, s.valor_sem_desconto),
  valor_com_desconto = COALESCE(e.valor_com_desconto, s.valor_com_desconto),
  vendido_por = COALESCE(e.vendido_por, s.vendido_por)
FROM students s
WHERE e.student_id = s.id
  AND e.num_parcelas IS NULL
  AND s.num_parcelas IS NOT NULL;

