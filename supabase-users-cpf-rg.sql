-- Adicionar campos CPF e RG na tabela users
-- Execute este script nos dois bancos de dados (Vercel e Hostgator)

-- Adicionar coluna CPF (obrigatório para novos cadastros)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS cpf VARCHAR(14);

-- Adicionar coluna RG (opcional)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS rg VARCHAR(20);

-- Criar índice único para CPF (não pode ter duplicado)
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_cpf_unique 
ON users(cpf) 
WHERE cpf IS NOT NULL AND cpf != '';

-- Comentários
COMMENT ON COLUMN users.cpf IS 'CPF do usuário (formato: 000.000.000-00)';
COMMENT ON COLUMN users.rg IS 'RG do usuário (opcional)';
