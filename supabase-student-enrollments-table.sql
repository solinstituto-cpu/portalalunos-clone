-- Tabela de matrículas de alunos (permite múltiplos cursos/turmas e escolha de disciplinas por turma)
-- Execute no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS student_enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE NOT NULL,
  turma_id UUID REFERENCES turmas(id) ON DELETE CASCADE NOT NULL,
  disciplina_ids TEXT[] DEFAULT '{}', -- Disciplinas que o aluno cursa nesta turma (subconjunto das disciplinas da turma)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, turma_id, disciplina_ids), -- Permite mesma turma com disciplinas diferentes
  UNIQUE(student_id, turma_id, disciplina_ids)
);

-- Índices para consultas rápidas
CREATE INDEX IF NOT EXISTS idx_student_enrollments_user_id ON student_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_student_enrollments_student_id ON student_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_student_enrollments_turma_id ON student_enrollments(turma_id);
CREATE INDEX IF NOT EXISTS idx_student_enrollments_course_id ON student_enrollments(course_id);

-- RLS
ALTER TABLE student_enrollments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all student_enrollments" ON student_enrollments FOR ALL USING (true) WITH CHECK (true);
