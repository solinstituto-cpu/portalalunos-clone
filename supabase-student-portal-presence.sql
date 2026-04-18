-- Presença no portal do aluno (heartbeat) para métricas "online agora" / visitantes 24h.
-- Execute no SQL Editor do Supabase após access_logs.

CREATE TABLE IF NOT EXISTS student_portal_presence (
  student_id TEXT PRIMARY KEY,
  user_id TEXT,
  last_path TEXT,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_portal_presence_last_seen
  ON student_portal_presence (last_seen_at DESC);

COMMENT ON TABLE student_portal_presence IS 'Último heartbeat do aluno no portal (/aluno/*). Atualizado ao mudar de rota e a cada ~1 min. No painel, “online” usa janela STUDENT_PORTAL_ONLINE_PRESENCE_WINDOW_MIN no app (ex.: 12 min).';

-- Ajuste RLS conforme seu projeto (ex.: leitura só para autenticados staff).
-- Exemplo permissivo (somente se já usa políticas abertas para outras tabelas de gestão):
-- ALTER TABLE student_portal_presence ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "anon_insert_presence" ON student_portal_presence FOR INSERT TO anon WITH CHECK (true);
-- CREATE POLICY "anon_update_presence" ON student_portal_presence FOR UPDATE TO anon USING (true) WITH CHECK (true);
-- CREATE POLICY "anon_select_presence" ON student_portal_presence FOR SELECT TO anon USING (true);
