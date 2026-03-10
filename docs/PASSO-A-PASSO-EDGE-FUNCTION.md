# Passo a passo: Edge Function de e-mails (depois do deploy)

Você já fez o deploy da função (no seu caso ela se chama **clever-worker**). O frontend já está configurado para chamar **clever-worker**. Siga estes passos em ordem.

---

## Como atualizar o código da Edge Function (deploy)

Sempre que o arquivo **`supabase/functions/send-notifications/index.ts`** do projeto for alterado (por exemplo para corrigir envio de e-mail em HTML), você precisa **fazer o deploy de novo** para a alteração valer no Supabase.

### Opção A — Pelo Supabase Dashboard (copiar e colar)

1. Abra o [Dashboard do Supabase](https://supabase.com/dashboard) e entre no seu projeto.
2. No menu lateral, clique em **Edge Functions**.
3. Clique na função **clever-worker** (se o nome for outro, use o nome que você deu ao criar a função).
4. Abra a aba **Code** (ou **Details** → código).
5. Apague todo o código que estiver lá e **cole o conteúdo completo** do arquivo do projeto:  
   **`supabase/functions/send-notifications/index.ts`**  
   (abra esse arquivo no VS Code/Cursor, selecione tudo, copie e cole no editor do Supabase.)
6. Clique em **Save** / **Deploy** (ou no botão que publica a função).
7. Aguarde a confirmação de que o deploy foi feito.

### Opção B — Pelo terminal (Supabase CLI)

Se você usa a Supabase CLI e já fez login (`npx supabase login`):

1. Na raiz do projeto (pasta onde está o `package.json`), abra o terminal.
2. Rode o comando (troque `clever-worker` se a sua função tiver outro nome):

```bash
npx supabase functions deploy clever-worker
```

Se a sua função no Supabase tiver o nome **send-notifications** (igual à pasta), use:

```bash
npx supabase functions deploy send-notifications
```

3. Se a CLI pedir o nome do projeto, escolha o projeto correto.
4. Aguarde o fim do deploy.

**Importante:** No Supabase, o **nome da função** é o que aparece na lista de Edge Functions. O frontend chama **clever-worker**; se você criou a função com outro nome, ou alterou o nome no Dashboard, use esse nome no comando acima (ou no Dashboard, edite a função que o sistema chama de **clever-worker**).

---

## Passo 1 — Colocar os Secrets na função

Sem os secrets, a função não consegue usar o Resend nem aceitar o botão "Enviar agora".

1. No Supabase, no menu lateral, clique em **Edge Functions**.
2. Clique na função **clever-worker** (ou na que você criou).
3. Abra a aba **Secrets** (ou **Settings** → **Secrets**; pode estar ao lado de "Details" / "Code").
4. Clique em **Add new secret** (ou **New secret**).
5. Crie **dois** secrets, um de cada vez:

**Primeiro secret**
- **Name:** `RESEND_API_KEY`
- **Value:** sua chave do Resend (ex.: `re_SbfZmU7K_FqM53SGFZCLxxHSqDbKoG14P`)  
  → Copie do painel do Resend, sem espaços.

**Segundo secret**
- **Name:** `NOTIFICATION_CRON_SECRET`
- **Value:** uma senha que só você conhece (ex.: `MinhaSenhaSecreta2025`)  
  → Você vai repetir esse mesmo valor no `.env` do projeto no próximo passo.

Salve os dois. Anote o valor de `NOTIFICATION_CRON_SECRET` para o Passo 2.

---

## Passo 2 — Configurar o .env do projeto

Para o botão **"Enviar agora"** na tela de Notificadores funcionar, o frontend precisa enviar o mesmo segredo que a função espera.

1. Na raiz do projeto (pasta onde está o `package.json`), abra o arquivo **`.env`** (se não existir, crie).
2. Adicione uma linha com o **mesmo valor** que você colocou em `NOTIFICATION_CRON_SECRET`:

```env
VITE_NOTIFICATION_CRON_SECRET=MinhaSenhaSecreta2025
```

Troque `MinhaSenhaSecreta2025` pelo valor que você usou no Passo 1. Não use aspas.

3. Salve o arquivo.
4. **Reinicie** o servidor do projeto (pare o `npm run dev` e rode de novo), para o `.env` ser lido de novo.

---

## Passo 3 — E-mail do remetente no sistema

1. No seu sistema, entre em **Gestão** → **Notificadores**.
2. Na parte **Configuração de envio**, no campo de e-mail, coloque o endereço que será o remetente (ex.: `solinstituto@gmail.com` ou o e-mail que você usa no Resend).
3. Clique em **Salvar**.

Para testes rápidos, você pode usar `onboarding@resend.dev` (domínio de teste do Resend).

---

## Passo 4 — Testar

1. Em **Notificadores**, deixe pelo menos um aviso **Ativo** (ex.: "Aniversário" ou "Aviso de Frequência").
2. Clique no botão verde **Enviar agora**.
3. Aguarde alguns segundos. Deve aparecer uma mensagem de sucesso (ou um resumo do que foi enviado).
4. Se tiver destinatários (alunos com e-mail, ou aniversariantes do dia, etc.), confira no Resend (**Emails** ou **Logs**) se os e-mails saíram.

Se der erro:
- **"Não autorizado"** → confira se `VITE_NOTIFICATION_CRON_SECRET` no `.env` está **igual** a `NOTIFICATION_CRON_SECRET` no Supabase e se você reiniciou o `npm run dev`.
- **Erro do Resend** → confira se `RESEND_API_KEY` está correta nos Secrets, sem espaço no início/fim.

---

## Envio automático (uma vez ao dia)

A Edge Function **não roda sozinha**. Ela só executa quando é **chamada**:

- **Manual:** pelo botão **"Enviar agora"** na tela de Notificadores.
- **Automático:** se você configurar um **cron externo** para chamar a função uma vez por dia (por exemplo às 6h da manhã).

### Como funciona quando a função é chamada

1. **Frequência:** lê a tabela `attendance` (faltas), conta quantas faltas cada aluno tem e envia e-mail só para quem passou do limite (ex.: mais de 3 faltas, conforme o aviso "Enviar quando faltas >").
2. **Aniversário:** verifica quem faz aniversário **hoje** (no fuso do Brasil) e envia um e-mail para cada um.
3. **Feriados e férias:** busca na tabela `holidays` os eventos que começam entre **hoje** e **hoje + X dias** (X = "Dias antes do evento" no aviso) e envia um e-mail para cada aluno com os dados do evento.

Ou seja: **frequência, aniversário e feriados são verificados na hora em que a função roda**. Se ninguém chamar a função, nada é enviado.

### Configurar envio automático 1x ao dia (cron)

Para que a verificação (e o envio de frequência, aniversário, feriados) aconteça **sozinha** uma vez por dia:

1. **Pegar a URL da função**  
   No Supabase: **Edge Functions** → **clever-worker** → na aba da função deve aparecer a URL de invocação, algo como:  
   `https://xxxxxxxx.supabase.co/functions/v1/clever-worker`

2. **Criar um cron job externo** (serviço que chama essa URL todo dia):
   - Exemplos de serviços gratuitos: [cron-job.org](https://cron-job.org), [EasyCron](https://www.easycron.com).
   - Crie um job que faça um **POST** para a URL acima, **uma vez por dia** (ex.: 6:00 da manhã).
   - No job, adicione um **header**:
     - Nome: `X-Cron-Secret`
     - Valor: o **mesmo** que você colocou no secret `NOTIFICATION_CRON_SECRET` no Supabase (e no `.env` como `VITE_NOTIFICATION_CRON_SECRET`).
   - Assim a função reconhece a chamada e processa todos os avisos ativos (frequência, aniversário, feriados).

3. **Resumo:** sem cron externo, só o **"Enviar agora"** dispara a função. Com cron 1x ao dia, a função passa a verificar sozinha e enviar e-mails conforme os avisos ativos.

---

## Resumo

| Onde | O que fazer |
|------|-------------|
| **Supabase** → Edge Functions → **clever-worker** → **Secrets** | Adicionar `RESEND_API_KEY` (chave Resend) e `NOTIFICATION_CRON_SECRET` (uma senha sua). |
| **Projeto** → arquivo **`.env`** | Adicionar `VITE_NOTIFICATION_CRON_SECRET=` + o mesmo valor de `NOTIFICATION_CRON_SECRET`. |
| **Sistema** → **Notificadores** | Salvar o **E-mail do remetente**. |
| **Sistema** → **Notificadores** | Clicar em **Enviar agora** para testar. |

Quando terminar o **Passo 1**, avise e seguimos para o Passo 2 (ou faça o 2 e 3 e teste no 4).

---

## Modelos de e-mail (HTML) na pasta `docs/`

| Arquivo | Uso | Placeholders |
|--------|-----|--------------|
| `email-aniversario-corpo.txt` | Aviso **Aniversário** | `{nome_aluno}` |
| `email-frequencia-corpo.txt` | Aviso **Frequência** | `{nome_aluno}`, `{quantidade_faltas}` |
| `email-feriados-ferias-corpo.txt` | Aviso **Feriados e Férias** | `{nome_aluno}`, `{nome_evento}`, `{data_inicio}`, `{data_fim}`, `{descricao}` |

Em **Notificadores** → Editar o aviso → marque **Corpo em HTML** e cole o conteúdo do arquivo correspondente no **Corpo do e-mail**.
