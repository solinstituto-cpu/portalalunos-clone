-- Adicionar coluna portal_aluno_menu_enabled na tabela school_settings
-- Permite configurar quais seções do portal do aluno os alunos podem acessar (Início, Parcelas, Provas, etc.)

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS portal_aluno_menu_enabled JSONB DEFAULT NULL;

COMMENT ON COLUMN school_settings.portal_aluno_menu_enabled IS 'Array de paths habilitados no menu do portal do aluno (ex: ["/aluno","/aluno/materiais"]). Se NULL ou vazio, todos os itens são exibidos.';
