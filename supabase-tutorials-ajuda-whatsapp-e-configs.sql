-- Tutoriais: WhatsApp, templates de mensagem e demais configurações
-- Execute este arquivo DEPOIS de supabase-tutorials-ajuda.sql e supabase-tutorials-ajuda-todos-menu.sql
-- No SQL Editor do Supabase: copie e cole todo o conteúdo abaixo e execute (Run)

-- Nova categoria: Comunicação e WhatsApp
INSERT INTO public.tutorial_categories (id, name, slug, order_index) VALUES
  ('a1000000-0000-0000-0000-000000000011', 'Comunicação e WhatsApp', 'comunicacao-whatsapp', 45)
ON CONFLICT (id) DO NOTHING;

-- Nova categoria: Financeiro e cobranças
INSERT INTO public.tutorial_categories (id, name, slug, order_index) VALUES
  ('a1000000-0000-0000-0000-000000000012', 'Financeiro e cobranças', 'financeiro-cobrancas', 55)
ON CONFLICT (id) DO NOTHING;

-- Nova categoria: Secretaria
INSERT INTO public.tutorial_categories (id, name, slug, order_index) VALUES
  ('a1000000-0000-0000-0000-000000000013', 'Secretaria', 'secretaria', 60)
ON CONFLICT (id) DO NOTHING;

-- Tutoriais
INSERT INTO public.tutoriais (id, category_id, title, short_description, content, order_index) VALUES

-- ========== COMUNICAÇÃO E WHATSAPP ==========
('b2000000-0000-0000-0000-000000000021', 'a1000000-0000-0000-0000-000000000011',
 'Templates de WhatsApp',
 'Configure as mensagens usadas nos botões de contato via WhatsApp em várias telas do sistema.',
 '<h3>O que são os templates de WhatsApp?</h3><p>O sistema exibe botões <strong>WhatsApp</strong> em telas como Inadimplência, Alunos, Riscos de Cancelamento, Pacientes e Consultas. Ao clicar, o WhatsApp abre com uma mensagem já preenchida. Os <strong>templates</strong> são os textos dessas mensagens, que você pode personalizar.</p><h3>Onde configurar</h3><p>Vá em <strong>Configurações da Escola</strong> (Secretaria Acadêmica ou Gestão → Documentos → Configurações da Escola) e role até a seção <strong>Templates de WhatsApp</strong>.</p><h3>Placeholders disponíveis</h3><p>Use as variáveis entre chaves duplas para preencher automaticamente com os dados do aluno ou paciente:</p><ul><li><code>{{nome}}</code> — Nome da pessoa</li><li><code>{{valor}}</code> — Valor (ex.: total devido, parcela)</li><li><code>{{curso}}</code> — Nome do curso</li><li><code>{{data}}</code> — Data formatada (ex.: consulta, vencimento)</li></ul><h3>Templates disponíveis</h3><ul><li><strong>inadimplencia</strong> — Cobrança de parcelas em atraso (Inadimplência, Dashboard Financeiro)</li><li><strong>lembrete_parcela</strong> — Lembrete de parcela a vencer</li><li><strong>aluno_recado</strong> — Recado geral para alunos (Gestão → Alunos)</li><li><strong>risco_cancelamento</strong> — Aluno em risco de cancelar (Riscos de Cancelamento)</li><li><strong>paciente_consulta</strong> — Lembrete de consulta (Secretaria → Consultas)</li><li><strong>paciente_geral</strong> — Contato geral com paciente (Secretaria → Pacientes)</li></ul><h3>Onde aparecem os botões</h3><p>Os botões WhatsApp aparecem apenas quando o aluno ou paciente tem <strong>telefone cadastrado</strong>. Se não houver telefone, o botão não é exibido.</p><p><strong>Telas com botão WhatsApp:</strong></p><ul><li>Financeiro → Inadimplência</li><li>Financeiro → Dashboard (Top inadimplentes)</li><li>Gestão → Alunos</li><li>Gestão → Riscos de Cancelamento</li><li>Secretaria → Pacientes</li><li>Secretaria → Consultas</li></ul><h3>Migration necessária</h3><p>Se a coluna <code>whatsapp_templates</code> ainda não existir na tabela <code>school_settings</code>, execute o arquivo <code>supabase-whatsapp-templates.sql</code> no Supabase antes de usar.</p>',
 10),

('b2000000-0000-0000-0000-000000000022', 'a1000000-0000-0000-0000-000000000011',
 'Canais de contato (Fale Conosco)',
 'Configure os canais de contato que aparecem no portal do aluno.',
 '<p>Em <strong>Configurações da Escola</strong> → seção <strong>Contato com a escola · Fale Conosco</strong>, você define os canais que aparecem no menu "Fale Conosco" do portal do aluno.</p><p>Cada canal tem:</p><ul><li><strong>Tipo</strong> — Ex.: Suporte, Secretaria, Financeiro</li><li><strong>Telefone (WhatsApp)</strong> — Número com DDD</li><li><strong>Mensagem padrão</strong> — Texto que já vem preenchido ao abrir o WhatsApp</li></ul><p>O aluno clica no canal e o WhatsApp abre com a mensagem pronta. Ele só precisa enviar.</p>',
 20),

-- ========== FINANCEIRO E COBRANÇAS ==========
('b2000000-0000-0000-0000-000000000023', 'a1000000-0000-0000-0000-000000000012',
 'Configuração do módulo financeiro',
 'Variáveis de ambiente e integrações: Resend, Mercado Pago, Supabase.',
 '<p>O módulo financeiro usa integrações externas. Configure as variáveis no Vercel (ou no seu provedor de hospedagem):</p><h4>1. Recibo por e-mail (Resend)</h4><ul><li><strong>RESEND_API_KEY</strong> — Chave da API Resend para envio de recibos por e-mail</li><li>O e-mail do remetente é definido em <strong>Notificadores</strong> (campo "E-mail do remetente")</li></ul><h4>2. Mercado Pago (PIX e Boleto)</h4><ul><li><strong>MP_ACCESS_TOKEN</strong> — Token de produção do Mercado Pago</li><li>Necessário para gerar cobranças PIX e boletos</li></ul><h4>3. Notificações automáticas</h4><ul><li><strong>VITE_NOTIFICATION_CRON_SECRET</strong> — Mesmo valor do <code>NOTIFICATION_CRON_SECRET</code> da Edge Function do Supabase</li><li>Usado para enviar lembretes de parcelas por e-mail (botão em Inadimplência)</li></ul><p>Consulte o arquivo <code>docs/CONFIGURACAO-FINANCEIRO.md</code> no projeto para detalhes completos.</p>',
 10),

('b2000000-0000-0000-0000-000000000024', 'a1000000-0000-0000-0000-000000000012',
 'Inadimplência e cobrança',
 'Relatório de inadimplentes, exportar CSV e enviar lembretes.',
 '<p>Em <strong>Financeiro → Inadimplência</strong> você vê a lista de alunos com parcelas em atraso.</p><p><strong>Recursos:</strong></p><ul><li><strong>Filtros</strong> — Por curso, faixa de dias em atraso (30+, 60+, 90+), busca por nome ou e-mail</li><li><strong>Botão WhatsApp</strong> — Envia mensagem de cobrança pré-preenchida (configure o texto em Configurações da Escola → Templates de WhatsApp)</li><li><strong>Exportar CSV</strong> — Exporta a lista para planilha</li><li><strong>Enviar lembretes por e-mail</strong> — Dispara os avisos configurados em Notificadores (requer <code>VITE_NOTIFICATION_CRON_SECRET</code> no .env)</li></ul><p>O Dashboard Financeiro também exibe os Top 10 inadimplentes com botão WhatsApp.</p>',
 20),

('b2000000-0000-0000-0000-000000000025', 'a1000000-0000-0000-0000-000000000012',
 'Ajustar valor de parcela e dar descontos',
 'Altere o valor de uma parcela ou aplique desconto em toda a matrícula.',
 '<h3>Onde fica</h3><p>Em <strong>Financeiro → Alunos</strong>: clique em um aluno para ver as parcelas. Você verá os botões <strong>Ajustar valor</strong> e <strong>Editar desconto da matrícula</strong>.</p><h3>Desconto em todas as parcelas</h3><p>Use <strong>Editar desconto da matrícula</strong> para alterar o valor cheio e o valor com desconto. O desconto será aplicado a todas as parcelas da matrícula.</p><h3>Ajustar uma parcela específica</h3><p>Use <strong>Ajustar valor</strong> em uma parcela pendente ou em atraso para alterar apenas aquela parcela (valor e/ou data). Ideal para renegociação ou desconto pontual.</p><h3>Tabela necessária</h3><p>Para "Ajustar valor" funcionar, execute <code>supabase-parcela-overrides.sql</code> no Supabase (cria a tabela <code>enrollment_parcela_overrides</code>).</p>',
 30),

-- ========== SECRETARIA ==========
('b2000000-0000-0000-0000-000000000026', 'a1000000-0000-0000-0000-000000000013',
 'Pacientes e consultas',
 'Cadastro de pacientes, agendamento e lembretes por WhatsApp.',
 '<p>No módulo <strong>Secretaria</strong> você gerencia pacientes e consultas.</p><p><strong>Pacientes:</strong> cadastre nome, documento, telefone e e-mail. O telefone é usado para o botão WhatsApp (template "Contato paciente").</p><p><strong>Consultas:</strong> agende consultas vinculadas a pacientes e profissionais. Na lista de consultas, cada linha tem um botão <strong>WhatsApp</strong> que envia um lembrete com a data e horário da consulta (template "Lembrete de consulta").</p><p>O botão WhatsApp só aparece quando o paciente tem telefone cadastrado.</p>',
 10),

('b2000000-0000-0000-0000-000000000027', 'a1000000-0000-0000-0000-000000000013',
 'Caixa e caixa cofre',
 'Abertura, fechamento e transferências entre caixa e cofre.',
 '<p>O módulo de caixa permite controlar entradas e saídas, abrir e fechar sessões, e transferir valores entre <strong>Caixa</strong> e <strong>Caixa Cofre</strong>.</p><p>Use o menu da Secretaria para alternar entre as telas. As movimentações de consultas podem ser registradas automaticamente ao marcar o pagamento como pago.</p>',
 20)
ON CONFLICT (id) DO NOTHING;
