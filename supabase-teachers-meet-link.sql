-- Link do professor para aulas online/híbridas (Meet, Zoom, etc.)
-- Execute no SQL Editor do Supabase.

ALTER TABLE teachers ADD COLUMN IF NOT EXISTS meet_link TEXT;
