-- =============================================
-- RECADOS AVANÇADOS: Destinatários específicos e rastreamento de leitura
-- =============================================
-- Execute no Supabase SQL Editor

-- 1) Novos campos na tabela school_recados para destinatários específicos
ALTER TABLE school_recados 
  ADD COLUMN IF NOT EXISTS target_type VARCHAR(30) DEFAULT 'audience';

ALTER TABLE school_recados 
  ADD COLUMN IF NOT EXISTS target_ids TEXT[] DEFAULT '{}';

COMMENT ON COLUMN school_recados.target_type IS 'Tipo de destinatário: audience (antigo), all_students, all_teachers, turma, curso, disciplina, user, teacher_disciplina, teacher_curso';
COMMENT ON COLUMN school_recados.target_ids IS 'IDs dos destinatários (turmas, cursos, disciplinas, users)';

-- 2) Campo para registrar primeira leitura (mesmo que marque como não lido depois)
ALTER TABLE recado_reads 
  ADD COLUMN IF NOT EXISTS first_read_at TIMESTAMPTZ;

-- Migrar dados existentes: setar first_read_at = read_at onde ainda não tem
UPDATE recado_reads SET first_read_at = read_at WHERE first_read_at IS NULL;

COMMENT ON COLUMN recado_reads.first_read_at IS 'Data/hora da PRIMEIRA leitura (permanente, mesmo que marque como não lido)';

-- 3) Adicionar campo is_read para permitir marcar como não lido
ALTER TABLE recado_reads 
  ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT true;

COMMENT ON COLUMN recado_reads.is_read IS 'Status atual de leitura (pode ser alternado pelo usuário)';

-- 4) Índices para performance
CREATE INDEX IF NOT EXISTS idx_school_recados_target_type ON school_recados(target_type);
CREATE INDEX IF NOT EXISTS idx_recado_reads_first_read ON recado_reads(first_read_at);

-- 5) Migrar recados existentes: converter audience para target_type
UPDATE school_recados 
SET target_type = CASE 
  WHEN audience = 'teacher' THEN 'all_teachers'
  WHEN audience = 'student' THEN 'all_students'
  ELSE 'audience'
END
WHERE target_type IS NULL OR target_type = 'audience';
