-- Tabela de férias e feriados (Supabase)
-- Execute no SQL Editor do Supabase se a tabela ainda não existir.

CREATE TABLE IF NOT EXISTS holidays (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('feriado', 'recesso', 'ferias')),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para consultas por período
CREATE INDEX IF NOT EXISTS idx_holidays_dates ON holidays (start_date, end_date);

-- Permitir leitura e escrita (ajuste RLS conforme sua política)
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read holidays" ON holidays FOR SELECT USING (true);
CREATE POLICY "Allow insert holidays" ON holidays FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update holidays" ON holidays FOR UPDATE USING (true);
CREATE POLICY "Allow delete holidays" ON holidays FOR DELETE USING (true);
