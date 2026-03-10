-- Adiciona coluna available_durations na tabela de configuração de horários
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- 1. Adiciona a coluna se não existir
ALTER TABLE secretaria_schedule_config 
ADD COLUMN IF NOT EXISTS available_durations INTEGER[];

-- 2. Atualiza todos os registros existentes com available_durations NULL
UPDATE secretaria_schedule_config 
SET available_durations = ARRAY[15, 30, 45, 60, 90, 120]
WHERE available_durations IS NULL;

-- 3. Remove registros duplicados mantendo apenas 1
DELETE FROM secretaria_schedule_config a
USING secretaria_schedule_config b
WHERE a.id > b.id;

-- Comentário descritivo
COMMENT ON COLUMN secretaria_schedule_config.available_durations IS 'Array com as durações disponíveis para agendamento de consultas (em minutos)';
