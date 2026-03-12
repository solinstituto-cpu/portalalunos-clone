# Passo a passo no Vercel

Guia do que configurar no Vercel para o login com JWT e as APIs do financeiro funcionarem.

---

## 1. Entrar no painel do Vercel

1. Acesse [vercel.com](https://vercel.com) e faça login.
2. Clique no **projeto** do portal (o que está ligado ao repositório `portalalunos-master` / drmschool).

---

## 2. Abrir as variáveis de ambiente

1. No projeto, clique na aba **Settings** (Configurações).
2. No menu da esquerda, clique em **Environment Variables** (Variáveis de ambiente).

Você verá uma lista de variáveis (se já tiver) e um formulário para adicionar novas.

---

## 3. Adicionar a variável JWT_SECRET (obrigatória para o login)

Sem essa variável, a rota **POST /api/auth/login** não funciona e o login via API falha.

1. No campo **Key** (Nome), digite exatamente:
   ```
   JWT_SECRET
   ```

2. No campo **Value** (Valor), digite uma **senha longa e aleatória** (mínimo 16 caracteres). Exemplos de como gerar:
   - No terminal (PowerShell):  
     `[System.Guid]::NewGuid().ToString("N") + [System.Guid]::NewGuid().ToString("N")`  
     (gera uma string de 64 caracteres)
   - Ou use um gerador online de senha e copie algo como:  
     `a7f9K2mN8pQ1xR4tU6vW0yZ3bC5dE7gH9jL`

3. Em **Environment** (Ambiente), marque:
   - **Production** (para o site em produção, ex.: drmschool.com.br)
   - **Preview** (se quiser que funcione também em deploys de preview)
   - **Development** (opcional, se usar “dev” no Vercel)

4. Clique em **Save** (Salvar).

**Importante:** não compartilhe o valor de `JWT_SECRET` e não suba esse valor no Git. Ele fica só no Vercel.

---

## 4. Conferir outras variáveis (já usadas pelo projeto)

O login e as APIs do financeiro usam também:

| Variável | Para que serve | Obrigatória para login/APIs? |
|----------|----------------|-------------------------------|
| `SUPABASE_URL` | URL do projeto no Supabase | Sim (login e dar-baixa) |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave “service role” do Supabase | Sim (login e dar-baixa) |
| `MP_ACCESS_TOKEN` | Token do Mercado Pago (PIX/boleto) | Só para gerar PIX/boleto |
| `JWT_SECRET` | Assinatura do token de login | Sim para login via API |

Se o projeto já faz login pelo Supabase e já gera PIX/boleto no Vercel, é bem provável que `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `MP_ACCESS_TOKEN` já estejam preenchidas. Só precisa **adicionar** a `JWT_SECRET`.

---

## 5. (Opcional) Restringir origens – ALLOWED_ORIGINS

Por padrão o código já aceita origens como `https://drmschool.com.br`, `https://portalalunos.vercel.app` e `http://localhost:5173`.

Se quiser **definir a lista exata** de origens permitidas:

1. Em **Key**, digite:
   ```
   ALLOWED_ORIGINS
   ```

2. Em **Value**, coloque as URLs separadas por vírgula, **sem espaço** depois da vírgula. Exemplo:
   ```
   https://drmschool.com.br,https://www.drmschool.com.br,http://localhost:5173
   ```

3. Marque os ambientes (Production, Preview, etc.) e salve.

Se não criar `ALLOWED_ORIGINS`, o padrão do código continua valendo.

---

## 6. Fazer um novo deploy (importante)

Variáveis de ambiente **só passam a valer** depois de um novo deploy.

1. Vá na aba **Deployments** (Implantações).
2. No último deploy, clique nos três pontinhos (**⋯**) e escolha **Redeploy** (Reimplantar).
3. Confirme **Redeploy** (pode deixar “Use existing Build Cache” marcado).
4. Espere o deploy terminar (status “Ready”).

Se preferir, pode fazer um novo commit e push no Git; o Vercel fará o deploy automático com as variáveis já salvas.

---

## 7. Testar se está tudo certo

1. **Login**
   - Abra o site em produção (ex.: https://drmschool.com.br).
   - Faça login com um usuário que existe na tabela `users` do Supabase (email + senha).
   - Se o login abrir o dashboard normalmente, o fluxo está ok. Por baixo, se a API estiver configurada, o token JWT será guardado e usado nas próximas ações.

2. **APIs (opcional)**
   - Se quiser testar a API de login direto (ex.: com Postman ou Insomnia):
     - URL: `https://drmschool.com.br/api/auth/login` (ou a URL do seu projeto).
     - Método: **POST**.
     - Body (JSON): `{ "email": "seu@email.com", "password": "suasenha" }`.
     - Resposta esperada em sucesso: `{ "token": "...", "user": { "id", "role", "name", "email" } }`.

Se der erro **500** em `/api/auth/login`, confira se a variável **JWT_SECRET** está criada e se você fez um **Redeploy** depois de salvá-la.

---

## Resumo rápido

| Passo | O que fazer |
|-------|-------------|
| 1 | Entrar no Vercel → projeto → **Settings** |
| 2 | **Environment Variables** |
| 3 | Adicionar **JWT_SECRET** com um valor secreto longo (≥ 16 caracteres) |
| 4 | Marcar Production (e Preview se quiser) e **Save** |
| 5 | (Opcional) Adicionar **ALLOWED_ORIGINS** com as URLs permitidas |
| 6 | **Deployments** → **Redeploy** do último deploy |
| 7 | Testar o login no site em produção |

Depois disso, o login com JWT e o uso do token nas APIs do financeiro (dar baixa, cancelar cobrança, gerar PIX/boleto) passam a usar a configuração do Vercel corretamente.

---

## Ajustes extras de segurança (opcional)

1. **RLS no Supabase**  
   Execute no SQL Editor do Supabase o arquivo **`supabase-finance-rls-secure.sql`** do projeto. Com isso, o front (chave anon) só pode **ler** as tabelas financeiras; **gravar** (dar baixa, cancelar) só pelas APIs (que usam a chave service_role).

2. **Senha em hash**  
   A API de login aceita senha em texto (como hoje) ou em hash PBKDF2. A rota **POST /api/auth/set-password** (com JWT de staff) grava senha em hash. No painel **Usuários**, ao criar ou alterar senha no Vercel, o sistema chama essa API automaticamente quando você está logado com token.
