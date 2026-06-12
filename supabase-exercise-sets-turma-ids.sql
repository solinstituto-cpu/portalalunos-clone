-- Turmas específicas por conjunto de exercícios (multi-seleção).
-- NULL ou array vazio = conjunto não liberado (é preciso marcar turmas na gestão).
-- Execute no SQL Editor do Supabase após existir a tabela exercise_sets.

ALTER TABLE exercise_sets
ADD COLUMN IF NOT EXISTS turma_ids uuid[] DEFAULT NULL;

COMMENT ON COLUMN exercise_sets.turma_ids IS
  'Turmas que podem acessar o conjunto. NULL ou vazio = todas as turmas elegíveis.';

-- Migrar turma_id legado para turma_ids (uma vez)
UPDATE exercise_sets
SET turma_ids = ARRAY[turma_id]
WHERE turma_id IS NOT NULL
  AND (turma_ids IS NULL OR cardinality(turma_ids) = 0);
