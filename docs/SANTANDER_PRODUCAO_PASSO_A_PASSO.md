# Santander — Sandbox → Produção (passo a passo)

App de produção criada no portal: **Geração Pix - Boleto - Prod**.

Passos abaixo são na ordem certa. O que **só você** consegue fazer está marcado com 👤.

## 1) No portal Santander (você) 👤

### 1.1 APIs associadas
Na app **Geração Pix - Boleto - Prod** → aba **APIs Associadas**, garanta que aparecem:

- **Pix – Geração de QR Code**
- **Cobrança / Emissão de Boletos** (Hub de Cobrança)

Se faltar alguma, **Adicionar Produtos** → incluir.

### 1.2 Webhook
Cadastre na aplicação:

```
https://portalalunos.vercel.app/api/webhook-santander
```

Marque ativo para Pix e Boleto.

### 1.3 Certificado A1 de produção
Anexe o `.cer` da app de produção. Peça ao gerente o **`.pfx`** correspondente (com senha) — o `.cer` sozinho **não autentica** API.

### 1.4 Convênio de produção
Pergunte ao gerente o **código do convênio de cobrança em produção** (provavelmente diferente do `000600010` que era de sandbox).

## 2) Gerar Base64 do PFX (você) 👤

PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\caminho\cert-prod.pfx")) | clip
```

O Base64 já está copiado. Teste tamanho com `(Get-Clipboard).Length` (deve ser bem maior que 1000).

## 3) Vercel — Settings → Environment Variables (você) 👤

Marque **Production** e ajuste:

| Variável | Valor |
|----------|-------|
| `SANTANDER_ENV` | `production` |
| `SANTANDER_API_BASE_URL` | apague (o código resolve sozinho) |
| `SANTANDER_BILLING_ENVIRONMENT` | `PRODUCAO` |
| `SANTANDER_PIX_API_MODE` | `collection` |
| `SANTANDER_CLIENT_ID` | Client ID **da app prod** |
| `SANTANDER_CLIENT_SECRET` | Secret **da app prod** |
| `SANTANDER_CERT_PFX_BASE64` | Base64 do .pfx **produção** |
| `SANTANDER_CERT_PASSWORD` | Senha do .pfx |
| `SANTANDER_PIX_KEY` | Chave PIX **real** da conta PJ |
| `SANTANDER_COVENANT_CODE` | Convênio de produção |
| `SANTANDER_BENEFICIARY_NAME` | Razão social da escola |
| `SANTANDER_BENEFICIARY_DOCUMENT` | CNPJ só números |
| `FINANCE_PROVIDER` | `santander` |
| `VITE_FINANCE_PROVIDER` | `santander` |
| `SANTANDER_ENABLED` | `true` |
| `SANTANDER_WORKSPACE_ID` | **apague** o de sandbox (vamos criar o de produção) |
| `SANTANDER_WEBHOOK_SECRET` | só se o banco fornecer |

Mantenha `MP_ACCESS_TOKEN` para rollback.

**Save → Deployments → Redeploy** (Production).

## 4) Front no HostGator (você) 👤

```bash
npm run build
```

Suba `dist/` para `/portalsolalunos/` no HostGator.

## 5) Verificar configuração no portal Sol (você) 👤

1. Abra **Financeiro Alunos** logado como staff.
2. Bloco amarelo **Configuração Santander (workspace)** → **Verificar configuração**.
3. Esperado:
   - Ambiente: **PRODUCAO**
   - OAuth (token Santander): **OK**
   - Workspace configurado: vazio (vai criar agora)

Se OAuth falhar:
- “Falha ao obter token” → certificado errado / não bate com a app.
- Confirme `SANTANDER_CLIENT_ID/SECRET` da app **produção** (não da sandbox).

## 6) Criar workspace de produção (você) 👤

No mesmo bloco:

1. Convênio: o **convênio de produção**.
2. **Criar workspace**.
3. Copie o `SANTANDER_WORKSPACE_ID=...`.

No Vercel: cole em `SANTANDER_WORKSPACE_ID` → **Redeploy**.

Volte ao portal Sol → **Verificar configuração** → tudo verde.

## 7) Supabase (uma única vez)

No SQL Editor:

1. `supabase-santander-prep.sql`
2. `supabase-santander-rls.sql`

## 8) Teste com valor baixo (você) 👤

1. Em **Financeiro Alunos**, escolha um aluno-teste / parcela R$ 1,00.
2. **Gerar PIX**.
3. Copia e cola **deve** começar com `000201`.
4. Pague pelo **seu** Inter / Nubank.
5. Confira:
   - Saldo na conta PJ Santander.
   - Logs Vercel em `/api/webhook-santander` (deve receber notificação).
   - Parcela com baixa em `student_finance_payments` (status pago).

## 9) Boleto

Em produção, **Gerar boleto** já cai no Santander automaticamente — mesmo workspace e convênio. A linha digitável e o PDF base64 voltam pelo Hub de Cobrança.

## 10) Rollback rápido

Se algo der errado em produção, no Vercel:

```
FINANCE_PROVIDER = mercado_pago
VITE_FINANCE_PROVIDER = mercado_pago
SANTANDER_ENABLED = false
```

Redeploy → cobrança volta a ser via Mercado Pago.

---

## Itens prontos no código (não precisa fazer nada)

- API PIX e boleto via Hub de Cobrança Santander.
- Endpoint `/api/santander-status` para diagnosticar configuração.
- Painel **Configuração Santander** no Financeiro Alunos.
- Webhook `/api/webhook-santander` (baixa automática quando o banco notificar).
- Validação EMV `000201…` antes de devolver QR ao app do banco.
- Rollback Mercado Pago só ajustando `FINANCE_PROVIDER`.

## O que só o banco faz 🏦

- Aprovar a app de produção.
- Liberar APIs de produção para o Client ID criado.
- Cadastrar/contratar **Cobrança Registrada** com convênio.
- Confirmar chave PIX da conta.

Sem isso a app **mostra** Client ID, mas as chamadas voltam erro.
