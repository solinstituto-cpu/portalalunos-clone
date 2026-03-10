-- Texto abaixo do nome/logo na tela de login (configurável em Configurações da Escola)
-- Execute no SQL Editor do Supabase.

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS login_subtitle TEXT;
COMMENT ON COLUMN school_settings.login_subtitle IS 'Texto exibido abaixo do nome da instituição na tela de login (ex.: "Acesse sua conta para acompanhar...").';
