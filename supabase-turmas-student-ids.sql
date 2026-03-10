-- Coluna student_ids na tabela turmas (lista de IDs dos alunos matriculados).
-- Execute no SQL Editor do Supabase se a coluna ainda não existir.

ALTER TABLE turmas ADD COLUMN IF NOT EXISTS student_ids UUID[] DEFAULT '{}';

COMMENT ON COLUMN turmas.student_ids IS 'IDs dos alunos matriculados nesta turma';
