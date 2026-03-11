# Migração de alunos a partir de planilha CSV

## Formato do CSV

O arquivo deve ter **cabeçalho** e as colunas abaixo (na ordem). O separador é vírgula e os campos podem estar entre aspas.

| Coluna                | Uso |
|-----------------------|-----|
| Nome                  | Nome completo do aluno |
| E-mail                | E-mail (obrigatório para login). Se vazio, será gerado `cpf_XXXXXXXXXXX@migracao.sol.local` usando o CPF |
| CPF                   | CPF (formato 000.000.000-00) |
| Data de Nascimento    | Formato DD/MM/AAAA ou DD/MM/AA |
| Telefone Móvel        | Telefone/celular |
| CPF/CNPJ Responsáveis| Não usado na migração (pode ficar vazio) |
| Endereço              | Endereço completo (rua, número, bairro, cidade, UF, CEP) |
| Status                | Ex.: "Ativo" → será mapeado para `active` |

## Senha inicial

Todos os usuários importados recebem a senha: **Sol2026!**

(Combine com o fluxo de “primeiro acesso” se quiser que o aluno troque pela senha com CPF depois.)

## Como gerar o SQL

1. Salve a planilha como **CSV** (no Excel: “Salvar como” → “CSV (delimitado por vírgulas)”). Use encoding UTF-8 se possível.

2. No terminal, na pasta do projeto:

```bash
node scripts/migrate-alunos-csv-to-sql.js caminho/para/planilha.csv > migracao-alunos.sql
```

3. (Opcional) Se você já tem um **curso** e uma **turma** no Supabase e quer vincular todos os alunos a eles, passe os UUIDs:

```bash
node scripts/migrate-alunos-csv-to-sql.js planilha.csv --course-id "UUID-DO-CURSO" --turma-id "UUID-DA-TURMA" > migracao-alunos.sql
```

Os UUIDs você encontra no Supabase em **Table Editor** → tabelas `courses` e `turmas`.

4. Abra o arquivo `migracao-alunos.sql` no **SQL Editor** do Supabase e execute. Se der erro de tamanho, execute em partes (divida o CSV e rode o script para cada parte).

## O que o script faz

- Cria uma tabela temporária com os dados do CSV.
- Para cada linha, **os mesmos dados vão certinho para as duas tabelas**:
  - **users**: se o e-mail ainda não existir, insere (email, name, password=CPF só números, role=`student`, status, phone, cpf, birth_date, address, **materials_access=TRUE**, materials_block_message=NULL). Se o usuário já existir, atualiza **materials_access=TRUE** e materials_block_message=NULL.
  - **students**: insere ou atualiza com o mesmo name, email, phone, cpf, birth_date, address e status; id=user_id=id do user; **materials_access=TRUE**, materials_block_message=NULL; e, se informados, course_id/turma_id, course_ids, turma_ids, enrollments_extra, enrollment_date=CURRENT_DATE.
- Assim, **todos** ficam com **materials_access = TRUE** em **users** e em **students**.

**Requisito:** A tabela `users` deve ter as colunas `phone` (text), `materials_access` (boolean) e `materials_block_message` (text). Se não tiver, execute no Supabase:

```sql
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS materials_access boolean DEFAULT true;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS materials_block_message text;
```

**Status em `students`:** O script grava `ativo`/`inativo` na tabela `students` para respeitar a constraint `students_status_check` do Supabase (que costuma aceitar apenas esses valores). Na tabela `users` continua sendo usado `active`.

### Colunas na tabela `students` (alinhamento com o banco)

| Coluna na tabela `students` | Preenchida pela migração | Origem / valor |
|-----------------------------|--------------------------|----------------|
| id, user_id                 | Sim                      | Mesmo UUID do usuário em `users` |
| name, email, phone, cpf     | Sim                      | CSV: Nome, E-mail, Telefone Móvel, CPF |
| birth_date, address        | Sim                      | CSV: Data de Nascimento, Endereço |
| course_id, turma_id        | Sim (se passar --course-id/--turma-id) | Argumentos ou NULL |
| course_ids, turma_ids      | Sim                      | Array com o UUID do curso/turma ou `{}` |
| enrollments_extra          | Sim                      | `[]` ou um objeto por matrícula com `disciplina_ids` |
| status                     | Sim                      | `active` (mapeado do CSV "Ativo") |
| enrollment_date            | Sim                      | `CURRENT_DATE` |
| materials_access           | Sim                      | `TRUE` |
| materials_block_message    | Sim                      | `NULL` |
| photo_url, num_parcelas    | Não                      | NULL (default do banco) |
| valor_sem_desconto, valor_com_desconto | Não | NULL |
| data_vencimento, vendido_por | Não                    | NULL |
| finance_course_id          | Não                      | NULL |
| enrolled_disciplinas       | Não                      | Default do banco (ex.: `{}`) |
| created_at, updated_at      | Não                      | Default do banco |

Linhas **sem nome** ou **sem e-mail e sem CPF** são ignoradas.

## Regras importantes

- **E-mail único**: não pode haver dois usuários com o mesmo e-mail. Duplicatas no CSV (mesmo e-mail) resultam em atualização do registro existente em `students`.
- **Role**: todos entram como `student` (exibido como “aluno” no portal).
- **Curso/turma**: se não passar `--course-id` e `--turma-id`, os alunos são criados sem vínculo com curso/turma; você pode associar depois pela tela de usuários ou por outro script.

## Exemplo de CSV (cabeçalho + 1 linha)

```csv
"Nome","E-mail","CPF"," Data de Nascimento ","Telefone Móvel","CPF/CNPJ Responsáveis","Endereço","Status"
"Maria Silva","maria@email.com","123.456.789-00","01/01/1990","(11) 99999-9999","","Rua Exemplo, 100 - São Paulo - SP - 01000-000"," Ativo "
```

Salve como `alunos.csv` e rode:

```bash
node scripts/migrate-alunos-csv-to-sql.js alunos.csv > migracao-alunos.sql
```

Depois execute `migracao-alunos.sql` no Supabase.
