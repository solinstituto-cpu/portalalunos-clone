-- Adicionar coluna permissions na tabela users (se não existir)
-- Execute no SQL Editor do Supabase para que as permissões marcadas no modal de usuários sejam salvas.

ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '[]';

COMMENT ON COLUMN users.permissions IS 'Array de permissões do usuário (ex: config_escola, student_preview, delete_materials). Usado para controle de acesso granular.';
