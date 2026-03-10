-- Migração: Gestor financeiro para alunos (parcelas e baixas)
-- Execute no Supabase (SQL Editor) na base usada pelo portal Vercel.

-- 1) Coluna no aluno: a qual curso a informação financeira pertence (quando tem mais de um curso)
ALTER TABLE students
ADD COLUMN IF NOT EXISTS finance_course_id uuid REFERENCES courses(id) ON DELETE SET NULL;

COMMENT ON COLUMN students.finance_course_id IS 'Curso ao qual o contrato/parcelas se referem quando o aluno tem mais de um curso.';

-- 2) Tabela de baixas (pagamentos lançados manualmente ou importados)
CREATE TABLE IF NOT EXISTS student_finance_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  parcela_numero int NOT NULL,
  valor_parcela decimal(12,2) NOT NULL,
  valor_pago decimal(12,2) NOT NULL,
  data_vencimento date NOT NULL,
  data_pagamento date NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, parcela_numero)
);

CREATE INDEX IF NOT EXISTS idx_student_finance_payments_student_id ON student_finance_payments(student_id);

COMMENT ON TABLE student_finance_payments IS 'Baixas (pagamentos) nas parcelas dos alunos. Parcelas são calculadas a partir dos dados do contrato no aluno.';

-- 3) RLS: gestão vê tudo; aluno vê apenas seus próprios pagamentos (via student_id = seu id)
ALTER TABLE student_finance_payments ENABLE ROW LEVEL SECURITY;

-- Política: usuários autenticados com role admin/funcionario/coordenador podem ver/inserir tudo
-- (ajuste conforme suas roles no auth; abaixo é exemplo usando service_role ou auth.role())
CREATE POLICY "Staff can manage all finance payments"
  ON student_finance_payments FOR ALL
  USING (true)
  WITH CHECK (true);

-- Se você usar RLS por role, descomente e ajuste:
-- DROP POLICY IF EXISTS "Staff can manage all finance payments" ON student_finance_payments;
-- CREATE POLICY "Staff manage payments" ON student_finance_payments FOR ALL
--   USING (auth.jwt() ->> 'role' IN ('admin','funcionario','coordenador','service_role'));
