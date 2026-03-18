# Importação de Frequência - Cromoterapia

## Arquivo gerado
`import-frequencia-cromoterapia.csv`

## Formato das colunas
| Coluna | Descrição |
|--------|-----------|
| aluno | Nome completo do aluno |
| status | presente, ausente, justificado ou atrasado |
| data_aula | Data no formato YYYY-MM-DD |
| horario | Horário da aula (ex: 19:00-22:30) |
| professor | Nome do professor |
| disciplina | Nome da disciplina |
| turma | Nome completo da turma |
| curso | Nome do curso (opcional; se ausente, usa a primeira parte da turma) |

## Mapeamento de status (origem → sistema)
- **Presente** → presente
- **Falta** → ausente
- **Reposição realizada** → justificado
- **Sem status** (ex: LUCINEIDE em algumas datas) → ausente

## Observações
1. **11/03/2025**: O professor "Online" no dado original foi alterado para "Renata Teixeira da Silva" (mesma professora das demais aulas).
2. **25/02**: Havia dois blocos de alunos no original; foi mantido o bloco completo (ADRIANA até VIVIANE).
3. **18/02**: Os alunos ADRIANA, Andreia e ARACELI não constavam no bloco original; não foram incluídos.

## Para importar
1. Acesse **Staff** → **Frequência**
2. Clique em **"📥 Importar Frequência por CSV"** para expandir a seção
3. Selecione o arquivo `import-frequencia-cromoterapia.csv`
4. Verifique o preview: alunos encontrados (✓ verde = exato, ✓ amarelo = normalizado), erros em vermelho
5. Marque as opções: criar curso, turma, disciplina e professor se não existirem
6. Clique em **Importar**

### Matching de alunos
- **Exato**: nome idêntico ao cadastrado
- **Normalizado**: remove acentos e caracteres especiais para encontrar variações. Trata também corrupções de encoding (ex: "Édson" importado como "Fëdson" quando UTF-8 é lido como Latin-1). Caracteres como ë, ®, © são convertidos para facilitar o match.

### Criar aulas na agenda
Se marcado, cria um evento (aula) para cada data+horário único do CSV. O horário no CSV (ex: 19:00-22:30) é usado para start_time e end_time do evento. **Não cria aula duplicada**: se já existir evento com mesma data, horário, turma e disciplina, usa o existente.

### Vínculo aluno-turma (matrícula)
O importador **vincula automaticamente** cada aluno ao Curso > Turma > Disciplina antes de lançar as frequências. Cria/atualiza:
- `student_enrollments` (matrícula)
- `students` (course_ids, turma_ids, enrollments_extra, course_id, turma_id)
- `users` (course_id, turma_id para exibição no portal)
