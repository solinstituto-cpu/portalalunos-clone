-- Adiciona o tipo de notificação "Financeiro" (lembretes de parcelas em atraso ou vencendo)
-- Execute no SQL Editor do Supabase

-- Incluir 'financeiro' na constraint de tipo (necessário antes do INSERT)
ALTER TABLE notification_types DROP CONSTRAINT IF EXISTS notification_types_type_check;
ALTER TABLE notification_types ADD CONSTRAINT notification_types_type_check
  CHECK (type IN ('frequencia', 'aniversario', 'feriados_ferias', 'financeiro', 'custom'));

INSERT INTO notification_types (name, type, description, config, subject_template, body_template, is_system)
SELECT 
  'Lembrete de Parcelas',
  'financeiro',
  'Envia e-mail para alunos com parcelas em atraso ou vencendo em X dias',
  '{"dias_antes_vencimento": 5}',
  '[Lembrete] Parcelas pendentes - {nome_aluno}',
  'Olá {nome_aluno},

Identificamos que você possui parcelas pendentes no curso.

Parcelas em atraso: {parcelas_em_atraso}
Parcelas vencendo em breve: {parcelas_vencendo}
Total devido: {total_devido}

Detalhes:
{detalhes_parcelas}

Para realizar o pagamento, acesse o portal do aluno e vá em Minhas Parcelas. Você pode pagar via PIX ou gerar boleto.

Atenciosamente,
Equipe Escolar',
  true
WHERE NOT EXISTS (SELECT 1 FROM notification_types WHERE type = 'financeiro' AND is_system = true);
