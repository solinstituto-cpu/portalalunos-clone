-- Inscrição pelo portal do aluno: turmas "abertas" e público-alvo (turmas de origem).
-- Execute no SQL Editor do Supabase.

ALTER TABLE turmas ADD COLUMN IF NOT EXISTS portal_inscricao_ativa BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE turmas ADD COLUMN IF NOT EXISTS portal_inscricao_turma_origem_ids TEXT[] NOT NULL DEFAULT '{}';

COMMENT ON COLUMN turmas.portal_inscricao_ativa IS 'Se true, a turma pode aparecer em /aluno/inscricoes para alunos elegíveis.';
COMMENT ON COLUMN turmas.portal_inscricao_turma_origem_ids IS 'IDs de turmas: alunos matriculados em qualquer uma delas podem se inscrever nesta turma.';

CREATE INDEX IF NOT EXISTS idx_turmas_portal_inscricao ON turmas (portal_inscricao_ativa) WHERE portal_inscricao_ativa = TRUE;
