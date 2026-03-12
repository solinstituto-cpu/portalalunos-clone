-- Ações registradas no Radar de Riscos de Cancelamento (quem fez o quê por aluno)
-- Execute no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS student_risk_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  performed_by_user_id uuid,
  performed_by_name text NOT NULL,
  action_text text NOT NULL,
  result_status text,
  result_notes text,
  created_at timestamptz DEFAULT now()
);

-- Se a tabela já existir, adicione as colunas do resultado:
ALTER TABLE student_risk_actions ADD COLUMN IF NOT EXISTS result_status text;
ALTER TABLE student_risk_actions ADD COLUMN IF NOT EXISTS result_notes text;
COMMENT ON COLUMN student_risk_actions.result_status IS 'Resultado da ação: em_andamento, concluido, sem_retorno, nao_resolvido, cancelamento_evitado, outro';
COMMENT ON COLUMN student_risk_actions.result_notes IS 'Detalhes opcionais do resultado (ex.: quando result_status = outro).';

CREATE INDEX IF NOT EXISTS idx_student_risk_actions_student_id ON student_risk_actions(student_id);
CREATE INDEX IF NOT EXISTS idx_student_risk_actions_created_at ON student_risk_actions(created_at DESC);

COMMENT ON TABLE student_risk_actions IS 'Ações realizadas pela equipe em relação a alunos em risco de cancelamento.';

-- RLS: staff pode ver e inserir
ALTER TABLE student_risk_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can manage risk actions" ON student_risk_actions;
CREATE POLICY "Staff can manage risk actions"
  ON student_risk_actions FOR ALL
  USING (true)
  WITH CHECK (true);
