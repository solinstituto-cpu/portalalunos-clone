-- Campo de observações livres para qualquer usuário (anotações internas).
-- Execute este script no SQL Editor do Supabase em ambos os bancos (Vercel e HostGator).

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS observacoes TEXT;

COMMENT ON COLUMN users.observacoes IS 'Observações internas sobre o usuário (anotações da equipe).';

