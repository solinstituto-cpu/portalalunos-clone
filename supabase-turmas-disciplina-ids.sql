-- Adicionar suporte a múltiplas disciplinas por turma
-- Execute no SQL Editor do Supabase.

-- Adicionar coluna disciplina_ids (array de UUIDs) na tabela turmas
ALTER TABLE turmas ADD COLUMN IF NOT EXISTS disciplina_ids TEXT[] DEFAULT '{}';

-- Se disciplina_id existir mas disciplina_ids estiver vazio, migrar disciplina_id para disciplina_ids
UPDATE turmas 
SET disciplina_ids = ARRAY[disciplina_id::TEXT]
WHERE disciplina_id IS NOT NULL 
  AND (disciplina_ids IS NULL OR array_length(disciplina_ids, 1) IS NULL);
