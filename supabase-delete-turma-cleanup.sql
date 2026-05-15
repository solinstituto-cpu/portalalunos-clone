-- Remove uma turma e limpa matrículas / vínculos em students e users.
-- Ajuste v_turma_uuid antes de executar no SQL Editor do Supabase.

BEGIN;

DO $$
DECLARE
  v_turma_uuid uuid := '940e6cb7-a732-4cbd-aafc-e101446fcde1';
  v_turma_course_id uuid;
  r record;
  i int;
  max_i int;
  new_enrollments_extra jsonb;
BEGIN
  SELECT t.course_id
  INTO v_turma_course_id
  FROM public.turmas t
  WHERE t.id = v_turma_uuid;

  -- Matrículas de outras turmas podem apontar transferência para esta turma
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'student_enrollments'
      AND column_name = 'transferred_to_turma_id'
  ) THEN
    UPDATE public.student_enrollments e
       SET transferred_to_turma_id = NULL
     WHERE e.transferred_to_turma_id = v_turma_uuid;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'enrollment_status_history'
      AND column_name = 'transferred_to_turma_id'
  ) THEN
    UPDATE public.enrollment_status_history h
       SET transferred_to_turma_id = NULL
     WHERE h.transferred_to_turma_id = v_turma_uuid;
  END IF;

  DELETE FROM public.student_enrollments e
  WHERE e.turma_id = v_turma_uuid;

  FOR r IN
    SELECT
      s.id,
      s.turma_id,
      s.course_id,
      s.turma_ids,
      s.course_ids,
      s.enrollments_extra
    FROM public.students s
    WHERE s.turma_id = v_turma_uuid
       OR EXISTS (
            SELECT 1
            FROM unnest(COALESCE(s.turma_ids, ARRAY[]::uuid[])) u(tid)
            WHERE tid = v_turma_uuid
          )
  LOOP
    IF r.turma_id = v_turma_uuid THEN
      r.turma_id := NULL;
      IF r.course_id = v_turma_course_id THEN
        r.course_id := NULL;
      END IF;
    END IF;

    IF r.turma_ids IS NOT NULL THEN
      max_i := COALESCE(array_length(r.turma_ids, 1), 0);

      IF max_i > 0 THEN
        FOR i IN REVERSE max_i..1 LOOP
          IF r.turma_ids[i] = v_turma_uuid THEN
            r.turma_ids :=
              COALESCE(r.turma_ids[1 : i - 1], ARRAY[]::uuid[])
              || COALESCE(r.turma_ids[i + 1 : max_i], ARRAY[]::uuid[]);

            IF r.course_ids IS NOT NULL THEN
              r.course_ids :=
                COALESCE(r.course_ids[1 : i - 1], ARRAY[]::uuid[])
                || COALESCE(r.course_ids[i + 1 : max_i], ARRAY[]::uuid[]);
            END IF;

            new_enrollments_extra := (
              SELECT COALESCE(jsonb_agg(elem ORDER BY ord), '[]'::jsonb)
              FROM jsonb_array_elements(COALESCE(r.enrollments_extra, '[]'::jsonb))
                WITH ORDINALITY e(elem, ord)
              WHERE ord <> i
            );
            r.enrollments_extra := new_enrollments_extra;

            max_i := max_i - 1;
          END IF;
        END LOOP;
      END IF;
    END IF;

    UPDATE public.students s
       SET turma_id = r.turma_id,
           course_id = r.course_id,
           turma_ids = CASE
                         WHEN r.turma_ids IS NULL OR array_length(r.turma_ids, 1) IS NULL THEN NULL
                         ELSE r.turma_ids
                       END,
           course_ids = CASE
                          WHEN r.course_ids IS NULL OR array_length(r.course_ids, 1) IS NULL THEN NULL
                          ELSE r.course_ids
                        END,
           enrollments_extra = CASE
                                 WHEN r.enrollments_extra IS NULL OR r.enrollments_extra = '[]'::jsonb THEN NULL
                                 ELSE r.enrollments_extra
                               END
     WHERE s.id = r.id;
  END LOOP;

  UPDATE public.users u
     SET turma_id = NULL,
         course_id = CASE
                       WHEN u.course_id = v_turma_course_id THEN NULL
                       ELSE u.course_id
                     END,
         enrolled_disciplinas = ARRAY[]::uuid[]
   WHERE u.turma_id = v_turma_uuid;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'events'
  ) THEN
    DELETE FROM public.events ev
    WHERE ev.turma_id = v_turma_uuid;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'planning_lessons'
  ) THEN
    DELETE FROM public.planning_lessons pl
    WHERE pl.turma_id = v_turma_uuid;
  END IF;

  -- Frequência: FK attendance_turma_id_fkey costuma ser NO ACTION (bloqueia DELETE em turmas)
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'attendance'
      AND column_name = 'turma_id'
  ) THEN
    DELETE FROM public.attendance a
    WHERE a.turma_id = v_turma_uuid;
  END IF;

  DELETE FROM public.turmas t
  WHERE t.id = v_turma_uuid;

  RAISE NOTICE 'Turma % removida com sucesso (incluindo matrículas e vínculos).', v_turma_uuid;
END $$;

COMMIT;
