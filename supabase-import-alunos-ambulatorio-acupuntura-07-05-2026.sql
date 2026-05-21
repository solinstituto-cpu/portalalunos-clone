-- =============================================================================
-- Importação: 18 alunos — Ambulatório de Acupuntura (presencial) — 07.05.26
-- Turma: 07.05.26 - 5ªT - Ambulatório de Acupuntura (presencial)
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
  v_turma_nome text := '07.05.26 - 5ªT - Ambulatório de Acupuntura (presencial)';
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
      '2026-05-07'::date,
      '2027-05-07'::date,
      40,
      'ativa',
      'tarde',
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
      ('Alana Batista dos Santos','alanafisio94@gmail.com','360.248.778-46','(11) 95209-9640','1994-03-26'::date,'43.797.012-7','Rua Guaracapá, 96 - Cidade Nitro Operária - São Paulo - SP - 08010-390','Rua Guaracapá','96',NULL,'Cidade Nitro Operária','São Paulo','SP','08010-390','hibrido','2026-04-30'::date,'2026-05-07'::date),
      ('ANDREA JANAINA DE ANDRADE','aainstrutora@hotmail.com','301.889.988-10','(11) 98823-4993','1979-09-03'::date,'28316743-9','Rua São Bernardo, 720 apto 1210B - Cidade Mãe do Céu - São Paulo - SP - 03304-000','Rua São Bernardo','720','apto 1210B','Cidade Mãe do Céu','São Paulo','SP','03304-000','presencial','2026-05-01'::date,'2026-05-07'::date),
      ('Andreia Regina Pavanello Garcia','andreiarpg@yahoo.com.br','282.582.768-16','(11) 98308-8269','1980-04-04'::date,'32.170.823-4','RUA MONTES AUREOS, 181 - VILA ESPERANÇA - SÃO PAULO - SP - 03650-030','RUA MONTES AUREOS','181',NULL,'VILA ESPERANÇA','SÃO PAULO','SP','03650-030','hibrido','2026-04-25'::date,'2026-05-07'::date),
      ('Claudia Pedroso','cclau_pedroso@hotmail.com','285.581.648-35','(11) 99430-6076','1979-07-05'::date,'29.383.278 x','Rua Luiz Simões - Piqueri - São Paulo - SP - 02913-050','Rua Luiz Simões',NULL,NULL,'Piqueri','São Paulo','SP','02913-050','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('Cristiane Sa Lemos','cristianle@bol.com.br','063.812.508-10','(11) 99791-1446','1965-11-11'::date,'15599776-2','RUA OLGA SALIM TAHAN, 24 V carmosina - ITAQUERA - SÃO PAULO - SP - 08290-007','RUA OLGA SALIM TAHAN','24','V carmosina','ITAQUERA','SÃO PAULO','SP','08290-007','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('DULCEMAR DOS SANTOS BARBOSA NASCIMENTO','dulcemar.s.barbosa@gmail.com','192.668.798-19','(11) 94796-4048','1975-11-15'::date,'219669843','Rua Francisco Visentainer, 805 casa60 - Assunção - São Bernardo do Campo - SP - 09861-630','Rua Francisco Visentainer','805','casa60','Assunção','São Bernardo do Campo','SP','09861-630','presencial','2026-05-02'::date,'2026-05-07'::date),
      ('Eduardo Simabukuro','kbot@bol.com.br','290.871.328-40','(11) 97521-3036','1980-01-07'::date,'288893864','RUA MANUEL FIGUEIREDO, 131 - JARDIM VILA FORMOSA - SÃO PAULO - SP - 03472-050','RUA MANUEL FIGUEIREDO','131',NULL,'JARDIM VILA FORMOSA','SÃO PAULO','SP','03472-050','presencial','2026-05-06'::date,'2026-05-07'::date),
      ('ELINEIA ROSEMILDA SOUTO','rose.souto@yahoo.com.br','251.597.918-17','(11) 99928-8063','1976-11-21'::date,'27955252-X','Rua Pinheiro Guimarães, 733 Ap 91 - Parque da Vila Prudente - São Paulo - SP - 03141-030','Rua Pinheiro Guimarães','733','Ap 91','Parque da Vila Prudente','São Paulo','SP','03141-030','presencial','2026-04-28'::date,'2026-05-07'::date),
      ('JOICE MARA DA COSTA GIRIBOLA','joicecosta89@gmail.com','099.514.978-02','(11) 98488-1750','1970-09-15'::date,'20725267','Rua Carolina Pavone, 66a Casa - Penha - São Paulo - SP - 03638-090','Rua Carolina Pavone','66a','Casa','Penha','São Paulo','SP','03638-090','presencial','2026-05-06'::date,'2026-05-07'::date),
      ('Maria Estela Pop Veneziane','teh.estela@gmail.com','328.959.918-39','(11) 98064-7010','1984-08-07'::date,'301367942','PRAÇA DOUTOR PEREIRA DO REGO, 42 B - JARDIM TRIANA - SÃO PAULO - SP - 03553-050','PRAÇA DOUTOR PEREIRA DO REGO','42','B','JARDIM TRIANA','SÃO PAULO','SP','03553-050','presencial','2026-05-05'::date,'2026-05-07'::date),
      ('MARIA IZABEL LOPES PEREIRA DA SILVA','santa.bel0212@gmail.com','115.807.788-28','(11) 96378-9140','1967-12-02'::date,'184948320','Rua Maciel Viana, 125 ap24 bloco 2 - Parque Cruzeiro do Sul - São Paulo - SP - 08070-370','Rua Maciel Viana','125','ap24 bloco 2','Parque Cruzeiro do Sul','São Paulo','SP','08070-370','presencial','2026-04-28'::date,'2026-05-07'::date),
      ('MARTA VALERIA CLEIM TSUTIYA','martapcpem@gmail.com','100.938.088-52','(11) 96418-0414','1968-09-10'::date,'17716024-X','Rua Ipanema, 686 apto. 13 B - Mooca - São Paulo - SP - 03164-200','Rua Ipanema','686','apto. 13 B','Mooca','São Paulo','SP','03164-200','presencial','2026-04-25'::date,'2026-05-07'::date),
      ('MIRIAM DE ARAUJO','miriamparaujo3@gmail.com','049.216.578-58','(11) 99136-6259','1964-02-03'::date,'16219871-5','Rua Apiacás, 600 Ap. 144 - Perdizes - São Paulo - SP - 05017-020','Rua Apiacás','600','Ap. 144','Perdizes','São Paulo','SP','05017-020','presencial','2026-05-07'::date,'2026-05-07'::date),
      ('NATASHA SUGUI DOI','natashamarina@msn.com','231.459.598-08','(11) 96765-9202','1982-12-23'::date,'41556777','Rua João Marchiori, 371 - Cidade Patriarca - São Paulo - SP - 03547-020','Rua João Marchiori','371',NULL,'Cidade Patriarca','São Paulo','SP','03547-020','hibrido','2026-04-27'::date,'2026-05-07'::date),
      ('Rosângela dos Santos Silva','rosangeladossantos1011@gmail.com','284.872.178-26','(11) 95974-7656','1978-11-10'::date,'359139735','Rua Antônio Castanho da Silva, 207 casa1 - Jardim Campos - São Paulo - SP - 08151-607','Rua Antônio Castanho da Silva','207','casa1','Jardim Campos','São Paulo','SP','08151-607','presencial','2026-05-12'::date,'2026-05-12'::date),
      ('SIMONE SPERANDIO DIAS','simoneasperandio@gmail.com','271.809.158-40','(11) 98136-9326','1977-09-12'::date,'293595653','Avenida Conceição, 2150 ap163, torre 1 - Vila Paiva - São Paulo - SP - 02072-002','Avenida Conceição','2150','ap163, torre 1','Vila Paiva','São Paulo','SP','02072-002','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('Thais Cristina dos Santos Rodrigues','thaiscrisa.s@gmail.com','365.233.848-02','(11) 98608-2246','1989-05-25'::date,'45873335-0','Avenida Presidente Castelo Branco, quadra 16 lote 22 fase 2 - Cézar de Souza - Mogi das Cruzes - SP - 08820-460','Avenida Presidente Castelo Branco','quadra 16','quadra 16 lote 22 fase 2','Cézar de Souza','Mogi das Cruzes','SP','08820-460','presencial','2026-04-30'::date,'2026-05-07'::date),
      ('VANESSA SUELEN POIANO ARCAS','poiano.vanessa@gmail.com','345.613.988-80','(11) 91038-3008','1987-05-05'::date,'442445507','Rua Dom Manuel da Cruz, 10 - Vila Gomes Cardim - São Paulo - SP - 03317-005','Rua Dom Manuel da Cruz','10',NULL,'Vila Gomes Cardim','São Paulo','SP','03317-005','presencial','2026-04-29'::date,'2026-05-07'::date)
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
  v_turma_nome text := '07.05.26 - 5ªT - Ambulatório de Acupuntura (presencial)';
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

-- Conferência após importação (deve retornar 18)
SELECT COUNT(*) AS alunos_na_turma
FROM student_enrollments se
JOIN turmas t ON t.id = se.turma_id
WHERE trim(t.name) = '07.05.26 - 5ªT - Ambulatório de Acupuntura (presencial)';

SELECT s.name, s.email, s.cpf, se.enrollment_attendance_type, se.data_inicio_prevista
FROM students s
JOIN student_enrollments se ON se.student_id = s.id
JOIN turmas t ON t.id = se.turma_id
WHERE trim(t.name) = '07.05.26 - 5ªT - Ambulatório de Acupuntura (presencial)'
ORDER BY s.name;
