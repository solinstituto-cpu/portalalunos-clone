-- Validade da carteirinha de estudante (em meses a partir da emissão)
-- Execute no SQL Editor do Supabase para poder configurar em Configurações da Escola.

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS carteirinha_validity_months INTEGER DEFAULT 12;

COMMENT ON COLUMN school_settings.carteirinha_validity_months IS 'Validade da carteirinha em meses (ex.: 12 = 1 ano). Usado no documento Carteirinha de Estudante.';
