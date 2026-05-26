-- =============================================================================
-- Corrige UNIQUE de student_finance_payments para incluir enrollment_id
-- =============================================================================
-- Antes: UNIQUE(student_id, parcela_numero)
--   ▸ Aluno com 2 matrículas e "parcela 1" em ambas dava conflito.
-- Depois: UNIQUE(student_id, enrollment_id, parcela_numero)
--   ▸ Permite mesma parcela em matrículas diferentes do mesmo aluno.
--   ▸ Postgres trata NULL como distinto em UNIQUE, então registros legados
--     sem enrollment_id continuam permitidos.
-- =============================================================================

-- 1) Verifica duplicidades atuais (não bloqueia, só avisa)
DO $$
DECLARE
  dup_count INT;
BEGIN
  SELECT COUNT(*) INTO dup_count
  FROM (
    SELECT student_id, enrollment_id, parcela_numero, COUNT(*) c
    FROM student_finance_payments
    WHERE enrollment_id IS NOT NULL
    GROUP BY 1, 2, 3
    HAVING COUNT(*) > 1
  ) d;
  IF dup_count > 0 THEN
    RAISE NOTICE 'Aviso: existem % combinações duplicadas (student_id, enrollment_id, parcela_numero). Limpe-as antes da nova UNIQUE.', dup_count;
  ELSE
    RAISE NOTICE 'OK: nenhuma duplicidade encontrada por (student_id, enrollment_id, parcela_numero).';
  END IF;
END $$;

-- 2) Remove a constraint/índice antigos (qualquer um deles).
ALTER TABLE student_finance_payments
  DROP CONSTRAINT IF EXISTS student_finance_payments_student_id_parcela_numero_key;

DO $$
DECLARE
  con_name TEXT;
BEGIN
  FOR con_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'student_finance_payments'::regclass
      AND contype = 'u'
      AND conname LIKE '%parcela_numero%'
  LOOP
    EXECUTE format('ALTER TABLE student_finance_payments DROP CONSTRAINT %I', con_name);
  END LOOP;
END $$;

-- 3) Adiciona a nova constraint UNIQUE simples (compatível com onConflict do PostgREST).
ALTER TABLE student_finance_payments
  ADD CONSTRAINT student_finance_payments_student_enrollment_parcela_key
  UNIQUE (student_id, enrollment_id, parcela_numero);

-- 4) Índice para acelerar SELECT por (student_id, enrollment_id).
CREATE INDEX IF NOT EXISTS idx_student_finance_payments_student_enrollment
  ON student_finance_payments (student_id, enrollment_id);
