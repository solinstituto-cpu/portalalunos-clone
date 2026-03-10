-- Tutoriais para cada item do menu da Gestão
-- Execute este arquivo DEPOIS de ter executado supabase-tutorials-ajuda.sql (tabelas e seed inicial)
-- No SQL Editor do Supabase: copie e cole todo o conteúdo abaixo e execute (Run)

-- Novas categorias
INSERT INTO public.tutorial_categories (id, name, slug, order_index) VALUES
  ('a1000000-0000-0000-0000-000000000006', 'Professores e salas', 'professores-salas', 22),
  ('a1000000-0000-0000-0000-000000000007', 'Planejamento de aulas', 'planejamento', 32),
  ('a1000000-0000-0000-0000-000000000008', 'Férias e feriados', 'ferias-feriados', 33),
  ('a1000000-0000-0000-0000-000000000009', 'Materiais e provas', 'materiais-provas', 42),
  ('a1000000-0000-0000-0000-000000000010', 'Recados', 'recados', 44)
ON CONFLICT (id) DO NOTHING;

-- Tutoriais: um para cada item do menu
INSERT INTO public.tutoriais (id, category_id, title, short_description, content, order_index) VALUES

-- INÍCIO (Dashboard)
('b2000000-0000-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000001',
 'Início — Dashboard da gestão',
 'Visão geral e atalhos do painel de gestão.',
 '<p>O <strong>Início</strong> é a tela inicial após o login na gestão. Nela você vê um resumo do sistema e atalhos rápidos para as principais áreas.</p><p><strong>O que você pode fazer:</strong></p><ul><li>Acessar rapidamente os módulos pelo menu lateral (Usuários, Alunos, Cursos, Agenda, etc.).</li><li>Visualizar informações gerais da escola, quando disponíveis.</li><li>Usar o menu superior ou lateral para navegar para qualquer seção.</li></ul><p><strong>Dica:</strong> guarde o <strong>Início</strong> como ponto de partida e use o menu à esquerda para ir direto ao que precisa.</p>',
 5),

-- IMPORTAR ALUNOS
('b2000000-0000-0000-0000-000000000011', 'a1000000-0000-0000-0000-000000000001',
 'Importar alunos em lote',
 'Cadastre vários alunos de uma vez usando planilha (CSV/Excel).',
 '<p>No menu <strong>Importar Alunos</strong> você cadastra muitos alunos de uma vez a partir de uma planilha.</p><p><strong>Passo a passo:</strong></p><ol><li>Prepare uma planilha com as colunas esperadas (nome, e-mail, telefone, curso, turma, etc.). Use o modelo ou instruções exibidos na própria tela de importação.</li><li>Clique em <strong>Selecionar arquivo</strong> ou arraste o arquivo (CSV ou Excel).</li><li>Confira o preview: verifique se as colunas foram reconhecidas e se os dados estão corretos.</li><li>Clique em <strong>Importar</strong>. O sistema criará os usuários/alunos e as matrículas conforme a planilha.</li></ol><p><strong>Atenção:</strong> e-mails duplicados podem ser ignorados ou atualizados, conforme a regra configurada. Confira sempre o resultado da importação na tela.</p>',
 25),

-- DISCIPLINAS (tutorial dedicado)
('b2000000-0000-0000-0000-000000000012', 'a1000000-0000-0000-0000-000000000002',
 'Disciplinas',
 'Cadastre as disciplinas e vincule aos cursos.',
 '<p>No menu <strong>Disciplinas</strong> você cadastra as matérias oferecidas pela escola e as associa aos cursos.</p><p><strong>Para adicionar uma disciplina:</strong></p><ol><li>Clique em novo ou em "Adicionar disciplina".</li><li>Informe o nome da disciplina e, se houver, carga horária e semestre.</li><li>Vincule ao <strong>curso</strong> ao qual ela pertence.</li><li>Salve.</li></ol><p>As disciplinas cadastradas aqui poderão ser usadas ao montar <strong>Turmas</strong> e ao definir as matrículas dos alunos (quais disciplinas cada um cursa).</p>',
 15),

-- PROFESSORES
('b2000000-0000-0000-0000-000000000013', 'a1000000-0000-0000-0000-000000000006',
 'Professores',
 'Cadastre e gerencie os professores da escola.',
 '<p>No menu <strong>Professores</strong> você mantém o cadastro dos professores que atuam na escola.</p><p><strong>O que fazer:</strong></p><ul><li><strong>Adicionar professor:</strong> informe nome, e-mail e dados de contato. O professor poderá acessar o sistema com o perfil "Professor" (se for criado como usuário em Usuários com esse perfil).</li><li><strong>Editar:</strong> altere dados de contato, disciplinas que leciona ou vínculos com turmas, conforme disponível na tela.</li><li><strong>Visualizar:</strong> use a lista para buscar e filtrar por nome ou disciplina.</li></ul><p>Manter os professores cadastrados permite associá-los às turmas, às aulas na Agenda e ao Planejamento.</p>',
 10),

-- SALAS
('b2000000-0000-0000-0000-000000000014', 'a1000000-0000-0000-0000-000000000006',
 'Salas',
 'Cadastre as salas e ambientes para eventos e aulas.',
 '<p>No menu <strong>Salas</strong> você cadastra os espaços físicos (salas de aula, auditórios, etc.) usados na escola.</p><p><strong>Para cadastrar uma sala:</strong></p><ol><li>Clique em adicionar sala ou similar.</li><li>Informe o nome da sala (ex.: "Sala 101", "Auditório").</li><li>Se houver, preencha capacidade ou observações.</li><li>Salve.</li></ol><p>As salas ficam disponíveis na <strong>Agenda</strong> e no <strong>Planejamento</strong> para você vincular aulas e eventos a um local.</p>',
 20),

-- PLANEJAMENTO
('b2000000-0000-0000-0000-000000000015', 'a1000000-0000-0000-0000-000000000007',
 'Planejamento de aulas',
 'Organize o planejamento por turma, disciplina e data.',
 '<p>No menu <strong>Planejamento</strong> você organiza o conteúdo e as aulas previstas por turma e disciplina.</p><p><strong>Como usar:</strong></p><ul><li>Selecione a <strong>turma</strong> e a <strong>disciplina</strong> (e o período, se existir).</li><li>Visualize o calendário ou a lista de aulas planejadas.</li><li><strong>Criar planejamento:</strong> escolha a data, associe à turma e à disciplina, e preencha o tema ou descrição da aula.</li><li>Edite ou exclua itens conforme a necessidade.</li></ul><p>O planejamento ajuda a manter o registro do que foi (ou será) trabalhado em cada turma.</p>',
 10),

-- FÉRIAS E FERIADOS
('b2000000-0000-0000-0000-000000000016', 'a1000000-0000-0000-0000-000000000008',
 'Férias e feriados',
 'Cadastre períodos de férias e feriados do calendário escolar.',
 '<p>No menu <strong>Férias e Feriados</strong> você registra os dias e períodos em que não há aula (feriados, recessos, férias).</p><p><strong>Para cadastrar:</strong></p><ol><li>Clique em adicionar ou novo evento.</li><li>Informe o <strong>nome</strong> (ex.: "Recesso de julho", "Feriado Nacional").</li><li>Defina a <strong>data de início</strong> e a <strong>data de término</strong>.</li><li>Se quiser, preencha uma descrição. Salve.</li></ol><p>Esses dados podem ser usados pela <strong>Agenda</strong> e pelo <strong>Notificador de feriados e férias</strong> (em Notificadores) para enviar avisos por e-mail aos alunos.</p>',
 10),

-- MATERIAIS
('b2000000-0000-0000-0000-000000000017', 'a1000000-0000-0000-0000-000000000009',
 'Materiais',
 'Cadastre e gerencie materiais por curso, disciplina e turma.',
 '<p>No menu <strong>Materiais</strong> você controla os materiais (arquivos, links, listas) disponíveis para os alunos.</p><p><strong>O que fazer:</strong></p><ul><li><strong>Adicionar material:</strong> informe título, tipo (arquivo, link, etc.), associe ao curso/disciplina/turma e faça o upload ou informe o link.</li><li><strong>Organizar:</strong> use filtros por curso, turma ou disciplina para encontrar e editar materiais.</li><li><strong>Controle de acesso:</strong> o sistema pode restringir a visualização por matrícula do aluno (conforme a regra do seu sistema).</li></ul><p>Os alunos veem os materiais liberados na área deles (portal do aluno).</p>',
 10),

-- PROVAS
('b2000000-0000-0000-0000-000000000018', 'a1000000-0000-0000-0000-000000000009',
 'Provas',
 'Cadastre provas e avaliações por turma e disciplina.',
 '<p>No menu <strong>Provas</strong> você registra as provas e avaliações aplicadas (ou previstas) por turma e disciplina.</p><p><strong>Como usar:</strong></p><ul><li><strong>Criar prova:</strong> informe a disciplina, a turma, a data (e o nome da avaliação, se houver).</li><li><strong>Lançar notas:</strong> quando disponível, use a tela de provas para lançar as notas dos alunos.</li><li><strong>Consultar:</strong> filtre por turma, disciplina ou período para ver o histórico de provas.</li></ul><p>Os alunos podem visualizar as provas e as notas na área do aluno, conforme a configuração do sistema.</p>',
 20),

-- RECADOS
('b2000000-0000-0000-0000-000000000019', 'a1000000-0000-0000-0000-000000000010',
 'Recados',
 'Envie e gerencie recados para alunos, turmas ou professores.',
 '<p>No menu <strong>Recados</strong> você envia avisos e mensagens para os usuários do sistema (alunos, turmas, professores).</p><p><strong>Para enviar um recado:</strong></p><ol><li>Clique em novo recado ou redigir.</li><li>Escolha o <strong>destinatário</strong>: turma, aluno específico, ou grupo (conforme as opções da tela).</li><li>Escreva o <strong>título</strong> e o <strong>texto</strong> do recado.</li><li>Envie. Os destinatários verão o recado na área de recados deles (aluno ou professor).</li></ol><p>Use recados para comunicados rápidos, lembretes de prova ou eventos e avisos gerais.</p>',

 10),

-- Como usar a Central de Ajuda
('b2000000-0000-0000-0000-000000000020', 'a1000000-0000-0000-0000-000000000005',
 'Como usar a Central de Ajuda',
 'Aprenda a navegar e, se for admin, a criar e editar tutoriais.',
 '<p>A <strong>Central de Ajuda</strong> (menu <strong>📚 Ajuda</strong>) reúne todos os tutoriais do sistema em categorias.</p><p><strong>Para quem só lê:</strong></p><ul><li>Use a lista de <strong>categorias</strong> à esquerda para escolher um tema (usuários, cursos, agenda, notificadores, etc.).</li><li>Clique em um <strong>tutorial</strong> na lista para abrir o conteúdo (texto, imagens e vídeos).</li><li>Use a <strong>busca</strong> para encontrar tutoriais pelo título ou descrição.</li><li>Clique em "Voltar à lista" para escolher outro tutorial.</li></ul><p><strong>Para administradores:</strong></p><ul><li>Você verá botões <strong>+ Nova categoria</strong> e <strong>+ Novo tutorial</strong>.</li><li>Em cada categoria e tutorial há opções de <strong>Editar</strong> e <strong>Excluir</strong>.</li><li>No conteúdo do tutorial você pode usar <strong>HTML</strong>: texto, imagens (<code>&lt;img src="URL"&gt;</code>) e vídeos (cole o <code>&lt;iframe&gt;</code> do YouTube ou Vimeo).</li></ul>',
 30)
ON CONFLICT (id) DO NOTHING;
