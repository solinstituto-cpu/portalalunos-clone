-- Importação: eventos na agenda, presenças (frequência) e notas para a turma 3ªM Acupuntura.
-- Execute no SQL Editor do Supabase DEPOIS de rodar supabase-import-alunos-acupuntura.sql.
--
-- Faz:
-- 1) Cria/obtém professores (Miguel Gomes Neto, Rogério Fernando dos Santos)
-- 2) Cria disciplinas que faltam (Diagnóstico MTC, Meridianos e Localização de Pontos)
-- 3) Cria um evento por (data, disciplina, professor) com título = nome da disciplina
-- 4) Insere presenças (P=presente, F=ausente) em attendance
-- 5) Insere notas em grades por aluno e disciplina
--
-- Eventos: horário 08:00–09:00, type = hibrido, status = concluido (datas passadas).
-- Reexecutar pode gerar eventos duplicados; presenças usam (event_id, student_id) único.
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
    RAISE EXCEPTION 'Curso Acupuntura não encontrado. Execute supabase-import-alunos-acupuntura.sql antes.';
  END IF;

  SELECT id INTO v_turma_id FROM turmas WHERE name = '3ªM - Acupuntura - 1ºano - Vigente - 28/10/2025 - 28/10/2026' LIMIT 1;
  IF v_turma_id IS NULL THEN
    RAISE EXCEPTION 'Turma 3ªM Acupuntura não encontrada. Execute supabase-import-alunos-acupuntura.sql antes.';
  END IF;

  -- 2) Professores (criar se não existir)
  SELECT id INTO v_teacher_miguel FROM teachers WHERE name = 'Miguel Gomes Neto' LIMIT 1;
  IF v_teacher_miguel IS NULL THEN
    INSERT INTO teachers (name, email, status)
    VALUES ('Miguel Gomes Neto', 'miguel.gomes.neto@sola.acupuntura', 'ativo')
    RETURNING id INTO v_teacher_miguel;
  END IF;

  SELECT id INTO v_teacher_rogerio FROM teachers WHERE TRIM(name) = 'Rogério Fernando dos Santos' OR name = 'Rogério Fernando dos Santos' LIMIT 1;
  IF v_teacher_rogerio IS NULL THEN
    INSERT INTO teachers (name, email, status)
    VALUES ('Rogério Fernando dos Santos', 'rogerio.fernando@sola.acupuntura', 'ativo')
    RETURNING id INTO v_teacher_rogerio;
  END IF;

  -- 3) Disciplinas (Auriculoterapia e Estudos já existem; criar Diagnóstico MTC e Meridianos se não existirem)
  SELECT id INTO v_disc_auriculo FROM disciplinas WHERE name = 'Auriculoterapia' AND course_id = v_course_id LIMIT 1;
  IF v_disc_auriculo IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status) VALUES ('Auriculoterapia', v_course_id, 'ativa') RETURNING id INTO v_disc_auriculo;
  END IF;

  SELECT id INTO v_disc_estudos FROM disciplinas WHERE name = 'Estudos da Medicina Chinesa' AND course_id = v_course_id LIMIT 1;
  IF v_disc_estudos IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status) VALUES ('Estudos da Medicina Chinesa', v_course_id, 'ativa') RETURNING id INTO v_disc_estudos;
  END IF;

  SELECT id INTO v_disc_diag FROM disciplinas WHERE name = 'Diagnóstico MTC' AND course_id = v_course_id LIMIT 1;
  IF v_disc_diag IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status) VALUES ('Diagnóstico MTC', v_course_id, 'ativa') RETURNING id INTO v_disc_diag;
  END IF;

  SELECT id INTO v_disc_meridianos FROM disciplinas WHERE name = 'Meridianos e Localização de Pontos' AND course_id = v_course_id LIMIT 1;
  IF v_disc_meridianos IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status) VALUES ('Meridianos e Localização de Pontos', v_course_id, 'ativa') RETURNING id INTO v_disc_meridianos;
  END IF;

  -- 4) Criar eventos (um por combinação data + disciplina + professor) e inserir presenças
  FOR r IN
    SELECT * FROM (VALUES
      ('Ágata Mitsue Minniti', '28/10/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ágata Mitsue Minniti', '04/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ágata Mitsue Minniti', '11/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ágata Mitsue Minniti', '18/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ágata Mitsue Minniti', '25/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ágata Mitsue Minniti', '02/12/2025', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ágata Mitsue Minniti', '09/12/2025', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ágata Mitsue Minniti', '20/01/2026', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '28/10/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '04/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '11/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '18/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '25/11/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '02/12/2025', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '09/12/2025', 'Auriculoterapia', 'P', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '20/01/2026', 'Auriculoterapia', 'F', 'Miguel Gomes Neto'),
      ('Ana Caroline De Brito Silva', '03/02/2026', 'Estudos da Medicina Chinesa', 'P', 'Rogério Fernando dos Santos'),
      ('Ana Caroline De Brito Silva', '10/02/2026', 'Estudos da Medicina Chinesa', 'F', 'Rogério Fernando dos Santos'),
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
      ('Deise Sucena Garrido Aleto', '03/02/2026', 'Estudos da Medicina Chinesa', 'P', 'Rogério Fernando dos Santos'),
      ('Deise Sucena Garrido Aleto', '10/02/2026', 'Estudos da Medicina Chinesa', 'P', 'Rogério Fernando dos Santos')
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
      ('Ágata Mitsue Minniti', 'Auriculoterapia', 0.0),
      ('Ágata Mitsue Minniti', 'Diagnóstico MTC', 0.0),
      ('Ágata Mitsue Minniti', 'Estudos da Medicina Chinesa', 0.0),
      ('Ágata Mitsue Minniti', 'Meridianos e Localização de Pontos', 0.0),
      ('Ana Caroline De Brito Silva', 'Auriculoterapia', 8.0),
      ('Ana Caroline De Brito Silva', 'Diagnóstico MTC', 8.0),
      ('Ana Caroline De Brito Silva', 'Estudos da Medicina Chinesa', 8.0),
      ('Ana Caroline De Brito Silva', 'Meridianos e Localização de Pontos', 8.0),
      ('Andreia Aparecida Gorgonha da Silva', 'Auriculoterapia', 0.0),
      ('Andreia Aparecida Gorgonha da Silva', 'Diagnóstico MTC', 0.0),
      ('Andreia Aparecida Gorgonha da Silva', 'Estudos da Medicina Chinesa', 0.0),
      ('Andreia Aparecida Gorgonha da Silva', 'Meridianos e Localização de Pontos', 0.0),
      ('Andreia Ferreira Tau de Moura', 'Auriculoterapia', 0.0),
      ('Andreia Ferreira Tau de Moura', 'Diagnóstico MTC', 0.0),
      ('Andreia Ferreira Tau de Moura', 'Estudos da Medicina Chinesa', 0.0),
      ('Andreia Ferreira Tau de Moura', 'Meridianos e Localização de Pontos', 0.0),
      ('Claudia Pedroso', 'Auriculoterapia', 10.0),
      ('Claudia Pedroso', 'Diagnóstico MTC', 10.0),
      ('Claudia Pedroso', 'Estudos da Medicina Chinesa', 10.0),
      ('Claudia Pedroso', 'Meridianos e Localização de Pontos', 10.0),
      ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'Auriculoterapia', 0.0),
      ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'Diagnóstico MTC', 0.0),
      ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'Estudos da Medicina Chinesa', 0.0),
      ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'Meridianos e Localização de Pontos', 0.0),
      ('Deise Sucena Garrido Aleto', 'Auriculoterapia', 9.0),
      ('Deise Sucena Garrido Aleto', 'Diagnóstico MTC', 9.0),
      ('Deise Sucena Garrido Aleto', 'Estudos da Medicina Chinesa', 9.0),
      ('Deise Sucena Garrido Aleto', 'Meridianos e Localização de Pontos', 9.0),
      ('FABIANA BANCI FERREIRA', 'Auriculoterapia', 0.0),
      ('FABIANA BANCI FERREIRA', 'Diagnóstico MTC', 0.0),
      ('FABIANA BANCI FERREIRA', 'Estudos da Medicina Chinesa', 0.0),
      ('FABIANA BANCI FERREIRA', 'Meridianos e Localização de Pontos', 0.0),
      ('FLAVIA CANDIDO', 'Auriculoterapia', 7.0),
      ('FLAVIA CANDIDO', 'Diagnóstico MTC', 7.0),
      ('FLAVIA CANDIDO', 'Estudos da Medicina Chinesa', 7.0),
      ('FLAVIA CANDIDO', 'Meridianos e Localização de Pontos', 7.0),
      ('Flávia Barcelos Vieira Dias', 'Auriculoterapia', 10.0),
      ('Flávia Barcelos Vieira Dias', 'Diagnóstico MTC', 10.0),
      ('Flávia Barcelos Vieira Dias', 'Estudos da Medicina Chinesa', 10.0),
      ('Flávia Barcelos Vieira Dias', 'Meridianos e Localização de Pontos', 10.0),
      ('Flávia de Freitas Souza', 'Auriculoterapia', 8.0),
      ('Flávia de Freitas Souza', 'Diagnóstico MTC', 8.0),
      ('Flávia de Freitas Souza', 'Estudos da Medicina Chinesa', 8.0),
      ('Flávia de Freitas Souza', 'Meridianos e Localização de Pontos', 8.0),
      ('GABRIEL GARCIA BRAZ', 'Auriculoterapia', 0.0),
      ('GABRIEL GARCIA BRAZ', 'Diagnóstico MTC', 0.0),
      ('GABRIEL GARCIA BRAZ', 'Estudos da Medicina Chinesa', 0.0),
      ('GABRIEL GARCIA BRAZ', 'Meridianos e Localização de Pontos', 0.0),
      ('ITAMAR BRITO CARNEIRO', 'Auriculoterapia', 0.0),
      ('ITAMAR BRITO CARNEIRO', 'Diagnóstico MTC', 0.0),
      ('ITAMAR BRITO CARNEIRO', 'Estudos da Medicina Chinesa', 0.0),
      ('ITAMAR BRITO CARNEIRO', 'Meridianos e Localização de Pontos', 0.0),
      ('Jeniffer Jacqueline Clemente Costa', 'Auriculoterapia', 0.0),
      ('Jeniffer Jacqueline Clemente Costa', 'Diagnóstico MTC', 0.0),
      ('Jeniffer Jacqueline Clemente Costa', 'Estudos da Medicina Chinesa', 0.0),
      ('Jeniffer Jacqueline Clemente Costa', 'Meridianos e Localização de Pontos', 0.0),
      ('Jéssica Pereira Borgonhi', 'Auriculoterapia', 0.0),
      ('Jéssica Pereira Borgonhi', 'Diagnóstico MTC', 0.0),
      ('Jéssica Pereira Borgonhi', 'Estudos da Medicina Chinesa', 0.0),
      ('Jéssica Pereira Borgonhi', 'Meridianos e Localização de Pontos', 0.0),
      ('JESSICA PEREIRA DOS SANTOS', 'Auriculoterapia', 9.0),
      ('JESSICA PEREIRA DOS SANTOS', 'Diagnóstico MTC', 9.0),
      ('JESSICA PEREIRA DOS SANTOS', 'Estudos da Medicina Chinesa', 9.0),
      ('JESSICA PEREIRA DOS SANTOS', 'Meridianos e Localização de Pontos', 9.0)
    ) AS t(aluno, disciplina, score)
  LOOP
    SELECT id INTO v_student_id FROM students WHERE name = r.aluno AND (turma_id = v_turma_id OR course_id = v_course_id) LIMIT 1;
    IF v_student_id IS NOT NULL THEN
      INSERT INTO grades (student_id, disciplina_id, score, max_score, status)
      SELECT v_student_id,
        CASE r.disciplina
          WHEN 'Auriculoterapia' THEN v_disc_auriculo
          WHEN 'Estudos da Medicina Chinesa' THEN v_disc_estudos
          WHEN 'Diagnóstico MTC' THEN v_disc_diag
          WHEN 'Meridianos e Localização de Pontos' THEN v_disc_meridianos
          ELSE NULL
        END,
        r.score, 10.0, 'corrigida'
      WHERE CASE r.disciplina
          WHEN 'Auriculoterapia' THEN v_disc_auriculo
          WHEN 'Estudos da Medicina Chinesa' THEN v_disc_estudos
          WHEN 'Diagnóstico MTC' THEN v_disc_diag
          WHEN 'Meridianos e Localização de Pontos' THEN v_disc_meridianos
          ELSE NULL
        END IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM grades g
        WHERE g.student_id = v_student_id
          AND g.disciplina_id = CASE r.disciplina
            WHEN 'Auriculoterapia' THEN v_disc_auriculo
            WHEN 'Estudos da Medicina Chinesa' THEN v_disc_estudos
            WHEN 'Diagnóstico MTC' THEN v_disc_diag
            WHEN 'Meridianos e Localização de Pontos' THEN v_disc_meridianos
            ELSE NULL
          END
      );
    END IF;
  END LOOP;

  RAISE NOTICE 'Importação concluída: eventos, presenças e notas.';
END $$;
