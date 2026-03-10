-- Link de gravação da aula (para eventos online/híbridos)
-- Execute no Supabase SQL Editor para adicionar o campo.
ALTER TABLE events ADD COLUMN IF NOT EXISTS recording_link TEXT;
COMMENT ON COLUMN events.recording_link IS 'Link da gravação da aula (ex.: YouTube, Drive); exibido no portal do aluno e na agenda gestão.';
