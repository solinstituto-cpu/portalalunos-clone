-- Adiciona coluna para cor do portal do aluno (tela inicial)
-- Execute no Supabase SQL Editor se a coluna não existir

ALTER TABLE school_settings
ADD COLUMN IF NOT EXISTS portal_aluno_primary_color TEXT;

COMMENT ON COLUMN school_settings.portal_aluno_primary_color IS 'Cor principal da tela inicial do portal do aluno (hex, ex.: #1e3a8a). Se vazio, usa azul padrão.';
