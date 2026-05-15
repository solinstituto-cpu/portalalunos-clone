-- Flexibiliza constraints de shift/status da tabela turmas
-- para suportar opcoes configuraveis em "Configuracoes da Escola".
-- Execute no SQL Editor do Supabase.

ALTER TABLE turmas
  DROP CONSTRAINT IF EXISTS turmas_shift_check;

ALTER TABLE turmas
  ADD CONSTRAINT turmas_shift_check
  CHECK (
    shift IS NULL
    OR (
      btrim(shift) <> ''
      AND shift ~ '^[a-z0-9_]+$'
    )
  );

ALTER TABLE turmas
  DROP CONSTRAINT IF EXISTS turmas_status_check;

ALTER TABLE turmas
  ADD CONSTRAINT turmas_status_check
  CHECK (
    status IS NULL
    OR (
      btrim(status) <> ''
      AND status ~ '^[a-z0-9_]+$'
    )
  );

COMMENT ON CONSTRAINT turmas_shift_check ON turmas
  IS 'Turno aceito em formato tokenizado (ex.: manha, final_de_semana, sabado, noite_pos).';

COMMENT ON CONSTRAINT turmas_status_check ON turmas
  IS 'Status aceito em formato tokenizado configuravel (ex.: ativa, pausa_temporaria, em_recesso).';

