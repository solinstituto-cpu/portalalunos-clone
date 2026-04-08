-- =============================================================================
-- Importação: 7 alunos — Massoterapia integrativa - 3ª/5ªN (presencial)
-- Execute no SQL Editor do Supabase (uma vez).
--
-- Diferenças em relação ao script 3ª/5ªM:
--   - Turma: ... 3ª/5ªN ... (noturno). Busca fuzzy evita turma ...5ªM...
--   - Senha = CPF (somente números). Curso/turma criados se não existirem.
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
  v_turma_nome text := 'Massoterapia integrativa - 3ª/5ªN (presencial)';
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

  SELECT id INTO v_disciplina_id FROM disciplinas WHERE course_id = v_course_id LIMIT 1;
  IF v_disciplina_id IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status)
    VALUES (v_course_nome || ' — turma', v_course_id, 'ativa')
    RETURNING id INTO v_disciplina_id;
  END IF;

  SELECT t.id INTO v_turma_id
  FROM turmas t
  WHERE trim(t.name) = trim(v_turma_nome)
  LIMIT 1;

  IF v_turma_id IS NULL THEN
    SELECT t.id INTO v_turma_id
    FROM turmas t
    WHERE t.course_id = v_course_id
      AND (
        t.name ILIKE '%3ª/5ªN%'
        OR t.name ILIKE '%5ªN%'
      )
      AND t.name NOT ILIKE '%5ªM%'
    ORDER BY t.id DESC
    LIMIT 1;
  END IF;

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
      'noite',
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
    RAISE EXCEPTION 'Falha ao criar ou localizar turma 3ª/5ªN.';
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
        'ANGELA MARIA CORREIA DA SILVA LOPES',
        'angela.podologia@yahoo.com.br',
        '142.612.478-36',
        '(11) 98500-5413',
        '1970-01-07'::date,
        '37030596-6',
        'Rua Arne Ragnar Enge, 31 - Vila Iolanda II, - São Paulo - SP - 08476-010',
        'Rua Arne Ragnar Enge',
        '31',
        NULL::text,
        'Vila Iolanda II',
        'São Paulo',
        'SP',
        '08476-010',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'Fabiana Aparecida de Araujo Azevedo',
        'fabianaap380@gmail.com',
        '307.099.378-81',
        '(11) 98685-3981',
        '1980-06-23'::date,
        '40528939x',
        'Estrada do Marengo, 307 - Cidade Boa Vista, - Suzano - SP - 08693-200',
        'Estrada do Marengo',
        '307',
        'Aprt 21 B',
        'Cidade Boa Vista',
        'Suzano',
        'SP',
        '08693-200',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'FELIPE KENJI HIGA',
        'felipekenjihiga@gmail.com',
        '544.232.318-75',
        '(11) 94258-3309',
        '2006-07-28'::date,
        '',
        'Avenida Waldemar Carlos Pereira, 745 - Vila Talarico, - São Paulo - SP - 03533-001',
        'Avenida Waldemar Carlos Pereira',
        '745',
        NULL::text,
        'Vila Talarico',
        'São Paulo',
        'SP',
        '03533-001',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'JULIO GO HIGA',
        'prisayurimiamotohiga@gmail.com',
        '285.939.778-71',
        '(11) 99476-6614',
        '1978-08-03'::date,
        '',
        'Avenida Waldemar Carlos Pereira, 745 - Vila Talarico, - São Paulo - SP - 03533-001',
        'Avenida Waldemar Carlos Pereira',
        '745',
        NULL::text,
        'Vila Talarico',
        'São Paulo',
        'SP',
        '03533-001',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'Raquel dos Santos Pereira',
        'rachel1985_santos2020@outlook.com',
        '225.329.778-09',
        '(11) 97416-1281',
        '1985-04-21'::date,
        '45.042.746-8',
        'Rua Agrimensor Sugaya, 391 - Colônia (Zona Leste), - São Paulo - SP - 08260-030',
        'Rua Agrimensor Sugaya',
        '391',
        NULL::text,
        'Colônia (Zona Leste)',
        'São Paulo',
        'SP',
        '08260-030',
        '2026-03-05'::date,
        '2026-03-10'::date
      ),
      (
        'RAYSA STEIN',
        'raysa_stein@hotmail.com',
        '403.475.528-89',
        '(11) 98448-2713',
        '1989-07-14'::date,
        '49.211.110-8',
        'Avenida Dedo de Deus, 348 - Vila Formosa, - São Paulo - SP - 03363-100',
        'Avenida Dedo de Deus',
        '348',
        NULL::text,
        'Vila Formosa',
        'São Paulo',
        'SP',
        '03363-100',
        '2026-02-24'::date,
        '2026-04-07'::date
      ),
      (
        'TATIANE WALTEZAR GONCALVES',
        'tati_waltezar@icloud.com',
        '359.498.428-12',
        '(11) 96038-3448',
        '1988-01-26'::date,
        '43 188.350-6',
        'Rua Fazenda Natal, 219 - Vila Carrão, - São Paulo - SP - 03449-040',
        'Rua Fazenda Natal',
        '219',
        NULL::text,
        'Vila Carrão',
        'São Paulo',
        'SP',
        '03449-040',
        '2026-03-05'::date,
        '2026-03-10'::date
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
      TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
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
        address = TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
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
      TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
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

DO $$
DECLARE
  v_turma_nome text := 'Massoterapia integrativa - 3ª/5ªN (presencial)';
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
