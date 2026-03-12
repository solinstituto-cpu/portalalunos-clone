# Segurança do Módulo Financeiro

## Cenário de risco que você quer evitar

Alguém invade ou altera dados pelo console do navegador e:
- muda contas/dados para **passar a receber** os pagamentos, ou
- altera baixas/parcelas e causa prejuízo ou confusão.

Este documento resume **o que já está protegido**, **o que ainda é risco** e **o que fazer** para deixar o financeiro bem mais seguro, sem quebrar o que já funciona.

---

## O que já está do seu lado (dinheiro não vai para o invasor)

- **PIX e boleto** são gerados no **servidor** (APIs no Vercel) usando **Mercado Pago**.
- Quem **recebe** o pagamento é a **conta do Mercado Pago** ligada ao `MP_ACCESS_TOKEN` (variável de ambiente **só no servidor**).
- O invasor **não consegue**, pelo console do navegador, trocar para onde o dinheiro cai: os pagamentos continuam indo para a sua conta MP.

Ou seja: o pior cenário (“invadir e passar a receber os pagamentos”) **não acontece** só por alguém mexer no front ou no console, desde que o token do MP fique só no backend.

---

## Riscos que ainda existem (e como mitigar)

### 1. “Dar baixa” e dados no front

- Hoje o front chama o **Supabase direto** (com chave anônima) para:
  - inserir em `student_finance_payments` (dar baixa),
  - ler/escrever em `pix_charges` / `boleto_charges` conforme a tela.
- **Role e usuário** vêm do **localStorage** (`currentUser`, `role`). Qualquer um pode alterar no console e se “fazer” de admin.
- Se as **políticas RLS** do Supabase permitirem **inserir/atualizar** com a chave anônima, um invasor pode:
  - marcar parcelas como pagas sem pagamento real,
  - ver dados de outros alunos,
  - em resumo: **alterar ou ver dados indevidamente**, mesmo sem desviar o dinheiro.

**O que fazer (recomendado):**

- **Não confiar** em role/usuário só no front.
- Fazer com que **qualquer escrita** em tabelas financeiras (`student_finance_payments`, `pix_charges`, `boleto_charges`) seja feita **só pelo backend** (APIs que usam **service role** no Supabase).
- Nessas APIs, **validar quem está logado** (por exemplo com um **token JWT** emitido no login e verificado no servidor) e só então:
  - dar baixa,
  - cancelar cobrança,
  - etc.
- Ajustar **RLS** no Supabase para:
  - **Leitura**: apenas quem tem direito (ex.: aluno só os próprios dados; staff o que for necessário).
  - **Escrita**: **nenhuma** para a chave anônima; apenas **service_role** (ou um role de backend), ou seja, **só via suas APIs**.

Assim, mesmo que alguém mude `role`/`currentUser` no console, não conseguirá alterar baixas nem dados sensíveis.

### 2. Gerar PIX/boleto em nome de outro aluno

- As APIs **gerar-pix** e **gerar-boleto** podem ser chamadas por qualquer um que descubra a URL e mande um body com `studentId`, `parcelaNumero`, etc.
- O dinheiro continua indo para a **sua** conta MP, mas:
  - gera **confusão** (cobrança para aluno errado),
  - e **abuso** (muitas requisições).

**O que fazer (já previsto no código):**

- **Só aceitar requisições** de origens permitidas (ex.: seu domínio e localhost em dev).
- **Exigir** que o body traga o **userId** do usuário logado (o mesmo que você usa no front).
- No servidor, **validar**: o `studentId` do body tem que ser do **próprio** usuário (ex.: `students.user_id = userId`). Se não for, retornar **403**.
- Opcional: **limite de taxa** (rate limit) por IP ou por usuário nas rotas de gerar PIX/boleto.

Com isso, pelo console (no seu site) o invasor não consegue gerar PIX/boleto “em nome” de outro aluno sem estar logado como esse aluno.

### 3. Esconder rotas / ofuscar front

- **Esconder** URLs ou nomes de rotas **não** protege de verdade: quem inspecionar a rede ou o código pode achar as chamadas.
- A segurança tem que vir de:
  - **validar no servidor** quem está logado (token),
  - **validar no servidor** que o aluno só age sobre os próprios dados,
  - e **não permitir** escrita direta no Supabase a partir do front nas tabelas financeiras.

Ou seja: **não depender** de rotas ou funções “escondidas” para considerar o financeiro seguro.

---

## O que já foi implementado (segurança atual)

- **APIs gerar-pix e gerar-boleto**
  - Checagem de **Origin/Referer**: só aceitam requisições de origens permitidas (variável `ALLOWED_ORIGINS` no Vercel ou padrão: drmschool.com.br, portalalunos.vercel.app, localhost). Requisições de outro site ou do console em outra origem são rejeitadas com 403.
  - Body com **userId** obrigatório: o front envia o `user_id` do aluno (ou do usuário logado). O servidor valida que o `studentId` do body pertence a esse usuário (busca em `students` e exige `student.user_id === userId`). Assim não é possível gerar PIX/boleto “em nome” de outro aluno só mudando o body no console.
- **Login com JWT**: POST /api/auth/login; exige variável **JWT_SECRET** no Vercel (mín. 16 caracteres). APIs dar-baixa e cancelar-cobrança exigem JWT de staff.
- **Documento** `docs/SEGURANCA_FINANCEIRO.md` com riscos e próximos passos.

Opcional no Vercel: definir `ALLOWED_ORIGINS` com a lista exata de origens (ex.: `https://drmschool.com.br,https://www.drmschool.com.br`).

---

## Checklist prático (próximos passos)

- [x] **APIs gerar-pix e gerar-boleto**: Origin + userId/studentId (feito).
- [x] **Login com JWT** e APIs dar-baixa / cancelar-cobrança (feito).
- [x] **RLS**: escrita nas tabelas financeiras apenas via backend (migração `supabase-finance-rls-secure.sql`).
- [x] **Senha em hash**: login aceita PBKDF2 ou texto; API `POST /api/auth/set-password` (staff) grava senha em hash; painel Usuários chama a API ao criar/alterar senha no Vercel.
  - [ ] No médio prazo: **não** fazer mais `insert`/`update` direto no Supabase a partir do front.
  - [ ] Criar APIs (ex.: `POST /api/financeiro/dar-baixa`, `POST /api/financeiro/cancelar-cobranca`) que:
    - recebem um **token** (JWT ou sessão) e **validam** no servidor que é staff;
    - usam **service_role** no Supabase para escrever em `student_finance_payments` e nas tabelas de cobranças.
  - [ ] Ajustar o front para **só** chamar essas APIs (e não mais o Supabase direto para essas operações).
- [ ] **RLS no Supabase**
  - [ ] Em `student_finance_payments`, `pix_charges`, `boleto_charges`:
    - políticas de **SELECT** restritas (aluno só vê o que é dele; staff vê o necessário);
    - **INSERT/UPDATE/DELETE** **apenas** para **service_role** (ou role de backend), de forma que **só suas APIs** possam escrever.
- [ ] **Login e token**
  - [ ] Ideal: login que emite um **JWT** (ou sessão) **assinado no servidor** e que as APIs do financeiro **exijam e validem**. Assim o console não consegue “inventar” um usuário válido só mudando `localStorage`.

---

## Resumo

- **Evitar “receber os pagamentos na conta do invasor”:** já está coberto enquanto o MP estiver configurado só no servidor e o token não vazar.
- **Evitar alterar baixas/dados e abusar de geração de cobrança:**  
  - validar **Origin** e **userId x studentId** nas APIs de gerar PIX/boleto;  
  - mover escritas financeiras para **APIs que checam token** e usam **service_role**;  
  - e fechar o RLS para **não** permitir escrita pelo front (anon).

Com isso você deixa o financeiro bem mais seguro sem depender de “esconder” rotas ou do console do navegador.
