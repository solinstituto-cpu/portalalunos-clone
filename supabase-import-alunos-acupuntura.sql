-- Importação direta no banco: curso Acupuntura, turma 3ªM, disciplinas e 16 alunos.
-- Execute no SQL Editor do Supabase.
-- Senha = CPF do aluno (somente números), em users.password.
--
-- Se a tabela turmas não tiver as colunas shift, year, semester ou disciplina_ids,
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
  v_pass text;
BEGIN
  -- 1) Curso Acupuntura (se não existir)
  SELECT id INTO v_course_id FROM courses WHERE name = 'Acupuntura' LIMIT 1;
  IF v_course_id IS NULL THEN
    INSERT INTO courses (name, status) VALUES ('Acupuntura', 'active') RETURNING id INTO v_course_id;
  END IF;

  -- 2) Disciplinas (criar as que não existirem e montar array de ids)
  FOR v_row IN
    SELECT unnest(ARRAY[
      'Apresentação do Curso de Acupuntura',
      'Estudos da Medicina Chinesa',
      'Cronogramas e informações do curso',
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

  -- 3) Turma (se não existir)
  SELECT id INTO v_turma_id FROM turmas WHERE name = '3ªM - Acupuntura - 1ºano - Vigente - 28/10/2025 - 28/10/2026' LIMIT 1;
  IF v_turma_id IS NULL THEN
    INSERT INTO turmas (
      name, course_id, disciplina_id, shift, year, semester,
      start_date, end_date,       max_students, status,
      disciplina_ids
    ) VALUES (
      '3ªM - Acupuntura - 1ºano - Vigente - 28/10/2025 - 28/10/2026',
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

  -- 4) Inserir usuários e alunos (dados da planilha). Senha = CPF (só dígitos).
  FOR v_row IN
    SELECT f.username, f.nome, f.email, f.cpf FROM (VALUES
      ('agata.minniti', 'Ágata Mitsue Minniti', 'agata.minniti@gmail.com', '365.583.088-27'),
      ('ana.silva', 'Ana Caroline De Brito Silva', 'ana_caroline_brito@hotmail.com', '429.769.318-60'),
      ('andreia.gorgonha', 'Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', '177.466.838-60'),
      ('andreia.moura', 'Andreia Ferreira Tau de Moura', 'deia.tau@gmail.com', '328.980.248-56'),
      ('claudia.pedroso', 'Claudia Pedroso', 'cclau_pedroso@hotmail.com', '285.581.648-35'),
      ('danielle.cardia', 'DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', '055.569.177-28'),
      ('deise.aleto', 'Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', '188.639.538-13'),
      ('fabiana.ferreira', 'FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', '215.990.638-75'),
      ('flavia.dias', 'Flávia Barcelos Vieira Dias', 'flavinhabarcelos@hotmail.com', '318.843.198-82'),
      ('flavia.candido', 'FLAVIA CANDIDO', 'flaviacandido074@gmail.com', '282.374.678-17'),
      ('flavia.souza', 'Flávia de Freitas Souza', 'flaviafreitassb@gmail.com', '281.311.358-10'),
      ('gabriel.braz', 'GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', '445.501.878-67'),
      ('itamar.carneiro', 'ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', '182.846.008-70'),
      ('jeniffer.costa', 'Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', '462.728.378-44'),
      ('jessica.borgonhi', 'Jéssica Pereira Borgonhi', 'jessica.borgonhi96@gmail.com', '855.207.800-72'),
      ('jessica.santos', 'JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', '234.805.378-04')
    ) AS f(username, nome, email, cpf)
  LOOP
    v_user_id := NULL;
    v_pass := regexp_replace(TRIM(COALESCE(v_row.cpf, '')), '[^0-9]', '', 'g');
    IF v_pass = '' THEN
      RAISE EXCEPTION 'CPF vazio ou inválido para o aluno % (e-mail %).', v_row.nome, v_row.email;
    END IF;
    -- Inserir user (se email não existir) — só colunas base: email, name, password, role, status
    INSERT INTO users (email, name, password, role, status)
    SELECT
      v_row.email,
      v_row.nome,
      v_pass,
      'student',
      'active'
    WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = v_row.email)
    RETURNING id INTO v_user_id;

    IF v_user_id IS NOT NULL THEN
      -- Inserir student (id = user_id para vínculo 1:1)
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
      -- User já existe: buscar id, alinhar senha ao CPF e atualizar student
      SELECT id INTO v_user_id FROM users WHERE email = v_row.email LIMIT 1;
      UPDATE users SET password = v_pass WHERE id = v_user_id;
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
