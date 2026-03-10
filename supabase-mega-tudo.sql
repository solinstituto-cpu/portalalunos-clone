-- =============================================================================
-- PORTAL SOL ALUNOS - MEGA SQL (todos os scripts em um so arquivo)
-- =============================================================================
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query).
-- Ideal para projeto NOVO: rode uma vez. Se o banco ja tiver tabelas, o primeiro
-- script (database-schema) falhara - nesse caso use a LISTA-SQL-SUPABASE.md e
-- rode os scripts individuais a partir do 2, ou comente o bloco 1 abaixo.
-- Se algum comando falhar (ex: ja existe), pode ignorar e continuar.
-- =============================================================================


-- ########## database-schema.sql ##########

-- Portal Sol Alunos - Schema SQL para Supabase
-- Execute este script no SQL Editor do seu projeto Supabase

-- 1. Tabela de usuÃ¡rios (base para autenticaÃ§Ã£o)
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL, -- âœ… Campo adicionado para senha
  role VARCHAR(20) CHECK (role IN ('admin', 'student', 'teacher', 'staff')) NOT NULL,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Tabela de cursos
CREATE TABLE courses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  duration INTEGER, -- em horas
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tabela de disciplinas
CREATE TABLE disciplinas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  hours INTEGER, -- carga horÃ¡ria
  semester INTEGER,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Tabela de professores
CREATE TABLE teachers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  specialties TEXT[], -- Array de IDs das disciplinas
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Tabela de turmas
CREATE TABLE turmas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE NOT NULL,
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE CASCADE NOT NULL,
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  max_students INTEGER,
  schedule TEXT, -- Ex: "Segunda 19h-22h, Quarta 19h-22h"
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'finished')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Tabela de alunos
CREATE TABLE students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  cpf VARCHAR(14),
  birth_date DATE,
  address TEXT,
  turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated', 'dropped')),
  enrollment_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Tabela de eventos/agendamentos
CREATE TABLE events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE NOT NULL,
  type VARCHAR(20) CHECK (type IN ('online', 'presencial', 'hibrido')) NOT NULL,
  teacher_id UUID REFERENCES teachers(id) ON DELETE CASCADE NOT NULL,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  turma_id UUID REFERENCES turmas(id) ON DELETE CASCADE NOT NULL,
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE CASCADE NOT NULL,
  room_id UUID, -- ReferÃªncia a salas (pode ser implementado depois)
  meet_link TEXT,
  location TEXT,
  status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Tabela de materiais
CREATE TABLE materials (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  url TEXT,
  file_type VARCHAR(50),
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE SET NULL,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Tabela de provas por turma
CREATE TABLE turma_exams (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE CASCADE NOT NULL,
  turma_id UUID REFERENCES turmas(id) ON DELETE CASCADE NOT NULL,
  total_questions INTEGER DEFAULT 10,
  duration_minutes INTEGER DEFAULT 60,
  available_from TIMESTAMP WITH TIME ZONE NOT NULL,
  available_until TIMESTAMP WITH TIME ZONE NOT NULL,
  max_attempts INTEGER DEFAULT 3,
  passing_score DECIMAL(3,1) DEFAULT 7.0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Tabela de questÃµes para provas
CREATE TABLE exam_questions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  disciplina_id UUID REFERENCES disciplinas(id) ON DELETE CASCADE NOT NULL,
  question TEXT NOT NULL,
  options TEXT[] NOT NULL, -- Array com as opÃ§Ãµes de resposta
  correct_answer INTEGER NOT NULL, -- Ãndice da resposta correta (0-3)
  difficulty VARCHAR(20) DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Tabela de tentativas de prova dos alunos
CREATE TABLE student_exam_attempts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  exam_id UUID REFERENCES turma_exams(id) ON DELETE CASCADE NOT NULL,
  answers INTEGER[] NOT NULL, -- Array com as respostas do aluno
  score DECIMAL(3,1) NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Ãndices para melhor performance
CREATE INDEX idx_students_turma_id ON students(turma_id);
CREATE INDEX idx_students_user_id ON students(user_id);
CREATE INDEX idx_teachers_user_id ON teachers(user_id);
CREATE INDEX idx_events_turma_id ON events(turma_id);
CREATE INDEX idx_events_teacher_id ON events(teacher_id);
CREATE INDEX idx_events_start_time ON events(start_time);
CREATE INDEX idx_materials_disciplina_id ON materials(disciplina_id);
CREATE INDEX idx_materials_turma_id ON materials(turma_id);
CREATE INDEX idx_turma_exams_turma_id ON turma_exams(turma_id);
CREATE INDEX idx_turma_exams_disciplina_id ON turma_exams(disciplina_id);
CREATE INDEX idx_exam_questions_disciplina_id ON exam_questions(disciplina_id);
CREATE INDEX idx_student_exam_attempts_student_id ON student_exam_attempts(student_id);
CREATE INDEX idx_student_exam_attempts_exam_id ON student_exam_attempts(exam_id);

-- 13. Triggers para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON courses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_disciplinas_updated_at BEFORE UPDATE ON disciplinas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teachers_updated_at BEFORE UPDATE ON teachers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_turmas_updated_at BEFORE UPDATE ON turmas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_materials_updated_at BEFORE UPDATE ON materials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_turma_exams_updated_at BEFORE UPDATE ON turma_exams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exam_questions_updated_at BEFORE UPDATE ON exam_questions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 14. PolÃ­ticas RLS (Row Level Security) - BÃ¡sicas
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE disciplinas ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE turmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE turma_exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_exam_attempts ENABLE ROW LEVEL SECURITY;

-- PolÃ­tica para permitir leitura de dados pÃºblicos (ajuste conforme necessÃ¡rio)
CREATE POLICY "Allow public read access" ON courses FOR SELECT USING (true);
CREATE POLICY "Allow public read access" ON disciplinas FOR SELECT USING (true);

-- Para desenvolvimento inicial, vocÃª pode desabilitar RLS temporariamente:
-- ALTER TABLE table_name DISABLE ROW LEVEL SECURITY;



-- ########## add-password-field.sql ##########

-- ðŸ”§ SCRIPT PARA ADICIONAR CAMPO PASSWORD - Execute no SQL Editor do Supabase
-- VÃ¡ para: https://dtxiatftsktkxkkfvluy.supabase.co â†’ SQL Editor â†’ New Query

-- Adicionar campo password na tabela users
ALTER TABLE users ADD COLUMN IF NOT EXISTS password VARCHAR(255);

-- Verificar se a coluna foi adicionada
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'users' 
ORDER BY ordinal_position;



-- ########## configure-supabase-permissions.sql ##########

-- ðŸ”“ CONFIGURAR PERMISSÃ•ES SUPABASE
-- Execute no SQL Editor do Supabase

-- 1. Habilitar RLS na tabela users (se nÃ£o estiver)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 2. Criar polÃ­tica para permitir SELECT (leitura) de usuÃ¡rios
DROP POLICY IF EXISTS "Enable read access for all users" ON users;
CREATE POLICY "Enable read access for all users" ON users
FOR SELECT USING (true);

-- 3. Criar polÃ­tica para permitir INSERT (criaÃ§Ã£o) de usuÃ¡rios
DROP POLICY IF EXISTS "Enable insert for all users" ON users;
CREATE POLICY "Enable insert for all users" ON users
FOR INSERT WITH CHECK (true);

-- 4. Criar polÃ­tica para permitir UPDATE (atualizaÃ§Ã£o) de usuÃ¡rios
DROP POLICY IF EXISTS "Enable update for all users" ON users;
CREATE POLICY "Enable update for all users" ON users
FOR UPDATE USING (true);

-- 5. Verificar se as polÃ­ticas foram criadas
SELECT schemaname, tablename, policyname, cmd, qual 
FROM pg_policies 
WHERE tablename = 'users';

-- 6. Verificar se RLS estÃ¡ ativo
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'users';



-- ########## supabase-school-settings-table.sql ##########

-- Tabela de configuraÃ§Ãµes da escola (documentos, logo, dados para contratos etc.)
-- Execute no SQL Editor do Supabase se a pÃ¡gina ConfiguraÃ§Ãµes da Escola der erro ao carregar.

CREATE TABLE IF NOT EXISTS school_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Instituto Sol',
  cnpj TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  phone TEXT,
  email TEXT,
  logo_url TEXT,
  director_name TEXT,
  coordinator_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Garantir que exista apenas um registro (configuraÃ§Ã£o Ãºnica)
INSERT INTO school_settings (name)
SELECT 'Instituto Sol'
WHERE NOT EXISTS (SELECT 1 FROM school_settings LIMIT 1);

-- RLS (opcional: liberar leitura/escrita para usuÃ¡rios autenticados)
ALTER TABLE school_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all school_settings" ON school_settings;
CREATE POLICY "Allow all school_settings" ON school_settings FOR ALL USING (true) WITH CHECK (true);



-- ########## supabase-school-settings-login-banner.sql ##########

-- Banner da tela de login: imagem e link opcional (anÃºncios, cursos, recados)
-- Execute no SQL Editor do Supabase.

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS login_banner_image_url TEXT,
  ADD COLUMN IF NOT EXISTS login_banner_link TEXT;

COMMENT ON COLUMN school_settings.login_banner_image_url IS 'URL ou base64 da imagem exibida no painel esquerdo da tela de login (anÃºncios, cursos).';
COMMENT ON COLUMN school_settings.login_banner_link IS 'Se preenchido, o banner da tela de login serÃ¡ clicÃ¡vel e abrirÃ¡ este link.';



-- ########## supabase-school-settings-period.sql ##########

-- Adiciona colunas de perÃ­odo letivo (Semestre/Trimestre/Bimestre) em school_settings.
-- Execute no SQL Editor do Supabase se a opÃ§Ã£o "PerÃ­odo letivo (Turmas)" nÃ£o salvar.

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS period_label TEXT DEFAULT 'Semestre',
  ADD COLUMN IF NOT EXISTS period_count SMALLINT DEFAULT 2;



-- ########## supabase-school-settings-signatures.sql ##########

-- Assinaturas para documentos (evitar assinatura manual)
-- Execute no SQL Editor do Supabase (Dashboard â†’ SQL Editor â†’ New query).

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS director_signature_url TEXT;
ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS coordinator_signature_url TEXT;

COMMENT ON COLUMN school_settings.director_signature_url IS 'Imagem da assinatura do(a) diretor(a) para documentos (base64 ou URL).';
COMMENT ON COLUMN school_settings.coordinator_signature_url IS 'Imagem da assinatura do(a) coordenador(a) para documentos (base64 ou URL).';



-- ########## supabase-school-settings-agenda-event-types.sql ##########

-- Adiciona colunas para calendÃ¡rio da agenda e tipos de aula (Presencial, Online, HÃ­brido etc.)
-- VocÃª precisa rodar este script no Supabase: Dashboard > SQL Editor > New query > colar e Run.
-- Usado em ConfiguraÃ§Ãµes da Escola > CalendÃ¡rio e tipos de aula.

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS agenda_start_hour integer DEFAULT 7,
  ADD COLUMN IF NOT EXISTS agenda_end_hour integer DEFAULT 22,
  ADD COLUMN IF NOT EXISTS event_types text;

-- event_types armazena JSON: [{"value":"presencial","label":"Presencial","hasLink":false},{"value":"online","label":"Online","hasLink":true},{"value":"hibrido","label":"HÃ­brido","hasLink":true}]
-- Se NULL, a aplicaÃ§Ã£o usa os valores padrÃ£o acima.



-- ########## supabase-school-settings-carteirinha-validity.sql ##########

-- Validade da carteirinha de estudante (em meses a partir da emissÃ£o)
-- Execute no SQL Editor do Supabase para poder configurar em ConfiguraÃ§Ãµes da Escola.

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS carteirinha_validity_months INTEGER DEFAULT 12;

COMMENT ON COLUMN school_settings.carteirinha_validity_months IS 'Validade da carteirinha em meses (ex.: 12 = 1 ano). Usado no documento Carteirinha de Estudante.';



-- ########## supabase-users-last-login.sql ##########

-- Adicionar coluna last_login na tabela users (registro de Ãºltimo acesso)
-- Execute no SQL Editor do Supabase para que "Ãšltimo Login" apareÃ§a no painel de UsuÃ¡rios.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS last_login TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN users.last_login IS 'Data/hora do Ãºltimo login no portal (atualizado no login).';



-- ########## supabase-users-course-turma-arrays.sql ##########

-- Adicionar colunas de array na tabela users para mÃºltiplas matrÃ­culas (curso/turma)
-- Execute no SQL Editor do Supabase.
-- No editor de coluna, tipo = uuid e marque "Define as Array" para cada uma.

-- 1) course_ids: array de UUIDs (um por matrÃ­cula)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS course_ids uuid[] DEFAULT '{}';

-- 2) turma_ids: array de UUIDs (mesma ordem que course_ids: course_ids[i] com turma_ids[i])
ALTER TABLE users
ADD COLUMN IF NOT EXISTS turma_ids uuid[] DEFAULT '{}';

-- 3) Opcional: disciplinas por matrÃ­cula (mesma ordem). JSON array de arrays: [ ["disc_id1"], ["disc_id2","disc_id3"] ]
ALTER TABLE users
ADD COLUMN IF NOT EXISTS enrollments_extra jsonb DEFAULT '[]';

-- ComentÃ¡rios (opcional)
COMMENT ON COLUMN users.course_ids IS 'IDs dos cursos (mÃºltiplas matrÃ­culas); mesma ordem que turma_ids';
COMMENT ON COLUMN users.turma_ids IS 'IDs das turmas (mÃºltiplas matrÃ­culas); mesma ordem que course_ids';
COMMENT ON COLUMN users.enrollments_extra IS 'Por matrÃ­cula: array de { "disciplina_ids": ["id1","id2"] } na mesma ordem de course_ids/turma_ids';



-- ########## supabase-users-turma-course-disciplinas.sql ##########

-- Garantir que a tabela users tenha course_id, turma_id e enrolled_disciplinas (fonte Ãºnica para aluno).
-- Execute no SQL Editor do Supabase se essas colunas ainda nÃ£o existirem.

ALTER TABLE users ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS enrolled_disciplinas UUID[] DEFAULT '{}';

COMMENT ON COLUMN users.course_id IS 'Curso principal do aluno (primeira matrÃ­cula)';
COMMENT ON COLUMN users.turma_id IS 'Turma principal do aluno (primeira matrÃ­cula)';
COMMENT ON COLUMN users.enrolled_disciplinas IS 'IDs das disciplinas matriculadas (da primeira turma ou principal)';



-- ########## supabase-users-students-photo-url.sql ##########

-- Campo de foto do perfil para usuÃ¡rios e alunos.
-- Execute no SQL Editor do Supabase (uma vez).
-- NÃ£o altera dados existentes; apenas adiciona a coluna se ainda nÃ£o existir.

-- Tabela users (admin, professor, aluno, secretaria, etc.)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS photo_url TEXT;

COMMENT ON COLUMN users.photo_url IS 'URL ou base64 da foto do perfil (ex.: carteirinha, sidebar).';

-- Tabela students (cÃ³pia da foto do user para documentos como carteirinha)
ALTER TABLE students
ADD COLUMN IF NOT EXISTS photo_url TEXT;

COMMENT ON COLUMN students.photo_url IS 'Foto do aluno (carteirinha, listagens); pode espelhar users.photo_url.';



-- ########## supabase-birth-date-columns.sql ##########

-- Data de nascimento para Notificador de aniversÃ¡rio (alunos e todos os usuÃ¡rios)
-- Execute no SQL Editor do Supabase (uma vez)

-- 1) Tabela students (alunos)
ALTER TABLE students ADD COLUMN IF NOT EXISTS birth_date DATE;
COMMENT ON COLUMN students.birth_date IS 'Data de nascimento do aluno para notificaÃ§Ã£o de aniversÃ¡rio (Notificadores)';

-- 2) Tabela users (todos os perfis: admin, coordenador, funcionÃ¡rio, professor, aluno)
ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;
COMMENT ON COLUMN users.birth_date IS 'Data de nascimento para notificaÃ§Ã£o de aniversÃ¡rio (Notificadores) â€” usado para todos os perfis';



-- ########## supabase-students-birth-date.sql ##########

-- Adiciona coluna de data de nascimento para notificaÃ§Ã£o de aniversÃ¡rio
-- Execute no SQL Editor do Supabase

ALTER TABLE students ADD COLUMN IF NOT EXISTS birth_date DATE;

COMMENT ON COLUMN students.birth_date IS 'Data de nascimento do aluno para notificaÃ§Ã£o de aniversÃ¡rio (Notificadores)';



-- ########## supabase-students-contract-fields.sql ##########

-- Campos de valores do curso / contrato na tabela students (vÃ­nculo com documento de contrato).
-- Execute no SQL Editor do Supabase se a tabela students jÃ¡ existir.

ALTER TABLE students
  ADD COLUMN IF NOT EXISTS num_parcelas INTEGER,
  ADD COLUMN IF NOT EXISTS valor_sem_desconto NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS valor_com_desconto NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS data_vencimento DATE,
  ADD COLUMN IF NOT EXISTS vendido_por TEXT;

COMMENT ON COLUMN students.num_parcelas IS 'NÃºmero de parcelas do curso (contrato)';
COMMENT ON COLUMN students.valor_sem_desconto IS 'Valor sem desconto (contrato)';
COMMENT ON COLUMN students.valor_com_desconto IS 'Valor com desconto (contrato)';
COMMENT ON COLUMN students.data_vencimento IS 'Data de vencimento (ex.: 1Âª parcela)';
COMMENT ON COLUMN students.vendido_por IS 'Vendido por (contrato)';



-- ########## supabase-students-course-turma-arrays.sql ##########

-- Fonte Ãºnica: tabela STUDENTS para matrÃ­culas, "Ver como aluno" e portal do aluno.
-- Adicionar colunas de array na tabela students (mÃºltiplas matrÃ­culas).
-- No Supabase: tipo uuid e marque "Define as Array" para course_ids e turma_ids.

-- 1) course_ids: array de UUIDs (um por matrÃ­cula)
ALTER TABLE students
ADD COLUMN IF NOT EXISTS course_ids uuid[] DEFAULT '{}';

-- 2) turma_ids: array de UUIDs (mesma ordem que course_ids)
ALTER TABLE students
ADD COLUMN IF NOT EXISTS turma_ids uuid[] DEFAULT '{}';

-- 3) Opcional: disciplinas por matrÃ­cula. JSON: [ {"disciplina_ids": ["id1"]}, ... ]
ALTER TABLE students
ADD COLUMN IF NOT EXISTS enrollments_extra jsonb DEFAULT '[]';

COMMENT ON COLUMN students.course_ids IS 'IDs dos cursos (mÃºltiplas matrÃ­culas); mesma ordem que turma_ids';
COMMENT ON COLUMN students.turma_ids IS 'IDs das turmas (mÃºltiplas matrÃ­culas); mesma ordem que course_ids';
COMMENT ON COLUMN students.enrollments_extra IS 'Por matrÃ­cula: [ {"disciplina_ids": ["id1","id2"]}, ... ] na mesma ordem';



-- ########## supabase-courses-color.sql ##########

-- Adiciona coluna de cor ao curso (para identificar na agenda).
-- Execute no SQL Editor do Supabase.

ALTER TABLE courses ADD COLUMN IF NOT EXISTS color VARCHAR(7) DEFAULT NULL;

COMMENT ON COLUMN courses.color IS 'Cor em hex (ex: #6366f1) para o card do curso na agenda';



-- ########## supabase-turmas-dates.sql ##########

-- Datas de inÃ­cio e tÃ©rmino da turma (GestÃ£o > Turmas).
-- Execute no SQL Editor do Supabase se a tabela turmas jÃ¡ existir.

ALTER TABLE turmas
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE;

COMMENT ON COLUMN turmas.start_date IS 'Data de inÃ­cio da turma';
COMMENT ON COLUMN turmas.end_date IS 'Data de tÃ©rmino da turma';



-- ########## supabase-turmas-disciplina-ids.sql ##########

-- Adicionar suporte a mÃºltiplas disciplinas por turma
-- Execute no SQL Editor do Supabase.

-- Adicionar coluna disciplina_ids (array de UUIDs) na tabela turmas
ALTER TABLE turmas ADD COLUMN IF NOT EXISTS disciplina_ids TEXT[] DEFAULT '{}';

-- Se disciplina_id existir mas disciplina_ids estiver vazio, migrar disciplina_id para disciplina_ids
UPDATE turmas 
SET disciplina_ids = ARRAY[disciplina_id::TEXT]
WHERE disciplina_id IS NOT NULL 
  AND (disciplina_ids IS NULL OR array_length(disciplina_ids, 1) IS NULL);



-- ########## supabase-turmas-student-ids.sql ##########

-- Coluna student_ids na tabela turmas (lista de IDs dos alunos matriculados).
-- Execute no SQL Editor do Supabase se a coluna ainda nÃ£o existir.

ALTER TABLE turmas ADD COLUMN IF NOT EXISTS student_ids UUID[] DEFAULT '{}';

COMMENT ON COLUMN turmas.student_ids IS 'IDs dos alunos matriculados nesta turma';



-- ########## supabase-events-recurrence-series-id.sql ##########

-- Vincular eventos recorrentes por sÃ©rie (para "alterar apenas este" / "todos" / "deste em diante")
-- Execute no SQL Editor do Supabase (Dashboard â†’ SQL Editor â†’ New query â†’ colar e Run).
--
-- Se vocÃª nÃ£o conseguir criar eventos na Agenda (erro ao salvar), execute este script primeiro.

ALTER TABLE events
ADD COLUMN IF NOT EXISTS recurrence_series_id UUID;

CREATE INDEX IF NOT EXISTS idx_events_recurrence_series_id ON events(recurrence_series_id)
WHERE recurrence_series_id IS NOT NULL;

COMMENT ON COLUMN events.recurrence_series_id IS 'Agrupa ocorrÃªncias da mesma recorrÃªncia; usado na ediÃ§Ã£o em lote (apenas este / todos / deste em diante).';



-- ########## supabase-events-status-check-pt.sql ##########

-- Se vocÃª receber erro "events_status_check" ao criar eventos, o CHECK da tabela
-- pode estar em inglÃªs. Execute este script no SQL Editor do Supabase para aceitar
-- os valores em portuguÃªs que a aplicaÃ§Ã£o envia: agendado, concluido, cancelado.

ALTER TABLE events
DROP CONSTRAINT IF EXISTS events_status_check;

ALTER TABLE events
ADD CONSTRAINT events_status_check
CHECK (status IN ('agendado', 'concluido', 'cancelado'));

-- Ajustar o default para novos registros
ALTER TABLE events
ALTER COLUMN status SET DEFAULT 'agendado';



-- ########## supabase-fix-events-timezone-brt.sql ##########

-- Ajusta horÃ¡rios dos eventos para exibiÃ§Ã£o correta em BrasÃ­lia (UTC-3).
-- Os eventos foram importados com 09:00 e 12:30 em UTC; para aparecer 09:00â€“12:30 no Brasil,
-- precisam estar em UTC como 12:00 e 15:30 (ou seja, adicionar 3 horas).
--
-- Execute no SQL Editor do Supabase UMA VEZ, apÃ³s a importaÃ§Ã£o da agenda.

UPDATE events
SET
  start_time = start_time + interval '3 hours',
  end_time   = end_time   + interval '3 hours'
WHERE start_time::time = '09:00:00'
  AND end_time::time   = '12:30:00';



-- ########## supabase-teachers-meet-link.sql ##########

-- Link do professor para aulas online/hÃ­bridas (Meet, Zoom, etc.)
-- Execute no SQL Editor do Supabase.

ALTER TABLE teachers ADD COLUMN IF NOT EXISTS meet_link TEXT;



-- ########## supabase-rooms-table.sql ##########

-- Tabela de salas para GestÃ£o de Salas (Staff > Salas)
-- Execute no SQL Editor do Supabase se a tabela "rooms" ainda nÃ£o existir.
-- O erro 400 ao criar sala costuma ocorrer quando esta tabela nÃ£o existe.

CREATE TABLE IF NOT EXISTS rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  capacity INTEGER DEFAULT 0,
  type TEXT DEFAULT 'sala' CHECK (type IN ('sala', 'laboratorio', 'auditorio', 'online')),
  resources JSONB DEFAULT '[]',
  status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'manutencao')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ãndice para listagem por nome
CREATE INDEX IF NOT EXISTS idx_rooms_name ON rooms(name);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);

-- RLS: permitir leitura e escrita para o anon/authenticated (ajuste conforme suas polÃ­ticas)
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all rooms" ON rooms;
CREATE POLICY "Allow all rooms" ON rooms FOR ALL USING (true) WITH CHECK (true);



-- ########## supabase-rooms-add-type-column.sql ##########

-- Adiciona a coluna "type" na tabela rooms (GestÃ£o de Salas).
-- Execute no SQL Editor do Supabase se o erro for: Could not find the 'type' column of 'rooms'

ALTER TABLE rooms ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'sala';

-- Opcional: restringir valores (descomente se quiser)
-- ALTER TABLE rooms DROP CONSTRAINT IF EXISTS rooms_type_check;
-- ALTER TABLE rooms ADD CONSTRAINT rooms_type_check CHECK (type IN ('sala', 'laboratorio', 'auditorio', 'online'));



-- ########## supabase-materials-table-columns.sql ##########

-- Colunas que o app de Materiais envia e que podem faltar na tabela materials.
-- Execute no SQL Editor do Supabase se der erro 400 ao criar/editar material
-- (ex.: "Could not find the 'type' column" ou similar).
--
-- Para PDF por upload: no Supabase vÃ¡ em Storage > New bucket > nome "materiais", marque Public.

-- Tipo do material: link | video | documento (PDF) | arquivo | texto
ALTER TABLE materials ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'link';

-- Garantir que a constraint de tipo aceite todos os valores usados pelo app
ALTER TABLE materials DROP CONSTRAINT IF EXISTS materials_type_check;
ALTER TABLE materials
  ADD CONSTRAINT materials_type_check
  CHECK (type IN ('link', 'video', 'documento', 'arquivo', 'pdf', 'texto'));

-- ConteÃºdo HTML/texto para material tipo "texto" (exibido direto no portal)
ALTER TABLE materials ADD COLUMN IF NOT EXISTS content TEXT;

-- Lista de arquivos (JSONB) para tipo "arquivo"
ALTER TABLE materials ADD COLUMN IF NOT EXISTS files JSONB DEFAULT '[]';

-- Ordem de exibiÃ§Ã£o para o aluno (menor = mais acima)
ALTER TABLE materials ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Material ativo ou oculto
ALTER TABLE materials ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;



-- ########## supabase-materials-bucket-policies.sql ##########

-- PolÃ­ticas de RLS para o bucket de materiais no Storage do Supabase
-- Execute este script no SQL Editor do Supabase (no seu projeto atual).
-- Ele libera INSERT/SELECT/UPDATE/DELETE para o bucket "materiais" para usuÃ¡rios anÃ´nimos/autenticados.

-- Importante:
-- - O bucket jÃ¡ deve existir com o nome exato: materiais
-- - Este script nÃ£o cria o bucket; apenas as polÃ­ticas de acesso.

-- Remover policies antigas (se existirem) para evitar erro de "policy already exists"
DROP POLICY IF EXISTS "Public read materials" ON storage.objects;
DROP POLICY IF EXISTS "Public upload materials" ON storage.objects;
DROP POLICY IF EXISTS "Public update materials" ON storage.objects;
DROP POLICY IF EXISTS "Public delete materials" ON storage.objects;

-- Permitir leitura (download/listagem) de objetos do bucket "materiais"
CREATE POLICY "Public read materials"
ON storage.objects
FOR SELECT
USING (bucket_id = 'materiais');

-- Permitir upload/criaÃ§Ã£o de arquivos no bucket "materiais"
CREATE POLICY "Public upload materials"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'materiais');

-- Opcional: permitir atualizaÃ§Ã£o de arquivos jÃ¡ existentes
CREATE POLICY "Public update materials"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'materiais')
WITH CHECK (bucket_id = 'materiais');

-- Opcional: permitir exclusÃ£o de arquivos
CREATE POLICY "Public delete materials"
ON storage.objects
FOR DELETE
USING (bucket_id = 'materiais');




-- ########## supabase-turma-exams-table.sql ##########

-- Tabela de provas por turma (Supabase)
-- Execute no SQL Editor do Supabase.
-- Usada pela GestÃ£o de Provas e pelo Portal do Aluno (sem localStorage).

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

-- Ãndices para consultas do portal (por turma) e listagem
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

-- RLS (opcional: liberar leitura/escrita conforme suas polÃ­ticas)
ALTER TABLE turma_exams ENABLE ROW LEVEL SECURITY;

-- PolÃ­tica permissiva para uso com auth do projeto (ajuste se usar RLS restritivo)
DROP POLICY IF EXISTS "Allow all turma_exams" ON turma_exams;
CREATE POLICY "Allow all turma_exams" ON turma_exams
  FOR ALL USING (true) WITH CHECK (true);

COMMENT ON TABLE turma_exams IS 'Provas por turma; fonte Ãºnica para GestÃ£o de Provas e Portal do Aluno';

-- Se a tabela jÃ¡ existir e faltar colunas, execute os ALTERs abaixo (um por vez):
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS total_questions INTEGER NOT NULL DEFAULT 10;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS duration_minutes INTEGER NOT NULL DEFAULT 60;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS available_from TIMESTAMP WITH TIME ZONE;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS available_until TIMESTAMP WITH TIME ZONE;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS max_attempts INTEGER DEFAULT 3;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS passing_score INTEGER DEFAULT 60;
-- ALTER TABLE turma_exams ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;



-- ########## supabase-exam-questions-table.sql ##########

-- Criar tabelas exam_questions e student_exam_attempts no Supabase
-- Execute no SQL Editor do Supabase (Table Editor > New query).
-- Essas tabelas sÃ£o usadas pelo portal do aluno em "Realizar prova".

-- 1) Tabela de questÃµes (banco de questÃµes por disciplina)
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

COMMENT ON TABLE exam_questions IS 'QuestÃµes para provas por turma; filtradas por disciplina_id';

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

-- Opcional: guardar IDs das questÃµes na ordem da prova (para mostrar acerto/erro por questÃ£o)
ALTER TABLE student_exam_attempts ADD COLUMN IF NOT EXISTS question_ids UUID[];

-- 3) RLS (opcional â€“ libere conforme suas polÃ­ticas)
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_exam_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow exam_questions read" ON exam_questions;
CREATE POLICY "Allow exam_questions read" ON exam_questions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow student_exam_attempts all" ON student_exam_attempts;
CREATE POLICY "Allow student_exam_attempts all" ON student_exam_attempts FOR ALL USING (true) WITH CHECK (true);



-- ########## supabase-exam-questions-acupuntura.sql ##########

-- 30 questÃµes de IntroduÃ§Ã£o Ã  Acupuntura para exam_questions
-- Execute no SQL Editor do Supabase (pode rodar o arquivo inteiro de uma vez).

-- 1) Criar a disciplina "IntroduÃ§Ã£o Ã  Acupuntura" se ainda nÃ£o existir (opcional)
INSERT INTO disciplinas (name, description, status)
SELECT 'IntroduÃ§Ã£o Ã  Acupuntura', 'Fundamentos da acupuntura: meridianos, Yin-Yang, pontos e teoria bÃ¡sica', 'active'
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name ILIKE '%IntroduÃ§Ã£o%Acupuntura%');

-- 2) Inserir as 30 questÃµes. O disciplina_id Ã© resolvido pelo nome da disciplina.
-- Se a disciplina tiver outro nome no seu banco, ajuste a condiÃ§Ã£o WHERE no SELECT abaixo.

INSERT INTO exam_questions (disciplina_id, question, options, correct_answer, difficulty)
SELECT d.id, q.question, q.options, q.correct_answer, q.difficulty
FROM (SELECT id FROM disciplinas WHERE name ILIKE '%IntroduÃ§Ã£o%Acupuntura%' OR name ILIKE '%IntroduÃ§Ã£o de Acupuntura%' OR name ILIKE '%IntroduÃ§Ã£o Ã  Acupuntura%' LIMIT 1) d
CROSS JOIN (VALUES
  ('Qual o significado etimolÃ³gico da palavra "acupuntura"?', ARRAY['Punctura com agulha', 'Punctura com fogo', 'Punctura com ventosa', 'Punctura com moxa']::TEXT[], 0, 'easy'),
  ('Em qual obra clÃ¡ssica a teoria dos meridianos e pontos Ã© sistematizada pela primeira vez?', ARRAY['Huang Di Nei Jing', 'Shang Han Lun', 'Jia Yi Jing', 'Ben Cao Gang Mu']::TEXT[], 0, 'medium'),
  ('O conceito de Yin e Yang na Medicina Tradicional Chinesa refere-se a:', ARRAY['ForÃ§as opostas e complementares que regem o universo e o corpo', 'Dois Ã³rgÃ£os principais', 'Dois meridianos especiais', 'Duas estaÃ§Ãµes do ano']::TEXT[], 0, 'easy'),
  ('Quantos meridianos principais (regulares) existem na teoria clÃ¡ssica?', ARRAY['12', '14', '8', '6']::TEXT[], 0, 'easy'),
  ('Os meridianos Yin do membro superior conectam-se com quais Ã³rgÃ£os?', ARRAY['PulmÃ£o, pericÃ¡rdio e coraÃ§Ã£o', 'Intestino grosso, triplo aquecedor e intestino delgado', 'EstÃ´mago, vesÃ­cula biliar e bexiga', 'BaÃ§o, fÃ­gado e rim']::TEXT[], 0, 'medium'),
  ('O meridiano do PulmÃ£o (Shou Tai Yin) termina onde?', ARRAY['No polegar', 'No indicador', 'No dedo mÃ©dio', 'No punho']::TEXT[], 0, 'medium'),
  ('Qual Ã³rgÃ£o Ã© considerado "Mestre do CoraÃ§Ã£o" na MTC?', ARRAY['PericÃ¡rdio (Xin Bao)', 'CoraÃ§Ã£o (Xin)', 'PulmÃ£o', 'FÃ­gado']::TEXT[], 0, 'medium'),
  ('O ponto P7 (Lieque) pertence ao meridiano de:', ARRAY['PulmÃ£o', 'PericÃ¡rdio', 'CoraÃ§Ã£o', 'Intestino grosso']::TEXT[], 0, 'easy'),
  ('O que sÃ£o os pontos Shu (Back Shu)?', ARRAY['Pontos na regiÃ£o dorsal que refletem a energia dos Ã³rgÃ£os', 'Pontos apenas na cabeÃ§a', 'Pontos nos membros inferiores', 'Pontos de emergÃªncia']::TEXT[], 0, 'medium'),
  ('O meridiano do EstÃ´mago (Zu Yang Ming) Ã© um meridiano:', ARRAY['Yang do membro inferior', 'Yin do membro inferior', 'Yang do membro superior', 'Yin do membro superior']::TEXT[], 0, 'medium'),
  ('Qual elemento da teoria dos 5 elementos estÃ¡ associado ao PulmÃ£o?', ARRAY['Metal', 'Ãgua', 'Madeira', 'Fogo']::TEXT[], 0, 'easy'),
  ('O ponto E36 (Zusanli) localiza-se:', ARRAY['Na perna, abaixo da rÃ³tula, 3 cun do bordo lateral do joelho', 'No abdome', 'No punho', 'No cotovelo']::TEXT[], 0, 'easy'),
  ('O que Ã© Qi (Chi) na MTC?', ARRAY['Energia vital que circula pelo corpo', 'Apenas o ar respirado', 'O sangue', 'O lÃ­quido corporal']::TEXT[], 0, 'easy'),
  ('Qual meridiano extra (vaso maravilhoso) percorre a linha mÃ©dia anterior do corpo?', ARRAY['Vaso ConcepÃ§Ã£o (Ren Mai)', 'Vaso Governador (Du Mai)', 'Vaso da Cintura', 'Vaso da Bexiga']::TEXT[], 0, 'medium'),
  ('O ponto IG4 (Hegu) Ã© frequentemente usado para:', ARRAY['Dor de cabeÃ§a e face, analgesia', 'Apenas dor no pÃ©', 'Apenas dor no abdome', 'Apenas insÃ´nia']::TEXT[], 0, 'medium'),
  ('Quantos pontos principais (oficiais) existem na teoria dos 12 meridianos regulares (aproximadamente)?', ARRAY['Mais de 360', 'Exatamente 60', 'Exatamente 12', 'Menos de 100']::TEXT[], 0, 'hard'),
  ('O meridiano do FÃ­gado (Zu Jue Yin) comeÃ§a:', ARRAY['No dedo grande do pÃ©', 'No joelho', 'No abdome', 'No peito']::TEXT[], 0, 'medium'),
  ('Yin e Yang do Rim correspondem, na teoria dos Ã³rgÃ£os, a:', ARRAY['Rim (Yin) e Bexiga (Yang)', 'Rim e FÃ­gado', 'Rim e PulmÃ£o', 'Rim e CoraÃ§Ã£o']::TEXT[], 0, 'medium'),
  ('O que Ã© a tÃ©cnica de moxabustÃ£o?', ARRAY['AplicaÃ§Ã£o de calor (geralmente com ArtemÃ­sia) em pontos ou regiÃµes', 'AplicaÃ§Ã£o apenas de agulhas', 'AplicaÃ§Ã£o de ventosas sem calor', 'AplicaÃ§Ã£o de eletricidade']::TEXT[], 0, 'easy'),
  ('O ponto B62 (Shenmai) pertence ao meridiano:', ARRAY['Bexiga (Vaso Yang do PÃ©)', 'Rim', 'EstÃ´mago', 'VesÃ­cula Biliar']::TEXT[], 0, 'hard'),
  ('Qual Ã³rgÃ£o Ã© responsÃ¡vel por "governar a Ã¡gua" na MTC?', ARRAY['Rim', 'Bexiga', 'BaÃ§o', 'PulmÃ£o']::TEXT[], 0, 'medium'),
  ('O ciclo de geraÃ§Ã£o (Sheng) dos 5 elementos descreve:', ARRAY['Como um elemento nutre o seguinte (ex: Madeira gera Fogo)', 'Como um elemento destrÃ³i o outro', 'Apenas a relaÃ§Ã£o Yin-Yang', 'Apenas os meridianos']::TEXT[], 0, 'medium'),
  ('O ponto VC6 (Qihai) localiza-se:', ARRAY['No abdome, na linha mÃ©dia, aproximadamente 1,5 cun abaixo do umbigo', 'No peito', 'Nas costas', 'No crÃ¢nio']::TEXT[], 0, 'medium'),
  ('Qual meridiano sobe pela face atÃ© a regiÃ£o periocular?', ARRAY['EstÃ´mago (E)', 'Intestino Grosso (IG)', 'Bexiga (B)', 'VesÃ­cula Biliar (VB)']::TEXT[], 0, 'medium'),
  ('O BaÃ§o-PÃ¢ncreas (Pi) na MTC estÃ¡ associado ao elemento:', ARRAY['Terra', 'Metal', 'Ãgua', 'Fogo']::TEXT[], 0, 'easy'),
  ('O que sÃ£o pontos Yuan (Fonte)?', ARRAY['Pontos onde o Qi original dos Ã³rgÃ£os se concentra', 'Pontos apenas nos pÃ©s', 'Pontos de sangria', 'Pontos exclusivos do vaso governador']::TEXT[], 0, 'hard'),
  ('O meridiano do CoraÃ§Ã£o (Shou Shao Yin) tem trajeto no:', ARRAY['Membro superior, face medial', 'Membro inferior', 'Apenas no tÃ³rax', 'Apenas na cabeÃ§a']::TEXT[], 0, 'easy'),
  ('Qual ponto Ã© conhecido como "mar da medula" e fica no topo da cabeÃ§a?', ARRAY['VG20 (Baihui)', 'VC17 (Shanzhong)', 'E36 (Zusanli)', 'B40 (Weizhong)']::TEXT[], 0, 'medium'),
  ('O ciclo de controle (Ke) dos 5 elementos descreve:', ARRAY['Como um elemento controla/restringe outro (ex: Madeira controla Terra)', 'Como um elemento gera outro', 'Apenas os Ã³rgÃ£os Yin', 'Apenas os meridianos Yang']::TEXT[], 0, 'medium'),
  ('A unidade de medida "cun" (tsun) na localizaÃ§Ã£o de pontos refere-se a:', ARRAY['Medida proporcional ao corpo do paciente (ex: largura do polegar)', 'Sempre 1 cm fixo', 'Apenas no abdome', 'Apenas nos membros']::TEXT[], 0, 'easy')
) AS q(question, options, correct_answer, difficulty);

-- Se nenhuma linha for inserida, verifique se existe uma disciplina com nome contendo "IntroduÃ§Ã£o" e "Acupuntura".
-- VocÃª pode listar as disciplinas com: SELECT id, name FROM disciplinas;



-- ########## supabase-student-attempts-question-ids.sql ##########

-- Adicionar coluna question_ids na tabela student_exam_attempts
-- Execute no SQL Editor do Supabase (Table Editor > SQL Editor > New query).
-- Com essa coluna, o aluno consegue ver a "prova corrigida" (quais questÃµes acertou e errou).

ALTER TABLE student_exam_attempts
ADD COLUMN IF NOT EXISTS question_ids UUID[];

COMMENT ON COLUMN student_exam_attempts.question_ids IS 'IDs das questÃµes na ordem em que apareceram na prova (para exibir prova corrigida)';



-- ########## supabase-student-enrollments-table.sql ##########

-- Tabela de matrÃ­culas de alunos (permite mÃºltiplos cursos/turmas e escolha de disciplinas por turma)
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
  UNIQUE(user_id, turma_id), -- Um aluno sÃ³ pode ter uma matrÃ­cula por turma
  UNIQUE(student_id, turma_id) -- Se usar student_id separado
);

-- Ãndices para consultas rÃ¡pidas
CREATE INDEX IF NOT EXISTS idx_student_enrollments_user_id ON student_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_student_enrollments_student_id ON student_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_student_enrollments_turma_id ON student_enrollments(turma_id);
CREATE INDEX IF NOT EXISTS idx_student_enrollments_course_id ON student_enrollments(course_id);

-- RLS
ALTER TABLE student_enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all student_enrollments" ON student_enrollments;
CREATE POLICY "Allow all student_enrollments" ON student_enrollments FOR ALL USING (true) WITH CHECK (true);



-- ########## supabase-planning-lessons-table.sql ##########

-- Tabela de planejamento de aulas (Supabase)
-- Execute no SQL Editor do Supabase se a tabela ainda nÃ£o existir.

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

-- Se a tabela jÃ¡ existir com schema antigo (erro "Could not find the 'duration' column"), execute os ALTERs abaixo:
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS duration INTEGER DEFAULT 90;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS start_time VARCHAR(10);
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS end_time VARCHAR(10);
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS room_id UUID;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS modality VARCHAR(20) DEFAULT 'presencial';
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS description TEXT;
-- Colunas para interesse dos professores e votaÃ§Ã£o (erro "Could not find the 'interests' column"):
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS interests JSONB DEFAULT '[]';
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS votes JSONB DEFAULT '{}';
-- NecessÃ¡rio para "Registrar interesse" e "Votar" (erro "Could not find the 'updated_at' column"):
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
-- NecessÃ¡rio para "Selecionar professor" (erro "Could not find the 'professor_selecionado_id' column"):
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS professor_selecionado_id UUID REFERENCES teachers(id) ON DELETE SET NULL;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS professor_selecionado_name VARCHAR(255);
-- Vincula o evento criado na Agenda (botÃ£o "Enviar para Agenda"):
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS agenda_event_id UUID REFERENCES events(id) ON DELETE SET NULL;

-- RecorrÃªncia: para o professor ver Data inicial / Data final e quantidade de aulas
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



-- ########## supabase-planning-lessons-vagas.sql ##########

-- Vagas (total e disponÃ­veis) no planejamento de aulas â€” controle por turma (sÃ³ na gestÃ£o, nÃ£o aparece para o professor)
-- Execute no SQL Editor do Supabase.

ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS total_vagas INTEGER;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS vagas_disponiveis INTEGER;

COMMENT ON COLUMN planning_lessons.total_vagas IS 'Total de vagas da turma nesta aula (controle interno do planejamento).';
COMMENT ON COLUMN planning_lessons.vagas_disponiveis IS 'Vagas ainda disponÃ­veis (controle interno do planejamento).';



-- ########## supabase-holidays-table.sql ##########

-- Tabela de fÃ©rias e feriados (Supabase)
-- Execute no SQL Editor do Supabase se a tabela ainda nÃ£o existir.

CREATE TABLE IF NOT EXISTS holidays (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('feriado', 'recesso', 'ferias')),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ãndice para consultas por perÃ­odo
CREATE INDEX IF NOT EXISTS idx_holidays_dates ON holidays (start_date, end_date);

-- Permitir leitura e escrita (ajuste RLS conforme sua polÃ­tica)
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read holidays" ON holidays;
CREATE POLICY "Allow read holidays" ON holidays FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow insert holidays" ON holidays;
CREATE POLICY "Allow insert holidays" ON holidays FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow update holidays" ON holidays;
CREATE POLICY "Allow update holidays" ON holidays FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow delete holidays" ON holidays;
CREATE POLICY "Allow delete holidays" ON holidays FOR DELETE USING (true);



-- ########## supabase-school-recados.sql ##########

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
DROP POLICY IF EXISTS "Allow all school_recados" ON school_recados;
CREATE POLICY "Allow all school_recados" ON school_recados FOR ALL USING (true) WITH CHECK (true);



-- ########## supabase-school-recados-reads-valid-attachments.sql ##########

-- Melhorias em Recados: lidos/nÃ£o lidos, validade, anexos
-- Execute no SQL Editor do Supabase.

-- Colunas novas em school_recados
ALTER TABLE school_recados
  ADD COLUMN IF NOT EXISTS valid_until TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS attachment_url TEXT,
  ADD COLUMN IF NOT EXISTS attachment_name TEXT;

COMMENT ON COLUMN school_recados.valid_until IS 'Recado deixa de ser exibido apÃ³s esta data (opcional).';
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
DROP POLICY IF EXISTS "Allow all recado_reads" ON recado_reads;
CREATE POLICY "Allow all recado_reads" ON recado_reads FOR ALL USING (true) WITH CHECK (true);



-- ########## supabase-contract-templates-column.sql ##########

-- Modelos de contrato (modalidades e clÃ¡usulas) na escola
-- Execute no SQL Editor do Supabase para passar a salvar em school_settings em vez de localStorage.

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS contract_templates JSONB DEFAULT '{}';

COMMENT ON COLUMN school_settings.contract_templates IS 'Modelos de contrato por modalidade: { "PÃ³s-GraduaÃ§Ã£o": { modality, clauses: [] }, ... }';



-- ########## supabase-secretaria-tables.sql ##########

-- Tabelas do mÃ³dulo Secretaria (Supabase)
-- Execute no SQL Editor do Supabase se as tabelas ainda nÃ£o existirem.

-- Profissionais (para agendamento de consultas)
CREATE TABLE IF NOT EXISTS secretaria_professionals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  specialty VARCHAR(255) NOT NULL,
  crm_or_equivalent VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  prices JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Se a tabela jÃ¡ existia sem a coluna prices (erro "Could not find the 'prices' column"), execute:
ALTER TABLE secretaria_professionals ADD COLUMN IF NOT EXISTS prices JSONB DEFAULT '[]';

-- Salas de atendimento (ConfiguraÃ§Ãµes > Salas de Atendimento; usadas no agendamento de consultas)
CREATE TABLE IF NOT EXISTS secretaria_rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  status VARCHAR(20) DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
  capacity INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agendamentos de consultas (Consultas > Agenda)
CREATE TABLE IF NOT EXISTS secretaria_appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id TEXT NOT NULL,
  patient_name VARCHAR(255) NOT NULL,
  professional_id UUID,
  professional_name VARCHAR(255),
  package_id UUID,
  package_name VARCHAR(255),
  room_id UUID NOT NULL,
  room_name VARCHAR(255) NOT NULL,
  date BIGINT NOT NULL,
  duration INTEGER DEFAULT 30,
  status VARCHAR(20) DEFAULT 'agendado' CHECK (status IN ('agendado', 'confirmado', 'atendido', 'faltou', 'cancelado')),
  type VARCHAR(20) NOT NULL CHECK (type IN ('individual', 'package')),
  selected_price JSONB,
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'cancelled')),
  payment_method VARCHAR(50),
  package_sessions_used INTEGER,
  observations TEXT,
  created_by TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

-- Pacotes/Planos (Estoque > Pacotes/Planos)
CREATE TABLE IF NOT EXISTS secretaria_packages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  price DECIMAL(10,2) DEFAULT 0,
  sessions INTEGER DEFAULT 0,
  category VARCHAR(100) DEFAULT '',
  stock_quantity INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Produtos (Estoque e Vendas Produtos)
CREATE TABLE IF NOT EXISTS secretaria_products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(100),
  description TEXT,
  price DECIMAL(10,2) DEFAULT 0,
  category VARCHAR(100) DEFAULT '',
  stock_quantity INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at BIGINT DEFAULT 0
);

-- Vendas de produtos (registro ao finalizar venda)
CREATE TABLE IF NOT EXISTS secretaria_product_sales (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type VARCHAR(20) DEFAULT 'produto',
  items JSONB DEFAULT '[]',
  customer_name VARCHAR(255),
  customer_document VARCHAR(50),
  total_amount DECIMAL(10,2) DEFAULT 0,
  payment_method VARCHAR(50),
  date BIGINT NOT NULL,
  sold_by TEXT,
  status VARCHAR(20) DEFAULT 'pago',
  created_at BIGINT NOT NULL
);

-- Ãndices
CREATE INDEX IF NOT EXISTS idx_secretaria_professionals_active ON secretaria_professionals(is_active);
CREATE INDEX IF NOT EXISTS idx_secretaria_packages_active ON secretaria_packages(is_active);
CREATE INDEX IF NOT EXISTS idx_secretaria_packages_category ON secretaria_packages(category);
CREATE INDEX IF NOT EXISTS idx_secretaria_rooms_status ON secretaria_rooms(status);
CREATE INDEX IF NOT EXISTS idx_secretaria_appointments_date ON secretaria_appointments(date);
CREATE INDEX IF NOT EXISTS idx_secretaria_appointments_status ON secretaria_appointments(status);
CREATE INDEX IF NOT EXISTS idx_secretaria_products_category ON secretaria_products(category);
CREATE INDEX IF NOT EXISTS idx_secretaria_product_sales_date ON secretaria_product_sales(date);

-- RLS (ajuste conforme sua polÃ­tica)
ALTER TABLE secretaria_professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_product_sales ENABLE ROW LEVEL SECURITY;

-- PolÃ­ticas: DROP IF EXISTS evita erro "policy already exists" ao rodar o script de novo
DROP POLICY IF EXISTS "Allow all secretaria_professionals" ON secretaria_professionals;
CREATE POLICY "Allow all secretaria_professionals" ON secretaria_professionals FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_packages" ON secretaria_packages;
CREATE POLICY "Allow all secretaria_packages" ON secretaria_packages FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_rooms" ON secretaria_rooms;
CREATE POLICY "Allow all secretaria_rooms" ON secretaria_rooms FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_appointments" ON secretaria_appointments;
CREATE POLICY "Allow all secretaria_appointments" ON secretaria_appointments FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_products" ON secretaria_products;
CREATE POLICY "Allow all secretaria_products" ON secretaria_products FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_product_sales" ON secretaria_product_sales;
CREATE POLICY "Allow all secretaria_product_sales" ON secretaria_product_sales FOR ALL USING (true) WITH CHECK (true);



-- ########## supabase-cash-movements-client-name.sql ##########

-- Tabela de movimentacoes de caixa (Secretaria) - criar se nao existir
CREATE TABLE IF NOT EXISTS secretaria_cash_movements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date BIGINT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('entrada', 'saida')),
  category TEXT NOT NULL DEFAULT '',
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'dinheiro',
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  client_name TEXT,
  observations TEXT,
  created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT
);

-- Adiciona coluna client_name na tabela secretaria_cash_movements (Caixa - nome do cliente).
ALTER TABLE secretaria_cash_movements
ADD COLUMN IF NOT EXISTS client_name TEXT;



-- ########## supabase-notification-types.sql ##########

-- Tabela de tipos de notificaÃ§Ã£o (avisos por e-mail)
-- Execute no SQL Editor do Supabase

CREATE TABLE IF NOT EXISTS notification_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('frequencia', 'aniversario', 'feriados_ferias', 'custom')),
  description TEXT,
  config JSONB DEFAULT '{}',
  subject_template TEXT NOT NULL DEFAULT 'Aviso',
  body_template TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN DEFAULT true,
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- config por tipo:
-- frequencia: { "faltas_min": 3 }
-- aniversario: { "dias_antes": 0 } (0 = no dia)
-- feriados_ferias: { "dias_antes": 7 }
-- custom: { "trigger": "manual" } ou outros

CREATE INDEX IF NOT EXISTS idx_notification_types_type ON notification_types(type);
CREATE INDEX IF NOT EXISTS idx_notification_types_active ON notification_types(is_active);

-- ConfiguraÃ§Ã£o global de envio (e-mail remetente, etc.)
CREATE TABLE IF NOT EXISTS notification_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Inserir tipos do sistema (apenas se ainda nÃ£o existirem)
INSERT INTO notification_types (name, type, description, config, subject_template, body_template, is_system)
SELECT 'Aviso de FrequÃªncia', 'frequencia', 'Envia e-mail quando o aluno ultrapassar X faltas', '{"faltas_min": 3}', 'AtenÃ§Ã£o: FrequÃªncia - {nome_aluno}', 'OlÃ¡ {nome_aluno},\n\nVocÃª atingiu {quantidade_faltas} faltas. Entre em contato com a secretaria para regularizar sua situaÃ§Ã£o.\n\nAtenciosamente,\nEquipe Escolar', true
WHERE NOT EXISTS (SELECT 1 FROM notification_types WHERE type = 'frequencia' AND is_system = true);

INSERT INTO notification_types (name, type, description, config, subject_template, body_template, is_system)
SELECT 'AniversÃ¡rio', 'aniversario', 'ParabÃ©ns no dia do aniversÃ¡rio do aluno', '{"dias_antes": 0}', 'ParabÃ©ns, {nome_aluno}!', 'OlÃ¡ {nome_aluno},\n\nA escola deseja um feliz aniversÃ¡rio! Muitas felicidades!\n\nAtenciosamente,\nEquipe Escolar', true
WHERE NOT EXISTS (SELECT 1 FROM notification_types WHERE type = 'aniversario' AND is_system = true);

INSERT INTO notification_types (name, type, description, config, subject_template, body_template, is_system)
SELECT 'Aviso de Feriados e FÃ©rias', 'feriados_ferias', 'Aviso antecipado de feriados e perÃ­odos de fÃ©rias', '{"dias_antes": 7}', 'Aviso: {nome_evento}', 'OlÃ¡ {nome_aluno},\n\nInformamos sobre o perÃ­odo: {nome_evento}\nDe {data_inicio} a {data_fim}.\n\n{descricao}\n\nAtenciosamente,\nEquipe Escolar', true
WHERE NOT EXISTS (SELECT 1 FROM notification_types WHERE type = 'feriados_ferias' AND is_system = true);

-- RLS
ALTER TABLE notification_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all notification_types" ON notification_types;
CREATE POLICY "Allow all notification_types" ON notification_types FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all notification_config" ON notification_config;
CREATE POLICY "Allow all notification_config" ON notification_config FOR ALL USING (true) WITH CHECK (true);



-- ########## supabase-tutorials-ajuda.sql ##########

-- Central de Ajuda / Tutoriais
-- Execute no SQL Editor do Supabase

-- Tabela de categorias
CREATE TABLE IF NOT EXISTS public.tutorial_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Tabela de tutoriais
CREATE TABLE IF NOT EXISTS public.tutoriais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.tutorial_categories(id) ON DELETE CASCADE,
  title text NOT NULL,
  short_description text,
  content text NOT NULL DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tutoriais_category ON public.tutoriais(category_id);
CREATE INDEX IF NOT EXISTS idx_tutorial_categories_order ON public.tutorial_categories(order_index);
CREATE INDEX IF NOT EXISTS idx_tutoriais_order ON public.tutoriais(category_id, order_index);

-- RLS: leitura para todos autenticados; escrita apenas service_role ou policy especÃ­fica
ALTER TABLE public.tutorial_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutoriais ENABLE ROW LEVEL SECURITY;

-- PolÃ­ticas: leitura para todos (anon); escrita para anon (controle de admin Ã© no frontend)
DROP POLICY IF EXISTS "Leitura categorias" ON public.tutorial_categories;
CREATE POLICY "Leitura categorias" ON public.tutorial_categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Leitura tutoriais" ON public.tutoriais;
CREATE POLICY "Leitura tutoriais" ON public.tutoriais FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Inserir categorias" ON public.tutorial_categories;
CREATE POLICY "Inserir categorias" ON public.tutorial_categories FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Atualizar categorias" ON public.tutorial_categories;
CREATE POLICY "Atualizar categorias" ON public.tutorial_categories FOR UPDATE TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Excluir categorias" ON public.tutorial_categories;
CREATE POLICY "Excluir categorias" ON public.tutorial_categories FOR DELETE TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Inserir tutoriais" ON public.tutoriais;
CREATE POLICY "Inserir tutoriais" ON public.tutoriais FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Atualizar tutoriais" ON public.tutoriais;
CREATE POLICY "Atualizar tutoriais" ON public.tutoriais FOR UPDATE TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Excluir tutoriais" ON public.tutoriais;
CREATE POLICY "Excluir tutoriais" ON public.tutoriais FOR DELETE TO anon, authenticated USING (true);

-- Seed: categorias iniciais
INSERT INTO public.tutorial_categories (id, name, slug, order_index) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'GestÃ£o de usuÃ¡rios e alunos', 'usuarios-alunos', 10),
  ('a1000000-0000-0000-0000-000000000002', 'Cursos, disciplinas e turmas', 'cursos-disciplinas-turmas', 20),
  ('a1000000-0000-0000-0000-000000000003', 'Agenda e frequÃªncia', 'agenda-frequencia', 30),
  ('a1000000-0000-0000-0000-000000000004', 'NotificaÃ§Ãµes por e-mail', 'notificadores', 40),
  ('a1000000-0000-0000-0000-000000000005', 'RelatÃ³rios e documentos', 'relatorios-documentos', 50)
ON CONFLICT (id) DO NOTHING;

-- Seed: tutoriais iniciais (conteÃºdo em HTML simples)
INSERT INTO public.tutoriais (id, category_id, title, short_description, content, order_index) VALUES
  ('b2000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
   'Como gerenciar usuÃ¡rios',
   'Crie, edite e exclua usuÃ¡rios do sistema e defina perfis (Administrador, Coordenador, Professor, Aluno, etc.).',
   '<p>No menu <strong>UsuÃ¡rios</strong> vocÃª pode cadastrar todos os profissionais e alunos que acessam o sistema.</p><p><strong>Para adicionar um usuÃ¡rio:</strong></p><ol><li>Clique em "Novo usuÃ¡rio" (ou similar).</li><li>Preencha nome, e-mail e senha.</li><li>Escolha o <strong>Perfil/Cargo</strong> (Administrador, Coordenador, FuncionÃ¡rio, Professor, Aluno).</li><li>Para alunos, preencha a data de nascimento (usada pelo notificador de aniversÃ¡rio) e as matrÃ­culas (curso, turma, disciplinas).</li><li>Salve.</li></ol><p><strong>Para editar:</strong> clique no usuÃ¡rio na lista e altere os campos desejados. VocÃª pode alterar foto, telefone, data de nascimento e ativar/desativar o usuÃ¡rio.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
   'Como gerenciar alunos',
   'Importe, vincule matrÃ­culas e acompanhe os dados dos alunos.',
   '<p>O menu <strong>Alunos</strong> concentra a visÃ£o dos alunos e suas matrÃ­culas.</p><p>VocÃª pode filtrar por curso, turma e buscar por nome ou e-mail. Ao clicar em um aluno, abre o cadastro completo (igual ao de UsuÃ¡rios quando o perfil Ã© Aluno).</p><p><strong>Dica:</strong> use <strong>Importar Alunos</strong> para cadastrar vÃ¡rios alunos de uma vez via planilha.</p>',
   20),
  ('b2000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000002',
   'Cursos e disciplinas',
   'Configure os cursos da escola e as disciplinas de cada um.',
   '<p><strong>Cursos:</strong> cadastre os cursos oferecidos (nome, descriÃ§Ã£o, duraÃ§Ã£o). VocÃª pode definir uma cor para cada curso (usada na agenda).</p><p><strong>Disciplinas:</strong> cadastre as disciplinas e vincule ao curso. Defina carga horÃ¡ria e semestre quando fizer sentido.</p><p>Depois de criar cursos e disciplinas, vocÃª poderÃ¡ montar <strong>Turmas</strong> e associar alunos a elas.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000002',
   'Turmas',
   'Crie turmas, vincule disciplinas e alunos.',
   '<p>Em <strong>Turmas</strong> vocÃª cria as turmas (ex.: "1Âº Ano - ManhÃ£"), associa ao curso e Ã s disciplinas, define turno e datas de inÃ­cio e tÃ©rmino.</p><p>Os alunos sÃ£o vinculados Ã s turmas pelas <strong>MatrÃ­culas</strong> no cadastro do usuÃ¡rio/aluno (curso + turma + disciplinas).</p>',
   20),
  ('b2000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000003',
   'Agenda',
   'Organize eventos, aulas e compromissos no calendÃ¡rio.',
   '<p>Na <strong>Agenda</strong> vocÃª visualiza e cria eventos por data. Ã‰ possÃ­vel filtrar por turma, sala e tipo de evento.</p><p>Use a agenda para marcar aulas, reuniÃµes e outros compromissos. Os eventos podem ser vinculados a turmas e salas cadastradas.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003',
   'FrequÃªncia',
   'Registre presenÃ§as e faltas dos alunos.',
   '<p>No menu <strong>FrequÃªncia</strong> vocÃª registra a presenÃ§a ou falta dos alunos nas aulas/eventos.</p><p>O sistema usa esses dados para o <strong>Notificador de frequÃªncia</strong>: quando um aluno ultrapassa um nÃºmero de faltas (ex.: mais de 3), um e-mail pode ser enviado automaticamente, se o aviso estiver ativo em Notificadores.</p>',
   20),
  ('b2000000-0000-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000004',
   'Notificadores por e-mail',
   'Configure aniversÃ¡rios, avisos de frequÃªncia e feriados/fÃ©rias.',
   '<p>Em <strong>Notificadores</strong> vocÃª configura os e-mails automÃ¡ticos:</p><ul><li><strong>AniversÃ¡rio:</strong> envia um e-mail no dia do aniversÃ¡rio do aluno (use a data de nascimento no cadastro).</li><li><strong>FrequÃªncia:</strong> envia quando o aluno ultrapassa X faltas (ex.: mais de 3).</li><li><strong>Feriados e fÃ©rias:</strong> envia um aviso antecipado com base nos eventos cadastrados em FÃ©rias e Feriados.</li></ul><p>Configure o <strong>e-mail do remetente</strong> (ex.: noreply@seudominio.com.br) e ative os avisos desejados. Para envio automÃ¡tico uma vez por dia, configure um Cron no HostGator (ou outro serviÃ§o) chamando a URL da Edge Function com o header X-Cron-Secret.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000005',
   'RelatÃ³rios',
   'Exporte relatÃ³rios de disciplinas, frequÃªncia e outros.',
   '<p>Na aba <strong>RelatÃ³rios</strong> vocÃª pode gerar e exportar relatÃ³rios (ex.: por disciplinas, frequÃªncia) em CSV ou visualizar na tela.</p><p>Use os filtros disponÃ­veis em cada relatÃ³rio antes de exportar.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000005',
   'Documentos',
   'Modelos de contrato, configuraÃ§Ã£o da escola e dados para documentos.',
   '<p>O mÃ³dulo <strong>Documentos</strong> reÃºne configuraÃ§Ãµes e modelos usados nos documentos da escola (contrato, carteirinha, etc.).</p><p>VocÃª pode configurar os dados da escola, modelos de contrato e gerar documentos com os dados dos alunos.</p>',
   20)
ON CONFLICT (id) DO NOTHING;



-- ########## supabase-tutorials-ajuda-todos-menu.sql ##########

-- Tutoriais para cada item do menu da GestÃ£o
-- Execute este arquivo DEPOIS de ter executado supabase-tutorials-ajuda.sql (tabelas e seed inicial)
-- No SQL Editor do Supabase: copie e cole todo o conteÃºdo abaixo e execute (Run)

-- Novas categorias
INSERT INTO public.tutorial_categories (id, name, slug, order_index) VALUES
  ('a1000000-0000-0000-0000-000000000006', 'Professores e salas', 'professores-salas', 22),
  ('a1000000-0000-0000-0000-000000000007', 'Planejamento de aulas', 'planejamento', 32),
  ('a1000000-0000-0000-0000-000000000008', 'FÃ©rias e feriados', 'ferias-feriados', 33),
  ('a1000000-0000-0000-0000-000000000009', 'Materiais e provas', 'materiais-provas', 42),
  ('a1000000-0000-0000-0000-000000000010', 'Recados', 'recados', 44)
ON CONFLICT (id) DO NOTHING;

-- Tutoriais: um para cada item do menu
INSERT INTO public.tutoriais (id, category_id, title, short_description, content, order_index) VALUES

-- INÃCIO (Dashboard)
('b2000000-0000-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000001',
 'InÃ­cio â€” Dashboard da gestÃ£o',
 'VisÃ£o geral e atalhos do painel de gestÃ£o.',
 '<p>O <strong>InÃ­cio</strong> Ã© a tela inicial apÃ³s o login na gestÃ£o. Nela vocÃª vÃª um resumo do sistema e atalhos rÃ¡pidos para as principais Ã¡reas.</p><p><strong>O que vocÃª pode fazer:</strong></p><ul><li>Acessar rapidamente os mÃ³dulos pelo menu lateral (UsuÃ¡rios, Alunos, Cursos, Agenda, etc.).</li><li>Visualizar informaÃ§Ãµes gerais da escola, quando disponÃ­veis.</li><li>Usar o menu superior ou lateral para navegar para qualquer seÃ§Ã£o.</li></ul><p><strong>Dica:</strong> guarde o <strong>InÃ­cio</strong> como ponto de partida e use o menu Ã  esquerda para ir direto ao que precisa.</p>',
 5),

-- IMPORTAR ALUNOS
('b2000000-0000-0000-0000-000000000011', 'a1000000-0000-0000-0000-000000000001',
 'Importar alunos em lote',
 'Cadastre vÃ¡rios alunos de uma vez usando planilha (CSV/Excel).',
 '<p>No menu <strong>Importar Alunos</strong> vocÃª cadastra muitos alunos de uma vez a partir de uma planilha.</p><p><strong>Passo a passo:</strong></p><ol><li>Prepare uma planilha com as colunas esperadas (nome, e-mail, telefone, curso, turma, etc.). Use o modelo ou instruÃ§Ãµes exibidos na prÃ³pria tela de importaÃ§Ã£o.</li><li>Clique em <strong>Selecionar arquivo</strong> ou arraste o arquivo (CSV ou Excel).</li><li>Confira o preview: verifique se as colunas foram reconhecidas e se os dados estÃ£o corretos.</li><li>Clique em <strong>Importar</strong>. O sistema criarÃ¡ os usuÃ¡rios/alunos e as matrÃ­culas conforme a planilha.</li></ol><p><strong>AtenÃ§Ã£o:</strong> e-mails duplicados podem ser ignorados ou atualizados, conforme a regra configurada. Confira sempre o resultado da importaÃ§Ã£o na tela.</p>',
 25),

-- DISCIPLINAS (tutorial dedicado)
('b2000000-0000-0000-0000-000000000012', 'a1000000-0000-0000-0000-000000000002',
 'Disciplinas',
 'Cadastre as disciplinas e vincule aos cursos.',
 '<p>No menu <strong>Disciplinas</strong> vocÃª cadastra as matÃ©rias oferecidas pela escola e as associa aos cursos.</p><p><strong>Para adicionar uma disciplina:</strong></p><ol><li>Clique em novo ou em "Adicionar disciplina".</li><li>Informe o nome da disciplina e, se houver, carga horÃ¡ria e semestre.</li><li>Vincule ao <strong>curso</strong> ao qual ela pertence.</li><li>Salve.</li></ol><p>As disciplinas cadastradas aqui poderÃ£o ser usadas ao montar <strong>Turmas</strong> e ao definir as matrÃ­culas dos alunos (quais disciplinas cada um cursa).</p>',
 15),

-- PROFESSORES
('b2000000-0000-0000-0000-000000000013', 'a1000000-0000-0000-0000-000000000006',
 'Professores',
 'Cadastre e gerencie os professores da escola.',
 '<p>No menu <strong>Professores</strong> vocÃª mantÃ©m o cadastro dos professores que atuam na escola.</p><p><strong>O que fazer:</strong></p><ul><li><strong>Adicionar professor:</strong> informe nome, e-mail e dados de contato. O professor poderÃ¡ acessar o sistema com o perfil "Professor" (se for criado como usuÃ¡rio em UsuÃ¡rios com esse perfil).</li><li><strong>Editar:</strong> altere dados de contato, disciplinas que leciona ou vÃ­nculos com turmas, conforme disponÃ­vel na tela.</li><li><strong>Visualizar:</strong> use a lista para buscar e filtrar por nome ou disciplina.</li></ul><p>Manter os professores cadastrados permite associÃ¡-los Ã s turmas, Ã s aulas na Agenda e ao Planejamento.</p>',
 10),

-- SALAS
('b2000000-0000-0000-0000-000000000014', 'a1000000-0000-0000-0000-000000000006',
 'Salas',
 'Cadastre as salas e ambientes para eventos e aulas.',
 '<p>No menu <strong>Salas</strong> vocÃª cadastra os espaÃ§os fÃ­sicos (salas de aula, auditÃ³rios, etc.) usados na escola.</p><p><strong>Para cadastrar uma sala:</strong></p><ol><li>Clique em adicionar sala ou similar.</li><li>Informe o nome da sala (ex.: "Sala 101", "AuditÃ³rio").</li><li>Se houver, preencha capacidade ou observaÃ§Ãµes.</li><li>Salve.</li></ol><p>As salas ficam disponÃ­veis na <strong>Agenda</strong> e no <strong>Planejamento</strong> para vocÃª vincular aulas e eventos a um local.</p>',
 20),

-- PLANEJAMENTO
('b2000000-0000-0000-0000-000000000015', 'a1000000-0000-0000-0000-000000000007',
 'Planejamento de aulas',
 'Organize o planejamento por turma, disciplina e data.',
 '<p>No menu <strong>Planejamento</strong> vocÃª organiza o conteÃºdo e as aulas previstas por turma e disciplina.</p><p><strong>Como usar:</strong></p><ul><li>Selecione a <strong>turma</strong> e a <strong>disciplina</strong> (e o perÃ­odo, se existir).</li><li>Visualize o calendÃ¡rio ou a lista de aulas planejadas.</li><li><strong>Criar planejamento:</strong> escolha a data, associe Ã  turma e Ã  disciplina, e preencha o tema ou descriÃ§Ã£o da aula.</li><li>Edite ou exclua itens conforme a necessidade.</li></ul><p>O planejamento ajuda a manter o registro do que foi (ou serÃ¡) trabalhado em cada turma.</p>',
 10),

-- FÃ‰RIAS E FERIADOS
('b2000000-0000-0000-0000-000000000016', 'a1000000-0000-0000-0000-000000000008',
 'FÃ©rias e feriados',
 'Cadastre perÃ­odos de fÃ©rias e feriados do calendÃ¡rio escolar.',
 '<p>No menu <strong>FÃ©rias e Feriados</strong> vocÃª registra os dias e perÃ­odos em que nÃ£o hÃ¡ aula (feriados, recessos, fÃ©rias).</p><p><strong>Para cadastrar:</strong></p><ol><li>Clique em adicionar ou novo evento.</li><li>Informe o <strong>nome</strong> (ex.: "Recesso de julho", "Feriado Nacional").</li><li>Defina a <strong>data de inÃ­cio</strong> e a <strong>data de tÃ©rmino</strong>.</li><li>Se quiser, preencha uma descriÃ§Ã£o. Salve.</li></ol><p>Esses dados podem ser usados pela <strong>Agenda</strong> e pelo <strong>Notificador de feriados e fÃ©rias</strong> (em Notificadores) para enviar avisos por e-mail aos alunos.</p>',
 10),

-- MATERIAIS
('b2000000-0000-0000-0000-000000000017', 'a1000000-0000-0000-0000-000000000009',
 'Materiais',
 'Cadastre e gerencie materiais por curso, disciplina e turma.',
 '<p>No menu <strong>Materiais</strong> vocÃª controla os materiais (arquivos, links, listas) disponÃ­veis para os alunos.</p><p><strong>O que fazer:</strong></p><ul><li><strong>Adicionar material:</strong> informe tÃ­tulo, tipo (arquivo, link, etc.), associe ao curso/disciplina/turma e faÃ§a o upload ou informe o link.</li><li><strong>Organizar:</strong> use filtros por curso, turma ou disciplina para encontrar e editar materiais.</li><li><strong>Controle de acesso:</strong> o sistema pode restringir a visualizaÃ§Ã£o por matrÃ­cula do aluno (conforme a regra do seu sistema).</li></ul><p>Os alunos veem os materiais liberados na Ã¡rea deles (portal do aluno).</p>',
 10),

-- PROVAS
('b2000000-0000-0000-0000-000000000018', 'a1000000-0000-0000-0000-000000000009',
 'Provas',
 'Cadastre provas e avaliaÃ§Ãµes por turma e disciplina.',
 '<p>No menu <strong>Provas</strong> vocÃª registra as provas e avaliaÃ§Ãµes aplicadas (ou previstas) por turma e disciplina.</p><p><strong>Como usar:</strong></p><ul><li><strong>Criar prova:</strong> informe a disciplina, a turma, a data (e o nome da avaliaÃ§Ã£o, se houver).</li><li><strong>LanÃ§ar notas:</strong> quando disponÃ­vel, use a tela de provas para lanÃ§ar as notas dos alunos.</li><li><strong>Consultar:</strong> filtre por turma, disciplina ou perÃ­odo para ver o histÃ³rico de provas.</li></ul><p>Os alunos podem visualizar as provas e as notas na Ã¡rea do aluno, conforme a configuraÃ§Ã£o do sistema.</p>',
 20),

-- RECADOS
('b2000000-0000-0000-0000-000000000019', 'a1000000-0000-0000-0000-000000000010',
 'Recados',
 'Envie e gerencie recados para alunos, turmas ou professores.',
 '<p>No menu <strong>Recados</strong> vocÃª envia avisos e mensagens para os usuÃ¡rios do sistema (alunos, turmas, professores).</p><p><strong>Para enviar um recado:</strong></p><ol><li>Clique em novo recado ou redigir.</li><li>Escolha o <strong>destinatÃ¡rio</strong>: turma, aluno especÃ­fico, ou grupo (conforme as opÃ§Ãµes da tela).</li><li>Escreva o <strong>tÃ­tulo</strong> e o <strong>texto</strong> do recado.</li><li>Envie. Os destinatÃ¡rios verÃ£o o recado na Ã¡rea de recados deles (aluno ou professor).</li></ol><p>Use recados para comunicados rÃ¡pidos, lembretes de prova ou eventos e avisos gerais.</p>',

 10),

-- Como usar a Central de Ajuda
('b2000000-0000-0000-0000-000000000020', 'a1000000-0000-0000-0000-000000000005',
 'Como usar a Central de Ajuda',
 'Aprenda a navegar e, se for admin, a criar e editar tutoriais.',
 '<p>A <strong>Central de Ajuda</strong> (menu <strong>ðŸ“š Ajuda</strong>) reÃºne todos os tutoriais do sistema em categorias.</p><p><strong>Para quem sÃ³ lÃª:</strong></p><ul><li>Use a lista de <strong>categorias</strong> Ã  esquerda para escolher um tema (usuÃ¡rios, cursos, agenda, notificadores, etc.).</li><li>Clique em um <strong>tutorial</strong> na lista para abrir o conteÃºdo (texto, imagens e vÃ­deos).</li><li>Use a <strong>busca</strong> para encontrar tutoriais pelo tÃ­tulo ou descriÃ§Ã£o.</li><li>Clique em "Voltar Ã  lista" para escolher outro tutorial.</li></ul><p><strong>Para administradores:</strong></p><ul><li>VocÃª verÃ¡ botÃµes <strong>+ Nova categoria</strong> e <strong>+ Novo tutorial</strong>.</li><li>Em cada categoria e tutorial hÃ¡ opÃ§Ãµes de <strong>Editar</strong> e <strong>Excluir</strong>.</li><li>No conteÃºdo do tutorial vocÃª pode usar <strong>HTML</strong>: texto, imagens (<code>&lt;img src="URL"&gt;</code>) e vÃ­deos (cole o <code>&lt;iframe&gt;</code> do YouTube ou Vimeo).</li></ul>',
 30)
ON CONFLICT (id) DO NOTHING;



-- ########## supabase-import-agenda-frequencia-notas.sql ##########

-- ImportaÃ§Ã£o: eventos na agenda, presenÃ§as (frequÃªncia) e notas para a turma 3ÂªM Acupuntura.
-- Execute no SQL Editor do Supabase DEPOIS de rodar supabase-import-alunos-acupuntura.sql.
--
-- Faz:
-- 1) Cria/obtÃ©m professores (Miguel Gomes Neto, RogÃ©rio Fernando dos Santos)
-- 2) Cria disciplinas que faltam (DiagnÃ³stico MTC, Meridianos e LocalizaÃ§Ã£o de Pontos)
-- 3) Cria um evento por (data, disciplina, professor) com tÃ­tulo = nome da disciplina
-- 4) Insere presenÃ§as (P=presente, F=ausente) em attendance
-- 5) Insere notas em grades por aluno e disciplina
--
-- Eventos: horÃ¡rio 08:00â€“09:00, type = hibrido, status = concluido (datas passadas).
-- Reexecutar pode gerar eventos duplicados; presenÃ§as usam (event_id, student_id) Ãºnico.
-- Se der erro de CHECK em events.status, troque 'concluido' por 'completed' (conforme seu banco).

DO $$
DECLARE
  v_course_id uuid;
  v_turma_id uuid;
  v_teacher_miguel uuid;
  v_teacher_rogerio uuid;
  v_disc_auriculo uuid;
  v_disc_estudos uuid;
  v_disc_diag uuid;
  v_disc_meridianos uuid;
  v_event_id uuid;
  v_student_id uuid;
  v_data date;
  v_disc_nome text;
  v_professor text;
  r record;
BEGIN
  -- 1) Curso e turma
  SELECT id INTO v_course_id FROM courses WHERE name = 'Acupuntura' LIMIT 1;
  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso Acupuntura nÃ£o encontrado. Execute supabase-import-alunos-acupuntura.sql antes.';
  END IF;

  SELECT id INTO v_turma_id FROM turmas WHERE name = '3ÂªM - Acupuntura - 1Âºano - Vigente - 28/10/2025 - 28/10/2026' LIMIT 1;
  IF v_turma_id IS NULL THEN
    RAISE EXCEPTION 'Turma 3ÂªM Acupuntura nÃ£o encontrada. Execute supabase-import-alunos-acupuntura.sql antes.';
  END IF;

  -- 2) Professores (criar se nÃ£o existir)
  SELECT id INTO v_teacher_miguel FROM teachers WHERE name = 'Miguel Gomes Neto' LIMIT 1;
  IF v_teacher_miguel IS NULL THEN
    INSERT INTO teachers (name, email, status)
    VALUES ('Miguel Gomes Neto', 'miguel.gomes.neto@sola.acupuntura', 'ativo')
    RETURNING id INTO v_teacher_miguel;
  END IF;

  SELECT id INTO v_teacher_rogerio FROM teachers WHERE TRIM(name) = 'RogÃ©rio Fernando dos Santos' OR name = 'RogÃ©rio Fernando dos Santos' LIMIT 1;
  IF v_teacher_rogerio IS NULL THEN
    INSERT INTO teachers (name, email, status)
    VALUES ('RogÃ©rio Fernando dos Santos', 'rogerio.fernando@sola.acupuntura', 'ativo')
    RETURNING id INTO v_teacher_rogerio;
  END IF;

  -- 3) Disciplinas (Auriculoterapia e Estudos jÃ¡ existem; criar DiagnÃ³stico MTC e Meridianos se nÃ£o existirem)
  SELECT id INTO v_disc_auriculo FROM disciplinas WHERE name = 'Auriculoterapia' AND course_id = v_course_id LIMIT 1;
  IF v_disc_auriculo IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status) VALUES ('Auriculoterapia', v_course_id, 'ativa') RETURNING id INTO v_disc_auriculo;
  END IF;

  SELECT id INTO v_disc_estudos FROM disciplinas WHERE name = 'Estudos da Medicina Chinesa' AND course_id = v_course_id LIMIT 1;
  IF v_disc_estudos IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status) VALUES ('Estudos da Medicina Chinesa', v_course_id, 'ativa') RETURNING id INTO v_disc_estudos;
  END IF;

  SELECT id INTO v_disc_diag FROM disciplinas WHERE name = 'DiagnÃ³stico MTC' AND course_id = v_course_id LIMIT 1;
  IF v_disc_diag IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status) VALUES ('DiagnÃ³stico MTC', v_course_id, 'ativa') RETURNING id INTO v_disc_diag;
  END IF;

  SELECT id INTO v_disc_meridianos FROM disciplinas WHERE name = 'Meridianos e LocalizaÃ§Ã£o de Pontos' AND course_id = v_course_id LIMIT 1;
  IF v_disc_meridianos IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status) VALUES ('Meridianos e LocalizaÃ§Ã£o de Pontos', v_course_id, 'ativa') RETURNING id INTO v_disc_meridianos;
  END IF;

  -- 4) Criar eventos (um por combinaÃ§Ã£o data + disciplina + professor) e inserir presenÃ§as
  FOR r IN
    SELECT * FROM (VALUES
      ('Ãgata Mitsue Minniti', '28/10/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ãgata Mitsue Minniti', '04/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ãgata Mitsue Minniti', '11/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ãgata Mitsue Minniti', '18/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ãgata Mitsue Minniti', '25/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ãgata Mitsue Minniti', '02/12/2025', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ãgata Mitsue Minniti', '09/12/2025', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ãgata Mitsue Minniti', '20/01/2026', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '28/10/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '04/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '11/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '18/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '25/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '02/12/2025', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '09/12/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '20/01/2026', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '03/02/2026', 'Estudos da Medicina Chinesa', 'P', 'RogÃ©rio Fernando dos Santos'),
      ('Ana Caroline De Brito Silva', '10/02/2026', 'Estudos da Medicina Chinesa', 'F', 'RogÃ©rio Fernando dos Santos'),
      ('Claudia Pedroso', '28/10/2025', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Claudia Pedroso', '04/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Claudia Pedroso', '11/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Claudia Pedroso', '18/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Claudia Pedroso', '25/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Claudia Pedroso', '02/12/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Claudia Pedroso', '09/12/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Claudia Pedroso', '20/01/2026', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '28/10/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '04/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '11/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '18/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '25/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '02/12/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '09/12/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '20/01/2026', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Deise Sucena Garrido Aleto', '03/02/2026', 'Estudos da Medicina Chinesa', 'P', 'RogÃ©rio Fernando dos Santos'),
      ('Deise Sucena Garrido Aleto', '10/02/2026', 'Estudos da Medicina Chinesa', 'P', 'RogÃ©rio Fernando dos Santos')
    ) AS t(aluno, data_str, disciplina, presenca, professor)
  LOOP
    v_data := TO_DATE(r.data_str, 'DD/MM/YYYY');
    v_disc_nome := r.disciplina;
    v_professor := TRIM(r.professor);

    -- Obter ou criar evento para (data, disciplina, professor)
    SELECT id INTO v_event_id
    FROM events
    WHERE turma_id = v_turma_id
      AND start_time::date = v_data
      AND title = v_disc_nome
    LIMIT 1;

    IF v_event_id IS NULL THEN
      IF v_disc_nome = 'Auriculoterapia' THEN
        INSERT INTO events (title, start_time, end_time, type, teacher_id, course_id, turma_id, disciplina_id, status)
        VALUES (
          v_disc_nome,
          (v_data || ' 09:00:00')::timestamp with time zone,
          (v_data || ' 12:30:00')::timestamp with time zone,
          'hibrido',
          v_teacher_miguel,
          v_course_id,
          v_turma_id,
          v_disc_auriculo,
          'concluido'
        )
        RETURNING id INTO v_event_id;
      ELSIF v_disc_nome = 'Estudos da Medicina Chinesa' THEN
        INSERT INTO events (title, start_time, end_time, type, teacher_id, course_id, turma_id, disciplina_id, status)
        VALUES (
          v_disc_nome,
          (v_data || ' 09:00:00')::timestamp with time zone,
          (v_data || ' 12:30:00')::timestamp with time zone,
          'hibrido',
          v_teacher_rogerio,
          v_course_id,
          v_turma_id,
          v_disc_estudos,
          'concluido'
        )
        RETURNING id INTO v_event_id;
      END IF;
    END IF;

    IF v_event_id IS NOT NULL THEN
      SELECT id INTO v_student_id FROM students WHERE name = r.aluno AND turma_id = v_turma_id LIMIT 1;
      IF v_student_id IS NOT NULL THEN
        INSERT INTO attendance (id, event_id, student_id, turma_id, disciplina_id, course_id, date, status)
        SELECT gen_random_uuid(), v_event_id, v_student_id, v_turma_id,
          CASE v_disc_nome WHEN 'Auriculoterapia' THEN v_disc_auriculo WHEN 'Estudos da Medicina Chinesa' THEN v_disc_estudos ELSE NULL END,
          v_course_id, v_data,
          CASE WHEN r.presenca = 'P' THEN 'presente' ELSE 'ausente' END
        WHERE NOT EXISTS (
          SELECT 1 FROM attendance a WHERE a.event_id = v_event_id AND a.student_id = v_student_id
        );
      END IF;
    END IF;
  END LOOP;

  -- 5) Inserir notas (grades)
  FOR r IN
    SELECT * FROM (VALUES
      ('Ãgata Mitsue Minniti', 'Auriculoterapia', 0.0),
      ('Ãgata Mitsue Minniti', 'DiagnÃ³stico MTC', 0.0),
      ('Ãgata Mitsue Minniti', 'Estudos da Medicina Chinesa', 0.0),
      ('Ãgata Mitsue Minniti', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('Ana Caroline De Brito Silva', 'Auriculoterapia', 8.0),
      ('Ana Caroline De Brito Silva', 'DiagnÃ³stico MTC', 8.0),
      ('Ana Caroline De Brito Silva', 'Estudos da Medicina Chinesa', 8.0),
      ('Ana Caroline De Brito Silva', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 8.0),
      ('Andreia Aparecida Gorgonha da Silva', 'Auriculoterapia', 0.0),
      ('Andreia Aparecida Gorgonha da Silva', 'DiagnÃ³stico MTC', 0.0),
      ('Andreia Aparecida Gorgonha da Silva', 'Estudos da Medicina Chinesa', 0.0),
      ('Andreia Aparecida Gorgonha da Silva', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('Andreia Ferreira Tau de Moura', 'Auriculoterapia', 0.0),
      ('Andreia Ferreira Tau de Moura', 'DiagnÃ³stico MTC', 0.0),
      ('Andreia Ferreira Tau de Moura', 'Estudos da Medicina Chinesa', 0.0),
      ('Andreia Ferreira Tau de Moura', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('Claudia Pedroso', 'Auriculoterapia', 10.0),
      ('Claudia Pedroso', 'DiagnÃ³stico MTC', 10.0),
      ('Claudia Pedroso', 'Estudos da Medicina Chinesa', 10.0),
      ('Claudia Pedroso', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 10.0),
      ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'Auriculoterapia', 0.0),
      ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'DiagnÃ³stico MTC', 0.0),
      ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'Estudos da Medicina Chinesa', 0.0),
      ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('Deise Sucena Garrido Aleto', 'Auriculoterapia', 9.0),
      ('Deise Sucena Garrido Aleto', 'DiagnÃ³stico MTC', 9.0),
      ('Deise Sucena Garrido Aleto', 'Estudos da Medicina Chinesa', 9.0),
      ('Deise Sucena Garrido Aleto', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 9.0),
      ('FABIANA BANCI FERREIRA', 'Auriculoterapia', 0.0),
      ('FABIANA BANCI FERREIRA', 'DiagnÃ³stico MTC', 0.0),
      ('FABIANA BANCI FERREIRA', 'Estudos da Medicina Chinesa', 0.0),
      ('FABIANA BANCI FERREIRA', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('FLAVIA CANDIDO', 'Auriculoterapia', 7.0),
      ('FLAVIA CANDIDO', 'DiagnÃ³stico MTC', 7.0),
      ('FLAVIA CANDIDO', 'Estudos da Medicina Chinesa', 7.0),
      ('FLAVIA CANDIDO', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 7.0),
      ('FlÃ¡via Barcelos Vieira Dias', 'Auriculoterapia', 10.0),
      ('FlÃ¡via Barcelos Vieira Dias', 'DiagnÃ³stico MTC', 10.0),
      ('FlÃ¡via Barcelos Vieira Dias', 'Estudos da Medicina Chinesa', 10.0),
      ('FlÃ¡via Barcelos Vieira Dias', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 10.0),
      ('FlÃ¡via de Freitas Souza', 'Auriculoterapia', 8.0),
      ('FlÃ¡via de Freitas Souza', 'DiagnÃ³stico MTC', 8.0),
      ('FlÃ¡via de Freitas Souza', 'Estudos da Medicina Chinesa', 8.0),
      ('FlÃ¡via de Freitas Souza', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 8.0),
      ('GABRIEL GARCIA BRAZ', 'Auriculoterapia', 0.0),
      ('GABRIEL GARCIA BRAZ', 'DiagnÃ³stico MTC', 0.0),
      ('GABRIEL GARCIA BRAZ', 'Estudos da Medicina Chinesa', 0.0),
      ('GABRIEL GARCIA BRAZ', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('ITAMAR BRITO CARNEIRO', 'Auriculoterapia', 0.0),
      ('ITAMAR BRITO CARNEIRO', 'DiagnÃ³stico MTC', 0.0),
      ('ITAMAR BRITO CARNEIRO', 'Estudos da Medicina Chinesa', 0.0),
      ('ITAMAR BRITO CARNEIRO', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('Jeniffer Jacqueline Clemente Costa', 'Auriculoterapia', 0.0),
      ('Jeniffer Jacqueline Clemente Costa', 'DiagnÃ³stico MTC', 0.0),
      ('Jeniffer Jacqueline Clemente Costa', 'Estudos da Medicina Chinesa', 0.0),
      ('Jeniffer Jacqueline Clemente Costa', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('JÃ©ssica Pereira Borgonhi', 'Auriculoterapia', 0.0),
      ('JÃ©ssica Pereira Borgonhi', 'DiagnÃ³stico MTC', 0.0),
      ('JÃ©ssica Pereira Borgonhi', 'Estudos da Medicina Chinesa', 0.0),
      ('JÃ©ssica Pereira Borgonhi', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 0.0),
      ('JESSICA PEREIRA DOS SANTOS', 'Auriculoterapia', 9.0),
      ('JESSICA PEREIRA DOS SANTOS', 'DiagnÃ³stico MTC', 9.0),
      ('JESSICA PEREIRA DOS SANTOS', 'Estudos da Medicina Chinesa', 9.0),
      ('JESSICA PEREIRA DOS SANTOS', 'Meridianos e LocalizaÃ§Ã£o de Pontos', 9.0)
    ) AS t(aluno, disciplina, score)
  LOOP
    SELECT id INTO v_student_id FROM students WHERE name = r.aluno AND (turma_id = v_turma_id OR course_id = v_course_id) LIMIT 1;
    IF v_student_id IS NOT NULL THEN
      INSERT INTO grades (student_id, disciplina_id, score, max_score, status)
      SELECT v_student_id,
        CASE r.disciplina
          WHEN 'Auriculoterapia' THEN v_disc_auriculo
          WHEN 'Estudos da Medicina Chinesa' THEN v_disc_estudos
          WHEN 'DiagnÃ³stico MTC' THEN v_disc_diag
          WHEN 'Meridianos e LocalizaÃ§Ã£o de Pontos' THEN v_disc_meridianos
          ELSE NULL
        END,
        r.score, 10.0, 'corrigida'
      WHERE CASE r.disciplina
          WHEN 'Auriculoterapia' THEN v_disc_auriculo
          WHEN 'Estudos da Medicina Chinesa' THEN v_disc_estudos
          WHEN 'DiagnÃ³stico MTC' THEN v_disc_diag
          WHEN 'Meridianos e LocalizaÃ§Ã£o de Pontos' THEN v_disc_meridianos
          ELSE NULL
        END IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM grades g
        WHERE g.student_id = v_student_id
          AND g.disciplina_id = CASE r.disciplina
            WHEN 'Auriculoterapia' THEN v_disc_auriculo
            WHEN 'Estudos da Medicina Chinesa' THEN v_disc_estudos
            WHEN 'DiagnÃ³stico MTC' THEN v_disc_diag
            WHEN 'Meridianos e LocalizaÃ§Ã£o de Pontos' THEN v_disc_meridianos
            ELSE NULL
          END
      );
    END IF;
  END LOOP;

  RAISE NOTICE 'ImportaÃ§Ã£o concluÃ­da: eventos, presenÃ§as e notas.';
END $$;



-- ########## supabase-import-alunos-acupuntura.sql ##########

-- ImportaÃ§Ã£o direta no banco: curso Acupuntura, turma 3ÂªM, disciplinas e 16 alunos.
-- Execute no SQL Editor do Supabase.
-- Senha inicial de todos os usuÃ¡rios importados: Sol2026!
--
-- Se a tabela turmas nÃ£o tiver as colunas shift, year, semester ou disciplina_ids,
-- execute antes: supabase-turmas-dates.sql e supabase-turmas-disciplina-ids.sql
-- e adicione manualmente as colunas shift (text), year (int), semester (int) se precisar.
--
-- Colunas da planilha: USERNAME, NOME COMPLETO, E-MAIL, CPF, CURSO, TURMA, etc.

DO $$
DECLARE
  v_course_id uuid;
  v_turma_id uuid;
  v_disc_ids uuid[] := '{}';
  v_user_id uuid;
  v_row record;
  v_enroll_extra jsonb;
BEGIN
  -- 1) Curso Acupuntura (se nÃ£o existir)
  SELECT id INTO v_course_id FROM courses WHERE name = 'Acupuntura' LIMIT 1;
  IF v_course_id IS NULL THEN
    INSERT INTO courses (name, status) VALUES ('Acupuntura', 'active') RETURNING id INTO v_course_id;
  END IF;

  -- 2) Disciplinas (criar as que nÃ£o existirem e montar array de ids)
  FOR v_row IN
    SELECT unnest(ARRAY[
      'ApresentaÃ§Ã£o do Curso de Acupuntura',
      'Estudos da Medicina Chinesa',
      'Cronogramas e informaÃ§Ãµes do curso',
      'Auriculoterapia'
    ]) AS nome
  LOOP
    DECLARE
      d_id uuid;
    BEGIN
      SELECT id INTO d_id FROM disciplinas WHERE name = v_row.nome AND course_id = v_course_id LIMIT 1;
      IF d_id IS NULL THEN
        INSERT INTO disciplinas (name, course_id, status) VALUES (v_row.nome, v_course_id, 'ativa') RETURNING id INTO d_id;
      END IF;
      v_disc_ids := array_append(v_disc_ids, d_id);
    END;
  END LOOP;

  -- 3) Turma (se nÃ£o existir)
  SELECT id INTO v_turma_id FROM turmas WHERE name = '3ÂªM - Acupuntura - 1Âºano - Vigente - 28/10/2025 - 28/10/2026' LIMIT 1;
  IF v_turma_id IS NULL THEN
    INSERT INTO turmas (
      name, course_id, disciplina_id, shift, year, semester,
      start_date, end_date,       max_students, status,
      disciplina_ids
    ) VALUES (
      '3ÂªM - Acupuntura - 1Âºano - Vigente - 28/10/2025 - 28/10/2026',
      v_course_id,
      v_disc_ids[1],
      'manha',
      2026,
      1,
      '2025-10-28'::date,
      '2026-10-28'::date,
      35,
      'ativa',
      ARRAY(SELECT unnest(v_disc_ids)::text)
    ) RETURNING id INTO v_turma_id;
  END IF;

  v_enroll_extra := jsonb_build_array(jsonb_build_object('disciplina_ids', (SELECT array_agg(x::text) FROM unnest(v_disc_ids) AS x)));

  -- 4) Inserir usuÃ¡rios e alunos (dados da planilha). Senha inicial: Sol2026!
  FOR v_row IN
    SELECT f.username, f.nome, f.email, f.cpf FROM (VALUES
      ('agata.minniti', 'Ãgata Mitsue Minniti', 'agata.minniti@gmail.com', '365.583.088-27'),
      ('ana.silva', 'Ana Caroline De Brito Silva', 'ana_caroline_brito@hotmail.com', '429.769.318-60'),
      ('andreia.gorgonha', 'Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', '177.466.838-60'),
      ('andreia.moura', 'Andreia Ferreira Tau de Moura', 'deia.tau@gmail.com', '328.980.248-56'),
      ('claudia.pedroso', 'Claudia Pedroso', 'cclau_pedroso@hotmail.com', '285.581.648-35'),
      ('danielle.cardia', 'DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', '055.569.177-28'),
      ('deise.aleto', 'Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', '188.639.538-13'),
      ('fabiana.ferreira', 'FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', '215.990.638-75'),
      ('flavia.dias', 'FlÃ¡via Barcelos Vieira Dias', 'flavinhabarcelos@hotmail.com', '318.843.198-82'),
      ('flavia.candido', 'FLAVIA CANDIDO', 'flaviacandido074@gmail.com', '282.374.678-17'),
      ('flavia.souza', 'FlÃ¡via de Freitas Souza', 'flaviafreitassb@gmail.com', '281.311.358-10'),
      ('gabriel.braz', 'GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', '445.501.878-67'),
      ('itamar.carneiro', 'ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', '182.846.008-70'),
      ('jeniffer.costa', 'Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', '462.728.378-44'),
      ('jessica.borgonhi', 'JÃ©ssica Pereira Borgonhi', 'jessica.borgonhi96@gmail.com', '855.207.800-72'),
      ('jessica.santos', 'JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', '234.805.378-04')
    ) AS f(username, nome, email, cpf)
  LOOP
    v_user_id := NULL;
    -- Inserir user (se email nÃ£o existir) â€” sÃ³ colunas base: email, name, password, role, status
    INSERT INTO users (email, name, password, role, status)
    SELECT
      v_row.email,
      v_row.nome,
      'Sol2026!',
      'student',
      'active'
    WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = v_row.email)
    RETURNING id INTO v_user_id;

    IF v_user_id IS NOT NULL THEN
      -- Inserir student (id = user_id para vÃ­nculo 1:1)
      INSERT INTO students (id, user_id, name, email, cpf, course_id, turma_id, course_ids, turma_ids, enrollments_extra, status, enrollment_date)
      VALUES (
        v_user_id,
        v_user_id,
        v_row.nome,
        v_row.email,
        v_row.cpf,
        v_course_id,
        v_turma_id,
        ARRAY[v_course_id],
        ARRAY[v_turma_id],
        v_enroll_extra,
        'ativo',
        CURRENT_DATE
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        cpf = EXCLUDED.cpf,
        course_id = EXCLUDED.course_id,
        turma_id = EXCLUDED.turma_id,
        course_ids = EXCLUDED.course_ids,
        turma_ids = EXCLUDED.turma_ids,
        enrollments_extra = EXCLUDED.enrollments_extra,
        status = EXCLUDED.status;
    ELSE
      -- User jÃ¡ existe: buscar id e atualizar student
      SELECT id INTO v_user_id FROM users WHERE email = v_row.email LIMIT 1;
      INSERT INTO students (id, user_id, name, email, cpf, course_id, turma_id, course_ids, turma_ids, enrollments_extra, status, enrollment_date)
      VALUES (v_user_id, v_user_id, v_row.nome, v_row.email, v_row.cpf, v_course_id, v_turma_id, ARRAY[v_course_id], ARRAY[v_turma_id], v_enroll_extra, 'ativo', CURRENT_DATE)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        cpf = EXCLUDED.cpf,
        course_id = EXCLUDED.course_id,
        turma_id = EXCLUDED.turma_id,
        course_ids = EXCLUDED.course_ids,
        turma_ids = EXCLUDED.turma_ids,
        enrollments_extra = EXCLUDED.enrollments_extra,
        status = EXCLUDED.status;
    END IF;
  END LOOP;
END $$;



-- ########## supabase-access-logs-table.sql ##########

-- Registro de acessos ao sistema (Ãºltimos acessos no painel de gestÃ£o)
-- Execute no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS access_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_access_logs_created_at ON access_logs(created_at DESC);

COMMENT ON TABLE access_logs IS 'Log de acessos/pÃ¡ginas para exibir em Ãšltimos Acessos no painel de gestÃ£o.';


