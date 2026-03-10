-- Melhorias em Recados: lidos/não lidos, validade, anexos
-- Execute no SQL Editor do Supabase.

-- Colunas novas em school_recados
ALTER TABLE school_recados
  ADD COLUMN IF NOT EXISTS valid_until TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS attachment_url TEXT,
  ADD COLUMN IF NOT EXISTS attachment_name TEXT;

COMMENT ON COLUMN school_recados.valid_until IS 'Recado deixa de ser exibido após esta data (opcional).';
COMMENT ON COLUMN school_recados.attachment_url IS 'URL ou base64 do anexo (PDF, imagem).';
COMMENT ON COLUMN school_recados.attachment_name IS 'Nome do arquivo para download.';

-- Controle de leitura (quem leu qual recado)
CREATE TABLE IF NOT EXISTS recado_reads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  recado_id UUID NOT NULL REFERENCES school_recados(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(recado_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_recado_reads_recado ON recado_reads(recado_id);
CREATE INDEX IF NOT EXISTS idx_recado_reads_user ON recado_reads(user_id);

ALTER TABLE recado_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all recado_reads" ON recado_reads FOR ALL USING (true) WITH CHECK (true);
