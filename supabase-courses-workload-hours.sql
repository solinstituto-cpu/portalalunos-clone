-- Adiciona campo de carga horária total no cadastro de cursos
-- e faz backfill com a soma das disciplinas já vinculadas.

ALTER TABLE public.courses
ADD COLUMN IF NOT EXISTS workload_hours INTEGER;

COMMENT ON COLUMN public.courses.workload_hours IS 'Carga horária total do curso em horas.';

-- Backfill: quando o curso ainda não tem carga horária definida,
-- usa a soma das horas das disciplinas vinculadas ao curso.
WITH workload_by_course AS (
  SELECT
    d.course_id,
    COALESCE(SUM(COALESCE(d.hours, 0)), 0)::INTEGER AS total_hours
  FROM public.disciplinas d
  WHERE d.course_id IS NOT NULL
  GROUP BY d.course_id
)
UPDATE public.courses c
SET workload_hours = w.total_hours
FROM workload_by_course w
WHERE c.id = w.course_id
  AND (c.workload_hours IS NULL OR c.workload_hours <= 0);
