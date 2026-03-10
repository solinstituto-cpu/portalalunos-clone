-- Registro de acessos ao sistema (últimos acessos no painel de gestão)
-- Execute no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS access_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_access_logs_created_at ON access_logs(created_at DESC);

COMMENT ON TABLE access_logs IS 'Log de acessos/páginas para exibir em Últimos Acessos no painel de gestão.';
