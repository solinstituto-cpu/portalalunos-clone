-- =============================================
-- SQL para adicionar campos de endereço na tabela users
-- e critérios de aprovação em school_settings
-- Executar nos dois bancos (Vercel e Hostgator)
-- =============================================

-- 1. CAMPOS DE ENDEREÇO NA TABELA USERS
-- =============================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS state VARCHAR(2);
ALTER TABLE users ADD COLUMN IF NOT EXISTS zip_code VARCHAR(10);

-- Primeiro acesso do aluno (senha padrão trocada + endereço confirmado)
ALTER TABLE users ADD COLUMN IF NOT EXISTS first_login_completed BOOLEAN DEFAULT FALSE;

-- Comentários nos campos
COMMENT ON COLUMN users.address IS 'Endereço completo do usuário (rua, número, complemento, bairro)';
COMMENT ON COLUMN users.city IS 'Cidade do usuário';
COMMENT ON COLUMN users.state IS 'UF do estado (2 letras)';
COMMENT ON COLUMN users.zip_code IS 'CEP do usuário (formato: 00000-000)';
COMMENT ON COLUMN users.first_login_completed IS 'Se true, o aluno já concluiu o primeiro acesso (CPF como senha + endereço). Usado para migração com senha padrão.';

-- 2. CRITÉRIOS DE APROVAÇÃO EM SCHOOL_SETTINGS
-- =============================================

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS min_average_approval NUMERIC(3,1) DEFAULT 7.0;
ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS min_frequency_approval NUMERIC(5,2) DEFAULT 75.0;
ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS recovery_min_average NUMERIC(3,1) DEFAULT 4.0;
ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS recovery_max_average NUMERIC(3,1) DEFAULT 6.9;

-- Comentários nos campos
COMMENT ON COLUMN school_settings.min_average_approval IS 'Média mínima para aprovação (padrão: 7.0)';
COMMENT ON COLUMN school_settings.min_frequency_approval IS 'Frequência mínima para aprovação em % (padrão: 75.0)';
COMMENT ON COLUMN school_settings.recovery_min_average IS 'Média mínima para recuperação - abaixo disso é reprovado (padrão: 4.0)';
COMMENT ON COLUMN school_settings.recovery_max_average IS 'Média máxima para recuperação - acima disso é aprovado (padrão: 6.9)';

-- 3. ATUALIZAR REGISTROS EXISTENTES COM VALORES PADRÃO (se null)
-- =============================================

UPDATE school_settings 
SET 
  min_average_approval = COALESCE(min_average_approval, 7.0),
  min_frequency_approval = COALESCE(min_frequency_approval, 75.0),
  recovery_min_average = COALESCE(recovery_min_average, 4.0),
  recovery_max_average = COALESCE(recovery_max_average, 6.9)
WHERE min_average_approval IS NULL 
   OR min_frequency_approval IS NULL 
   OR recovery_min_average IS NULL
   OR recovery_max_average IS NULL;

-- =============================================
-- RESUMO DOS CAMPOS ADICIONADOS:
-- 
-- users:
--   - address (TEXT): Endereço completo
--   - city (VARCHAR 100): Cidade
--   - state (VARCHAR 2): UF
--   - zip_code (VARCHAR 10): CEP
--
-- school_settings:
--   - min_average_approval (NUMERIC 3,1): Média mínima aprovação (7.0)
--   - min_frequency_approval (NUMERIC 5,2): Frequência mínima % (75.0)
--   - recovery_min_average (NUMERIC 3,1): Média mínima recuperação (4.0)
--   - recovery_max_average (NUMERIC 3,1): Média máxima recuperação (6.9)
-- =============================================
