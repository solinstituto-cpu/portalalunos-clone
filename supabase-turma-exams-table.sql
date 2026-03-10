-- Tabela de provas por turma (Supabase)
-- Execute no SQL Editor do Supabase.
-- Usada pela Gestão de Provas e pelo Portal do Aluno (sem localStorage).

CREATE TABLE IF NOT EXISTS turma_exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  disciplina_id UUID NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
  turma_id UUID NOT NULL REFERENCES turmas(id) ON DELETE CASCADE,
  total_questions INTEGER NOT NULL DEFAULT 10,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  available_from TIMESTAMP WITH TIME ZONE NOT NULL,
  available_until TIMESTAMP WITH TIME ZONE NOT NULL,
  max_attempts INTEGER DEFAULT 3,
  passing_score INTEGER DEFAULT 60,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para consultas do portal (por turma) e listagem
CREATE INDEX IF NOT EXISTS idx_turma_exams_turma_id ON turma_exams(turma_id);
CREATE INDEX IF NOT EXISTS idx_turma_exams_disciplina_id ON turma_exams(disciplina_id);
CREATE INDEX IF NOT EXISTS idx_turma_exams_available_from ON turma_exams(available_from);
CREATE INDEX IF NOT EXISTS idx_turma_exams_is_active ON turma_exams(is_active) WHERE is_active = true;

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_turma_exams_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_turma_exams_updated_at ON turma_exams;
CREATE TRIGGER trigger_turma_exams_updated_at
  BEFORE UPDATE ON turma_exams
  FOR EACH ROW
  EXECUTE PROCEDURE update_turma_exams_updated_at();

-- RLS (opcional: liberar leitura/escrita conforme suas políticas)
ALTER TABLE turma_exams ENABLE ROW LEVEL SECURITY;

-- Política permissiva para uso com auth do projeto (ajuste se usar RLS restritivo)
DROP POLICY IF EXISTS "Allow all turma_exams" ON turma_exams;
CREATE POLICY "Allow all turma_exams" ON turma_exams
  FOR ALL USING (true) WITH CHECK (true);

COMMENT ON TABLE turma_exams IS 'Provas por turma; fonte única para Gestão de Provas e Portal do Aluno';

-- Se a tabela já existir e faltar colunas, execute os ALTERs abaixo (um por vez):
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS total_questions INTEGER NOT NULL DEFAULT 10;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS duration_minutes INTEGER NOT NULL DEFAULT 60;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS available_from TIMESTAMP WITH TIME ZONE;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS available_until TIMESTAMP WITH TIME ZONE;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS max_attempts INTEGER DEFAULT 3;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS passing_score INTEGER DEFAULT 60;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
