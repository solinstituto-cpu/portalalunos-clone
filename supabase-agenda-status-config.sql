-- Configuração de status da Agenda em Configurações da Escola
-- 1) Cria coluna para armazenar JSON dos status customizáveis
-- 2) Libera o campo events.status para aceitar status personalizados
-- Execute no SQL Editor do Supabase.

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS agenda_event_statuses text;

ALTER TABLE events
  DROP CONSTRAINT IF EXISTS events_status_check;

ALTER TABLE events
  ADD CONSTRAINT events_status_check
  CHECK (status IS NOT NULL AND btrim(status) <> '');

ALTER TABLE events
  ALTER COLUMN status SET DEFAULT 'agendado';

