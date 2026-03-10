-- Tabela de tipos de notificação (avisos por e-mail)
-- Execute no SQL Editor do Supabase

CREATE TABLE IF NOT EXISTS notification_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('frequencia', 'aniversario', 'feriados_ferias', 'custom')),
  description TEXT,
  config JSONB DEFAULT '{}',
  subject_template TEXT NOT NULL DEFAULT 'Aviso',
  body_template TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN DEFAULT true,
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- config por tipo:
-- frequencia: { "faltas_min": 3 }
-- aniversario: { "dias_antes": 0 } (0 = no dia)
-- feriados_ferias: { "dias_antes": 7 }
-- custom: { "trigger": "manual" } ou outros

CREATE INDEX IF NOT EXISTS idx_notification_types_type ON notification_types(type);
CREATE INDEX IF NOT EXISTS idx_notification_types_active ON notification_types(is_active);

-- Configuração global de envio (e-mail remetente, etc.)
CREATE TABLE IF NOT EXISTS notification_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Inserir tipos do sistema (apenas se ainda não existirem)
INSERT INTO notification_types (name, type, description, config, subject_template, body_template, is_system)
SELECT 'Aviso de Frequência', 'frequencia', 'Envia e-mail quando o aluno ultrapassar X faltas', '{"faltas_min": 3}', 'Atenção: Frequência - {nome_aluno}', 'Olá {nome_aluno},\n\nVocê atingiu {quantidade_faltas} faltas. Entre em contato com a secretaria para regularizar sua situação.\n\nAtenciosamente,\nEquipe Escolar', true
WHERE NOT EXISTS (SELECT 1 FROM notification_types WHERE type = 'frequencia' AND is_system = true);

INSERT INTO notification_types (name, type, description, config, subject_template, body_template, is_system)
SELECT 'Aniversário', 'aniversario', 'Parabéns no dia do aniversário do aluno', '{"dias_antes": 0}', 'Parabéns, {nome_aluno}!', 'Olá {nome_aluno},\n\nA escola deseja um feliz aniversário! Muitas felicidades!\n\nAtenciosamente,\nEquipe Escolar', true
WHERE NOT EXISTS (SELECT 1 FROM notification_types WHERE type = 'aniversario' AND is_system = true);

INSERT INTO notification_types (name, type, description, config, subject_template, body_template, is_system)
SELECT 'Aviso de Feriados e Férias', 'feriados_ferias', 'Aviso antecipado de feriados e períodos de férias', '{"dias_antes": 7}', 'Aviso: {nome_evento}', 'Olá {nome_aluno},\n\nInformamos sobre o período: {nome_evento}\nDe {data_inicio} a {data_fim}.\n\n{descricao}\n\nAtenciosamente,\nEquipe Escolar', true
WHERE NOT EXISTS (SELECT 1 FROM notification_types WHERE type = 'feriados_ferias' AND is_system = true);

-- RLS
ALTER TABLE notification_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all notification_types" ON notification_types;
CREATE POLICY "Allow all notification_types" ON notification_types FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all notification_config" ON notification_config;
CREATE POLICY "Allow all notification_config" ON notification_config FOR ALL USING (true) WITH CHECK (true);
