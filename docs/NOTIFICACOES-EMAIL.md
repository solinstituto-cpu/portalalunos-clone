# Envio de e-mails pelos Notificadores

## Visão geral

Os **Notificadores** já estão configurados no painel (tipos, templates, e-mail do remetente). Para **enviar os e-mails de verdade** usamos:

1. **Supabase Edge Functions** – roda a lógica no servidor (quem notificar, montar o e-mail, chamar o provedor).
2. **Provedor de e-mail** – ex.: **Resend** (recomendado, plano gratuito generoso).

Nada disso substitui o uso que você já faz do Supabase; só adiciona uma função e um serviço de e-mail.

---

## Custos (resumo)

| Item | Custo |
|------|--------|
| **Supabase Edge Functions** | Plano gratuito: 500.000 invocações/mês. Rodar 1x por dia = ~30 invocações/mês. **Na prática, zero custo extra.** |
| **Resend (e-mails)** | Plano gratuito: 3.000 e-mails/mês, 100/dia. Para dezenas ou centenas de alunos, costuma caber no free tier. |

Ou seja: dá para fazer todo o “resto” **sem aumentar custo** se o volume for moderado (até uns 100 alunos e alguns avisos por mês por aluno).

---

## Como faríamos o resto (passo a passo)

### 1. Conta no Resend (grátis)

- Acesse [resend.com](https://resend.com), crie conta.
- Em **API Keys**, crie uma chave (ex.: `re_xxxx`).
- Guarde a chave; vamos usá-la só no Supabase (nunca no front).

### 2. Verificar dados no Supabase

- **Alunos com e-mail**: tabela `students` (ou `users`) com `email`.
- **Aniversários**: se ainda não tiver, adicionar coluna `birth_date` (DATE) em `students` e preencher onde possível.
- **Faltas**: tabela `attendance` com `student_id` e `status = 'ausente'`.
- **Feriados/férias**: tabela que você já usa em Férias e Feriados (ex.: `holidays`).

### 3. Edge Function no Supabase

Criamos uma função (ex.: `send-notifications`) que:

1. Lê `notification_types` (ativos) e `notification_config` (remetente).
2. Para cada tipo:
   - **frequência**: conta faltas por aluno; quem tiver faltas > X entra na lista; monta assunto/corpo com `{nome_aluno}`, `{quantidade_faltas}`.
   - **aniversário**: alunos com `birth_date` igual a hoje (ou “hoje + dias_antes”); monta com `{nome_aluno}`.
   - **feriados_ferias**: próximos eventos da tabela de feriados; monta com `{nome_aluno}`, `{nome_evento}`, `{data_inicio}`, `{data_fim}`, `{descricao}`.
3. Para cada destinatário, substitui os placeholders no assunto e no corpo e chama a API do Resend para enviar.

A chave do Resend fica em **Supabase → Edge Function → Secrets** (ex.: `RESEND_API_KEY`). Assim não aumenta custo do Supabase; só usamos a cota de invocações (que no seu caso é irrelevante).

### 4. Quando a função roda

- **Automático (recomendado)**: 1x por dia via **pg_cron** (Supabase Pro) ou um cron externo gratuito (ex.: cron-job.org) chamando a URL da Edge Function com um token secreto.
- **Manual**: botão **“Enviar agora”** no painel de Notificadores que chama a mesma Edge Function (com autenticação). Você clica e envia na hora.

### 5. O que eu te entregaria no código

- **Edge Function** `send-notifications` (Deno/TypeScript):
  - Lê notificações e config no Supabase.
  - Monta listas de destinatários por tipo (frequência, aniversário, feriados).
  - Usa templates com placeholders.
  - Envia via Resend (usando `RESEND_API_KEY`).
- **Frontend**:
  - Botão “Enviar agora” na página de Notificadores que chama essa função (com checagem de permissão).
  - Opcional: um “Preview” que só retorna quantos e-mails seriam enviados e para quem (sem enviar).

---

## Resumo

- **Como fazemos**: Supabase Edge Function + Resend; cron ou botão “Enviar agora”.
- **Aumenta custo?** Não, na prática: Edge Functions no free tier e Resend free tier cobrem esse uso.
- **Como faria todo o resto com você**: implementando a Edge Function e o botão “Enviar agora” (e, se quiser, o preview). Você só precisa criar a conta no Resend, colocar a API key nos secrets do Supabase e garantir que existam `email` e, para aniversários, `birth_date` nos alunos.

Se quiser, no próximo passo eu escrevo o código da Edge Function e do botão “Enviar agora” no projeto.
