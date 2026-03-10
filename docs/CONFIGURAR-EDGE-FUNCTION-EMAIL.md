# Configurar envio de e-mails (Resend + Supabase Edge Function)

## 1. Data de nascimento no cadastro

O campo **Data de nascimento** já existe no **Editar Usuário**: ele aparece quando o **Perfil/Cargo** é **Aluno** (logo abaixo de Telefone). Use-o para que o Notificador de aniversário possa enviar e-mail no dia do aniversário.

Se a tabela `students` ainda não tiver a coluna `birth_date`, execute no **SQL Editor** do Supabase o arquivo `supabase-students-birth-date.sql` (ou o comando abaixo):

```sql
ALTER TABLE students ADD COLUMN IF NOT EXISTS birth_date DATE;
```

---

## 2. Você já tem a chave do Resend

Sua chave (ex.: `re_SbfZmU7K_FqM53SGFZCLxxHSqDbKoG14P`) será usada **só no Supabase**, nunca no frontend.

---

## 3. O que fazer no Supabase Edge Functions

### Passo A: Criar e fazer deploy da função

1. No **Dashboard do Supabase** → menu lateral **Edge Functions**.
2. Clique em **Deploy a new function**.
3. Escolha **Via Editor** (ou **Via CLI** se preferir).
4. **Nome da função:** `send-notifications`.
5. **Código:** copie todo o conteúdo do arquivo do projeto:
   - `supabase/functions/send-notifications/index.ts`
   - Cole no editor da função no Supabase e salve/deploy.

**Se usar CLI** (no terminal, na pasta do projeto):

```bash
npx supabase login
npx supabase link --project-ref jfbduyvqrrtxymbjocdf
npx supabase functions deploy send-notifications
```

(Substitua `jfbduyvqrrtxymbjocdf` pelo **Project ID** do seu projeto, se for diferente.)

---

### Passo B: Configurar os Secrets da função

1. Ainda em **Edge Functions**, abra a função **send-notifications**.
2. Vá na aba **Secrets** (ou **Settings** → **Secrets**).
3. Adicione dois secrets:

| Nome                      | Valor                                                                 |
|---------------------------|-----------------------------------------------------------------------|
| `RESEND_API_KEY`          | Sua chave do Resend (ex.: `re_SbfZmU7K_FqM53SGFZCLxxHSqDbKoG14P`)    |
| `NOTIFICATION_CRON_SECRET`| Uma senha que só você saiba (ex.: `minhaSenhaSecreta123`)             |

Guarde o valor de `NOTIFICATION_CRON_SECRET`; você vai usar no próximo passo.

---

### Passo C: Configurar o projeto (frontend) para o botão "Enviar agora"

No **.env** na raiz do projeto (ou no ambiente onde o front roda), adicione:

```env
VITE_NOTIFICATION_CRON_SECRET=minhaSenhaSecreta123
```

Use **exatamente o mesmo valor** que você colocou em `NOTIFICATION_CRON_SECRET` no Supabase. Assim o botão **Enviar agora** na página **Notificadores** consegue autenticar na Edge Function.

Reinicie o servidor de desenvolvimento (`npm run dev`) depois de alterar o `.env`.

---

### Passo D: E-mail do remetente

1. No sistema, vá em **Gestão** → **Notificadores**.
2. Em **Configuração de envio**, preencha o **E-mail do remetente** (ex.: `solinstituto@gmail.com` ou o e-mail que você verificou no Resend).
3. Clique em **Salvar**.

Para testes, você pode usar `onboarding@resend.dev` (domínio de teste do Resend).

---

## 4. Testar

1. Em **Notificadores**, deixe pelo menos um tipo de aviso **Ativo** (ex.: Aniversário).
2. Clique em **Enviar agora**.
3. Se tudo estiver certo, a função roda e os e-mails são enviados pelo Resend (veja em **Resend** → **Logs** ou **Emails**).

Se aparecer erro de "não autorizado", confira se `VITE_NOTIFICATION_CRON_SECRET` no `.env` é igual a `NOTIFICATION_CRON_SECRET` nos Secrets da função. Se aparecer erro do Resend, confira se `RESEND_API_KEY` está correta e sem espaços.

---

## Resumo rápido

| Onde              | O que fazer |
|-------------------|------------|
| **Supabase**      | Deploy da função `send-notifications` com o código de `supabase/functions/send-notifications/index.ts` |
| **Supabase Secrets** | `RESEND_API_KEY` = chave Resend; `NOTIFICATION_CRON_SECRET` = uma senha sua |
| **.env do projeto** | `VITE_NOTIFICATION_CRON_SECRET` = mesmo valor de `NOTIFICATION_CRON_SECRET` |
| **Notificadores (sistema)** | Salvar o E-mail do remetente |
| **Cadastro de aluno** | Preencher Data de nascimento (já existe no formulário quando o perfil é Aluno) |
