-- Campo de foto do perfil para usuários e alunos.
-- Execute no SQL Editor do Supabase (uma vez).
-- Não altera dados existentes; apenas adiciona a coluna se ainda não existir.

-- Tabela users (admin, professor, aluno, secretaria, etc.)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS photo_url TEXT;

COMMENT ON COLUMN users.photo_url IS 'URL ou base64 da foto do perfil (ex.: carteirinha, sidebar).';

-- Tabela students (cópia da foto do user para documentos como carteirinha)
ALTER TABLE students
ADD COLUMN IF NOT EXISTS photo_url TEXT;

COMMENT ON COLUMN students.photo_url IS 'Foto do aluno (carteirinha, listagens); pode espelhar users.photo_url.';
