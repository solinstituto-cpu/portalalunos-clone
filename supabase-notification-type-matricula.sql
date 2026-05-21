-- Tipo de notificação "Matrícula" (e-mail de congratulações ao concluir matrícula)
-- Execute no SQL Editor do Supabase (após notification_types e financeiro já existirem).

ALTER TABLE notification_types DROP CONSTRAINT IF EXISTS notification_types_type_check;
ALTER TABLE notification_types ADD CONSTRAINT notification_types_type_check
  CHECK (type IN ('frequencia', 'aniversario', 'feriados_ferias', 'financeiro', 'matricula', 'custom'));

INSERT INTO notification_types (name, type, description, config, subject_template, body_template, is_system)
SELECT
  'Boas-vindas à matrícula',
  'matricula',
  'Enviado manualmente em Usuários → cada matrícula do aluno (botão Enviar e-mail de matrícula). Placeholders: {nome_aluno} {nome_curso} {nome_turma} {data_matricula} {nome_escola} {link_portal} {email_contato} {link_email_contato} {telefone_contato} {nome_remetente}. Também aceito {{CHAVE}} em maiúsculas. Se o corpo estiver vazio, a API usa HTML padrão.',
  '{"body_is_html": false}',
  'Bem-vindo(a), {nome_aluno}! — Matrícula confirmada',
  'Olá {nome_aluno},

É com grande satisfação que confirmamos sua matrícula!

Curso: {nome_curso}
Turma: {nome_turma}
Data: {data_matricula}
Escola: {nome_escola}
Portal do aluno: {link_portal}
Contato: {email_contato} — {telefone_contato}

Estamos felizes em tê-lo(a) conosco. Em breve você receberá mais informações pelo portal do aluno.

Um abraço,
{nome_remetente}',
  true
WHERE NOT EXISTS (SELECT 1 FROM notification_types WHERE type = 'matricula' AND is_system = true);

-- E-mail de matrícula (botão em Usuários): usa Edge Function clever-worker.
-- Após alterar supabase/functions/send-notifications/index.ts:
--   npx supabase functions deploy clever-worker
-- Secrets na clever-worker: RESEND_API_KEY, JWT_SECRET (igual ao Vercel), NOTIFICATION_CRON_SECRET
