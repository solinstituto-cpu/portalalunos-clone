-- Adicionar colunas de endereço detalhado na tabela users
ALTER TABLE users ADD COLUMN IF NOT EXISTS street_number TEXT DEFAULT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS complement TEXT DEFAULT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS neighborhood TEXT DEFAULT NULL;
