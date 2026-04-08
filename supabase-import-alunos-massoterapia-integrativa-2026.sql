-- =============================================================================
-- Importação: 6 alunos — Massoterapia integrativa - 3ª/5ªM (presencial)
-- Execute no SQL Editor do Supabase (uma vez).
--
-- Antes de rodar (opcional):
--   1) Ajuste v_course_nome / v_turma_nome se quiser nomes diferentes no banco.
--   2) Se a turma não existir, o script cria curso + disciplina mínima + turma.
--   3) Senha = CPF do aluno (somente números), em users.password — novo e reimportação.
--
-- Se users não tiver phone/cpf/birth_date/address, rode scripts do projeto:
--   supabase-users-address-criteria.sql, supabase-birth-date-columns.sql, etc.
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

DO $$
DECLARE
  v_course_nome text := 'Massoterapia integrativa';
  v_turma_nome text := 'Massoterapia integrativa - 3ª/5ªM (presencial)';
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
BEGIN
  -- 1) CURSO (exato, depois nome parecido; senão cria)
  SELECT id INTO v_course_id FROM courses
  WHERE lower(trim(name)) = lower(trim(v_course_nome))
  LIMIT 1;
  IF v_course_id IS NULL THEN
    SELECT id INTO v_course_id FROM courses
    WHERE regexp_replace(lower(name), '\s+', ' ', 'g') LIKE '%massoterapia%integrativa%'
    ORDER BY length(name)
    LIMIT 1;
  END IF;
  IF v_course_id IS NULL THEN
    INSERT INTO courses (name, status) VALUES (v_course_nome, 'active') RETURNING id INTO v_course_id;
  END IF;

  -- 2) Pelo menos uma disciplina do curso (para disciplina_id da turma)
  SELECT id INTO v_disciplina_id FROM disciplinas WHERE course_id = v_course_id LIMIT 1;
  IF v_disciplina_id IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status)
    VALUES (v_course_nome || ' — turma', v_course_id, 'ativa')
    RETURNING id INTO v_disciplina_id;
  END IF;

  -- 3) TURMA — nome exato
  SELECT t.id INTO v_turma_id
  FROM turmas t
  WHERE trim(t.name) = trim(v_turma_nome)
  LIMIT 1;

  -- 4) TURMA — mesmo curso, nome parecido (se ainda não achou)
  IF v_turma_id IS NULL THEN
    SELECT t.id INTO v_turma_id
    FROM turmas t
    WHERE t.course_id = v_course_id
      AND (
        regexp_replace(lower(trim(t.name)), '\s+', ' ', 'g') LIKE '%massoterapia%'
        OR regexp_replace(lower(trim(t.name)), '\s+', ' ', 'g') LIKE '%3ª%5ª%'
        OR regexp_replace(lower(trim(t.name)), '\s+', ' ', 'g') LIKE '%3ª%'
        OR regexp_replace(lower(trim(t.name)), '\s+', ' ', 'g') LIKE '%5ª%'
      )
    ORDER BY t.id DESC
    LIMIT 1;
  END IF;

  -- 5) Criar turma alinhada ao curso (se ainda não existir)
  IF v_turma_id IS NULL THEN
    INSERT INTO turmas (
      name, course_id, disciplina_id,
      start_date, end_date, max_students, status,
      shift, year, semester
    ) VALUES (
      v_turma_nome,
      v_course_id,
      v_disciplina_id,
      '2026-03-10'::date,
      '2027-12-31'::date,
      45,
      'ativa',
      'tarde',
      2026,
      1
    ) RETURNING id INTO v_turma_id;

    BEGIN
      UPDATE turmas
      SET disciplina_ids = ARRAY[v_disciplina_id::text]
      WHERE id = v_turma_id
        AND EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'disciplina_ids'
            AND udt_name = '_text'
        );
    EXCEPTION WHEN OTHERS THEN
      BEGIN
        UPDATE turmas SET disciplina_ids = ARRAY[v_disciplina_id]
        WHERE id = v_turma_id
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'disciplina_ids'
              AND udt_name = '_uuid'
          );
      EXCEPTION WHEN OTHERS THEN
        NULL;
      END;
    END;
  END IF;

  IF v_turma_id IS NULL THEN
    RAISE EXCEPTION 'Falha ao criar ou localizar turma.';
  END IF;

  SELECT t.course_id, t.disciplina_id INTO v_course_id, v_disciplina_id FROM turmas t WHERE t.id = v_turma_id;

  v_disc_text := NULL;
  SELECT c.udt_name INTO v_disc_ids_udt FROM information_schema.columns c
  WHERE c.table_schema = 'public' AND c.table_name = 'turmas' AND c.column_name = 'disciplina_ids';
  BEGIN
    IF v_disc_ids_udt = '_text' THEN
      EXECUTE
        'SELECT COALESCE(array_agg(trim(u)), ARRAY[]::text[]) FROM turmas t, unnest(COALESCE(t.disciplina_ids, ARRAY[]::text[])) AS u WHERE t.id = $1'
        INTO v_disc_text USING v_turma_id;
    ELSIF v_disc_ids_udt = '_uuid' THEN
      EXECUTE
        'SELECT COALESCE(array_agg(u::text), ARRAY[]::text[]) FROM turmas t, unnest(COALESCE(t.disciplina_ids, ARRAY[]::uuid[])) AS u WHERE t.id = $1'
        INTO v_disc_text USING v_turma_id;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_disc_text := NULL;
  END;

  IF v_disc_text IS NULL OR COALESCE(cardinality(v_disc_text), 0) = 0 THEN
    v_disc_text := ARRAY[v_disciplina_id::text];
  END IF;

  -- Disciplinas da matrícula (enrollments_extra + users.enrolled_disciplinas)
  IF v_disc_text IS NOT NULL AND array_length(v_disc_text, 1) IS NOT NULL AND array_length(v_disc_text, 1) > 0 THEN
    SELECT COALESCE(array_agg(trim(x)::uuid), '{}') INTO v_enrolled FROM unnest(v_disc_text) AS x;
    v_enroll_extra := jsonb_build_array(
      jsonb_build_object(
        'disciplina_ids',
        (SELECT COALESCE(to_jsonb(array_agg(trim(x))), '[]'::jsonb) FROM unnest(v_disc_text) AS x)
      )
    );
  ELSIF v_disciplina_id IS NOT NULL THEN
    v_enrolled := ARRAY[v_disciplina_id];
    v_enroll_extra := jsonb_build_array(
      jsonb_build_object('disciplina_ids', to_jsonb(ARRAY[v_disciplina_id::text]))
    );
  ELSE
    v_enrolled := '{}';
    v_enroll_extra := '[]'::jsonb;
  END IF;

  FOR v_row IN
    SELECT * FROM (VALUES
      (
        'CARLA RAQUEL CRUZ OLIVEIRA',
        'carluxa90@gmail.com',
        '392.015.718-44',
        '(11) 96196-0870',
        '1990-06-12'::date,
        '355418538',
        'Rua Pedra Lavrada, 295 - Parque Císper, - São Paulo - SP - 03818-000',
        'Rua Pedra Lavrada',
        '295',
        NULLIF('--', '--'),
        'Parque Císper',
        'São Paulo',
        'SP',
        '03818-000',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'Haline Aparecida Abiaki do Santo Zaminelli',
        'haline.abiaki@gmail.com',
        '407.220.998-86',
        '(11) 99385-7742',
        '1991-11-29'::date,
        '480906014',
        'Rua Casimiro Nisskiniz, 38 - Cidade Líder, - São Paulo - SP - 08285-200',
        'Rua Casimiro Nisskiniz',
        '38',
        NULLIF('--', '--'),
        'Cidade Líder',
        'São Paulo',
        'SP',
        '08285-200',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'JANAINA GOMES DO NASCIMENTO',
        'j73.nascimento@gmail.com',
        '177.915.058-00',
        '(11) 95026-2414',
        '1973-01-12'::date,
        '243342986',
        'Rua Cesário Alvim, 770 - Belenzinho, - São Paulo - SP - 03054-000',
        'Rua Cesário Alvim',
        '770',
        'apto 607',
        'Belenzinho',
        'São Paulo',
        'SP',
        '03054-000',
        '2026-03-13'::date,
        '2026-03-10'::date
      ),
      (
        'Julia Vital de Souza',
        'juliavital2003@gmail.com',
        '515.610.678-14',
        '(11) 96706-3308',
        '2003-07-08'::date,
        '57.131.089-8',
        'Rua Baltazar de Campos, 292 - Jardim Lider, - São Paulo - SP - 02983-140',
        'Rua Baltazar de Campos',
        '292',
        NULLIF('--', '--'),
        'Jardim Lider',
        'São Paulo',
        'SP',
        '02983-140',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'Luciana Deiro Santos',
        'trabalhoestudo2203@gmail.com',
        '310.553.338-94',
        '(11) 95919-5716',
        '1984-09-05'::date,
        '34.312.155-4',
        'Rua Moscou, 15 - Vila São Gabriel, - Guarulhos - SP - 07270-490',
        'Rua Moscou',
        '15',
        NULLIF('--', '--'),
        'Vila São Gabriel',
        'Guarulhos',
        'SP',
        '07270-490',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'MAYCON HENRIQUE GOMES MONTEIRO',
        'mayconhgomes@gmail.com',
        '131.390.436-86',
        '(11) 97830-5020',
        '1997-02-19'::date,
        '19642367',
        'Rua Vigo, 220 - Centro, - Diadema - SP - 09920-670',
        'Rua Vigo',
        '220',
        'Ap.31',
        'Centro',
        'Diadema',
        'SP',
        '09920-670',
        '2026-04-01'::date,
        '2026-04-07'::date
      )
    ) AS t(
      nome, email, cpf, telefone, nascimento, rg, endereco_completo,
      logradouro, numero, complemento, bairro, cidade, estado, cep,
      data_matricula, data_inicio
    )
  LOOP
    v_user_id := NULL;
    v_pass := regexp_replace(TRIM(COALESCE(v_row.cpf, '')), '[^0-9]', '', 'g');
    IF v_pass = '' THEN
      RAISE EXCEPTION 'CPF vazio ou inválido para o aluno % (e-mail %).', v_row.nome, v_row.email;
    END IF;

    INSERT INTO users (
      email, name, password, role, status,
      phone, cpf, birth_date, address, city, state, zip_code,
      materials_access, materials_block_message,
      course_id, turma_id, enrolled_disciplinas
    )
    SELECT
      TRIM(v_row.email),
      TRIM(v_row.nome),
      v_pass,
      'student',
      'active',
      TRIM(v_row.telefone),
      TRIM(v_row.cpf),
      v_row.nascimento,
      TRIM(v_row.endereco_completo) || E'\nRG: ' || TRIM(v_row.rg),
      TRIM(v_row.cidade),
      TRIM(v_row.estado),
      TRIM(v_row.cep),
      TRUE,
      NULL,
      v_course_id,
      v_turma_id,
      v_enrolled
    WHERE NOT EXISTS (SELECT 1 FROM users WHERE lower(trim(email)) = lower(trim(v_row.email)))
    RETURNING id INTO v_user_id;

    IF v_user_id IS NULL THEN
      SELECT id INTO v_user_id FROM users WHERE lower(trim(email)) = lower(trim(v_row.email)) LIMIT 1;
      UPDATE users SET
        password = v_pass,
        name = TRIM(v_row.nome),
        phone = TRIM(v_row.telefone),
        cpf = TRIM(v_row.cpf),
        birth_date = v_row.nascimento,
        address = TRIM(v_row.endereco_completo) || E'\nRG: ' || TRIM(v_row.rg),
        city = TRIM(v_row.cidade),
        state = TRIM(v_row.estado),
        zip_code = TRIM(v_row.cep),
        course_id = v_course_id,
        turma_id = v_turma_id,
        enrolled_disciplinas = v_enrolled,
        materials_access = TRUE,
        materials_block_message = NULL
      WHERE id = v_user_id;
    END IF;

    INSERT INTO students (
      id, user_id, name, email, phone, cpf, birth_date, address,
      course_id, turma_id, course_ids, turma_ids, enrollments_extra,
      status, enrollment_date, materials_access, materials_block_message
    )
    VALUES (
      v_user_id,
      v_user_id,
      TRIM(v_row.nome),
      TRIM(v_row.email),
      TRIM(v_row.telefone),
      TRIM(v_row.cpf),
      v_row.nascimento,
      TRIM(v_row.endereco_completo) || E'\nRG: ' || TRIM(v_row.rg),
      v_course_id,
      v_turma_id,
      ARRAY[v_course_id],
      ARRAY[v_turma_id],
      v_enroll_extra,
      'ativo',
      v_row.data_matricula,
      TRUE,
      NULL
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      email = EXCLUDED.email,
      phone = EXCLUDED.phone,
      cpf = EXCLUDED.cpf,
      birth_date = EXCLUDED.birth_date,
      address = EXCLUDED.address,
      course_id = EXCLUDED.course_id,
      turma_id = EXCLUDED.turma_id,
      course_ids = EXCLUDED.course_ids,
      turma_ids = EXCLUDED.turma_ids,
      enrollments_extra = EXCLUDED.enrollments_extra,
      status = EXCLUDED.status,
      enrollment_date = EXCLUDED.enrollment_date,
      materials_access = EXCLUDED.materials_access,
      materials_block_message = EXCLUDED.materials_block_message;
  END LOOP;
END $$;

-- Opcional: incluir alunos em turmas.student_ids (se a coluna existir)
DO $$
DECLARE
  v_turma_nome text := 'Massoterapia integrativa - 3ª/5ªM (presencial)';
  v_turma_id uuid;
  v_ids uuid[];
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'student_ids'
  ) THEN
    SELECT id INTO v_turma_id FROM turmas WHERE TRIM(name) = TRIM(v_turma_nome) LIMIT 1;
    IF v_turma_id IS NOT NULL THEN
      SELECT array_agg(s.id) INTO v_ids
      FROM students s
      JOIN users u ON u.id = s.user_id
      WHERE s.turma_id = v_turma_id;

      IF v_ids IS NOT NULL THEN
        UPDATE turmas
        SET student_ids = (
          SELECT array_agg(DISTINCT x) FROM unnest(COALESCE(turmas.student_ids, '{}') || v_ids) AS x
        )
        WHERE id = v_turma_id;
      END IF;
    END IF;
  END IF;
END $$;
