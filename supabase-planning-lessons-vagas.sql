-- Vagas (total e disponíveis) no planejamento de aulas — controle por turma (só na gestão, não aparece para o professor)
-- Execute no SQL Editor do Supabase.

ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS total_vagas INTEGER;
ALTER TABLE planning_lessons ADD COLUMN IF NOT EXISTS vagas_disponiveis INTEGER;

COMMENT ON COLUMN planning_lessons.total_vagas IS 'Total de vagas da turma nesta aula (controle interno do planejamento).';
COMMENT ON COLUMN planning_lessons.vagas_disponiveis IS 'Vagas ainda disponíveis (controle interno do planejamento).';
