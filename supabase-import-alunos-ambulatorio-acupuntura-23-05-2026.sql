-- =============================================================================
-- Importação: 29 alunos — Ambulatório de Acupuntura (presencial) — 23.05.26
-- Turma: 23.05.26 - Sáb - M - Ambulatório de Acupuntura (presencial)
--
-- Execute no SQL Editor do Supabase (uma vez).
-- Senha de login = CPF (somente números), em users.password.
--
-- Antes (se ainda não rodou): supabase-users-address-criteria.sql,
--   supabase-birth-date-columns.sql, supabase-enrollment-course-and-attendance-types.sql,
--   supabase-enrollment-statuses.sql
-- =============================================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cpf VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS state VARCHAR(2);
ALTER TABLE users ADD COLUMN IF NOT EXISTS zip_code VARCHAR(12);
ALTER TABLE users ADD COLUMN IF NOT EXISTS materials_access BOOLEAN DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS materials_block_message TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS enrolled_disciplinas UUID[] DEFAULT '{}';

ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS enrollment_program_type TEXT;
ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS enrollment_attendance_type TEXT;
ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS status_id UUID;
ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS data_inicio_prevista DATE;

DO $$
DECLARE
  v_course_nome text := 'Aulas complementares de ambulatório';
  v_turma_nome text := '23.05.26 - Sáb - M - Ambulatório de Acupuntura (presencial)';
  v_pass text;
  v_course_id uuid;
  v_turma_id uuid;
  v_disciplina_id uuid;
  v_disc_text text[] := '{}';
  v_enroll_extra jsonb := '[]'::jsonb;
  v_enrolled uuid[] := '{}';
  v_user_id uuid;
  v_row record;
  v_disc_ids_udt text;
  v_status_confirmado uuid;
  v_attendance text;
BEGIN
  SELECT id INTO v_status_confirmado FROM enrollment_statuses WHERE name = 'Confirmado' LIMIT 1;

  SELECT id INTO v_course_id FROM courses
  WHERE lower(trim(name)) = lower(trim(v_course_nome))
  LIMIT 1;
  IF v_course_id IS NULL THEN
    SELECT id INTO v_course_id FROM courses
    WHERE regexp_replace(lower(name), '\s+', ' ', 'g') LIKE '%ambulat%'
    ORDER BY length(name)
    LIMIT 1;
  END IF;
  IF v_course_id IS NULL THEN
    INSERT INTO courses (name, status) VALUES (v_course_nome, 'active') RETURNING id INTO v_course_id;
  END IF;

  SELECT id INTO v_disciplina_id FROM disciplinas
  WHERE course_id = v_course_id
    AND regexp_replace(lower(name), '\s+', ' ', 'g') LIKE '%acupuntura%'
  LIMIT 1;
  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id FROM disciplinas WHERE course_id = v_course_id LIMIT 1;
  END IF;
  IF v_disciplina_id IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status)
    VALUES ('Ambulatório de Acupuntura — presencial', v_course_id, 'ativa')
    RETURNING id INTO v_disciplina_id;
  END IF;

  SELECT t.id INTO v_turma_id FROM turmas t WHERE trim(t.name) = trim(v_turma_nome) LIMIT 1;
  IF v_turma_id IS NULL THEN
    INSERT INTO turmas (
      name, course_id, disciplina_id,
      start_date, end_date, max_students, status,
      shift, year, semester
    ) VALUES (
      v_turma_nome,
      v_course_id,
      v_disciplina_id,
      '2026-05-16'::date,
      '2027-05-16'::date,
      40,
      'ativa',
      'manha',
      2026,
      1
    ) RETURNING id INTO v_turma_id;

    BEGIN
      UPDATE turmas SET disciplina_ids = ARRAY[v_disciplina_id::text] WHERE id = v_turma_id
        AND EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'disciplina_ids' AND udt_name = '_text'
        );
    EXCEPTION WHEN OTHERS THEN
      BEGIN
        UPDATE turmas SET disciplina_ids = ARRAY[v_disciplina_id] WHERE id = v_turma_id
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'disciplina_ids' AND udt_name = '_uuid'
          );
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
    END;
  END IF;

  IF v_turma_id IS NULL THEN
    RAISE EXCEPTION 'Falha ao criar ou localizar turma.';
  END IF;

  SELECT t.course_id, t.disciplina_id INTO v_course_id, v_disciplina_id FROM turmas t WHERE t.id = v_turma_id;

  SELECT c.udt_name INTO v_disc_ids_udt FROM information_schema.columns c
  WHERE c.table_schema = 'public' AND c.table_name = 'turmas' AND c.column_name = 'disciplina_ids';
  BEGIN
    IF v_disc_ids_udt = '_text' THEN
      EXECUTE 'SELECT COALESCE(array_agg(trim(u)), ARRAY[]::text[]) FROM turmas t, unnest(COALESCE(t.disciplina_ids, ARRAY[]::text[])) AS u WHERE t.id = $1'
        INTO v_disc_text USING v_turma_id;
    ELSIF v_disc_ids_udt = '_uuid' THEN
      EXECUTE 'SELECT COALESCE(array_agg(u::text), ARRAY[]::text[]) FROM turmas t, unnest(COALESCE(t.disciplina_ids, ARRAY[]::uuid[])) AS u WHERE t.id = $1'
        INTO v_disc_text USING v_turma_id;
    END IF;
  EXCEPTION WHEN OTHERS THEN v_disc_text := NULL;
  END;
  IF v_disc_text IS NULL OR COALESCE(cardinality(v_disc_text), 0) = 0 THEN
    v_disc_text := ARRAY[v_disciplina_id::text];
  END IF;

  SELECT COALESCE(array_agg(trim(x)::uuid), '{}') INTO v_enrolled FROM unnest(v_disc_text) AS x;
  v_enroll_extra := jsonb_build_array(
    jsonb_build_object('disciplina_ids', (SELECT COALESCE(to_jsonb(array_agg(trim(x))), '[]'::jsonb) FROM unnest(v_disc_text) AS x))
  );

  FOR v_row IN
    SELECT * FROM (VALUES
      ('Adelaide de Araujo da Silva','adelaide741@hotmail.com','174.862.698-13','(11) 97766-7605','1974-12-16'::date,'271028142','Rua Mar Báltico, 57 - Parque Ribeiro de Lima - Barueri - SP - 06405-040','Rua Mar Báltico','57',NULL,'Parque Ribeiro de Lima','Barueri','SP','06405-040','presencial','2026-04-27'::date,'2026-05-16'::date),
      ('Adriana Mejia De Oliveira','drimj33@gmail.com','282.165.468-58','(11) 95485-9064','1980-12-17'::date,'','RUA VINTE E SEIS DE ABRIL, 118 APTO 203 A - VILA ESPERANÇA - São Paulo - SP - 03651-020','RUA VINTE E SEIS DE ABRIL','118','APTO 203 A','VILA ESPERANÇA','São Paulo','SP','03651-020','presencial','2026-04-28'::date,'2026-05-16'::date),
      ('Adriana Rubinato Santos Pardini','adrianasantos@ups.com','313.213.298-57','(11) 98834-6292','1984-04-20'::date,'32.423.894-0','Rua Arturo Vital, 180 Apto 13 Bloco C - Conjunto Residencial José Bonifácio - São Paulo - SP - 08250-540','Rua Arturo Vital','180','Apto 13 Bloco C','Conjunto Residencial José Bonifácio','São Paulo','SP','08250-540','hibrido','2026-05-04'::date,'2026-05-16'::date),
      ('Alana Batista dos Santos','alanafisio94@gmail.com','360.248.778-46','(11) 95209-9640','1994-03-26'::date,'43.797.012-7','Rua Guaracapá, 96 - Cidade Nitro Operária - São Paulo - SP - 08010-390','Rua Guaracapá','96',NULL,'Cidade Nitro Operária','São Paulo','SP','08010-390','hibrido','2026-04-30'::date,'2026-05-16'::date),
      ('Alessandra Alves Cavalcanti Paiao','alethursof@gmail.com','216.719.018-27','(11) 98936-8255','1981-05-04'::date,'330488533','Rua Maria Antonieta, 72 - Jardim dos Reis - Franco da Rocha - SP - 07845-120','Rua Maria Antonieta','72',NULL,'Jardim dos Reis','Franco da Rocha','SP','07845-120','hibrido','2026-04-24'::date,'2026-05-16'::date),
      ('ANA CAROLINE SACCHETTI DA COSTA','ana_sacchetti@hotmail.com','370.729.388-26','(11) 98340-4567','1988-09-29'::date,'40.872.833-4','Rua Santo Elias, 498 - Parque São Jorge - São Paulo - SP - 03086-050','Rua Santo Elias','498',NULL,'Parque São Jorge','São Paulo','SP','03086-050','hibrido','2026-04-24'::date,'2026-05-16'::date),
      ('ANA RAQUEL XAVIER RAMOS','ana.raquelxr@gmail.com','069.302.574-35','(11) 93941-0079','1988-08-01'::date,'7655464','Rua Faustolo, 974 Ap 903 - Água Branca - São Paulo - SP - 05041-000','Rua Faustolo','974','Ap 903','Água Branca','São Paulo','SP','05041-000','hibrido','2026-04-30'::date,'2026-05-16'::date),
      ('ANDREA JANAINA DE ANDRADE','aainstrutora@hotmail.com','301.889.988-10','(11) 98823-4993','1979-09-03'::date,'28316743-9','Rua São Bernardo, 720 apto 1210B - Cidade Mãe do Céu - São Paulo - SP - 03304-000','Rua São Bernardo','720','apto 1210B','Cidade Mãe do Céu','São Paulo','SP','03304-000','presencial','2026-05-01'::date,'2026-05-16'::date),
      ('Bleyka de Oliveira Salim','bleykao40@gmail.com','030.561.575-01','(11) 96730-4749','1987-01-21'::date,'572173477','Rua Mário Wilches, 10 - Parque Maria Fernandes - São Paulo - SP - 04858-390','Rua Mário Wilches','10',NULL,'Parque Maria Fernandes','São Paulo','SP','04858-390','presencial','2026-05-04'::date,'2026-05-16'::date),
      ('Claudia Altavista','caltavista123@gmail.com','126.342.568-25','(11) 97132-0021','1965-11-20'::date,'18.202.179-8','Rua Luís Antônio dos Santos, 535 apto 14 - Santa Teresinha - São Paulo - SP - 02460-000','Rua Luís Antônio dos Santos','535','apto 14','Santa Teresinha','São Paulo','SP','02460-000','presencial','2026-04-29'::date,'2026-05-16'::date),
      ('Denise Amabile de Oliveira','deniseamabile@gmail.com','385.138.438-57','(11) 96860-2395','1993-10-29'::date,'495590605','Rua dos Eucaliptos, 18 - Recreio das Palmas - Suzano - SP - 08625-002','Rua dos Eucaliptos','18',NULL,'Recreio das Palmas','Suzano','SP','08625-002','hibrido','2026-04-25'::date,'2026-05-16'::date),
      ('Denise Aparecida Requena','d.requenafarma@gmail.com','324.791.678-44','(11) 99496-8168','1983-11-29'::date,'30157716x','Rua Gama Barros, 52 - Jardim Independência - São Paulo - SP - 03224-070','Rua Gama Barros','52',NULL,'Jardim Independência','São Paulo','SP','03224-070','presencial','2026-05-06'::date,'2026-05-16'::date),
      ('Elsa Nazarovicz Xaxá','xaxanaza01@gmail.com','083.739.048-67','(11) 99923-5720','1954-05-19'::date,'6.627.055-8','Rua Corifeu de Azevedo Marques, 94 Casa - Vila Santa Rosa - Jandira - SP - 06606-130','Rua Corifeu de Azevedo Marques','94','Casa','Vila Santa Rosa','Jandira','SP','06606-130','presencial','2026-05-02'::date,'2026-05-16'::date),
      ('Eriton Arueira Da Silva','eriton.arueira@gmail.com','364.540.388-40','(11) 95204-5607','1986-04-10'::date,'439341310','RUA BATALHA DE CATALÃO, 150 CASA 3 - CIDADE LIDER - SÃO PAULO - SP - 08280-390','RUA BATALHA DE CATALÃO','150','CASA 3','CIDADE LIDER','SÃO PAULO','SP','08280-390','presencial','2026-05-05'::date,'2026-05-16'::date),
      ('GIOVANA APARECIDA RIBAS SOARES CAVALCANTI','giovanarsc2013@gmail.com','146.236.328-81','(11) 99919-2517','1972-06-28'::date,'20015239-7','Rua José de Cassio Mendes, 21 - Jardim Belém - São Paulo - SP - 03810-020','Rua José de Cassio Mendes','21',NULL,'Jardim Belém','São Paulo','SP','03810-020','hibrido','2026-04-27'::date,'2026-05-16'::date),
      ('GISLENE RODRIGUES','gislene.roma@gmail.com','126.902.998-36','(11) 98625-9431','1966-10-31'::date,'14166814-3','Rua Humaitá, 519 Apto 32 - Bela Vista - São Paulo - SP - 01321-010','Rua Humaitá','519','Apto 32','Bela Vista','São Paulo','SP','01321-010','hibrido','2026-04-24'::date,'2026-05-16'::date),
      ('Juliana Guerra Mostaço','jumostaco@outlook.com','413.701.938-07','(11) 98146-6050','1991-08-13'::date,'35.101.761-6','Rua Wenceslau Brás, 99 apto 31 - Santa Paula - São Caetano do Sul - SP - 09541-200','Rua Wenceslau Brás','99','apto 31','Santa Paula','São Caetano do Sul','SP','09541-200','hibrido','2026-05-05'::date,'2026-05-16'::date),
      ('Liamar Soraia do Amaral','lia_mabushii_lsa@hotmail.com','021.531.958-37','(11) 97655-6677','1965-09-24'::date,'16853170-7','Avenida Cipriano Rodrigues, 200 Apto 123A - Vila Formosa - São Paulo - SP - 03361-010','Avenida Cipriano Rodrigues','200','Apto 123A','Vila Formosa','São Paulo','SP','03361-010','presencial','2026-04-24'::date,'2026-05-16'::date),
      ('LORAINE CAROLINE PEZZO SILVA','loraine_pezzo@hotmail.com','359.630.338-96','(11) 97354-4179','1991-11-30'::date,'47.995.050-7','Rua Santa Isabel, 242 apto 4 - Vila Camilópolis - Santo André - SP - 09230-580','Rua Santa Isabel','242','apto 4','Vila Camilópolis','Santo André','SP','09230-580','hibrido','2026-04-24'::date,'2026-05-16'::date),
      ('Maria Alves de Oliveira','mariaalvesoliveira46@gmail.com','125.393.248-43','(11) 95882-4447','1966-02-25'::date,'19449031-2','Rua Cavintu, 27A - Vila Neila - São Paulo - SP - 08110-620','Rua Cavintu','27A',NULL,'Vila Neila','São Paulo','SP','08110-620','presencial','2026-04-24'::date,'2026-05-16'::date),
      ('Maria Estela Pop Veneziane','teh.estela@gmail.com','328.959.918-39','(11) 98064-7010','1984-08-07'::date,'301367942','PRAÇA DOUTOR PEREIRA DO REGO, 42 B - JARDIM TRIANA - SÃO PAULO - SP - 03553-050','PRAÇA DOUTOR PEREIRA DO REGO','42','B','JARDIM TRIANA','SÃO PAULO','SP','03553-050','presencial','2026-05-05'::date,'2026-05-16'::date),
      ('Maria Ester Barbosa Nogueira De Oliveira','esterbanogueira@gmail.com','118.539.318-88','(11) 97672-4060','1971-09-25'::date,'20.812.668-5','Avenida Imigrante Japonês, 179 Fundos - Jardim Trussardi - São Paulo - SP - 05519-030','Avenida Imigrante Japonês','179','Fundos','Jardim Trussardi','São Paulo','SP','05519-030','presencial','2026-04-27'::date,'2026-05-16'::date),
      ('MARIZA RODRIGUES PAES','mrodriguespaes@yahoo.com.br','089.338.268-07','(11) 99928-1125','1961-05-22'::date,'8.589.144-7','Rua Nilza, 662 - Vila Esperança - São Paulo - SP - 03651-120','Rua Nilza','662',NULL,'Vila Esperança','São Paulo','SP','03651-120','presencial','2026-05-04'::date,'2026-05-16'::date),
      ('NATASHA SUGUI DOI','natashamarina@msn.com','231.459.598-08','(11) 96765-9202','1982-12-23'::date,'41556777','Rua João Marchiori, 371 - Cidade Patriarca - São Paulo - SP - 03547-020','Rua João Marchiori','371',NULL,'Cidade Patriarca','São Paulo','SP','03547-020','hibrido','2026-04-27'::date,'2026-05-16'::date),
      ('RICARDO FEU JAMACARU','ricardo.feu@gmail.com','281.930.308-00','(11) 98121-7533','1980-07-07'::date,'29.829.996','Rua João Marchiori, 371 - Cidade Patriarca - São Paulo - SP - 03547-020','Rua João Marchiori','371',NULL,'Cidade Patriarca','São Paulo','SP','03547-020','hibrido','2026-04-27'::date,'2026-05-16'::date),
      ('Rodrigo da Mota Purcino','rodrigopurcino@hotmail.com','221.438.698-00','(11) 96774-6703','1982-10-08'::date,'306166227','Rua Serrana, 1029 - Cidade Líder - São Paulo - SP - 08285-010','Rua Serrana','1029',NULL,'Cidade Líder','São Paulo','SP','08285-010','presencial','2026-04-28'::date,'2026-05-16'::date),
      ('Sang Hiok Karel Jeon Miura','16sangs@gmail.com','718.230.391-46','(11) 99313-2344','1996-12-16'::date,'F783643','Rua Abílio Soares, 666 dpto. 53B - Paraíso - São Paulo - SP - 04005-002','Rua Abílio Soares','666','dpto. 53B','Paraíso','São Paulo','SP','04005-002','presencial','2026-04-24'::date,'2026-05-16'::date),
      ('Vanessa Santos Miranda','vanessasilsan@yahoo.com.br','312.985.998-57','(11) 95468-6513','1983-06-20'::date,'44.438.502-2','Rua Paraturá, 13 - Parque Santa Madalena - São Paulo - SP - 03982-140','Rua Paraturá','13',NULL,'Parque Santa Madalena','São Paulo','SP','03982-140','presencial','2026-05-03'::date,'2026-05-16'::date),
      ('Viviane Alves Siqueira','vivianeasiqueira2021@gmail.com','294.778.368-93','(11) 95150-4242','1980-10-24'::date,'335805097','Rua Paulo Renzi, 166 - Cidade Miguel Badra - Suzano - SP - 08690-065','Rua Paulo Renzi','166',NULL,'Cidade Miguel Badra','Suzano','SP','08690-065','presencial','2026-04-29'::date,'2026-05-16'::date)
    ) AS t(
      nome, email, cpf, telefone, nascimento, rg, endereco_completo,
      logradouro, numero, complemento, bairro, cidade, estado, cep,
      registro, data_matricula, data_inicio
    )
  LOOP
    v_user_id := NULL;
    v_pass := regexp_replace(TRIM(COALESCE(v_row.cpf, '')), '[^0-9]', '', 'g');
    IF v_pass = '' THEN
      RAISE EXCEPTION 'CPF vazio ou inválido para % (%)', v_row.nome, v_row.email;
    END IF;

    v_attendance := COALESCE(NULLIF(TRIM(v_row.registro), ''), 'presencial');
    IF v_attendance ~* '(híb|hibr|gravada)' OR (v_attendance ~* 'online' AND v_attendance ~* 'presencial') THEN
      v_attendance := 'hibrido';
    ELSIF v_attendance ~* '^online' OR (v_attendance ~* 'online' AND v_attendance !~* 'presencial') THEN
      v_attendance := 'online';
    ELSE
      v_attendance := 'presencial';
    END IF;

    INSERT INTO users (
      email, name, password, role, status,
      phone, cpf, birth_date, address, city, state, zip_code,
      materials_access, course_id, turma_id, enrolled_disciplinas
    )
    SELECT
      TRIM(v_row.email), TRIM(v_row.nome), v_pass, 'student', 'active',
      TRIM(v_row.telefone), TRIM(v_row.cpf), v_row.nascimento,
      TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
      TRIM(v_row.cidade), TRIM(v_row.estado), TRIM(v_row.cep),
      TRUE, v_course_id, v_turma_id, v_enrolled
    WHERE NOT EXISTS (SELECT 1 FROM users WHERE lower(trim(email)) = lower(trim(v_row.email)))
    RETURNING id INTO v_user_id;

    IF v_user_id IS NULL THEN
      SELECT id INTO v_user_id FROM users WHERE lower(trim(email)) = lower(trim(v_row.email)) LIMIT 1;
      UPDATE users SET
        password = v_pass,
        name = TRIM(v_row.nome),
        phone = TRIM(v_row.telefone),
        cpf = TRIM(v_row.cpf),
        birth_date = COALESCE(v_row.nascimento, users.birth_date),
        address = TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
        city = TRIM(v_row.cidade),
        state = TRIM(v_row.estado),
        zip_code = TRIM(v_row.cep),
        course_id = v_course_id,
        turma_id = v_turma_id,
        enrolled_disciplinas = (
          SELECT array_agg(DISTINCT x)
          FROM unnest(COALESCE(users.enrolled_disciplinas, '{}') || v_enrolled) AS x
        ),
        materials_access = TRUE,
        status = 'active'
      WHERE id = v_user_id;
    END IF;

    INSERT INTO students (
      id, user_id, name, email, phone, cpf, birth_date, address,
      course_id, turma_id, course_ids, turma_ids, enrollments_extra,
      status, enrollment_date, materials_access
    ) VALUES (
      v_user_id, v_user_id, TRIM(v_row.nome), TRIM(v_row.email), TRIM(v_row.telefone),
      TRIM(v_row.cpf), v_row.nascimento,
      TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
      v_course_id, v_turma_id, ARRAY[v_course_id], ARRAY[v_turma_id], v_enroll_extra,
      'ativo', v_row.data_matricula, TRUE
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      email = EXCLUDED.email,
      phone = EXCLUDED.phone,
      cpf = EXCLUDED.cpf,
      birth_date = COALESCE(EXCLUDED.birth_date, students.birth_date),
      address = EXCLUDED.address,
      course_id = EXCLUDED.course_id,
      turma_id = EXCLUDED.turma_id,
      course_ids = (
        SELECT array_agg(DISTINCT x)
        FROM unnest(COALESCE(students.course_ids, '{}') || ARRAY[v_course_id]) AS x
      ),
      turma_ids = (
        SELECT array_agg(DISTINCT x)
        FROM unnest(COALESCE(students.turma_ids, '{}') || ARRAY[v_turma_id]) AS x
      ),
      enrollments_extra = COALESCE(students.enrollments_extra, '[]'::jsonb) || v_enroll_extra,
      status = EXCLUDED.status,
      enrollment_date = COALESCE(students.enrollment_date, EXCLUDED.enrollment_date),
      materials_access = EXCLUDED.materials_access;

    INSERT INTO student_enrollments (
      student_id, user_id, course_id, turma_id, disciplina_ids,
      enrollment_program_type, enrollment_attendance_type,
      status_id, data_inicio_prevista
    )
    VALUES (
      v_user_id, v_user_id, v_course_id, v_turma_id, v_disc_text,
      'curso_livre', v_attendance, v_status_confirmado, v_row.data_inicio
    )
    ON CONFLICT (student_id, turma_id) DO UPDATE SET
      course_id = EXCLUDED.course_id,
      disciplina_ids = EXCLUDED.disciplina_ids,
      enrollment_program_type = EXCLUDED.enrollment_program_type,
      enrollment_attendance_type = EXCLUDED.enrollment_attendance_type,
      status_id = COALESCE(EXCLUDED.status_id, student_enrollments.status_id),
      data_inicio_prevista = EXCLUDED.data_inicio_prevista,
      updated_at = NOW();
  END LOOP;
END $$;

-- Opcional: turmas.student_ids
DO $$
DECLARE
  v_turma_nome text := '23.05.26 - Sáb - M - Ambulatório de Acupuntura (presencial)';
  v_turma_id uuid;
  v_ids uuid[];
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'student_ids'
  ) THEN
    SELECT id INTO v_turma_id FROM turmas WHERE TRIM(name) = TRIM(v_turma_nome) LIMIT 1;
    IF v_turma_id IS NOT NULL THEN
      SELECT array_agg(s.id) INTO v_ids FROM students s WHERE s.turma_id = v_turma_id;
      IF v_ids IS NOT NULL THEN
        UPDATE turmas SET student_ids = (
          SELECT array_agg(DISTINCT x) FROM unnest(COALESCE(turmas.student_ids, '{}') || v_ids) AS x
        ) WHERE id = v_turma_id;
      END IF;
    END IF;
  END IF;
END $$;

-- Conferência após importação (deve retornar 29)
SELECT COUNT(*) AS alunos_na_turma
FROM students s
JOIN turmas t ON t.id = s.turma_id
WHERE trim(t.name) = '23.05.26 - Sáb - M - Ambulatório de Acupuntura (presencial)';

SELECT s.name, s.email, s.cpf, se.enrollment_attendance_type, se.data_inicio_prevista
FROM students s
JOIN turmas t ON t.id = s.turma_id
LEFT JOIN student_enrollments se ON se.student_id = s.id AND se.turma_id = t.id
WHERE trim(t.name) = '23.05.26 - Sáb - M - Ambulatório de Acupuntura (presencial)'
ORDER BY s.name;
