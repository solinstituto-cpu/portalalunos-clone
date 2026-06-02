-- =============================================================================
-- Migração: controle granular de acesso a módulos por usuário
-- =============================================================================
-- Adiciona a coluna users.modules_access (jsonb opcional) com a lista dos
-- módulos liberados para o usuário (whitelist explícita).
--
-- Semântica:
--   NULL  → comportamento padrão por role (admin/coord/funcionario/secretaria
--           seguem o que tinham antes).
--   []    → bloqueia TODOS os módulos staff (Gestão, Financeiro, Secretaria).
--   ['gestao'] → libera apenas Gestão.
--   ['gestao','financeiro'] → libera Gestão e Financeiro.
--
-- Módulos suportados (chaves):
--   - 'gestao'      → /gestao (Gestão Escolar)
--   - 'financeiro'  → /financeiro (Portal Pagamentos)
--   - 'secretaria'  → /secretaria (Secretaria)
-- =============================================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS modules_access JSONB DEFAULT NULL;

COMMENT ON COLUMN public.users.modules_access IS
  'Whitelist de módulos staff que o usuário pode acessar. NULL = acesso conforme role (padrão). Array vazio = bloqueia todos. Valores válidos: gestao, financeiro, secretaria.';
