-- Adiciona colunas de período letivo (Semestre/Trimestre/Bimestre) em school_settings.
-- Execute no SQL Editor do Supabase se a opção "Período letivo (Turmas)" não salvar.

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS period_label TEXT DEFAULT 'Semestre',
  ADD COLUMN IF NOT EXISTS period_count SMALLINT DEFAULT 2;
