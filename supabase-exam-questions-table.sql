-- Criar tabelas exam_questions e student_exam_attempts no Supabase
-- Execute no SQL Editor do Supabase (Table Editor > New query).
-- Essas tabelas são usadas pelo portal do aluno em "Realizar prova".

-- 1) Tabela de questões (banco de questões por disciplina)
CREATE TABLE IF NOT EXISTS exam_questions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  disciplina_id UUID NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options TEXT[] NOT NULL,
  correct_answer INTEGER NOT NULL,
  difficulty VARCHAR(20) DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_questions_disciplina_id ON exam_questions(disciplina_id);

COMMENT ON TABLE exam_questions IS 'Questões para provas por turma; filtradas por disciplina_id';

-- 2) Tabela de tentativas do aluno (respostas enviadas)
CREATE TABLE IF NOT EXISTS student_exam_attempts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  exam_id UUID NOT NULL REFERENCES turma_exams(id) ON DELETE CASCADE,
  answers INTEGER[] NOT NULL,
  score DECIMAL(3,1) NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_exam_attempts_student_id ON student_exam_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_student_exam_attempts_exam_id ON student_exam_attempts(exam_id);

COMMENT ON TABLE student_exam_attempts IS 'Tentativas de prova por turma; uma linha por envio do aluno';

-- Opcional: guardar IDs das questões na ordem da prova (para mostrar acerto/erro por questão)
ALTER TABLE student_exam_attempts ADD COLUMN IF NOT EXISTS question_ids UUID[];

-- 3) RLS (opcional – libere conforme suas políticas)
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_exam_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow exam_questions read" ON exam_questions;
CREATE POLICY "Allow exam_questions read" ON exam_questions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow student_exam_attempts all" ON student_exam_attempts;
CREATE POLICY "Allow student_exam_attempts all" ON student_exam_attempts FOR ALL USING (true) WITH CHECK (true);
