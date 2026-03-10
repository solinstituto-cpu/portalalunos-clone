-- Adicionar coluna last_login na tabela users (registro de último acesso)
-- Execute no SQL Editor do Supabase para que "Último Login" apareça no painel de Usuários.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS last_login TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN users.last_login IS 'Data/hora do último login no portal (atualizado no login).';
