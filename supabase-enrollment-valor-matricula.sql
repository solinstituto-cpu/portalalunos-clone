-- Migração: adicionar valor de matrícula por matrícula
ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS valor_matricula DECIMAL(10,2);

COMMENT ON COLUMN student_enrollments.valor_matricula IS
  'Valor de matrícula (taxa de inscrição) desta matrícula, em reais.';

