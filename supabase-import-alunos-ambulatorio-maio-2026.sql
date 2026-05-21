-- =============================================================================
-- Importação: 27 alunos — Aulas complementares de ambulatório (Maio.26)
-- Turma: Aulas complementares de ambulatório - Aulas gravadas - Maio.26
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
  v_turma_nome text := 'Aulas complementares de ambulatório - Aulas gravadas - Maio.26';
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

  SELECT id INTO v_disciplina_id FROM disciplinas WHERE course_id = v_course_id LIMIT 1;
  IF v_disciplina_id IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status)
    VALUES ('Aulas gravadas — Ambulatório', v_course_id, 'ativa')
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
      ('Adilson Miranda de Souza','adilsonsouza.unopar@yahoo.com','044.063.136-05','(32) 98806-4643','1980-10-20'::date,'11615411','Rua Francisco de Paula Almada, 64 - Grogotó - Barbacena - MG - 36202-510','Rua Francisco de Paula Almada','64',NULL,'Grogotó','Barbacena','MG','36202-510','online','2026-04-24'::date,'2026-05-07'::date),
      ('Adriana Tenório Rodriguez Delgadinho','adrianaten@hotmail.com','198.588.918-81','(11) 97519-7107','1977-01-31'::date,'27.785.403-9','Rua Doutor Fernando Delamain, 54 - Jardim Lisboa - São Paulo - SP - 03675-060','Rua Doutor Fernando Delamain','54',NULL,'Jardim Lisboa','São Paulo','SP','03675-060','hibrido','2026-05-07'::date,'2026-05-07'::date),
      ('Alana Batista dos Santos','alanafisio94@gmail.com','360.248.778-46','(11) 95209-9640','1994-03-26'::date,'43.797.012-7','Rua Guaracapá, 96 - Cidade Nitro Operária - São Paulo - SP - 08010-390','Rua Guaracapá','96',NULL,'Cidade Nitro Operária','São Paulo','SP','08010-390','hibrido','2026-04-30'::date,'2026-05-07'::date),
      ('ANA CAROLINE SACCHETTI DA COSTA','ana_sacchetti@hotmail.com','370.729.388-26','(11) 98340-4567','1988-09-29'::date,'40.872.833-4','Rua Santo Elias, 498 - Parque São Jorge - São Paulo - SP - 03086-050','Rua Santo Elias','498',NULL,'Parque São Jorge','São Paulo','SP','03086-050','hibrido','2026-04-24'::date,'2026-05-07'::date),
      ('Ana Paula Pereira Da Silva','anapaula2748@hotmail.com','290.045.688-67','(11) 94213-1881','1982-02-20'::date,'348908064','AVENIDA ELIAS ZUGAIB, 316 - CIDADE KEMEL - SÃO PAULO - SP - 08554-300','AVENIDA ELIAS ZUGAIB','316','CASA','CIDADE KEMEL','SÃO PAULO','SP','08554-300','presencial','2026-04-27'::date,'2026-05-07'::date),
      ('ARLETE MARGARIDA PEDRO','arletekika65@gmail.com','083.403.188-45','(11) 98347-3980',NULL,'16634944','Rua Rodolfo, 18 - Vila Ré - São Paulo - SP - 03656-050','Rua Rodolfo','18',NULL,'Vila Ré','São Paulo','SP','03656-050','hibrido','2026-05-01'::date,'2026-05-07'::date),
      ('CARLA CRISTINA MUNIZ DE OLIVEIRA NASCIMENTO','carlam.oliveira@uol.com.br','278.766.228-52','(11) 99980-6010','1978-08-15'::date,'27602446','Rua Ubiratã, 151 - Vila Arizona - Itaquaquecetuba - SP - 08575-600','Rua Ubiratã','151',NULL,'Vila Arizona','Itaquaquecetuba','SP','08575-600','presencial','2026-04-29'::date,'2026-05-07'::date),
      ('Claudia Altavista','caltavista123@gmail.com','126.342.568-25','(11) 97132-0021','1965-11-20'::date,'18.202.179-8','Rua Luís Antônio dos Santos, 535 apto 14 - Santa Teresinha - São Paulo - SP - 02460-000','Rua Luís Antônio dos Santos','535','apto 14','Santa Teresinha','São Paulo','SP','02460-000','presencial','2026-04-29'::date,'2026-05-07'::date),
      ('Cristiane Sa Lemos','cristianle@bol.com.br','063.812.508-10','(11) 99791-1446','1965-11-11'::date,'15599776-2','RUA OLGA SALIM TAHAN, 24 - ITAQUERA - SÃO PAULO - SP - 08290-007','RUA OLGA SALIM TAHAN','24','V carmosina','ITAQUERA','SÃO PAULO','SP','08290-007','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('Denise Amabile de Oliveira','deniseamabile@gmail.com','385.138.438-57','(11) 96860-2395','1993-10-29'::date,'495590605','Rua dos Eucaliptos, 18 - Recreio das Palmas - Suzano - SP - 08625-002','Rua dos Eucaliptos','18',NULL,'Recreio das Palmas','Suzano','SP','08625-002','hibrido','2026-04-25'::date,'2026-05-07'::date),
      ('Denise Aparecida Requena','d.requenafarma@gmail.com','324.791.678-44','(11) 99496-8168','1983-11-29'::date,'30157716x','Rua Gama Barros, 52 - Jardim Independência - São Paulo - SP - 03224-070','Rua Gama Barros','52',NULL,'Jardim Independência','São Paulo','SP','03224-070','presencial','2026-05-06'::date,'2026-05-07'::date),
      ('Durval De Oliveira Jasa','durvaljasa@gmail.com','060.478.438-40','(11) 99914-6432','1964-06-02'::date,'14.216.376-4/SP','RUA DOS FAVEIROS, 1493 A - JARDIM DOS PINHEIROS - Atibaia - SP - 12945-490','RUA DOS FAVEIROS','1493','A','JARDIM DOS PINHEIROS','Atibaia','SP','12945-490','presencial','2026-05-04'::date,'2026-05-07'::date),
      ('Flávia Barcelos Vieira Dias','flavinhabarcelos@hotmail.com','318.843.198-82','(16) 99119-6096','1984-08-03'::date,'43963146-4','Rua Paulino Liboni, 400 - São Joaquim - Franca - SP - 14406-340','Rua Paulino Liboni','400',NULL,'São Joaquim','Franca','SP','14406-340','presencial','2026-04-27'::date,'2026-05-07'::date),
      ('Gustavo Jose Alexandre','gjalexandre@gmail.com','036.858.239-65','(11) 96371-5735','1982-09-17'::date,'65583085-6','Rua Araci Vaz Callado, 1240 apto 201 - Canto - Florianópolis - SC - 88070-750','Rua Araci Vaz Callado','1240','apto 201','Canto','Florianópolis','SC','88070-750','hibrido','2026-05-07'::date,'2026-05-07'::date),
      ('Indaiá de Araújo Espósito','indaiaesposito@gmail.com','303.573.198-50','(11) 97995-0344','1984-02-02'::date,'32016089-00','Rua Tejuguaçu, 101 - Vila Jacuí - São Paulo - SP - 08060-310','Rua Tejuguaçu','101',NULL,'Vila Jacuí','São Paulo','SP','08060-310','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('Juliana Guerra Mostaço','jumostaco@outlook.com','413.701.938-07','(11) 98146-6050','1991-08-13'::date,'35.101.761-6','Rua Wenceslau Brás, 99 apto 31 - Santa Paula - São Caetano do Sul - SP - 09541-200','Rua Wenceslau Brás','99','apto 31','Santa Paula','São Caetano do Sul','SP','09541-200','hibrido','2026-05-05'::date,'2026-05-07'::date),
      ('KARLA MACHADO','krl.estetica@gmail.com','292.806.718-39','(11) 99638-1853','1980-07-30'::date,'25.866.300-5','Rua Nossa Senhora da Saúde, 1236 - Jardim Previdência - São Paulo - SP - 04159-001','Rua Nossa Senhora da Saúde','1236',NULL,'Jardim Previdência','São Paulo','SP','04159-001','presencial','2026-05-04'::date,'2026-05-07'::date),
      ('Lumena Rios da Cunha Pereira','lumenarios18@gmail.com','317.748.528-37','(11) 97730-4149','2000-02-12'::date,'38.233.022-5','Rua Padre Gabriel de Campos, 71 ap. 121 - Conjunto Habitacional Padre Manoel da Nóbrega - São Paulo - SP - 03590-160','Rua Padre Gabriel de Campos','71','ap. 121','Conjunto Habitacional Padre Manoel da Nóbrega','São Paulo','SP','03590-160','hibrido','2026-05-02'::date,'2026-05-07'::date),
      ('MARIA ANTONIETA ANDRADE','mantonietaandrade@gmail.com','680.985.456-87','(31) 99667-3319','1966-05-30'::date,'MG3401112','Rua Senador Severo Gomes, 257 apto 201 - Praia Grande - Ubatuba - SP - 11687-504','Rua Senador Severo Gomes','257','apto 201','Praia Grande','Ubatuba','SP','11687-504','hibrido','2026-04-28'::date,'2026-05-07'::date),
      ('Maria Estela Pop Veneziane','teh.estela@gmail.com','328.959.918-39','(11) 98064-7010','1984-08-07'::date,'301367942','PRAÇA DOUTOR PEREIRA DO REGO, 42 B - JARDIM TRIANA - SÃO PAULO - SP - 03553-050','PRAÇA DOUTOR PEREIRA DO REGO','42','B','JARDIM TRIANA','SÃO PAULO','SP','03553-050','presencial','2026-05-05'::date,'2026-05-07'::date),
      ('MARIZA RODRIGUES PAES','mrodriguespaes@yahoo.com.br','089.338.268-07','(11) 99928-1125','1961-05-22'::date,'8.589.144-7','Rua Nilza, 662 - Vila Esperança - São Paulo - SP - 03651-120','Rua Nilza','662',NULL,'Vila Esperança','São Paulo','SP','03651-120','presencial','2026-05-04'::date,'2026-05-07'::date),
      ('MARTA VALERIA CLEIM TSUTIYA','martapcpem@gmail.com','100.938.088-52','(11) 96418-0414','1968-09-10'::date,'17716024-X','Rua Ipanema, 686 apto. 13 B - Mooca - São Paulo - SP - 03164-200','Rua Ipanema','686','apto. 13 B','Mooca','São Paulo','SP','03164-200','presencial','2026-04-25'::date,'2026-05-07'::date),
      ('PEDRO HENRIQUE BEZERRA TERTULIANO DE SOUZA','enf.pedrotertuliano@gmail.com','399.277.608-50','(11) 97510-9750','1997-05-31'::date,'52.133.673-9','Rua Cândido Pereira Pessoa, 28 - Vila Carrão - São Paulo - SP - 03437-010','Rua Cândido Pereira Pessoa','28',NULL,'Vila Carrão','São Paulo','SP','03437-010','hibrido','2026-05-07'::date,'2026-05-07'::date),
      ('SIMONE SPERANDIO DIAS','simoneasperandio@gmail.com','271.809.158-40','(11) 98136-9326','1977-09-12'::date,'293595653','Avenida Conceição, 2150 ap163 torre 1 - Vila Paiva - São Paulo - SP - 02072-002','Avenida Conceição','2150','ap163, torre 1','Vila Paiva','São Paulo','SP','02072-002','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('Thais Cristina dos Santos Rodrigues','thaiscrisa.s@gmail.com','365.233.848-02','(11) 98608-2246','1989-05-25'::date,'45873335-0','Avenida Presidente Castelo Branco, quadra 16 lote 22 fase 2 - Cézar de Souza - Mogi das Cruzes - SP - 08820-460','Avenida Presidente Castelo Branco','quadra 16','quadra 16 lote 22 fase 2','Cézar de Souza','Mogi das Cruzes','SP','08820-460','presencial','2026-04-30'::date,'2026-05-07'::date),
      ('Vanessa Santos Miranda','vanessasilsan@yahoo.com.br','312.985.998-57','(11) 95468-6513','1983-06-20'::date,'44.438.502-2','Rua Paraturá, 13 - Parque Santa Madalena - São Paulo - SP - 03982-140','Rua Paraturá','13',NULL,'Parque Santa Madalena','São Paulo','SP','03982-140','presencial','2026-05-03'::date,'2026-05-07'::date),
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

    v_attendance := COALESCE(v_row.registro, 'presencial');
    IF v_attendance ~* '(híbr|hibr|gravada)' OR (v_attendance ~* 'online' AND v_attendance ~* 'presencial') THEN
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
      TRIM(v_row.endereco_completo) || E'\nRG: ' || TRIM(v_row.rg),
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
        address = TRIM(v_row.endereco_completo) || E'\nRG: ' || TRIM(v_row.rg),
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
      TRIM(v_row.endereco_completo) || E'\nRG: ' || TRIM(v_row.rg),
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
  v_turma_nome text := 'Aulas complementares de ambulatório - Aulas gravadas - Maio.26';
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

-- Conferência após importação (deve retornar 27)
SELECT COUNT(*) AS alunos_na_turma
FROM students s
JOIN turmas t ON t.id = s.turma_id
WHERE trim(t.name) = 'Aulas complementares de ambulatório - Aulas gravadas - Maio.26';

SELECT s.name, s.email, s.cpf, se.enrollment_attendance_type
FROM students s
JOIN turmas t ON t.id = s.turma_id
LEFT JOIN student_enrollments se ON se.student_id = s.id AND se.turma_id = t.id
WHERE trim(t.name) = 'Aulas complementares de ambulatório - Aulas gravadas - Maio.26'
ORDER BY s.name;
