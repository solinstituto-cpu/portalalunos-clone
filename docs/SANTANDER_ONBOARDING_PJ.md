# Onboarding Santander — Conta PJ (PIX + Boleto)

Perfil atual do projeto:

| Item | Situação |
|------|----------|
| Produtos | **PIX** e **Boleto (Cobrança)** |
| Conta | **PJ** (Santander Empresas) |
| Ambiente | **Sandbox** — app **PixGerar** (PIX QR Code) |
| Certificado | Inserido no portal pelo financeiro; **também** exportar `.pfx` para o Vercel (mTLS) |
| Código PIX | Implementado em `api/gerar-pix.ts` + `api/webhook-santander.ts` |

O financeiro do portal **continua no Mercado Pago** até homologação. A camada `bank_charges` já prepara a troca de provedor.

---

## 1. O que fazer no Portal do Desenvolvedor

URL: [https://developer.santander.com.br](https://developer.santander.com.br)

Login com usuário vinculado à **conta PJ** da escola.

### 1.1 Sandbox (homologação)

Seguir o manual *Portal do Desenvolvedor v1.0.0*:

1. **Criar aplicação em sandbox** (com empresa PJ vinculada).
2. Na aplicação, habilitar/aderir aos produtos:
   - **PIX** (geração de QR Code / cobrança imediata ou com vencimento, conforme oferta do banco).
   - **Cobrança / Boletos** (registro e liquidação).
3. Anotar na aplicação:
   - **Client ID**
   - **Client Secret**
   - Ambiente (**sandbox** vs produção)
4. **Certificado digital A1** — ver seção **Arquivo .cer`** abaixo.
5. **Chave PIX** da conta PJ (CNPJ ou EVP cadastrada no banco).

### 1.1.1 Onde ficam `SANTANDER_WORKSPACE_ID` e `SANTANDER_COVENANT_CODE`?

**Não há tela no portal que “gere” esses dois valores prontos.** É normal não achar.

| Variável | Onde obter |
|----------|------------|
| **`SANTANDER_COVENANT_CODE`** | **Gerente Santander / contrato de cobrança registrada** (código do convênio da conta PJ). Também pode aparecer no **Santander Empresas (internet banking)** em Cobrança → Convênios. **Não** é Client ID. |
| **`SANTANDER_WORKSPACE_ID`** | **Criado pela API** depois que você tem o convênio. No portal você só habilita o produto **Emissão de Boletos / Hub de Cobrança** na mesma aplicação (além do Pix QR Code). |

**Produto no portal:** na aplicação sandbox, confirme adesão a **Cobrança / Emissão de Boletos** (não só “Pix - Geração de QR Code”). Sem isso, a API de workspace retorna erro.

**Criar workspace pelo portal (API de apoio):**

1. Coloque no Vercel pelo menos: `SANTANDER_CLIENT_ID`, `SANTANDER_CLIENT_SECRET`, certificado, `SANTANDER_COVENANT_CODE` (quando o banco passar).
2. Com login de **staff** no portal da escola (**https://solinstituto.com.br/portalsolalunos** — **não** no site developer.santander.com.br), use a seção **“Configuração Santander (workspace)”** em Financeiro Alunos, **ou** no console (F12) do mesmo site:

```javascript
// Listar workspaces existentes
fetch('https://portalalunos.vercel.app/api/santander-workspaces', {
  headers: { Authorization: 'Bearer ' + localStorage.getItem('authToken') }
}).then(r => r.json()).then(console.log);

// Criar workspace (substitua o convênio)
fetch('https://portalalunos.vercel.app/api/santander-workspaces', {
  method: 'POST',
  headers: {
    Authorization: 'Bearer ' + localStorage.getItem('authToken'),
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ covenantCode: 'SEU_CONVENIO_AQUI', description: 'Portal Sol' })
}).then(r => r.json()).then(console.log);
```

3. Na resposta, copie `workspaceId` → `SANTANDER_WORKSPACE_ID` no Vercel → **Redeploy**.

**Sandbox:** o banco costuma informar um **convênio de teste**; em produção usa o convênio real da escola.

#### Arquivo `.cer` (ex.: `Certificado para o banco- Sol.cer`)

O `.cer` é **só o certificado público**. A API no Vercel precisa também da **chave privada** (`.key`) ou de um **`.pfx`/`.p12`** (certificado + chave + senha).

**Peça ao financeiro:** `.pfx` com senha (melhor opção) **ou** o arquivo `.key` que foi gerado junto com este `.cer`.

| No Vercel | Arquivo |
|-----------|---------|
| `SANTANDER_CERT_PFX_BASE64` + `SANTANDER_CERT_PASSWORD` | `.pfx` / `.p12` |
| `SANTANDER_CERT_PEM_BASE64` + `SANTANDER_KEY_PEM_BASE64` | `.cer` convertido para PEM + `.key` em PEM |

### 1.2 Webhook (quando a aplicação existir)

Cadastrar URL de notificação (homologação):

```text
https://portalalunos.vercel.app/api/webhook-santander
```

(Substitua pelo domínio definitivo se for outro, ex.: `solinstituto.com.br`.)

### 1.3 Produção

Só após testes em sandbox:

1. **Criar aplicação própria em produção** (ou **com parceiro**, se o contrato for via integrador).
2. Repetir adesão PIX + Cobrança.
3. Trocar credenciais e certificado de **produção** no Vercel.

---

## 2. O que pedir ao Santander (sem “documentos de apoio”)

Abrir chamado com **gerente de relacionamento** ou **cash / API empresas** e solicitar por escrito:

1. **Acesso ao sandbox** da aplicação com produtos **PIX** e **Cobrança (boleto)** habilitados.
2. **Documentação técnica** (PDF ou OpenAPI/Swagger) para:
   - OAuth 2.0 (token URL, escopos, mTLS).
   - API **PIX cobrança** (criar cobrança, consultar, cancelar, webhook).
   - API **Cobrança boleto** (registrar, linha digitável, PDF, baixa, webhook).
3. **URLs base** de sandbox e produção.
4. Formato de **webhook** (headers, assinatura, idempotência, códigos de status).
5. Confirmação se o boleto usa o mesmo webhook do PIX ou endpoint separado.
6. Prazo e processo de **homologação** antes de produção.

Sem esses itens não é possível implementar a Fase 2 no código com segurança.

---

## 3. Credenciais que o portal precisará (Vercel)

Quando o sandbox estiver ativo, configure (valores reais só em ambiente seguro):

| Variável | Uso |
|----------|-----|
| `FINANCE_PROVIDER` | `santander` |
| `VITE_FINANCE_PROVIDER` | `santander` |
| `SANTANDER_ENABLED` | `true` só em homologação/produção Santander |
| `SANTANDER_ENV` | `sandbox` ou `production` |
| `SANTANDER_CLIENT_ID` | Portal → aplicação |
| `SANTANDER_CLIENT_SECRET` | Portal → aplicação |
| `SANTANDER_CERT_PFX_BASE64` | Certificado A1 em base64 (ou path em servidor dedicado) |
| `SANTANDER_CERT_PASSWORD` | Senha do certificado |
| `SANTANDER_PIX_KEY` | Chave PIX recebedora (CNPJ/EVP) |
| `SANTANDER_WEBHOOK_SECRET` | Segredo para validar notificações (se o banco fornecer) |
| `SANTANDER_API_BASE_URL` | URL base sandbox/produção (conforme doc técnica) |
| `SANTANDER_PIX_API_MODE` | `collection` (padrão — Hub de Cobrança / PixGerar) ou `bacen` (`/pix/v2/cob`) |
| `SANTANDER_WORKSPACE_ID` | ID do workspace de cobrança (portal → após criar workspace) |
| `SANTANDER_COVENANT_CODE` | Código do convênio de cobrança (gerente Santander) |
| `SANTANDER_BENEFICIARY_NAME` | Razão social do beneficiário (escola) |
| `SANTANDER_BENEFICIARY_DOCUMENT` | CNPJ do beneficiário (só números) |
| `SANTANDER_BILLING_ENVIRONMENT` | `sandbox` (homologação) ou `PRODUCAO` — **não** use `TESTE` |

### QR rejeitado no app do banco (ex.: Inter — QR128H)

- Código gerado em **sandbox** costuma **não funcionar** em apps reais (só homologação Santander).
- O portal agora exige EMV válido (`000201…`). Se ainda falhar em **PRODUCAO**, confira chave PIX e convênio com o gerente.
- Após mudar `SANTANDER_BILLING_ENVIRONMENT`, gere **nova** cobrança (parcela nova ou expire a pendente no Supabase).

### Erro HTTP 404 `ApplicationNotFound` em `/pix/v2/cob`

A aplicação **PixGerar** no portal **não** usa a API BACEN `/pix/v2/cob`. Use `SANTANDER_PIX_API_MODE=collection` (já é o padrão no código) e preencha workspace + convênio.

Manter **`MP_ACCESS_TOKEN`** para rollback rápido.

---

## 4. O que já pode fazer hoje (sem Santander)

1. **Supabase:** executar `supabase-santander-prep.sql` e `supabase-santander-rls.sql`.
2. **Vercel:** manter `FINANCE_PROVIDER=mercado_pago` e `SANTANDER_ENABLED=false`.
3. **Operação:** continuar PIX/boleto via Mercado Pago normalmente.

---

## 5. O que implementaremos no código (Fase 2)

Após receber credenciais sandbox + documentação técnica:

1. Cliente HTTP Santander (OAuth + mTLS) em `server/lib/santander/`.
2. Branch em `api/gerar-pix.ts` e `api/gerar-boleto.ts` quando `FINANCE_PROVIDER=santander`.
3. Nova rota `api/webhook-santander.ts` → baixa em `student_finance_payments` + `bank_charges`.
4. Testes: PIX pago, boleto pago, expirado, webhook duplicado.

Checklist completo: `docs/CHECKLIST_GO_LIVE_SANTANDER.md`.

---

## 6. Informações para enviar quando o sandbox existir

Para iniciar a implementação, envie (por canal seguro, não no chat público):

- Client ID e Client Secret **sandbox**
- Confirmação de produtos habilitados (PIX + Boleto)
- Arquivo do certificado A1 (ou instrução de upload no Vercel)
- Chave PIX da conta
- PDF/link da **documentação técnica** das APIs
- Print ou export da tela **Detalhes da aplicação** (URLs, webhook)

Com isso a integração no portal segue o plano em `docs/PLANO_INTEGRACAO_SANTANDER.md`.
