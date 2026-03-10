# Plano de ação: Gestor financeiro para alunos (portal Vercel)

## Objetivo
Criar um módulo financeiro **manual** que:
- Use os dados de **matrícula/contrato** já existentes (N° parcelas, valor com desconto, data 1ª parcela, etc.).
- Permita **dar baixa** nas parcelas (registrar pagamentos) sem integrar com banco/PIX.
- Mostre para o **aluno** o que já foi pago e o que está pendente/em atraso.
- Permita **importar baixas** via arquivo e **exportar** informações.
- Acesse o **banco de dados já existente** (Supabase com tabela `students`).

Escopo atual: **apenas portal Vercel**, sem geração automática de parcelas nem integração bancária/PIX (deixar para fase futura).

---

## Premissas
- Aluno tem **um curso** (ou usamos o primeiro curso/matrícula para fins de contrato).
- Os campos de **Valores do curso / Contrato** já preenchidos na matrícula (em Usuários/Alunos) são a fonte da verdade: `num_parcelas`, `valor_com_desconto`, `data_vencimento` (1ª parcela), `valor_sem_desconto`, `vendido_por`.
- **Parcelas** são “virtuais”: calculadas a partir desses dados (vencimento mensal, valor = valor_com_desconto / num_parcelas).
- **Status** por parcela: **Pago** (teve baixa), **Pendente** (vencimento futuro), **Em atraso** (vencimento passou e sem baixa).

---

## 1. Banco de dados (Supabase)

### Nova tabela: `student_finance_payments` (baixas)
Registra apenas os **pagamentos** (baixas) lançados manualmente ou importados.

| Coluna           | Tipo      | Descrição                          |
|------------------|-----------|------------------------------------|
| id               | uuid (PK) | Id do registro                     |
| student_id       | uuid (FK) | Id do aluno (students.id)          |
| parcela_numero   | int       | Número da parcela (1, 2, 3, …)      |
| valor_parcela    | decimal   | Valor da parcela no momento do lançamento |
| valor_pago       | decimal   | Valor efetivamente pago            |
| data_vencimento  | date      | Data de vencimento da parcela      |
| data_pagamento   | date      | Data em que foi pago (baixa)       |
| created_at       | timestamptz | Quando o registro foi criado    |

- **Status** não precisa ficar na tabela: derivamos assim:
  - Se existe registro de baixa para a parcela → **Pago**
  - Se não existe e `data_vencimento` < hoje → **Em atraso**
  - Se não existe e `data_vencimento` >= hoje → **Pendente**

### Uso dos dados existentes
- **Parcelas** do aluno: geradas em código a partir de `students.num_parcelas`, `students.data_vencimento`, `students.valor_com_desconto` (valor por parcela = valor_com_desconto / num_parcelas; vencimentos mensais a partir da 1ª).
- Alunos e CPF/nome: já estão em `students` (e usuário vinculado quando houver).

---

## 2. Backend / serviço (front usa Supabase direto ou API)

- **Funções** (no front, chamando Supabase):
  - Listar parcelas do aluno (calculadas + join com `student_finance_payments` para marcar pagas e datas).
  - Inserir baixa: inserir em `student_finance_payments` (student_id, parcela_numero, valor_parcela, valor_pago, data_vencimento, data_pagamento).
  - Listar alunos com dados de contrato (para gestão e exportação).
- **Importação por arquivo**: ler CSV (ou Excel) com colunas:
  - nome aluno, cpf, total parcelas, parcela paga, valor parcela, valor pago, status (opcional; pode ser só informativo ou usado para validar).
  - Buscar aluno por nome/CPF; criar registro em `student_finance_payments` para a parcela indicada.
- **Exportação**: gerar CSV/Excel com colunas como: nome aluno, CPF, total parcelas, parcela, valor parcela, valor pago, data pagamento, status (Pago/Pendente/Em atraso).

---

## 3. Gestão (staff – Gestão Escolar)

- **Nova área “Financeiro alunos”** (ou “Parcelas / Baixas”) acessível por quem tem permissão (ex.: `financial_manage`), dentro do portal (ex.: `/gestao/financeiro-alunos`).
- **Listagem** de alunos que tenham dados de contrato (num_parcelas, data_vencimento preenchidos) com resumo: total parcelas, quantas pagas, valor total pago, próximos vencimentos.
- **Detalhe por aluno**: lista de parcelas (número, vencimento, valor, status, data pagamento se pago) e botão **“Dar baixa”** em parcela pendente/atraso (informar valor pago e data do pagamento).
- **Importar baixas**: upload de arquivo (CSV), mapear colunas (nome, cpf, parcela paga, valor parcela, valor pago, etc.), validar e inserir em `student_finance_payments` (evitar duplicar mesma parcela do mesmo aluno).
- **Exportar**: filtros opcionais (todos os alunos, só com pendência, etc.) e download CSV/Excel com as colunas combinadas.

---

## 4. Portal do aluno

- **Abas / menu**: manter ou criar item “Financeiro” (ou “Minhas parcelas”) que não redirecione mais para ClipEscola quando for o próprio sistema.
- **Tela “Minhas parcelas”**:
  - Usar dados do aluno logado (student_id do usuário) e dados de contrato (num_parcelas, data_vencimento, valor_com_desconto).
  - Listar parcelas com: número, vencimento, valor, status (Pago / Pendente / Em atraso), data em que foi pago (se pago).
  - Resumo: total do contrato, total já pago, total pendente, próxima parcela a vencer.
- Sem boletos, PIX ou integração bancária nesta fase; apenas consulta e transparência dos lançamentos feitos pela gestão.

---

## 5. Formato do arquivo de importação (baixas)

Exemplo CSV:

```text
nome aluno;cpf;total parcelas;parcela paga;valor parcela;valor pago;data pagamento;status
João Silva;123.456.789-00;12;1;500,00;500,00;15/01/2025;Pago
Maria Santos;987.654.321-00;12;2;450,00;450,00;10/02/2025;Pago
```

- **Regras**: identificar aluno por CPF (ou nome + CPF); “parcela paga” = número da parcela que recebeu a baixa; “data pagamento” = data da baixa; “status” pode ser só informativo (ou ignorado no import, pois será recalculado).

---

## 6. Ordem de implementação sugerida

1. **Supabase**: criar tabela `student_finance_payments` e RLS (aluno vê só próprio student_id; gestão vê todos conforme role).
2. **Serviço**: funções para listar parcelas (calculadas + baixas), inserir baixa, listar alunos com contrato.
3. **Gestão**: página `/gestao/financeiro-alunos` com listagem, detalhe por aluno, dar baixa manual e exportar CSV.
4. **Importar**: tela de upload CSV, parse e inserção em `student_finance_payments` com validação.
5. **Portal do aluno**: tela “Financeiro” / “Minhas parcelas” usando o mesmo serviço e dados do aluno logado.
6. **Ajuste de rota**: em `/financeiro`, se for aluno do portal, mostrar a nova tela em vez de redirecionar para ClipEscola.

---

## 7. O que fica de fora nesta fase (futuro)

- Integração com banco/PIX/boletos.
- Geração automática de parcelas (hoje derivamos dos dados do contrato na matrícula).
- Múltiplos cursos/contratos por aluno (por enquanto um curso/contrato por aluno).
- Notificações automáticas de vencimento (pode ser fase 2).

---

## 8. Resumo para aprovação

| Item | Sim/Não |
|------|--------|
| Nova tabela Supabase `student_finance_payments` só para baixas | |
| Parcelas calculadas a partir de dados já existentes no aluno (contrato) | |
| Gestão: tela para listar alunos, ver parcelas, dar baixa manual, importar CSV, exportar CSV | |
| Aluno: tela “Minhas parcelas” com totais e status (Pago/Pendente/Em atraso) | |
| Arquivo de importação com: nome, cpf, total parcelas, parcela paga, valor parcela, valor pago, data, status | |
| Escopo apenas portal Vercel, manual, sem banco/PIX | |

Se estiver de acordo, posso seguir para a implementação na ordem do item 6. Qualquer alteração no plano (nomes de tabela, colunas, fluxos), diga antes de começarmos a codar.
