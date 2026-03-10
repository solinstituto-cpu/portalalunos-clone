# Tudo pronto: Notificações por e-mail + Cron 1x ao dia

Siga na ordem. O que for **copiar e colar** está entre blocos de código.

---

## Checklist rápido

- [ ] **1** Supabase: Secrets (RESEND_API_KEY + NOTIFICATION_CRON_SECRET)
- [ ] **2** Projeto: .env com VITE_NOTIFICATION_CRON_SECRET
- [ ] **3** Sistema: Notificadores → salvar e-mail do remetente
- [ ] **4** HostGator: Cron Job com o comando abaixo (trocar só o secret)

---

## 1. Supabase — Secrets

1. Abra: https://supabase.com/dashboard → seu projeto.
2. Menu **Edge Functions** → **clever-worker** → aba **Secrets**.
3. Crie (se ainda não existir):
   - **Name:** `RESEND_API_KEY`  
     **Value:** sua chave da Resend (ex.: `re_xxxxx`)
   - **Name:** `NOTIFICATION_CRON_SECRET`  
     **Value:** uma senha só sua (ex.: `MinhaSenha2025` ou `Cgp03070@$#`)
4. **Anote** o valor de `NOTIFICATION_CRON_SECRET` — você vai usar no passo 2 e no passo 4.

---

## 2. Projeto — arquivo .env

1. Na raiz do projeto (pasta do `package.json`), abra ou crie o arquivo **`.env`**.
2. Adicione ou ajuste esta linha (troque pelo **mesmo** valor do `NOTIFICATION_CRON_SECRET`):

```
VITE_NOTIFICATION_CRON_SECRET=MinhaSenha2025
```

3. Salve. Se o `npm run dev` estiver rodando, reinicie (parar e subir de novo).

---

## 3. Sistema — Notificadores

1. No sistema, vá em **Gestão** → **Notificadores**.
2. Em **Configuração de envio**, preencha o **E-mail do remetente** (ex.: o e-mail verificado no Resend ou `onboarding@resend.dev` para teste).
3. Clique em **Salvar**.

(Opcional: edite os avisos Aniversário, Frequência e Feriados/Férias, marque **Corpo em HTML** e cole os modelos dos arquivos em `docs/` — `email-aniversario-corpo.txt`, `email-frequencia-corpo.txt`, `email-feriados-ferias-corpo.txt`.)

---

## 4. HostGator — Cron Job (envio automático 1x ao dia)

1. No cPanel do HostGator, vá em **Avançado** → **Cron Jobs**.
2. Clique em **Add New Cron Job**.
3. Preencha **exatamente** assim:

### Horário

| Campo     | Valor |
|----------|--------|
| **Minute**  | `0`  |
| **Hour**    | `6`  |
| **Day**     | `*`  |
| **Month**   | `*`  |
| **Weekday** | `*`  |

(Roda todo dia às 6h da manhã. Para meia-noite, use **Hour** = `0`.)

### Comando (Command)

**Apague** tudo que estiver no campo **Command** e cole **uma** das linhas abaixo.

- Se o seu secret **não** tem aspas nem caracteres como `$` ou `#`, use esta (troque `SEU_SECRET` pelo valor real):

```
curl -s -o /dev/null -X POST "https://jfbduyvqrrtxymbjocdf.supabase.co/functions/v1/clever-worker" -H "Content-Type: application/json" -H "X-Cron-Secret: SEU_SECRET"
```

- Se o seu secret **tem** caracteres especiais (ex.: `Cgp03070@$#`), use esta (troque `SEU_SECRET` pelo valor real, entre aspas simples):

```
curl -s -o /dev/null -X POST "https://jfbduyvqrrtxymbjocdf.supabase.co/functions/v1/clever-worker" -H "Content-Type: application/json" -H "X-Cron-Secret: 'SEU_SECRET'"
```

**Exemplo** com secret `Cgp03070@$#`:

```
curl -s -o /dev/null -X POST "https://jfbduyvqrrtxymbjocdf.supabase.co/functions/v1/clever-worker" -H "Content-Type: application/json" -H "X-Cron-Secret: 'Cgp03070@$#'"
```

4. Clique em **Add New Cron Job**.

Pronto. Todo dia às 6h o HostGator vai chamar a função no Supabase; ela verifica aniversários, frequência e feriados e envia os e-mails dos avisos ativos.

---

## Resumo do que você fez

| Onde        | O que foi feito |
|------------|------------------|
| **Supabase** | Secrets: `RESEND_API_KEY` e `NOTIFICATION_CRON_SECRET`. |
| **Projeto**  | `.env`: `VITE_NOTIFICATION_CRON_SECRET` = mesmo valor do secret. |
| **Sistema**  | Notificadores: e-mail do remetente salvo. |
| **HostGator** | Cron: 0 6 * * * + comando `curl` com a URL da clever-worker e o header `X-Cron-Secret`. |

---

## Testar agora (sem esperar o cron)

1. **Notificadores** → botão verde **Enviar agora**.
2. Deve aparecer mensagem de conclusão (e quantidade enviada por tipo, se houver destinatários).

Se der "Não autorizado", confira se o valor de `NOTIFICATION_CRON_SECRET` no Supabase está **idêntico** ao de `VITE_NOTIFICATION_CRON_SECRET` no `.env`.
