-- =============================================
-- DOCUMENTOS DO ALUNO: Contratos e Declarações
-- =============================================
-- Execute no Supabase SQL Editor

-- 1) Tabela para armazenar referência aos documentos disponibilizados
CREATE TABLE IF NOT EXISTS student_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_type VARCHAR(50) NOT NULL, -- 'contrato', 'declaracao_matricula', etc
  file_path TEXT NOT NULL, -- Path no Storage
  file_name TEXT, -- Nome original do arquivo
  description TEXT, -- Descrição opcional
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES users(id), -- Quem disponibilizou
  
  -- Dados extras do contrato (para histórico)
  contract_modality VARCHAR(100),
  contract_course_name TEXT,
  contract_turma_name TEXT
);

-- 2) Índices
CREATE INDEX IF NOT EXISTS idx_student_documents_student ON student_documents(student_id);
CREATE INDEX IF NOT EXISTS idx_student_documents_type ON student_documents(document_type);

-- 3) Comentários
COMMENT ON TABLE student_documents IS 'Documentos disponibilizados para alunos (contratos, declarações, etc)';
COMMENT ON COLUMN student_documents.document_type IS 'Tipo: contrato, declaracao_matricula';
COMMENT ON COLUMN student_documents.file_path IS 'Caminho do arquivo no Supabase Storage (bucket student-contracts)';

-- 4) RLS Policies
ALTER TABLE student_documents ENABLE ROW LEVEL SECURITY;

-- Permitir todas operações para anon (o sistema usa conexão anon do Supabase)
DROP POLICY IF EXISTS "Alunos veem seus documentos" ON student_documents;
DROP POLICY IF EXISTS "Staff gerencia documentos" ON student_documents;
DROP POLICY IF EXISTS "Staff pode visualizar documentos" ON student_documents;
DROP POLICY IF EXISTS "Staff pode inserir documentos" ON student_documents;
DROP POLICY IF EXISTS "Staff pode atualizar documentos" ON student_documents;
DROP POLICY IF EXISTS "Staff pode deletar documentos" ON student_documents;
DROP POLICY IF EXISTS "Allow all for anon" ON student_documents;

CREATE POLICY "Allow all for anon" ON student_documents
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

-- 5) Criar bucket para contratos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('student-contracts', 'student-contracts', false)
ON CONFLICT (id) DO NOTHING;

-- 6) Políticas do Storage bucket
DROP POLICY IF EXISTS "Upload de contratos" ON storage.objects;
DROP POLICY IF EXISTS "Download de contratos" ON storage.objects;
DROP POLICY IF EXISTS "Delete de contratos" ON storage.objects;
DROP POLICY IF EXISTS "student-contracts anon access" ON storage.objects;

-- Permitir todas operações no bucket para anon
CREATE POLICY "student-contracts anon access" ON storage.objects
  FOR ALL TO anon
  USING (bucket_id = 'student-contracts')
  WITH CHECK (bucket_id = 'student-contracts');

-- 7) View para facilitar consultas
CREATE OR REPLACE VIEW v_student_documents AS
SELECT 
  sd.*,
  u.name as student_name,
  u.email as student_email,
  cb.name as created_by_name
FROM student_documents sd
LEFT JOIN users u ON sd.student_id = u.id
LEFT JOIN users cb ON sd.created_by = cb.id;
