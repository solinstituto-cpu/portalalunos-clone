# Plano de Ação: Caixa Cofre, Abertura/Fechamento de Caixa, Movimentações e Fechamentos

## Resumo do que entendi

Você precisa de:

1. **Caixa (operacional)** – com ciclo diário: abrir dia → movimentar → fechar dia  
2. **Caixa Cofre** – “cofre” onde se transfere dinheiro do caixa (e vice-versa)  
3. **Movimentações entre caixas** – transferir entre caixas (sessões) e ver o que foi transferido  
4. **Movimentações e Fechamentos** – aba que reúne histórico de fechamentos + todas as transferências (Caixa↔Cofre e Caixa↔Caixa)

---

## Conceitos

| Conceito | Descrição |
|----------|-----------|
| **Caixa** | Caixa operacional do dia. Só existe um “caixa aberto” por vez. Todas as entradas/saídas do dia vão para ele. |
| **Caixa Cofre** | Cofre/safe. Saldo acumulado. Recebe transferências do Caixa e pode devolver para o Caixa. |
| **Abrir dia** | Inicia um novo caixa (novo dia). Pode ter saldo inicial (ex.: troco). |
| **Fechar dia** | Encerra o caixa do dia. Gera um registro em Fechamentos. No dia seguinte, abre-se um novo caixa. |
| **Transferência Caixa↔Cofre** | Movimentação entre Caixa e Caixa Cofre. |
| **Transferência entre caixas** | Movimentação de um caixa (sessão) para outro. Ex.: trazer troco do caixa anterior ao abrir; transferir excedente de um dia fechado para o caixa aberto. |

---

## Fluxo proposto

```
[Dia 1]
  Abrir Caixa (saldo inicial opcional)
    → Movimentações do dia (entradas/saídas)
    → Transferências Caixa → Cofre (opcional)
    → Transferências Cofre → Caixa (opcional)
    → Transferências Caixa → Caixa (ex.: trazer do caixa anterior)
  Fechar Caixa
    → Registro em Movimentações e Fechamentos
    → Saldo final do dia arquivado

[Dia 2]
  Abrir Caixa (novo dia)
    → Transferência do Caixa do Dia 1 (opcional, ex.: troco)
    → ...
  Fechar Caixa
    → ...
```

---

## 1. Banco de dados (Supabase)

### 1.1 Tabela `secretaria_cash_sessions` (sessões de caixa – dias abertos/fechados)

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | UUID PK | Identificador |
| opened_at | BIGINT | Timestamp de abertura |
| closed_at | BIGINT | Timestamp de fechamento (NULL = ainda aberto) |
| opening_balance | DECIMAL(10,2) | Saldo inicial (troco) |
| closing_balance | DECIMAL(10,2) | Saldo ao fechar |
| total_entries | DECIMAL(10,2) | Total de entradas no dia |
| total_exits | DECIMAL(10,2) | Total de saídas no dia |
| opened_by | TEXT | Usuário que abriu |
| closed_by | TEXT | Usuário que fechou |
| observations | TEXT | Observações do fechamento |

- Só pode existir **uma** sessão com `closed_at IS NULL` (caixa aberto).
- Ao fechar, preenche `closed_at`, `closing_balance`, `total_entries`, `total_exits`, `closed_by`.

### 1.2 Tabela `secretaria_cash_cofre` (cofre)

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | UUID PK | Identificador (pode ser único fixo) |
| balance | DECIMAL(10,2) | Saldo atual do cofre |
| updated_at | BIGINT | Última atualização |

- Uma única linha (cofre único).
- Atualizado em cada transferência.

### 1.3 Tabela `secretaria_cash_transfers` (transferências Caixa↔Cofre e Caixa↔Caixa)

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | UUID PK | Identificador |
| transfer_type | TEXT | 'caixa_to_cofre', 'cofre_to_caixa' ou 'caixa_to_caixa' |
| amount | DECIMAL(10,2) | Valor transferido |
| source_session_id | UUID | Sessão de origem (caixa que enviou) |
| target_session_id | UUID | Sessão de destino (para caixa_to_caixa; NULL para cofre) |
| created_at | BIGINT | Timestamp |
| created_by | TEXT | Usuário |
| observations | TEXT | Observações |

- **caixa_to_cofre**: source_session_id = caixa; target_session_id = NULL (cofre é implícito).
- **cofre_to_caixa**: source_session_id = NULL (cofre implícito); target_session_id = caixa.
- **caixa_to_caixa**: source_session_id = caixa origem; target_session_id = caixa destino (ambos fechados ou um aberto).

### 1.4 Alteração em `secretaria_cash_movements`

- Adicionar coluna `session_id` (UUID, FK para `secretaria_cash_sessions`).
- Movimentações só podem ser criadas se houver sessão aberta.
- Movimentações antigas (sem `session_id`) podem ser tratadas como “pré-sistema” ou migradas para uma sessão fictícia.

---

## 2. Regras de negócio

### 2.1 Abrir caixa

- Só pode abrir se **não** houver caixa aberto.
- Cria registro em `secretaria_cash_sessions` com `closed_at = NULL`.
- Opcional: saldo inicial (troco).

### 2.2 Fechar caixa

- Só pode fechar se houver caixa aberto.
- Calcula totais do dia (entradas, saídas, saldo).
- Atualiza sessão: `closed_at`, `closing_balance`, `total_entries`, `total_exits`, `closed_by`.
- O caixa do dia passa a constar em “Fechamentos”.

### 2.3 Transferência Caixa → Cofre

- Só com caixa aberto.
- Valor ≤ saldo atual do caixa.
- Cria registro em `secretaria_cash_transfers` (transfer_type = 'caixa_to_cofre').
- Debita do caixa (saída) e credita no cofre.
- Pode ser registrada como movimentação de saída no caixa com categoria “Transferência para Cofre”.

### 2.4 Transferência Cofre → Caixa

- Só com caixa aberto.
- Valor ≤ saldo do cofre.
- Cria registro em `secretaria_cash_transfers` (transfer_type = 'cofre_to_caixa').
- Debita do cofre e credita no caixa (entrada).
- Pode ser registrada como movimentação de entrada no caixa com categoria “Transferência do Cofre”.

### 2.5 Transferência entre caixas (Caixa → Caixa)

- **Origem:** caixa fechado (sessão anterior) ou caixa aberto atual.
- **Destino:** caixa aberto atual (sessão ativa).
- Valor ≤ saldo do caixa de origem.
- Cria registro em `secretaria_cash_transfers` (transfer_type = 'caixa_to_caixa', source_session_id, target_session_id).
- Debita da sessão origem e credita na sessão destino.
- Gera movimentação de saída na origem e entrada no destino (ou ajuste de saldos conforme modelo).
- **Rastreabilidade:** na aba Movimentações e Fechamentos, exibir todas as transferências entre caixas (quem enviou, quem recebeu, valor, data).

### 2.6 Opção de horário automático

- Configuração: “Abrir caixa automaticamente às X” / “Fechar caixa automaticamente às Y”.
- Implementação: job/cron ou verificação no carregamento da página.
- Se não houver caixa aberto e for ≥ horário de abertura → sugerir/executar abertura.
- Se houver caixa aberto e for ≥ horário de fechamento → sugerir fechamento.

---

## 3. Interface (UI)

### 3.1 Página Caixa (atual, ajustada)

- **Se caixa fechado:** botão “Abrir caixa do dia” (e opcional saldo inicial).
- **Se caixa aberto:**
  - Exibir: “Caixa aberto desde [data/hora]”.
  - Lista de movimentações (como hoje).
  - Botão “Transferir para Cofre”.
  - Botão “Transferir do Cofre”.
  - Botão “Transferir de outro Caixa” (trazer de sessão fechada anterior).
  - Botão “Fechar caixa do dia”.
- Bloquear lançamentos se não houver caixa aberto (ou avisar).

### 3.2 Nova seção/aba: Caixa Cofre

- Saldo atual do cofre.
- Histórico de transferências (Caixa → Cofre e Cofre → Caixa).
- Botões “Transferir para Caixa” e “Transferir para Cofre” (ou centralizar na tela do Caixa).

### 3.3 Nova aba: Movimentações e Fechamentos

- **Fechamentos:** lista de todos os dias fechados (por data, mais recente primeiro).
  - Colunas: Data, Hora abertura, Hora fechamento, Entradas, Saídas, Saldo final, Responsável.
- **Transferências:** histórico de todas as transferências (Caixa↔Cofre e Caixa↔Caixa).
  - Colunas: Data, Tipo (Caixa→Cofre, Cofre→Caixa, Caixa→Caixa), Valor, Origem, Destino, Responsável.
  - Para Caixa→Caixa: exibir “Caixa de [data]” como origem e “Caixa de [data]” como destino.
- Filtros por período e tipo.
- Exportar PDF/CSV.

---

## 4. Ordem de implementação sugerida

1. **SQL** – Criar tabelas `secretaria_cash_sessions`, `secretaria_cash_cofre`, `secretaria_cash_transfers` (com transfer_type e source/target_session_id); adicionar `session_id` em `secretaria_cash_movements` (se aplicável).
2. **Serviços** – Funções para abrir/fechar sessão, transferências (Caixa↔Cofre e Caixa↔Caixa), listar fechamentos, listar transferências, obter saldo do cofre.
3. **Caixa** – Ajustar `CashboxPage`: estado “aberto/fechado”, botões Abrir/Fechar, bloqueio de lançamentos.
4. **Transferências** – Modal ou seção para Caixa → Cofre, Cofre → Caixa e Caixa → Caixa (selecionar sessão de origem).
5. **Caixa Cofre** – Página ou aba com saldo e histórico de transferências.
6. **Movimentações e Fechamentos** – Nova página/aba com fechamentos + histórico de transferências (Caixa↔Cofre e Caixa↔Caixa) e exportação.
7. **Horário automático** (opcional) – Configuração e lógica de abertura/fechamento por horário.

---

## 5. Pontos a confirmar

1. **Movimentações antigas** – As que já existem em `secretaria_cash_movements` sem `session_id`: manter como estão ou associar a uma sessão “histórica”?
2. **Múltiplos cofres** – Um único cofre é suficiente ou serão vários (ex.: por unidade)?
3. **Consultas e vendas** – Continuam gerando entradas no caixa do dia atual (sessão aberta)?

---

## 6. Resumo para aprovação

| Item | Descrição |
|------|-----------|
| Caixa | Ciclo diário: Abrir → Movimentar → Fechar. Só um caixa aberto por vez. |
| Caixa Cofre | Cofre único com saldo. Recebe e envia transferências do/to Caixa. |
| Transferências Caixa↔Cofre | Com registro e atualização de saldos. |
| Transferências entre caixas | Caixa (sessão) → Caixa (sessão). Ex.: trazer troco do dia anterior; rastrear o que foi transferido. |
| Movimentações e Fechamentos | Aba com fechamentos + histórico de todas as transferências (Caixa↔Cofre e Caixa↔Caixa). |
| Horário | Opção de abrir/fechar em horário configurado (manual por padrão). |

Se estiver de acordo, posso seguir para a implementação nessa ordem. Se algo precisar mudar (ex.: múltiplos cofres, tratamento de movimentações antigas), indique antes de começar.
