# Configuração do Módulo Financeiro

Guia para configurar as variáveis de ambiente e integrações necessárias para o módulo financeiro do Portal do Aluno.

---

## 1. Envio de Recibo por E-mail (Resend)

**Onde configurar:** Vercel → Settings → Environment Variables  
**Nome da variável:** `RESEND_API_KEY`  
**Valor:** Chave da API Resend (formato `re_xxxxxxxxx`)

O envio de recibos por e-mail usa o serviço [Resend](https://resend.com).

### Passo a passo

1. **Criar conta no Resend**
   - Acesse https://resend.com/signup
   - Cadastre-se (há plano gratuito com limite de envios)

2. **Obter a API Key**
   - Faça login em https://resend.com
   - Vá em **API Keys** (ou https://resend.com/api-keys)
   - Clique em **Create API Key**
   - Dê um nome (ex.: `portal-alunos-producao`)
   - Escolha **Sending access** (apenas envio) ou **Full access**
   - Clique em **Create API Key**
   - **Copie a chave imediatamente** — ela só é exibida uma vez
   - O formato é algo como: `re_xxxxxxxxxxxxxxxxxxxxxxxxxx`

3. **Configurar no Vercel**
   - Acesse o projeto no Vercel → **Settings** → **Environment Variables**
   - Adicione:
     - **Name:** `RESEND_API_KEY`
     - **Value:** `re_xxxxxxxxx` (a chave que você copiou)
     - **Environment:** Production (e Preview se quiser testar)
   - Salve e faça um novo deploy

4. **E-mail do remetente**
   - O sistema usa o e-mail configurado em **Gestão → Notificadores** (campo "E-mail do remetente")
   - Se não houver, usa `onboarding@resend.dev` (domínio de teste do Resend)
   - Para produção, cadastre seu domínio no Resend e use um e-mail como `financeiro@suaescola.com.br`

---

## 2. Mercado Pago (PIX e Boleto)

Para cobranças PIX e boleto:

- **MP_ACCESS_TOKEN** — Token de produção do Mercado Pago (Vercel → Environment Variables)
- Obtenha em: https://www.mercadopago.com.br/developers/panel/app

---

## 3. Supabase

- **SUPABASE_URL** — URL do projeto
- **SUPABASE_SERVICE_ROLE_KEY** — Chave de serviço (para APIs serverless)
- **VITE_SUPABASE_URL** e **VITE_SUPABASE_ANON_KEY** — Para o frontend

---

## 4. JWT (Login)

- **JWT_SECRET** — Mínimo 16 caracteres, para assinatura dos tokens de login

---

## 5. Lembretes por E-mail (Notificadores)

Para o botão "Enviar lembretes" no Relatório de Inadimplência:

- **VITE_NOTIFICATION_CRON_SECRET** — No `.env` do frontend, mesmo valor de **NOTIFICATION_CRON_SECRET** da Edge Function do Supabase
- O aviso "Lembrete de Parcelas" deve estar ativo em **Gestão → Notificadores**

---

## Resumo das variáveis (Vercel)

| Variável | Obrigatória | Descrição |
|----------|-------------|-----------|
| `RESEND_API_KEY` | Para recibo por e-mail | Chave da API Resend |
| `MP_ACCESS_TOKEN` | Para PIX/Boleto | Token Mercado Pago |
| `SUPABASE_URL` | Sim | URL do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Sim | Chave de serviço |
| `JWT_SECRET` | Sim | Segredo para JWT (min. 16 chars) |
| `VITE_SUPABASE_URL` | Sim | URL (frontend) |
| `VITE_SUPABASE_ANON_KEY` | Sim | Chave anônima (frontend) |
| `VITE_NOTIFICATION_CRON_SECRET` | Para lembretes | Mesmo valor do Supabase |
| `FINANCE_PROVIDER` | Opcional (futuro Santander) | `mercado_pago` (padrão) |
| `VITE_FINANCE_PROVIDER` | Opcional (frontend) | `mercado_pago` (padrão) |

---

## 6. Renegociação de parcelas

Para usar o botão **Renegociar** em Financeiro Alunos (alterar data/valor de parcelas):

1. Execute o script `supabase-parcela-overrides.sql` no Supabase SQL Editor
2. Isso cria a tabela `enrollment_parcela_overrides` e as políticas RLS

---

## 7. Nota Fiscal (NF-e / NFS-e)

A emissão de nota fiscal exige certificado digital A1 e integração com provedor (NFE.io, Focus NFe, etc.).  
Veja a página **Portal Pagamentos → Nota Fiscal** para o guia de integração e provedores recomendados.

---

## 8. Preparação Santander (sem credenciais ainda)

Use isto **antes** de ter Client ID / certificado do banco. Não altera o comportamento atual do Mercado Pago se as variáveis abaixo não forem mudadas.

### 8.1 Scripts no Supabase (SQL Editor)

1. `supabase-santander-prep.sql` — cria `bank_charges` e `bank_webhook_events` (conciliação e idempotência de webhooks).
2. `supabase-santander-rls.sql` — RLS: `anon` só **SELECT**; escrita apenas pelas APIs com **service role**.

### 8.2 Variáveis de ambiente (placeholders)

| Variável | Onde | Valor até ter Santander |
|----------|------|-------------------------|
| `FINANCE_PROVIDER` | Vercel (server / APIs) | `mercado_pago` (padrão) |
| `VITE_FINANCE_PROVIDER` | Vercel (build frontend) | `mercado_pago` ou omitir |
| `SANTANDER_ENABLED` | Vercel | `false` ou omitir |

Quando o banco liberar credenciais, siga `docs/PLANO_INTEGRACAO_SANTANDER.md`, `docs/SANTANDER_ONBOARDING_PJ.md` (roteiro conta PJ, PIX + boleto) e `docs/CHECKLIST_GO_LIVE_SANTANDER.md`.

**Perfil atual:** conta **PJ**, produtos **PIX + Boleto**, sandbox **a confirmar**, documentação técnica **a solicitar ao banco** (portal sem “documentos de apoio”).

Variáveis previstas na Fase 2 (preencher só após sandbox): `SANTANDER_ENV`, `SANTANDER_CLIENT_ID`, `SANTANDER_CLIENT_SECRET`, `SANTANDER_CERT_PFX_BASE64`, `SANTANDER_CERT_PASSWORD`, `SANTANDER_PIX_KEY`, `SANTANDER_WEBHOOK_SECRET`, `SANTANDER_API_BASE_URL` — detalhes em `docs/SANTANDER_ONBOARDING_PJ.md`.

### 8.3 Código de apoio (repositório)

- `src/lib/bankCharges.ts` — tipos e `buildFinanceSystemRef` / `parseFinanceSystemRef` para correlacionar parcela ↔ webhook.
- `src/lib/financeProvider.ts` — leitura de `VITE_FINANCE_PROVIDER` no cliente.
- `api/lib/bankChargesDb.ts` — funções `insertBankCharge` e `insertBankWebhookEvent` para uso futuro nas rotas de cobrança/webhook (não chamam o Santander).
- **Espelho Mercado Pago:** após gravar com sucesso em `pix_charges` ou `boleto_charges`, as APIs `gerar-pix` e `gerar-boleto` tentam inserir uma linha em `bank_charges` (`provider: mercado_pago`). Se a tabela ainda não existir ou houver cobrança pendente duplicada (índice único), o erro é só logado e a cobrança MP segue normal.
- **Webhook `api/webhook-pix`:** quando o Mercado Pago confirma pagamento (PIX ou boleto) e a baixa roda em `pix_charges`/`boleto_charges`, a mesma rota atualiza `bank_charges` para `paid` e preenche `paid_at`, usando o id do pagamento no MP em `provider_txid` / `provider_charge_id`.
