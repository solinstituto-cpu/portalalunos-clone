-- Modelos de contrato (modalidades e cláusulas) na escola
-- Execute no SQL Editor do Supabase para passar a salvar em school_settings em vez de localStorage.

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS contract_templates JSONB DEFAULT '{}';

COMMENT ON COLUMN school_settings.contract_templates IS 'Modelos de contrato por modalidade: { "Pós-Graduação": { modality, clauses: [] }, ... }';
