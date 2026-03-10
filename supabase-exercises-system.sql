-- =============================================
-- SISTEMA DE EXERCÍCIOS + NOTAS PRÁTICAS
-- =============================================
-- Execute no Supabase SQL Editor

-- =============================================================================
-- 1) ALTERAR TABELA DISCIPLINAS - Configuração de composição de notas
-- =============================================================================

-- Adicionar campos para configuração de notas na disciplina
ALTER TABLE disciplinas 
ADD COLUMN IF NOT EXISTS has_practical_grade BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS grade_composition VARCHAR(50) DEFAULT 'prova_only',
ADD COLUMN IF NOT EXISTS prova_weight DECIMAL(5,2) DEFAULT 100,
ADD COLUMN IF NOT EXISTS pratica_weight DECIMAL(5,2) DEFAULT 0;

COMMENT ON COLUMN disciplinas.has_practical_grade IS 'Se a disciplina tem nota prática';
COMMENT ON COLUMN disciplinas.grade_composition IS 'prova_only | pratica_only | mixed';
COMMENT ON COLUMN disciplinas.prova_weight IS 'Peso da prova na média (%)';
COMMENT ON COLUMN disciplinas.pratica_weight IS 'Peso da prática na média (%)';

-- =============================================================================
-- 2) TABELA DE NOTAS PRÁTICAS (uma por aluno por disciplina)
-- =============================================================================

CREATE TABLE IF NOT EXISTS practical_grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  disciplina_id UUID NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
  turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL,
  grade DECIMAL(4,2) NOT NULL CHECK (grade >= 0 AND grade <= 10),
  observations TEXT,
  graded_by UUID REFERENCES users(id), -- Professor ou staff que lançou
  graded_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Uma nota prática por aluno por disciplina
  UNIQUE(student_id, disciplina_id)
);

CREATE INDEX IF NOT EXISTS idx_practical_grades_student ON practical_grades(student_id);
CREATE INDEX IF NOT EXISTS idx_practical_grades_disciplina ON practical_grades(disciplina_id);
CREATE INDEX IF NOT EXISTS idx_practical_grades_turma ON practical_grades(turma_id);

COMMENT ON TABLE practical_grades IS 'Notas práticas dos alunos (uma por disciplina)';

-- RLS
ALTER TABLE practical_grades ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON practical_grades;
CREATE POLICY "Allow all for anon" ON practical_grades
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- =============================================================================
-- 3) BANCO DE QUESTÕES DE EXERCÍCIOS (separado do banco de provas)
-- =============================================================================

CREATE TABLE IF NOT EXISTS exercise_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE SET NULL,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  question_text TEXT NOT NULL,
  question_type VARCHAR(20) NOT NULL DEFAULT 'multiple_choice', -- multiple_choice | true_false | essay
  options JSONB, -- [{text, isCorrect}] para múltipla escolha
  correct_answer TEXT, -- Para V/F ou dissertativa
  explanation TEXT, -- Explicação da resposta correta
  difficulty VARCHAR(20) DEFAULT 'medium', -- easy | medium | hard
  points DECIMAL(4,2) DEFAULT 1.0, -- Pontos da questão
  tags TEXT[], -- Tags para categorização
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exercise_questions_disciplina ON exercise_questions(disciplina_id);
CREATE INDEX IF NOT EXISTS idx_exercise_questions_course ON exercise_questions(course_id);
CREATE INDEX IF NOT EXISTS idx_exercise_questions_type ON exercise_questions(question_type);
CREATE INDEX IF NOT EXISTS idx_exercise_questions_difficulty ON exercise_questions(difficulty);

COMMENT ON TABLE exercise_questions IS 'Banco de questões para exercícios (separado das provas)';

-- RLS
ALTER TABLE exercise_questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON exercise_questions;
CREATE POLICY "Allow all for anon" ON exercise_questions
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- =============================================================================
-- 4) CONJUNTOS DE EXERCÍCIOS (agrupa exercícios com mesmo bônus)
-- =============================================================================

CREATE TABLE IF NOT EXISTS exercise_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL,
  
  -- Configuração do bônus
  bonus_value DECIMAL(4,2) NOT NULL DEFAULT 0, -- Valor do bônus (ex: 0.5, 1.0)
  bonus_type VARCHAR(30) NOT NULL DEFAULT 'add_to_lower', -- add_to_lower | add_to_prova | add_to_pratica
  requires_all_exercises BOOLEAN DEFAULT true, -- Precisa completar todos para ganhar bônus?
  min_score_percent DECIMAL(5,2) DEFAULT 60, -- % mínimo para ganhar bônus
  
  -- Período de disponibilidade
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exercise_sets_disciplina ON exercise_sets(disciplina_id);
CREATE INDEX IF NOT EXISTS idx_exercise_sets_course ON exercise_sets(course_id);
CREATE INDEX IF NOT EXISTS idx_exercise_sets_turma ON exercise_sets(turma_id);

COMMENT ON TABLE exercise_sets IS 'Conjuntos de exercícios com bônus configurável';
COMMENT ON COLUMN exercise_sets.bonus_type IS 'add_to_lower: soma na menor nota | add_to_prova: soma na prova | add_to_pratica: soma na prática';

-- RLS
ALTER TABLE exercise_sets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON exercise_sets;
CREATE POLICY "Allow all for anon" ON exercise_sets
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- =============================================================================
-- 5) EXERCÍCIOS INDIVIDUAIS
-- =============================================================================

CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  instructions TEXT, -- Instruções para o aluno
  
  -- Vínculo com conjunto (opcional - pode ser avulso)
  exercise_set_id UUID REFERENCES exercise_sets(id) ON DELETE SET NULL,
  
  -- Vínculo direto (quando não está em conjunto)
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL,
  
  -- Configuração quando avulso (sem conjunto)
  standalone_bonus_value DECIMAL(4,2) DEFAULT 0, -- Bônus se for avulso
  standalone_bonus_type VARCHAR(30) DEFAULT 'add_to_lower',
  
  -- Configurações do exercício
  time_limit_minutes INTEGER, -- Tempo limite (null = sem limite)
  max_attempts INTEGER DEFAULT 3, -- Máximo de tentativas
  shuffle_questions BOOLEAN DEFAULT true,
  shuffle_options BOOLEAN DEFAULT true,
  show_correct_answers BOOLEAN DEFAULT true, -- Mostrar respostas após submissão
  show_explanation BOOLEAN DEFAULT true, -- Mostrar explicação
  
  -- Período de disponibilidade
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  
  -- Ordem dentro do conjunto
  order_index INTEGER DEFAULT 0,
  
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exercises_set ON exercises(exercise_set_id);
CREATE INDEX IF NOT EXISTS idx_exercises_disciplina ON exercises(disciplina_id);
CREATE INDEX IF NOT EXISTS idx_exercises_turma ON exercises(turma_id);

COMMENT ON TABLE exercises IS 'Exercícios individuais (podem estar em conjunto ou avulsos)';

-- RLS
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON exercises;
CREATE POLICY "Allow all for anon" ON exercises
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- =============================================================================
-- 6) QUESTÕES DO EXERCÍCIO (link entre exercício e banco de questões)
-- =============================================================================

CREATE TABLE IF NOT EXISTS exercise_exercise_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES exercise_questions(id) ON DELETE CASCADE,
  order_index INTEGER DEFAULT 0,
  points_override DECIMAL(4,2), -- Sobrescreve pontos da questão (opcional)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(exercise_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_exercise_questions_link_exercise ON exercise_exercise_questions(exercise_id);
CREATE INDEX IF NOT EXISTS idx_exercise_questions_link_question ON exercise_exercise_questions(question_id);

COMMENT ON TABLE exercise_exercise_questions IS 'Vínculo entre exercícios e questões do banco';

-- RLS
ALTER TABLE exercise_exercise_questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON exercise_exercise_questions;
CREATE POLICY "Allow all for anon" ON exercise_exercise_questions
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- =============================================================================
-- 7) TENTATIVAS/SUBMISSÕES DE EXERCÍCIOS
-- =============================================================================

CREATE TABLE IF NOT EXISTS exercise_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  
  -- Respostas do aluno
  answers JSONB NOT NULL DEFAULT '[]', -- [{questionId, answer, isCorrect, points}]
  
  -- Resultado
  total_points DECIMAL(6,2) DEFAULT 0,
  max_points DECIMAL(6,2) DEFAULT 0,
  score_percent DECIMAL(5,2) DEFAULT 0,
  
  -- Status
  status VARCHAR(20) DEFAULT 'in_progress', -- in_progress | submitted | graded
  
  -- Tempo
  started_at TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  time_spent_seconds INTEGER,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exercise_submissions_exercise ON exercise_submissions(exercise_id);
CREATE INDEX IF NOT EXISTS idx_exercise_submissions_student ON exercise_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_exercise_submissions_status ON exercise_submissions(status);

-- Índice único para controlar tentativas
CREATE UNIQUE INDEX IF NOT EXISTS idx_exercise_submissions_attempt 
ON exercise_submissions(exercise_id, student_id, attempt_number);

COMMENT ON TABLE exercise_submissions IS 'Tentativas de exercícios dos alunos';

-- RLS
ALTER TABLE exercise_submissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON exercise_submissions;
CREATE POLICY "Allow all for anon" ON exercise_submissions
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- =============================================================================
-- 8) BÔNUS OBTIDOS (registro de bônus concedidos)
-- =============================================================================

CREATE TABLE IF NOT EXISTS exercise_bonuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  disciplina_id UUID NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
  
  -- Origem do bônus
  exercise_set_id UUID REFERENCES exercise_sets(id) ON DELETE SET NULL,
  exercise_id UUID REFERENCES exercises(id) ON DELETE SET NULL, -- Se for avulso
  
  bonus_value DECIMAL(4,2) NOT NULL,
  bonus_type VARCHAR(30) NOT NULL, -- add_to_lower | add_to_prova | add_to_pratica
  
  -- Para qual nota foi aplicado (calculado na hora da média)
  applied_to VARCHAR(20), -- prova | pratica (preenchido quando média é calculada)
  
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Um bônus por conjunto por aluno por disciplina
  UNIQUE(student_id, disciplina_id, exercise_set_id),
  -- Um bônus por exercício avulso por aluno
  UNIQUE(student_id, exercise_id) 
);

CREATE INDEX IF NOT EXISTS idx_exercise_bonuses_student ON exercise_bonuses(student_id);
CREATE INDEX IF NOT EXISTS idx_exercise_bonuses_disciplina ON exercise_bonuses(disciplina_id);

COMMENT ON TABLE exercise_bonuses IS 'Registro de bônus obtidos pelos alunos';

-- RLS
ALTER TABLE exercise_bonuses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON exercise_bonuses;
CREATE POLICY "Allow all for anon" ON exercise_bonuses
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- =============================================================================
-- 9) VIEWS ÚTEIS
-- =============================================================================

-- View de exercícios com informações completas
CREATE OR REPLACE VIEW v_exercises AS
SELECT 
  e.*,
  es.title as set_title,
  es.bonus_value as set_bonus_value,
  es.bonus_type as set_bonus_type,
  d.name as disciplina_name,
  c.name as course_name,
  t.name as turma_name,
  (SELECT COUNT(*) FROM exercise_exercise_questions eq WHERE eq.exercise_id = e.id) as question_count
FROM exercises e
LEFT JOIN exercise_sets es ON e.exercise_set_id = es.id
LEFT JOIN disciplinas d ON COALESCE(e.disciplina_id, es.disciplina_id) = d.id
LEFT JOIN courses c ON COALESCE(e.course_id, es.course_id) = c.id
LEFT JOIN turmas t ON COALESCE(e.turma_id, es.turma_id) = t.id;

-- View de notas práticas com informações
CREATE OR REPLACE VIEW v_practical_grades AS
SELECT 
  pg.*,
  u.name as student_name,
  u.email as student_email,
  d.name as disciplina_name,
  t.name as turma_name,
  gb.name as graded_by_name
FROM practical_grades pg
LEFT JOIN users u ON pg.student_id = u.id
LEFT JOIN disciplinas d ON pg.disciplina_id = d.id
LEFT JOIN turmas t ON pg.turma_id = t.id
LEFT JOIN users gb ON pg.graded_by = gb.id;

-- View de bônus por aluno
CREATE OR REPLACE VIEW v_student_bonuses AS
SELECT 
  eb.*,
  u.name as student_name,
  d.name as disciplina_name,
  es.title as set_title,
  ex.title as exercise_title
FROM exercise_bonuses eb
LEFT JOIN users u ON eb.student_id = u.id
LEFT JOIN disciplinas d ON eb.disciplina_id = d.id
LEFT JOIN exercise_sets es ON eb.exercise_set_id = es.id
LEFT JOIN exercises ex ON eb.exercise_id = ex.id;

-- =============================================================================
-- 10) FUNÇÕES AUXILIARES
-- =============================================================================

-- Função para calcular média do aluno em uma disciplina
CREATE OR REPLACE FUNCTION calculate_student_grade(
  p_student_id UUID,
  p_disciplina_id UUID
) RETURNS TABLE (
  nota_prova DECIMAL,
  nota_pratica DECIMAL,
  total_bonus DECIMAL,
  media_final DECIMAL,
  grade_composition VARCHAR,
  bonus_details JSONB
) AS $$
DECLARE
  v_disciplina RECORD;
  v_nota_prova DECIMAL := 0;
  v_nota_pratica DECIMAL := 0;
  v_total_bonus DECIMAL := 0;
  v_media_base DECIMAL := 0;
  v_bonus_details JSONB := '[]'::JSONB;
BEGIN
  -- Buscar configuração da disciplina
  SELECT * INTO v_disciplina FROM disciplinas WHERE id = p_disciplina_id;
  
  -- Buscar nota da prova (do sistema de provas existente - exam_submissions)
  SELECT COALESCE(MAX(score), 0) INTO v_nota_prova
  FROM exam_submissions 
  WHERE student_id = p_student_id 
    AND exam_id IN (SELECT id FROM exams WHERE disciplina_id = p_disciplina_id)
    AND status = 'graded';
  
  -- Buscar nota prática
  SELECT COALESCE(grade, 0) INTO v_nota_pratica
  FROM practical_grades
  WHERE student_id = p_student_id AND disciplina_id = p_disciplina_id;
  
  -- Buscar bônus
  SELECT 
    COALESCE(SUM(bonus_value), 0),
    COALESCE(jsonb_agg(jsonb_build_object(
      'value', bonus_value,
      'type', bonus_type,
      'set_id', exercise_set_id,
      'exercise_id', exercise_id
    )), '[]'::JSONB)
  INTO v_total_bonus, v_bonus_details
  FROM exercise_bonuses
  WHERE student_id = p_student_id AND disciplina_id = p_disciplina_id;
  
  -- Calcular média base conforme composição
  CASE v_disciplina.grade_composition
    WHEN 'prova_only' THEN
      v_media_base := v_nota_prova;
    WHEN 'pratica_only' THEN
      v_media_base := v_nota_pratica;
    WHEN 'mixed' THEN
      -- Média aritmética simples: (prova + prática) / 2
      v_media_base := (v_nota_prova + v_nota_pratica) / 2;
    ELSE
      v_media_base := v_nota_prova;
  END CASE;
  
  -- Retornar resultado
  RETURN QUERY SELECT 
    v_nota_prova,
    v_nota_pratica,
    v_total_bonus,
    LEAST(v_media_base + v_total_bonus, 10.0)::DECIMAL,
    v_disciplina.grade_composition,
    v_bonus_details;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_student_grade IS 'Calcula média final do aluno considerando prova, prática e bônus';

-- =============================================================================
-- FIM DA MIGRATION
-- =============================================================================
