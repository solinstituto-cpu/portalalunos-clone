-- Adiciona a coluna "type" na tabela rooms (Gestão de Salas).
-- Execute no SQL Editor do Supabase se o erro for: Could not find the 'type' column of 'rooms'

ALTER TABLE rooms ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'sala';

-- Opcional: restringir valores (descomente se quiser)
-- ALTER TABLE rooms DROP CONSTRAINT IF EXISTS rooms_type_check;
-- ALTER TABLE rooms ADD CONSTRAINT rooms_type_check CHECK (type IN ('sala', 'laboratorio', 'auditorio', 'online'));
