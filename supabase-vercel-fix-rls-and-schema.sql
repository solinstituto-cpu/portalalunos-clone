-- =============================================================================
-- VERCEL: corrigir RLS, schema e tabelas no projeto Supabase do Vercel
-- Projeto: bxlakjlgcsenrqmrixfv (URL: https://bxlakjlgcsenrqmrixfv.supabase.co)
--
-- Execute TODO este script no SQL Editor do Supabase do projeto Vercel (uma vez).
-- Não altera o projeto do Sol Instituto (jfbduyvqrrtxymbjocdf).
--
-- Resolve: 401 Unauthorized, 42501 RLS, 42703 course_id não existe, PGRST205
-- tabelas attendance/grades/student_extra_data, disciplinas_status_check,
-- desmarcar disciplina do curso (course_id NULL), criar turmas (semester),
-- vincular material a disciplinas/cursos. Módulo Secretaria (secretaria_*).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) RLS: permitir operações para anon (demonstração)
-- -----------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.courses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.courses;
CREATE POLICY "Allow all for anon" ON public.courses FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE IF EXISTS public.disciplinas ENABLE ROW LEVEL SECURITY;
-- Remover TODAS as políticas em disciplinas (evita política que exija course_id NOT NULL e impeça desvincular)
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN (SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'disciplinas')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.disciplinas', r.policyname);
  END LOOP;
END $$;
CREATE POLICY "Allow all for anon" ON public.disciplinas FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON public.disciplinas FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE IF EXISTS public.turmas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.turmas;
CREATE POLICY "Allow all for anon" ON public.turmas FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE IF EXISTS public.students ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.students;
CREATE POLICY "Allow all for anon" ON public.students FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE IF EXISTS public.teachers ENABLE ROW LEVEL SECURITY;
-- Remover todas as políticas em teachers (professor criado em Usuários deve aparecer na aba Professores)
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN (SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'teachers')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.teachers', r.policyname);
  END LOOP;
END $$;
CREATE POLICY "Allow all for anon" ON public.teachers FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON public.teachers FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.users;
CREATE POLICY "Allow all for anon" ON public.users FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE IF EXISTS public.materials ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.materials;
CREATE POLICY "Allow all for anon" ON public.materials FOR ALL TO anon USING (true) WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 2) STUDENTS: colunas para app (usuário criado como aluno → upsert em students)
--    Sem essas colunas o upsert falha e o aluno não aparece na aba Alunos.
-- -----------------------------------------------------------------------------
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS course_id uuid;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS turma_id uuid;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS course_ids uuid[];
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS turma_ids uuid[];
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS enrollments_extra jsonb DEFAULT '[]';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS materials_access boolean DEFAULT true;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS materials_block_message text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS photo_url text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS num_parcelas integer;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS valor_sem_desconto numeric(12,2);
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS valor_com_desconto numeric(12,2);
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS data_vencimento text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS vendido_por text;

-- Status em students: aceitar ativo/inativo (app envia) além de active/inactive
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'students' AND column_name = 'status') THEN
    ALTER TABLE public.students DROP CONSTRAINT IF EXISTS students_status_check;
    ALTER TABLE public.students ADD CONSTRAINT students_status_check
      CHECK (status IN ('active', 'inactive', 'ativo', 'inativo', 'graduated', 'dropped'));
  END IF;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- enrollment_date pode não ser enviado no upsert; garantir que não quebre o insert
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'students' AND column_name = 'enrollment_date') THEN
    ALTER TABLE public.students ALTER COLUMN enrollment_date DROP NOT NULL;
  END IF;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- -----------------------------------------------------------------------------
-- 2b) TEACHERS: tabela (se não existir) e colunas (usuário criado como professor → upsert em teachers)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.teachers (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  status text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS meet_link text;
ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS specialties text[];

-- Status em teachers: aceitar ativo/inativo (app envia) além de active/inactive
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'teachers' AND column_name = 'status') THEN
    ALTER TABLE public.teachers DROP CONSTRAINT IF EXISTS teachers_status_check;
    ALTER TABLE public.teachers ADD CONSTRAINT teachers_status_check
      CHECK (status IN ('active', 'inactive', 'ativo', 'inativo'));
  END IF;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- -----------------------------------------------------------------------------
-- 3) TURMAS: colunas que o app envia ao criar/editar (evita PGRST204 ao criar turma)
-- -----------------------------------------------------------------------------
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS semester integer;
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS shift text;
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS year integer;
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS disciplina_id uuid;
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS disciplina_ids uuid[];
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS max_students integer;
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS start_date date;
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS end_date date;
ALTER TABLE public.turmas ADD COLUMN IF NOT EXISTS student_ids uuid[];

-- status: app envia ativa/inativa/concluida; constraint pode estar só com active/inactive
ALTER TABLE public.turmas DROP CONSTRAINT IF EXISTS turmas_status_check;
ALTER TABLE public.turmas ADD CONSTRAINT turmas_status_check
  CHECK (status IN ('active', 'inactive', 'ativa', 'inativa', 'concluida', 'finished'));

-- -----------------------------------------------------------------------------
-- 4) DISCIPLINAS: check de status aceitar ativa/inativa (formulário) e active/inactive
--    course_id pode ser NULL para desvincular disciplina do curso (desmarcar no Cursos)
-- -----------------------------------------------------------------------------
ALTER TABLE public.disciplinas DROP CONSTRAINT IF EXISTS disciplinas_status_check;
ALTER TABLE public.disciplinas ADD CONSTRAINT disciplinas_status_check
  CHECK (status IN ('active', 'inactive', 'ativa', 'inativa', 'ativo', 'inativo'));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'disciplinas' AND column_name = 'course_id') THEN
    ALTER TABLE public.disciplinas ALTER COLUMN course_id DROP NOT NULL;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 5) Tabelas attendance e grades (se não existirem, evita PGRST205)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid,
  student_id uuid,
  user_id uuid,
  turma_id uuid,
  disciplina_id uuid,
  course_id uuid,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'presente',
  justification text,
  registered_by uuid,
  registered_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.grades (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid,
  exam_id uuid,
  disciplina_id uuid,
  score numeric,
  status text DEFAULT 'ativo',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS para attendance e grades
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.attendance;
CREATE POLICY "Allow all for anon" ON public.attendance FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.grades;
CREATE POLICY "Allow all for anon" ON public.grades FOR ALL TO anon USING (true) WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 6) student_extra_data (usado em documentos; evita 404)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_extra_data (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  matricula text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.student_extra_data ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.student_extra_data;
CREATE POLICY "Allow all for anon" ON public.student_extra_data FOR ALL TO anon USING (true) WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 7) MÓDULO SECRETARIA: tabelas e RLS (evita PGRST205 e 401 no Vercel)
-- -----------------------------------------------------------------------------

-- Pacientes (Consultas > Pacientes)
CREATE TABLE IF NOT EXISTS public.secretaria_patients (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  document varchar(100) NOT NULL DEFAULT '',
  document_type varchar(20) DEFAULT 'cpf' CHECK (document_type IN ('cpf', 'rg')),
  phone varchar(100) DEFAULT '',
  email varchar(255),
  birth_date bigint,
  address text,
  observations text,
  is_active boolean DEFAULT true,
  created_at bigint NOT NULL DEFAULT 0
);

-- Caixa: categorias e formas de pagamento
CREATE TABLE IF NOT EXISTS public.secretaria_cash_categories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  type varchar(20) NOT NULL CHECK (type IN ('entrada', 'saida')),
  is_default boolean DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.secretaria_payment_methods (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(100) NOT NULL,
  label varchar(255),
  is_default boolean DEFAULT false
);

-- Caixa: movimentações
CREATE TABLE IF NOT EXISTS public.secretaria_cash_movements (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  date bigint NOT NULL,
  description text NOT NULL DEFAULT '',
  type varchar(20) NOT NULL CHECK (type IN ('entrada', 'saida')),
  category varchar(255) NOT NULL DEFAULT '',
  amount decimal(12,2) NOT NULL DEFAULT 0,
  payment_method varchar(50) NOT NULL DEFAULT 'dinheiro',
  user_id text NOT NULL DEFAULT '',
  user_name varchar(255) DEFAULT '',
  client_name varchar(255),
  observations text,
  created_at bigint NOT NULL DEFAULT 0
);

-- Configurações (agenda e documento) — uma linha cada
CREATE TABLE IF NOT EXISTS public.secretaria_schedule_config (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  start_time varchar(10) DEFAULT '08:00',
  end_time varchar(10) DEFAULT '18:00',
  interval_minutes integer DEFAULT 30
);

CREATE TABLE IF NOT EXISTS public.secretaria_document_settings (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name varchar(255) DEFAULT '',
  logo_base64 text,
  primary_color varchar(20) DEFAULT '#6366f1'
);

-- Produtos e serviços ambulatoriais
CREATE TABLE IF NOT EXISTS public.secretaria_products (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  code varchar(100),
  description text,
  price decimal(10,2) DEFAULT 0,
  category varchar(100) DEFAULT '',
  stock_quantity integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at bigint DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.secretaria_ambulatory_services (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  description text,
  price decimal(10,2) DEFAULT 0,
  duration integer DEFAULT 30,
  professional_required boolean DEFAULT true,
  is_active boolean DEFAULT true,
  created_at bigint DEFAULT 0
);

-- Vendas de produtos
CREATE TABLE IF NOT EXISTS public.secretaria_product_sales (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  type varchar(20) DEFAULT 'produto',
  items jsonb DEFAULT '[]',
  customer_name varchar(255),
  customer_document varchar(50),
  total_amount decimal(10,2) DEFAULT 0,
  payment_method varchar(50),
  date bigint NOT NULL,
  sold_by text,
  status varchar(20) DEFAULT 'pago',
  created_at bigint NOT NULL
);

-- Profissionais
CREATE TABLE IF NOT EXISTS public.secretaria_professionals (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  specialty varchar(255) NOT NULL,
  crm_or_equivalent varchar(100),
  is_active boolean DEFAULT true,
  prices jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now()
);

-- Salas de atendimento
CREATE TABLE IF NOT EXISTS public.secretaria_rooms (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  status varchar(20) DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
  capacity integer DEFAULT 1,
  created_at timestamptz DEFAULT now()
);

-- Agendamentos (patient_id como TEXT para compatibilidade com app que envia UUID string)
CREATE TABLE IF NOT EXISTS public.secretaria_appointments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id text NOT NULL,
  patient_name varchar(255) NOT NULL,
  professional_id uuid,
  professional_name varchar(255),
  package_id uuid,
  package_name varchar(255),
  service_id uuid,
  service_name varchar(255),
  room_id uuid NOT NULL,
  room_name varchar(255) NOT NULL,
  date bigint NOT NULL,
  duration integer DEFAULT 30,
  status varchar(20) DEFAULT 'agendado' CHECK (status IN ('agendado', 'confirmado', 'atendido', 'faltou', 'cancelado')),
  type varchar(20) NOT NULL CHECK (type IN ('individual', 'package')),
  selected_price jsonb,
  payment_status varchar(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'cancelled')),
  payment_method varchar(50),
  package_sessions_used integer,
  observations text,
  created_by text NOT NULL,
  created_at bigint NOT NULL
);

-- Pacotes/Planos (created_at em bigint ms para bater com app que envia Date.now())
CREATE TABLE IF NOT EXISTS public.secretaria_packages (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  description text DEFAULT '',
  price decimal(10,2) DEFAULT 0,
  sessions integer DEFAULT 0,
  category varchar(100) DEFAULT '',
  stock_quantity integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at bigint NOT NULL DEFAULT 0
);

-- Se a tabela já existia com created_at timestamptz, converter para bigint (ms)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = 'public' AND c.table_name = 'secretaria_packages' AND c.column_name = 'created_at' AND c.data_type = 'timestamp with time zone') THEN
    ALTER TABLE public.secretaria_packages ALTER COLUMN created_at DROP DEFAULT;
    ALTER TABLE public.secretaria_packages ALTER COLUMN created_at TYPE bigint USING (ROUND(EXTRACT(EPOCH FROM created_at) * 1000))::bigint;
    ALTER TABLE public.secretaria_packages ALTER COLUMN created_at SET DEFAULT 0;
  END IF;
END $$;

-- RLS Secretaria: anon + authenticated (todas as tabelas secretaria_*)
DO $$
DECLARE
  t text;
  secretaria_tables text[] := ARRAY[
    'secretaria_patients', 'secretaria_cash_categories', 'secretaria_payment_methods',
    'secretaria_cash_movements', 'secretaria_schedule_config', 'secretaria_document_settings',
    'secretaria_products', 'secretaria_ambulatory_services', 'secretaria_product_sales',
    'secretaria_professionals', 'secretaria_rooms', 'secretaria_appointments', 'secretaria_packages'
  ];
BEGIN
  FOREACH t IN ARRAY secretaria_tables
  LOOP
    EXECUTE format('ALTER TABLE IF EXISTS public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "Allow all for anon" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Allow all for anon" ON public.%I FOR ALL TO anon USING (true) WITH CHECK (true)', t);
    EXECUTE format('DROP POLICY IF EXISTS "Allow all for authenticated" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Allow all for authenticated" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 8) Políticas para role authenticated (evita 401 quando o client envia sessão)
-- -----------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.events;
CREATE POLICY "Allow all for anon" ON public.events FOR ALL TO anon USING (true) WITH CHECK (true);
ALTER TABLE IF EXISTS public.rooms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON public.rooms;
CREATE POLICY "Allow all for anon" ON public.rooms FOR ALL TO anon USING (true) WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 9) GESTÃO: school_settings, school_recados, recado_reads, planning_lessons, holidays
--    (evita PGRST205 no Vercel; não altera projeto Sol)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.school_settings (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255),
  cnpj varchar(50),
  address text,
  city varchar(100),
  state varchar(50),
  phone varchar(50),
  email varchar(255),
  logo_url text,
  director_name varchar(255),
  coordinator_name varchar(255),
  director_signature_url text,
  coordinator_signature_url text,
  agenda_start_hour integer DEFAULT 7,
  agenda_end_hour integer DEFAULT 22,
  event_types text,
  period_label varchar(50) DEFAULT 'Semestre',
  period_count integer DEFAULT 2,
  login_banner_image_url text,
  login_banner_link text,
  login_subtitle text,
  login_primary_color varchar(20),
  login_button_color varchar(20),
  contract_templates jsonb,
  carteirinha_validity_months integer DEFAULT 12,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.school_recados (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  audience varchar(20) NOT NULL CHECK (audience IN ('teacher', 'student')),
  title varchar(500) NOT NULL,
  body text NOT NULL,
  created_at timestamptz DEFAULT now(),
  created_by uuid,
  valid_until timestamptz,
  attachment_url text,
  attachment_name varchar(255)
);

CREATE TABLE IF NOT EXISTS public.recado_reads (
  recado_id uuid NOT NULL REFERENCES public.school_recados(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  read_at timestamptz DEFAULT now(),
  PRIMARY KEY (recado_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.holidays (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  type varchar(20) NOT NULL CHECK (type IN ('feriado', 'recesso', 'ferias')),
  description text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_holidays_dates ON public.holidays (start_date, end_date);

-- planning_lessons: schema mínimo para o app (sem FK rígidas para não falhar se courses/disciplinas/turmas não existirem)
CREATE TABLE IF NOT EXISTS public.planning_lessons (
  id text PRIMARY KEY,
  title varchar(255) NOT NULL,
  description text,
  disciplina_id uuid,
  turma_id uuid,
  course_id uuid,
  date date NOT NULL,
  end_date date,
  duration integer DEFAULT 90,
  start_time varchar(10),
  end_time varchar(10),
  room_id uuid,
  modality varchar(20) DEFAULT 'presencial',
  status varchar(30) DEFAULT 'em_selecao',
  location text,
  requirements text,
  eligible_professors text[] DEFAULT '{}',
  interests jsonb DEFAULT '[]',
  votes jsonb DEFAULT '{}',
  professor_selecionado_id uuid,
  professor_selecionado_name varchar(255),
  created_by uuid,
  created_by_name varchar(255),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  order_index integer,
  agenda_event_id uuid,
  has_recurrence boolean DEFAULT false,
  repetitions integer DEFAULT 1,
  week_days integer[] DEFAULT '{}',
  recurrence_type varchar(20) DEFAULT 'weekly'
);
CREATE INDEX IF NOT EXISTS idx_planning_lessons_date ON public.planning_lessons(date);
CREATE INDEX IF NOT EXISTS idx_planning_lessons_status ON public.planning_lessons(status);

-- RLS gestão: anon + authenticated
DO $$
DECLARE
  t text;
  gestao_tables text[] := ARRAY['school_settings','school_recados','recado_reads','holidays','planning_lessons'];
BEGIN
  FOREACH t IN ARRAY gestao_tables
  LOOP
    EXECUTE format('ALTER TABLE IF EXISTS public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "Allow all for anon" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Allow all for anon" ON public.%I FOR ALL TO anon USING (true) WITH CHECK (true)', t);
    EXECUTE format('DROP POLICY IF EXISTS "Allow all for authenticated" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Allow all for authenticated" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 10) Lista completa para políticas authenticated (gestão + já existentes)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'courses','disciplinas','turmas','students','teachers','users','materials',
    'attendance','grades','student_extra_data','events','rooms',
    'school_settings','school_recados','recado_reads','planning_lessons','holidays'
  ];
BEGIN
  FOREACH t IN ARRAY tables
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Allow all for authenticated" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Allow all for authenticated" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;

-- Fim
