-- Tabela de salas para Gestão de Salas (Staff > Salas)
-- Execute no SQL Editor do Supabase se a tabela "rooms" ainda não existir.
-- O erro 400 ao criar sala costuma ocorrer quando esta tabela não existe.

CREATE TABLE IF NOT EXISTS rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  capacity INTEGER DEFAULT 0,
  type TEXT DEFAULT 'sala' CHECK (type IN ('sala', 'laboratorio', 'auditorio', 'online')),
  resources JSONB DEFAULT '[]',
  status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'manutencao')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índice para listagem por nome
CREATE INDEX IF NOT EXISTS idx_rooms_name ON rooms(name);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);

-- RLS: permitir leitura e escrita para o anon/authenticated (ajuste conforme suas políticas)
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all rooms" ON rooms;
CREATE POLICY "Allow all rooms" ON rooms FOR ALL USING (true) WITH CHECK (true);
