-- Corrige erro "Could not find the 'total_vagas' column of 'planning_lessons'"
-- Execute no SQL Editor do Supabase se ao salvar o planejamento aparecer esse erro.

ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS total_vagas INTEGER;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS vagas_disponiveis INTEGER;
