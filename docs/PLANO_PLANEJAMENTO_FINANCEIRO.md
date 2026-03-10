# Plano de ação: Planejamento Financeiro (revisado)

## Objetivo
Criar o item **"Planejamento Financeiro"** no menu da Gestão, que **lê** os Planejamentos existentes (sem alterá-los) e calcula valores por aula. O valor padrão é **valor da modalidade do professor × nº de aulas**. Em **qualquer** planejamento o usuário pode optar por **usar valor diferenciado** (valor manual); esse dado fica em **outra tabela**, separada do planejamento original. Assim: o que muda no Planejamento original reflete aqui; o que muda no Planejamento Financeiro **nunca** altera o Planejamento original.

---

## Premissas
- **Diferenciado não é modalidade de aula.** As modalidades continuam só: Presencial, Online, Híbrido. O planejamento original **não** ganha nova modalidade nem coluna.
- O **Planejamento Financeiro** é uma **camada à parte**: usa os mesmos planejamentos (leitura), mas os **valores customizados** (“valor diferenciado”) ficam em uma **tabela própria**, vinculada ao id do planejamento.
- **Sincronização:** tudo que vier do planejamento (título, professor, modalidade, nº de aulas, etc.) vem da tabela `planning_lessons`. Alterações no Planejamento original (incluindo modalidade) refletem automaticamente aqui. Alterações feitas na tela Planejamento Financeiro (valor diferenciado) **só** gravam na tabela de financeiro; o `planning_lessons` não é escrito por essa tela.

---

## 1. Banco de dados (Supabase)

### 1.1 Tabela `teachers`
Apenas **três** valores por aula (uma por modalidade de aula):

| Coluna                  | Tipo         | Descrição                |
|-------------------------|--------------|--------------------------|
| valor_aula_presencial   | NUMERIC(10,2)| Valor da aula presencial |
| valor_aula_online       | NUMERIC(10,2)| Valor da aula online     |
| valor_aula_hibrido      | NUMERIC(10,2)| Valor da aula híbrida    |

- Valores opcionais (NULL = 0,00 no cálculo).
- **Não** existe “valor_aula_diferenciado” no professor: “valor diferenciado” = valor manual por item na tela financeira.

### 1.2 Tabela `planning_lessons`
- **Nenhuma alteração.** Modalidade continua apenas presencial, online, hibrido. Não adicionamos coluna de valor nem de “diferenciado” aqui.

### 1.3 Nova tabela `planning_lesson_finance` (só a parte financeira)
Guarda **apenas** o vínculo com o planejamento e o valor customizado (quando o usuário escolhe “valor diferenciado” para aquele item).

| Coluna             | Tipo         | Descrição |
|--------------------|--------------|-----------|
| planning_lesson_id | UUID/TEXT PK | FK para `planning_lessons.id` |
| valor_override     | NUMERIC(10,2)| Valor manual (valor diferenciado). Quando preenchido, o cálculo usa este valor em vez de (valor_modalidade × nº aulas). |

- **Regra:** se existir linha em `planning_lesson_finance` com `valor_override` preenchido para aquele `planning_lesson_id`, usamos esse valor (e exibimos como “Valor diferenciado” ou “Valor customizado” na UI). Caso contrário, usamos o valor do professor pela modalidade do planejamento × nº de aulas.
- Assim: planejamento original e financeiro ficam **juntos** (mesma lista, mesmos dados de aula) e **separados** (valores manuais só na tabela de financeiro).

---

## 2. Regra de cálculo (backend/serviço)

- Para cada planejamento com professor selecionado:
  - **Nº de aulas:** `repetitions ?? 1`
  - **Valor automático (por modalidade do planejamento):**
    - presencial → `teacher.valor_aula_presencial ?? 0`
    - online → `teacher.valor_aula_online ?? 0`
    - hibrido → `teacher.valor_aula_hibrido ?? 0`
  - **Valor usado:** se existir `planning_lesson_finance.valor_override` para esse planejamento → usar esse valor (unitário); senão → usar o valor automático da modalidade.
  - **Valor total:** valor unitário usado × nº de aulas

Ou seja: **qualquer** planejamento pode ter “valor diferenciado”; não depende de modalidade. Só depende de haver registro em `planning_lesson_finance` com `valor_override` preenchido.

---

## 3. Cadastro dos valores do professor
- Em **Gestão → Professores**, na edição do professor: bloco **“Valores por aula”** com **três** campos: Presencial (R$), Online (R$), Híbrido (R$). Persistir em `teachers`.
- O Planejamento Financeiro só **lê** esses valores e aplica a regra acima.

---

## 4. Planejamento original
- **Nenhuma mudança** de modalidade (sem “Diferenciado”) e **nenhuma** coluna nova em `planning_lessons`. Tudo que alterar no Planejamento original (incluindo modalidade) continua refletindo no Planejamento Financeiro porque este apenas lê dali.

---

## 5. Menu e tela “Planejamento Financeiro”

### 5.1 Menu e rota
- Item **“Planejamento Financeiro”** no menu da Gestão (ex.: após “Planejamento”), rota `/gestao/planejamento-financeiro`.

### 5.2 Página PlanejamentoFinanceiroPage
- **Fonte dos dados de aula:** somente **leitura** em `planning_lessons` (e professores). Lista: planejamentos com professor selecionado (ex.: status `professor_selecionado` ou `concluido`).
- Colunas (exemplo): Título / Disciplina / Turma, Professor, Modalidade (Presencial, Online ou Híbrido), Nº de aulas, Valor unitário, Valor total.
- **Valor unitário / total:**
  - Por padrão: calculado pela modalidade do planejamento (valor do professor × nº aulas). Exibido como somente leitura.
  - **Para qualquer linha:** opção **“Usar valor diferenciado”** (ou “Valor customizado”): ao marcar/ativar, exibe campo editável (R$) e grava em `planning_lesson_finance.valor_override`. Quando há valor override, o valor total passa a ser (valor_override × nº aulas) e a interface pode mostrar um rótulo tipo “Diferenciado” ou “Customizado” para deixar claro que aquele item não usa mais o valor automático da modalidade.
- **Não** escrever em `planning_lessons`. Toda alteração feita nesta tela é apenas na tabela `planning_lesson_finance` (e, se necessário, leitura de `teachers` para exibir/calcular).
- Totalizadores: por professor e/ou total geral (soma dos “Valor total” já considerando override quando houver).

---

## 6. Ordem de implementação sugerida

1. **Supabase:** em `teachers`, adicionar as três colunas de valor (presencial, online, hibrido). Criar a tabela `planning_lesson_finance` (planning_lesson_id, valor_override). **Não** alterar `planning_lessons`.
2. **Tipos e serviço:** atualizar TeacherItem com os três valores; criar tipo e funções para `planning_lesson_finance` (buscar override por planning_lesson_id, salvar/atualizar valor_override).
3. **Gestão → Professores:** bloco “Valores por aula” (Presencial, Online, Híbrido) na edição do professor.
4. **Página Planejamento Financeiro:** listagem a partir de `planning_lessons` (leitura), cálculo (valor modalidade × nº aulas ou valor_override quando existir), opção “Usar valor diferenciado” com campo editável por item, persistência só em `planning_lesson_finance`, totais.
5. **Menu e rota:** item “Planejamento Financeiro” e rota `/gestao/planejamento-financeiro`.

---

## 7. Resumo para aprovação

| Item | Descrição |
|------|-----------|
| Diferenciado | **Não** é modalidade de aula. É a opção de **usar valor manual** para aquele planejamento na tela Planejamento Financeiro. |
| Professor | Apenas **três** valores: Presencial, Online, Híbrido (em Gestão → Professores). |
| Planejamento original | **Inalterado.** Sem nova modalidade, sem coluna de valor. |
| Tabela nova | `planning_lesson_finance` (planning_lesson_id, valor_override). Só guarda valor customizado por planejamento. |
| Regra | Valor = valor da modalidade do professor × nº aulas; **ou** valor_override (quando o usuário define “valor diferenciado” para aquele item). |
| Separação | Alterações no Planejamento original refletem aqui; alterações no Planejamento Financeiro **não** alteram o planejamento original. |
| UI | Em **qualquer** linha da lista é possível ativar “Valor diferenciado” e editar o valor; isso grava só em `planning_lesson_finance`. |

Se estiver de acordo, posso seguir para a implementação nessa ordem.
