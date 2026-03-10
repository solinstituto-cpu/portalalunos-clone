-- Cores da tela de login (configuráveis em Configurações da Escola)
-- Execute no SQL Editor do Supabase.

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS login_primary_color VARCHAR(20);
ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS login_button_color VARCHAR(20);
COMMENT ON COLUMN school_settings.login_primary_color IS 'Cor principal do painel esquerdo do login (hex, ex.: #ea580c).';
COMMENT ON COLUMN school_settings.login_button_color IS 'Cor do botão Entrar no login (hex, ex.: #d97706).';
