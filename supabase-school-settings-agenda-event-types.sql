-- Adiciona colunas para calendário da agenda e tipos de aula (Presencial, Online, Híbrido etc.)
-- Você precisa rodar este script no Supabase: Dashboard > SQL Editor > New query > colar e Run.
-- Usado em Configurações da Escola > Calendário e tipos de aula.

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS agenda_start_hour integer DEFAULT 7,
  ADD COLUMN IF NOT EXISTS agenda_end_hour integer DEFAULT 22,
  ADD COLUMN IF NOT EXISTS event_types text;

-- event_types armazena JSON: [{"value":"presencial","label":"Presencial","hasLink":false},{"value":"online","label":"Online","hasLink":true},{"value":"hibrido","label":"Híbrido","hasLink":true}]
-- Se NULL, a aplicação usa os valores padrão acima.
