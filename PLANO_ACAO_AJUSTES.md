# Plano de Ação – Ajustes solicitados

Objetivo: incluir as novas funções **sem quebrar** o que já funciona. Cada item pode ser implementado em etapas separadas.

---

## ADM / Menu

### 1. Portal Financeiro → redirecionar para ClipEscola
- **O que fazer:** Ao acessar o item "Portal Financeiro" (menu/dashboard), redirecionar para `https://www.clipescola.com.br/acesso/login.xhtml` em nova aba ou na mesma janela.
- **Onde:** Rota `/financeiro` e/ou card/link no Dashboard que leva ao financeiro.
- **Implementação:** Em `Financeiro.tsx` ou no link do Dashboard: ao invés de renderizar a página interna, usar `window.location.href` ou `<a target="_blank" href="...">` para ClipEscola. Ou manter rota `/financeiro` mas o conteúdo da página ser um iframe/redirect para ClipEscola.
- **Risco:** Baixo. Só trocar destino do link/página.

---

## Secretaria

### 2. Consultas – Ajustar valor / desconto na consulta
- **O que fazer:** Dar opção de informar valor manual ou dar desconto na consulta (ex.: valor mais barato para aluno). Hoje já existe "valor manual" e preços do profissional; reforçar/garantir que sempre dê para preencher o valor ali.
- **Onde:** `AppointmentsPage.tsx` – modal "Nova Consulta", seção "Valor da consulta".
- **Implementação:** Garantir que o campo de valor manual esteja sempre visível e utilizável (não só quando profissional não tem preços). Opcional: adicionar campo "Desconto (R$ ou %)" que reduz o valor exibido/cobrado.
- **Risco:** Baixo. Só expandir opções do formulário existente.

### 3. Estoque – Botão + voltando para 1 (correção)
- **Causa:** No backend, `updateProductStock(id, change)` estava gravando `stock_quantity = change` (ex.: 1) em vez de **incrementar** (atual + change).
- **O que fazer:** Corrigir `updateProductStock` em `secretariaSupabase.ts` para: buscar estoque atual do produto, somar `change`, e gravar o novo valor (igual ao que já é feito em `updatePackageStock`).
- **Risco:** Nenhum. Comportamento atual está errado; correção alinha produto ao pacote.

### 4. Vendas Produtos – Registrar venda no caixa
- **O que fazer:** Ao finalizar uma venda de produtos (e gerar PDF), **registrar automaticamente** uma entrada no caixa (movimentação) com o valor da venda, para não precisar lançar manualmente.
- **Onde:** Fluxo de finalização de venda (ex.: `VendasPage.tsx` ou página de "Vendas Produtos") + `cashService.addMovement` (ou equivalente no módulo secretaria).
- **Implementação:** Após criar a venda e atualizar estoque, chamar o serviço de caixa para adicionar uma movimentação do tipo "entrada" com descrição (ex.: "Venda produtos #ID"), valor total, forma de pagamento e, se existir, usuário que fez a venda. Garantir que categorias do caixa suportem "Venda" ou usar categoria configurável.
- **Risco:** Médio. Requer definir categoria/forma de pagamento e não duplicar lançamentos em caso de erro.

### 5. Caixa – Botão editar movimentações
- **O que fazer:** Permitir **editar** uma movimentação já registrada (valor, descrição, observações, etc.), não só excluir.
- **Onde:** `CashboxPage.tsx` + serviço de caixa (ex.: `updateMovement` ou PATCH no Supabase).
- **Implementação:** Adicionar função `updateMovement(id, data)` no serviço de caixa; na listagem de movimentações, botão "Editar" que abre modal com os dados atuais; ao salvar, atualizar e recarregar lista.
- **Risco:** Baixo. Só adicionar ação e modal.

### 6. Caixa – Nome do cliente na movimentação
- **O que fazer:** Incluir **nome do cliente** que comprou/pagou, em vez de depender só das observações.
- **Onde:** Modelo de movimentação (tipo `CashMovement`) e formulário de nova movimentação + listagem no `CashboxPage.tsx`.
- **Implementação:** Adicionar campo opcional `clientName` (ou `customer_name`) no tipo e na tabela/API do caixa; no modal "Nova movimentação" e na edição, campo "Cliente"; na listagem, exibir essa coluna.
- **Risco:** Baixo. Requer migração/coluna no banco se ainda não existir.

### 7. Caixa – Funcionário que fez o lançamento
- **Situação:** O caixa **já** grava e exibe `userName` (e `userId`) na movimentação (ver `handleAddMovement` e coluna na tabela). Se não estiver aparecendo, verificar se o backend persiste e retorna esse campo; se a UI esconde, exibir na tabela de movimentações.
- **O que fazer:** Confirmar que toda movimentação (incluindo as geradas por venda de produtos) recebe `userId`/`userName` do usuário logado e que a listagem mostra "Responsável" ou "Lançado por".
- **Risco:** Baixo. Pode ser só exibição ou garantir repasse na integração com vendas.

---

## Gestão

### 8. Turmas – Data de início e término
- **O que fazer:** Ter **data de início** e **data de término** da turma. Hoje o Planejamento tem "aulas" (eventos por data), mas não há "início da turma" como campo da turma.
- **Onde:** Modelo `TurmaItem` em `supabaseService.ts`, tabela `turmas` no Supabase, e tela de criação/edição de turma em `Turmas.tsx`.
- **Implementação:** Adicionar campos opcionais `start_date` e `end_date` (ou `data_inicio` / `data_fim`) no tipo e na tabela; no formulário de turma (nova/editar), dois campos de data; exibir na listagem/detalhe da turma. Planejamento continua com as aulas; as datas da turma são apenas informativas/organizacionais.
- **Risco:** Baixo. Só novos campos opcionais; não altera lógica de aulas.

---

## Ordem sugerida de implementação

1. **Estoque – botão +** (correção rápida, já identificada).
2. **Portal Financeiro → ClipEscola** (redirect simples).
3. **Turmas – datas início/fim** (campos novos, sem mudar fluxo).
4. **Consultas – valor/desconto** (reforçar campo de valor manual).
5. **Caixa – nome do cliente** (campo + UI).
6. **Caixa – editar movimentação** (ação + modal).
7. **Caixa – funcionário** (conferir e exibir).
8. **Vendas Produtos → lançamento no caixa** (integração; fazer por último para não afetar fluxo atual de vendas).

---

## Regra geral
- Não remover nem alterar comportamentos atuais sem necessidade.
- Novos campos devem ser opcionais quando possível.
- Testar após cada alteração (estoque, caixa, vendas, turmas, consultas, financeiro).
