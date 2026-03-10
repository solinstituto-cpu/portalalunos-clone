-- Recados da escola para professores e alunos
-- Execute no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS school_recados (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  audience VARCHAR(20) NOT NULL CHECK (audience IN ('teacher', 'student')),
  title VARCHAR(500) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_school_recados_audience ON school_recados(audience);
CREATE INDEX IF NOT EXISTS idx_school_recados_created_at ON school_recados(created_at DESC);

ALTER TABLE school_recados ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all school_recados" ON school_recados FOR ALL USING (true) WITH CHECK (true);
