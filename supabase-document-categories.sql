-- =============================================
-- CATEGORIAS DE DOCUMENTOS + STORAGE WORD
-- Execute no SQL Editor do Supabase
-- =============================================

-- Templates editáveis por categoria (JSONB em school_settings)
ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS document_category_templates JSONB DEFAULT '{}';

COMMENT ON COLUMN school_settings.document_category_templates IS
  'Templates por tipo de documento: título, textos, campos manuais, fonte (system|word), path do Word.';

-- Histórico de documentos gerados (se ainda não existir)
CREATE TABLE IF NOT EXISTS generated_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES users(id) ON DELETE SET NULL,
  template_type VARCHAR(80) NOT NULL,
  document_data JSONB DEFAULT '{}',
  generated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  generated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_generated_documents_student ON generated_documents(student_id);
CREATE INDEX IF NOT EXISTS idx_generated_documents_type ON generated_documents(template_type);

ALTER TABLE generated_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all generated_documents" ON generated_documents;
CREATE POLICY "Allow all generated_documents" ON generated_documents
  FOR ALL USING (true) WITH CHECK (true);

-- Bucket para modelos Word (.docx) por categoria
INSERT INTO storage.buckets (id, name, public)
VALUES ('document-word-templates', 'document-word-templates', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "document-word-templates anon access" ON storage.objects;
CREATE POLICY "document-word-templates anon access" ON storage.objects
  FOR ALL TO anon
  USING (bucket_id = 'document-word-templates')
  WITH CHECK (bucket_id = 'document-word-templates');
