-- =============================================================================
-- EXERCISES - Adicionar coluna questions_per_attempt
-- =============================================================================
-- Data: 2026-03-05
-- Descrição: Adiciona coluna para definir número de questões por tentativa
-- Quando > 0, cada tentativa sorteia N questões diferentes do pool
-- =============================================================================

-- Adicionar coluna questions_per_attempt na tabela exercises
ALTER TABLE exercises 
ADD COLUMN IF NOT EXISTS questions_per_attempt INTEGER DEFAULT 0;

-- Comentário explicativo
COMMENT ON COLUMN exercises.questions_per_attempt IS 
  'Número de questões exibidas por tentativa. 0 = usar todas as questões vinculadas ao exercício. Quando > 0, sorteia N questões aleatoriamente a cada nova tentativa.';
