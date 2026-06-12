-- Corrige calculate_student_grade: usa turma_exams + student_exam_attempts + grades (não exam_submissions).
-- Execute no SQL Editor do Supabase após supabase-exercises-system.sql.

CREATE OR REPLACE FUNCTION calculate_student_grade(
  p_student_id UUID,
  p_disciplina_id UUID
) RETURNS TABLE (
  nota_prova DECIMAL,
  nota_pratica DECIMAL,
  total_bonus DECIMAL,
  media_final DECIMAL,
  grade_composition VARCHAR,
  bonus_details JSONB
) AS $$
DECLARE
  v_disciplina RECORD;
  v_nota_prova DECIMAL := 0;
  v_nota_pratica DECIMAL := 0;
  v_total_bonus DECIMAL := 0;
  v_media_base DECIMAL := 0;
  v_bonus_details JSONB := '[]'::JSONB;
  v_manual_prova DECIMAL;
  v_portal_prova DECIMAL;
BEGIN
  SELECT * INTO v_disciplina FROM disciplinas WHERE id = p_disciplina_id;

  -- Nota manual de prova (grades sem exam_id)
  SELECT MAX(g.score) INTO v_manual_prova
  FROM grades g
  WHERE g.disciplina_id = p_disciplina_id
    AND g.student_id = p_student_id
    AND (g.exam_id IS NULL OR g.exam_id::text = '');

  -- Melhor nota em provas por turma (portal do aluno)
  SELECT MAX(
    CASE
      WHEN COALESCE(te.total_questions, 0) > 0
        THEN (sea.score::DECIMAL / te.total_questions::DECIMAL) * 10
      ELSE 0
    END
  ) INTO v_portal_prova
  FROM student_exam_attempts sea
  JOIN turma_exams te ON te.id = sea.exam_id
  WHERE sea.student_id = p_student_id
    AND te.disciplina_id = p_disciplina_id
    AND te.is_active IS NOT FALSE;

  v_nota_prova := GREATEST(COALESCE(v_manual_prova, 0), COALESCE(v_portal_prova, 0));

  SELECT grade INTO v_nota_pratica
  FROM practical_grades
  WHERE student_id = p_student_id AND disciplina_id = p_disciplina_id
  LIMIT 1;
  v_nota_pratica := COALESCE(v_nota_pratica, 0);

  SELECT
    COALESCE(SUM(bonus_value), 0),
    COALESCE(jsonb_agg(jsonb_build_object(
      'value', bonus_value,
      'type', bonus_type,
      'set_id', exercise_set_id,
      'exercise_id', exercise_id
    )), '[]'::JSONB)
  INTO v_total_bonus, v_bonus_details
  FROM exercise_bonuses
  WHERE student_id = p_student_id AND disciplina_id = p_disciplina_id;

  CASE COALESCE(v_disciplina.grade_composition, 'prova_only')
    WHEN 'pratica_only' THEN v_media_base := v_nota_pratica;
    WHEN 'mixed' THEN v_media_base := (v_nota_prova + v_nota_pratica) / 2;
    ELSE v_media_base := v_nota_prova;
  END CASE;

  RETURN QUERY SELECT
    v_nota_prova,
    v_nota_pratica,
    v_total_bonus,
    LEAST(v_media_base + v_total_bonus, 10.0)::DECIMAL,
    COALESCE(v_disciplina.grade_composition, 'prova_only'),
    v_bonus_details;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_student_grade IS
  'Média final: prova (grades manuais + turma_exams), prática, bônus de exercícios.';
