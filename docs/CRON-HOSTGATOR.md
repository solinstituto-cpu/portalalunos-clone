# Cron no HostGator para enviar notificações 1x ao dia

O envio automático (frequência, aniversário, feriados) usa a **Edge Function no Supabase**. No HostGator você só precisa agendar um **Cron Job** que **chama a URL** dessa função todo dia. Não precisa subir nenhum script PHP.

---

## Passo 1 — Pegar a URL da função e o secret

1. **URL da função**  
   Abra o [Dashboard do Supabase](https://supabase.com/dashboard) → seu projeto → **Edge Functions** → **clever-worker**.  
   Copie a **URL de invocação**, algo como:
   ```
   https://abcdefghijk.supabase.co/functions/v1/clever-worker
   ```
   (o `abcdefghijk` é o ID do seu projeto; o seu será diferente.)

2. **Secret**  
   É o mesmo valor que está no Supabase em **Secrets** → `NOTIFICATION_CRON_SECRET` (e no seu `.env` como `VITE_NOTIFICATION_CRON_SECRET`).  
   Exemplo: `Cgp03070@$#` (use o seu).

---

## Passo 2 — Criar o Cron Job no cPanel (HostGator)

1. No cPanel do HostGator, em **Avançado (Advanced)**, clique em **Cron Jobs**.
2. Clique em **Add New Cron Job** (ou **Adicionar novo Cron Job**).
3. Preencha:

### Horário (para rodar 1x ao dia, ex.: 6h da manhã)

| Campo    | Valor | Significado        |
|----------|--------|--------------------|
| **Minute**  | `0`    | No minuto 0        |
| **Hour**    | `6`    | Às 6h da manhã    |
| **Day**     | `*`    | Todo dia do mês   |
| **Month**   | `*`    | Todo mês          |
| **Weekday** | `*`    | Todo dia da semana|

(Se preferir meia-noite, use **Hour** = `0`.)

### Comando (Command)

Use **curl** para fazer um POST na URL da função com o header do secret. **Troque** os dois valores:

- `SUA_URL_DA_FUNCAO` → a URL que você copiou (ex.: `https://abcdefghijk.supabase.co/functions/v1/clever-worker`)
- `SEU_CRON_SECRET` → o valor de `NOTIFICATION_CRON_SECRET` (ex.: `Cgp03070@$#`)

**Cole no campo "Command":**

```bash
curl -s -o /dev/null -X POST "SUA_URL_DA_FUNCAO" -H "Content-Type: application/json" -H "X-Cron-Secret: SEU_CRON_SECRET"
```

**Exemplo real** (só para você ver como fica; use a sua URL e o seu secret):

```bash
curl -s -o /dev/null -X POST "https://abcdefghijk.supabase.co/functions/v1/clever-worker" -H "Content-Type: application/json" -H "X-Cron-Secret: Cgp03070@$#"
```

- `-s` = silencioso  
- `-o /dev/null` = não grava resposta em arquivo (opcional, deixa o cron limpo)

Se o seu secret tiver caracteres especiais (aspas, `$`, `#`, `&`), coloque o secret entre **aspas simples** no header:

```bash
curl -s -o /dev/null -X POST "https://SUA_URL_AQUI.supabase.co/functions/v1/clever-worker" -H "Content-Type: application/json" -H "X-Cron-Secret: 'Cgp03070@$#'"
```

4. Clique em **Add New Cron Job** (ou **Adicionar**).

---

## Passo 3 — Conferir

- Na lista de Cron Jobs deve aparecer uma linha com o horário (ex.: `0 6 * * *`) e o comando com `curl`.
- No dia seguinte, por volta do horário configurado, a função no Supabase vai rodar e processar **todos** os avisos ativos (frequência, aniversário, feriados e férias).

Não é necessário criar nem enviar nenhum script PHP para o HostGator; o Cron só chama a URL da Edge Function.

---

## Resumo

| Onde       | O que fazer |
|------------|-------------|
| Supabase   | Copiar URL da função **clever-worker** e o valor do secret **NOTIFICATION_CRON_SECRET**. |
| HostGator → Cron Jobs | Novo cron: horário 1x ao dia (ex. `0 6 * * *`) e comando `curl -s -o /dev/null -X POST "URL" -H "Content-Type: application/json" -H "X-Cron-Secret: SEU_SECRET"`. |
