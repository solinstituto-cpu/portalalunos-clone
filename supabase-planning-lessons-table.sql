-- Tabela de planejamento de aulas (Supabase)
-- Execute no SQL Editor do Supabase se a tabela ainda não existir.

CREATE TABLE IF NOT EXISTS planning_lessons (
  id TEXT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE SET NULL,
  turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  date DATE NOT NULL,
  end_date DATE,
  duration INTEGER DEFAULT 90,
  start_time VARCHAR(10),
  end_time VARCHAR(10),
  room_id UUID,
  modality VARCHAR(20) DEFAULT 'presencial' CHECK (modality IN ('presencial', 'online', 'hibrido')),
  status VARCHAR(30) DEFAULT 'em_selecao' CHECK (status IN ('em_selecao', 'professor_selecionado', 'concluido', 'cancelado')),
  location TEXT,
  requirements TEXT,
  eligible_professors TEXT[] DEFAULT '{}',
  interests JSONB DEFAULT '[]',
  votes JSONB DEFAULT '{}',
  professor_selecionado_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  professor_selecionado_name VARCHAR(255),
  created_by UUID,
  created_by_name VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Se a tabela já existir com schema antigo (erro "Could not find the 'duration' column"), execute os ALTERs abaixo:
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS duration INTEGER DEFAULT 90;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS start_time VARCHAR(10);
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS end_time VARCHAR(10);
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS room_id UUID;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS modality VARCHAR(20) DEFAULT 'presencial';
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS description TEXT;
-- Colunas para interesse dos professores e votação (erro "Could not find the 'interests' column"):
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS interests JSONB DEFAULT '[]';
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS votes JSONB DEFAULT '{}';
-- Necessário para "Registrar interesse" e "Votar" (erro "Could not find the 'updated_at' column"):
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
-- Necessário para "Selecionar professor" (erro "Could not find the 'professor_selecionado_id' column"):
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS professor_selecionado_id UUID REFERENCES teachers(id) ON DELETE SET NULL;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS professor_selecionado_name VARCHAR(255);
-- Vincula o evento criado na Agenda (botão "Enviar para Agenda"):
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS agenda_event_id UUID REFERENCES events(id) ON DELETE SET NULL;

-- Recorrência: para o professor ver Data inicial / Data final e quantidade de aulas
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS has_recurrence BOOLEAN DEFAULT false;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS repetitions INTEGER DEFAULT 1;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS week_days INTEGER[] DEFAULT '{}';
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS recurrence_type VARCHAR(20) DEFAULT 'weekly';

CREATE INDEX IF NOT EXISTS idx_planning_lessons_date ON planning_lessons(date);
CREATE INDEX IF NOT EXISTS idx_planning_lessons_status ON planning_lessons(status);
CREATE INDEX IF NOT EXISTS idx_planning_lessons_disciplina ON planning_lessons(disciplina_id);
CREATE INDEX IF NOT EXISTS idx_planning_lessons_turma ON planning_lessons(turma_id);

ALTER TABLE planning_lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all planning_lessons" ON planning_lessons;
CREATE POLICY "Allow all planning_lessons" ON planning_lessons FOR ALL USING (true) WITH CHECK (true);
