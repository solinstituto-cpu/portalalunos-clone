-- Tabela de configurações da escola (documentos, logo, dados para contratos etc.)
-- Execute no SQL Editor do Supabase se a página Configurações da Escola der erro ao carregar.

CREATE TABLE IF NOT EXISTS school_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Instituto Sol',
  cnpj TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  phone TEXT,
  email TEXT,
  logo_url TEXT,
  director_name TEXT,
  coordinator_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Garantir que exista apenas um registro (configuração única)
INSERT INTO school_settings (name)
SELECT 'Instituto Sol'
WHERE NOT EXISTS (SELECT 1 FROM school_settings LIMIT 1);

-- RLS (opcional: liberar leitura/escrita para usuários autenticados)
ALTER TABLE school_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all school_settings" ON school_settings FOR ALL USING (true) WITH CHECK (true);
