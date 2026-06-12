-- =============================================
-- CORREÇÃO: Cálculo de Nota Mista (Média Simples)
-- =============================================
-- Execute no Supabase SQL Editor após executar supabase-exercises-system.sql

-- Atualizar a função calculate_student_grade para usar média simples
-- quando a composição é "mixed" (prova + prática) / 2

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
BEGIN
  -- Buscar configuração da disciplina
  SELECT * INTO v_disciplina FROM disciplinas WHERE id = p_disciplina_id;
  
  -- Nota da prova: grades manuais + provas por turma (ver supabase-fix-calculate-student-grade-rpc.sql)
  SELECT COALESCE(MAX(g.score), 0) INTO v_nota_prova
  FROM grades g
  WHERE g.disciplina_id = p_disciplina_id
    AND g.student_id = p_student_id
    AND (g.exam_id IS NULL OR g.exam_id::text = '');
  
  -- Buscar nota prática
  SELECT COALESCE(grade, 0) INTO v_nota_pratica
  FROM practical_grades
  WHERE student_id = p_student_id AND disciplina_id = p_disciplina_id;
  
  -- Buscar bônus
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
  
  -- Calcular média base conforme composição
  CASE v_disciplina.grade_composition
    WHEN 'prova_only' THEN
      v_media_base := v_nota_prova;
    WHEN 'pratica_only' THEN
      v_media_base := v_nota_pratica;
    WHEN 'mixed' THEN
      -- CORREÇÃO: Média aritmética simples: (prova + prática) / 2
      v_media_base := (v_nota_prova + v_nota_pratica) / 2;
    ELSE
      v_media_base := v_nota_prova;
  END CASE;
  
  -- Retornar resultado (média + bônus, máximo 10)
  RETURN QUERY SELECT 
    v_nota_prova,
    v_nota_pratica,
    v_total_bonus,
    LEAST(v_media_base + v_total_bonus, 10.0)::DECIMAL,
    v_disciplina.grade_composition,
    v_bonus_details;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_student_grade IS 'Calcula média final: prova_only, pratica_only ou mixed=(prova+prática)/2, mais bônus';
