-- Se você receber erro "events_status_check" ao criar eventos, o CHECK da tabela
-- pode estar em inglês. Execute este script no SQL Editor do Supabase para aceitar
-- os valores em português que a aplicação envia: agendado, concluido, cancelado.

ALTER TABLE events
DROP CONSTRAINT IF EXISTS events_status_check;

ALTER TABLE events
ADD CONSTRAINT events_status_check
CHECK (status IN ('agendado', 'concluido', 'cancelado'));

-- Ajustar o default para novos registros
ALTER TABLE events
ALTER COLUMN status SET DEFAULT 'agendado';
