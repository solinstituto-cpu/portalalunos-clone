-- =============================================================================
-- Importar CONTEÚDO PROGRAMÁTICO como descrição da disciplina
-- =============================================================================
-- O conteúdo programático de cada disciplina deve ir no campo "description" da
-- tabela disciplinas.
--
-- Como não é possível ler arquivos Word (.docx) diretamente no SQL:
-- 1) Copie o texto do Word e cole abaixo em cada UPDATE, OU
-- 2) Salve do Word como .txt e use o script (veja scripts/word-conteudo-to-sql.js):
--    node scripts/word-conteudo-to-sql.js conteudo-programatico.txt > update.sql
--
-- IMPORTANTE: No SQL, aspas simples dentro do texto devem ser duplicadas:
--   Ex: "O aluno deverá..." vira 'O aluno deverá...'
--   Ex: "Avaliação do aluno's trabalho" vira 'Avaliação do aluno''s trabalho'
-- =============================================================================

-- Exemplo 1: Atualizar pelo NOME exato da disciplina
-- UPDATE disciplinas
-- SET description = 'Aqui você cola o conteúdo programático completo da disciplina. Pode ter várias linhas e parágrafos. Lembre de duplicar aspas simples: exemplo''s.'
-- WHERE name = 'Nome Exato da Disciplina';

-- Exemplo 2: Atualizar pelo ID da disciplina (mais seguro se houver nomes parecidos)
-- Primeiro descubra o ID: SELECT id, name FROM disciplinas ORDER BY name;
-- UPDATE disciplinas
-- SET description = 'Conteúdo programático...'
-- WHERE id = 'uuid-da-disciplina-aqui';

-- Exemplo 3: Várias disciplinas (descomente e preencha)
/*
UPDATE disciplinas SET description = 'Conteúdo programático da disciplina 1...' WHERE name = 'Introdução à Acupuntura';
UPDATE disciplinas SET description = 'Conteúdo programático da disciplina 2...' WHERE name = 'Anatomia';
UPDATE disciplinas SET description = 'Conteúdo programático da disciplina 3...' WHERE name = 'Fisiologia';
*/

-- =============================================================================
-- Listar disciplinas atuais (para copiar os nomes exatos)
-- =============================================================================
-- SELECT id, name, LEFT(description, 80) AS description_preview
-- FROM disciplinas
-- ORDER BY name;
