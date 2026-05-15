-- Permite "final de semana" no campo shift da tabela turmas.
-- Execute no SQL Editor do Supabase (projeto em produção).

ALTER TABLE turmas
  DROP CONSTRAINT IF EXISTS turmas_shift_check;

ALTER TABLE turmas
  ADD CONSTRAINT turmas_shift_check
  CHECK (shift IS NULL OR shift IN ('manha', 'tarde', 'noite', 'final_de_semana'));

COMMENT ON CONSTRAINT turmas_shift_check ON turmas
  IS 'Turnos permitidos: manha, tarde, noite, final_de_semana';
