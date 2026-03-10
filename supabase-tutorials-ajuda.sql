-- Central de Ajuda / Tutoriais
-- Execute no SQL Editor do Supabase

-- Tabela de categorias
CREATE TABLE IF NOT EXISTS public.tutorial_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Tabela de tutoriais
CREATE TABLE IF NOT EXISTS public.tutoriais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.tutorial_categories(id) ON DELETE CASCADE,
  title text NOT NULL,
  short_description text,
  content text NOT NULL DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tutoriais_category ON public.tutoriais(category_id);
CREATE INDEX IF NOT EXISTS idx_tutorial_categories_order ON public.tutorial_categories(order_index);
CREATE INDEX IF NOT EXISTS idx_tutoriais_order ON public.tutoriais(category_id, order_index);

-- RLS: leitura para todos autenticados; escrita apenas service_role ou policy específica
ALTER TABLE public.tutorial_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutoriais ENABLE ROW LEVEL SECURITY;

-- Políticas: leitura para todos (anon); escrita para anon (controle de admin é no frontend)
CREATE POLICY "Leitura categorias" ON public.tutorial_categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Leitura tutoriais" ON public.tutoriais FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Inserir categorias" ON public.tutorial_categories FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Atualizar categorias" ON public.tutorial_categories FOR UPDATE TO anon, authenticated USING (true);
CREATE POLICY "Excluir categorias" ON public.tutorial_categories FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "Inserir tutoriais" ON public.tutoriais FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Atualizar tutoriais" ON public.tutoriais FOR UPDATE TO anon, authenticated USING (true);
CREATE POLICY "Excluir tutoriais" ON public.tutoriais FOR DELETE TO anon, authenticated USING (true);

-- Seed: categorias iniciais
INSERT INTO public.tutorial_categories (id, name, slug, order_index) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'Gestão de usuários e alunos', 'usuarios-alunos', 10),
  ('a1000000-0000-0000-0000-000000000002', 'Cursos, disciplinas e turmas', 'cursos-disciplinas-turmas', 20),
  ('a1000000-0000-0000-0000-000000000003', 'Agenda e frequência', 'agenda-frequencia', 30),
  ('a1000000-0000-0000-0000-000000000004', 'Notificações por e-mail', 'notificadores', 40),
  ('a1000000-0000-0000-0000-000000000005', 'Relatórios e documentos', 'relatorios-documentos', 50)
ON CONFLICT (id) DO NOTHING;

-- Seed: tutoriais iniciais (conteúdo em HTML simples)
INSERT INTO public.tutoriais (id, category_id, title, short_description, content, order_index) VALUES
  ('b2000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
   'Como gerenciar usuários',
   'Crie, edite e exclua usuários do sistema e defina perfis (Administrador, Coordenador, Professor, Aluno, etc.).',
   '<p>No menu <strong>Usuários</strong> você pode cadastrar todos os profissionais e alunos que acessam o sistema.</p><p><strong>Para adicionar um usuário:</strong></p><ol><li>Clique em "Novo usuário" (ou similar).</li><li>Preencha nome, e-mail e senha.</li><li>Escolha o <strong>Perfil/Cargo</strong> (Administrador, Coordenador, Funcionário, Professor, Aluno).</li><li>Para alunos, preencha a data de nascimento (usada pelo notificador de aniversário) e as matrículas (curso, turma, disciplinas).</li><li>Salve.</li></ol><p><strong>Para editar:</strong> clique no usuário na lista e altere os campos desejados. Você pode alterar foto, telefone, data de nascimento e ativar/desativar o usuário.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
   'Como gerenciar alunos',
   'Importe, vincule matrículas e acompanhe os dados dos alunos.',
   '<p>O menu <strong>Alunos</strong> concentra a visão dos alunos e suas matrículas.</p><p>Você pode filtrar por curso, turma e buscar por nome ou e-mail. Ao clicar em um aluno, abre o cadastro completo (igual ao de Usuários quando o perfil é Aluno).</p><p><strong>Dica:</strong> use <strong>Importar Alunos</strong> para cadastrar vários alunos de uma vez via planilha.</p>',
   20),
  ('b2000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000002',
   'Cursos e disciplinas',
   'Configure os cursos da escola e as disciplinas de cada um.',
   '<p><strong>Cursos:</strong> cadastre os cursos oferecidos (nome, descrição, duração). Você pode definir uma cor para cada curso (usada na agenda).</p><p><strong>Disciplinas:</strong> cadastre as disciplinas e vincule ao curso. Defina carga horária e semestre quando fizer sentido.</p><p>Depois de criar cursos e disciplinas, você poderá montar <strong>Turmas</strong> e associar alunos a elas.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000002',
   'Turmas',
   'Crie turmas, vincule disciplinas e alunos.',
   '<p>Em <strong>Turmas</strong> você cria as turmas (ex.: "1º Ano - Manhã"), associa ao curso e às disciplinas, define turno e datas de início e término.</p><p>Os alunos são vinculados às turmas pelas <strong>Matrículas</strong> no cadastro do usuário/aluno (curso + turma + disciplinas).</p>',
   20),
  ('b2000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000003',
   'Agenda',
   'Organize eventos, aulas e compromissos no calendário.',
   '<p>Na <strong>Agenda</strong> você visualiza e cria eventos por data. É possível filtrar por turma, sala e tipo de evento.</p><p>Use a agenda para marcar aulas, reuniões e outros compromissos. Os eventos podem ser vinculados a turmas e salas cadastradas.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003',
   'Frequência',
   'Registre presenças e faltas dos alunos.',
   '<p>No menu <strong>Frequência</strong> você registra a presença ou falta dos alunos nas aulas/eventos.</p><p>O sistema usa esses dados para o <strong>Notificador de frequência</strong>: quando um aluno ultrapassa um número de faltas (ex.: mais de 3), um e-mail pode ser enviado automaticamente, se o aviso estiver ativo em Notificadores.</p>',
   20),
  ('b2000000-0000-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000004',
   'Notificadores por e-mail',
   'Configure aniversários, avisos de frequência e feriados/férias.',
   '<p>Em <strong>Notificadores</strong> você configura os e-mails automáticos:</p><ul><li><strong>Aniversário:</strong> envia um e-mail no dia do aniversário do aluno (use a data de nascimento no cadastro).</li><li><strong>Frequência:</strong> envia quando o aluno ultrapassa X faltas (ex.: mais de 3).</li><li><strong>Feriados e férias:</strong> envia um aviso antecipado com base nos eventos cadastrados em Férias e Feriados.</li></ul><p>Configure o <strong>e-mail do remetente</strong> (ex.: noreply@seudominio.com.br) e ative os avisos desejados. Para envio automático uma vez por dia, configure um Cron no HostGator (ou outro serviço) chamando a URL da Edge Function com o header X-Cron-Secret.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000005',
   'Relatórios',
   'Exporte relatórios de disciplinas, frequência e outros.',
   '<p>Na aba <strong>Relatórios</strong> você pode gerar e exportar relatórios (ex.: por disciplinas, frequência) em CSV ou visualizar na tela.</p><p>Use os filtros disponíveis em cada relatório antes de exportar.</p>',
   10),
  ('b2000000-0000-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000005',
   'Documentos',
   'Modelos de contrato, configuração da escola e dados para documentos.',
   '<p>O módulo <strong>Documentos</strong> reúne configurações e modelos usados nos documentos da escola (contrato, carteirinha, etc.).</p><p>Você pode configurar os dados da escola, modelos de contrato e gerar documentos com os dados dos alunos.</p>',
   20)
ON CONFLICT (id) DO NOTHING;
