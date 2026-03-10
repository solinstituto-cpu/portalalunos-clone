-- Vincular eventos recorrentes por série (para "alterar apenas este" / "todos" / "deste em diante")
-- Execute no SQL Editor do Supabase (Dashboard → SQL Editor → New query → colar e Run).
--
-- Se você não conseguir criar eventos na Agenda (erro ao salvar), execute este script primeiro.

ALTER TABLE events
ADD COLUMN IF NOT EXISTS recurrence_series_id UUID;

CREATE INDEX IF NOT EXISTS idx_events_recurrence_series_id ON events(recurrence_series_id)
WHERE recurrence_series_id IS NOT NULL;

COMMENT ON COLUMN events.recurrence_series_id IS 'Agrupa ocorrências da mesma recorrência; usado na edição em lote (apenas este / todos / deste em diante).';
