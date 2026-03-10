-- Planejamento Financeiro: valores por aula no professor + tabela de override por planejamento
-- Execute no SQL Editor do Supabase (Vercel e Hostgator).
-- Em alguns projetos planning_lessons.id é UUID, em outros é TEXT; usar TEXT sem FK funciona nos dois.
-- Se a tabela já existir com tipo errado, rode antes: DROP TABLE IF EXISTS planning_lesson_finance;

-- 1) Valores por modalidade no professor (Presencial, Online, Híbrido)
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS valor_aula_presencial NUMERIC(10,2);
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS valor_aula_online NUMERIC(10,2);
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS valor_aula_hibrido NUMERIC(10,2);

COMMENT ON COLUMN teachers.valor_aula_presencial IS 'Valor por aula presencial (R$)';
COMMENT ON COLUMN teachers.valor_aula_online IS 'Valor por aula online (R$)';
COMMENT ON COLUMN teachers.valor_aula_hibrido IS 'Valor por aula híbrida (R$)';

-- 2) Tabela de valor customizado por planejamento (valor diferenciado)
-- Sem REFERENCES para funcionar tanto com planning_lessons.id em UUID (Hostgator) quanto TEXT (Vercel).
-- O app sempre usa o id como string; integridade referencial fica a cargo da aplicação.
CREATE TABLE IF NOT EXISTS planning_lesson_finance (
  planning_lesson_id TEXT PRIMARY KEY,
  valor_override NUMERIC(10,2) NOT NULL
);

COMMENT ON TABLE planning_lesson_finance IS 'Valor manual (diferenciado) por item do planejamento. Quando preenchido, substitui o cálculo valor_modalidade × nº aulas.';

CREATE INDEX IF NOT EXISTS idx_planning_lesson_finance_planning_lesson_id ON planning_lesson_finance(planning_lesson_id);

ALTER TABLE planning_lesson_finance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all planning_lesson_finance" ON planning_lesson_finance;
CREATE POLICY "Allow all planning_lesson_finance" ON planning_lesson_finance FOR ALL USING (true) WITH CHECK (true);
