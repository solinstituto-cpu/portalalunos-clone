-- ===========================================
-- OPÇÕES CONFIGURÁVEIS DE TURMAS
-- Adiciona colunas para turnos e status customizáveis
-- ===========================================

-- Adicionar colunas para turnos e status (JSONB para flexibilidade)
ALTER TABLE school_settings 
ADD COLUMN IF NOT EXISTS turma_shifts JSONB,
ADD COLUMN IF NOT EXISTS turma_statuses JSONB;

-- Valores default (opcional - já configuramos defaults no frontend)
-- UPDATE school_settings 
-- SET turma_shifts = '[{"value":"manha","label":"Manhã"},{"value":"tarde","label":"Tarde"},{"value":"noite","label":"Noite"}]'::jsonb
-- WHERE turma_shifts IS NULL;

-- UPDATE school_settings 
-- SET turma_statuses = '[{"value":"ativa","label":"Ativa"},{"value":"inativa","label":"Inativa"},{"value":"concluida","label":"Concluída"}]'::jsonb
-- WHERE turma_statuses IS NULL;
