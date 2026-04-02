# Como gerar PIX e Boleto como pessoa física (Mercado Pago)

O sistema usa **Mercado Pago** para gerar cobranças PIX e boleto. **Pessoa física pode usar** — não é obrigatório ter CNPJ. Siga os passos abaixo.

---

## 1. Conta no Mercado Pago

1. Se ainda não tiver, crie uma conta em **https://www.mercadopago.com.br** (pode ser pessoa física).
2. Baixe o app ou use o site e complete seu cadastro (CPF, dados, etc.).
3. Para **receber** pagamentos pela API, você vai usar o **Painel de Desenvolvedores** (não só o app).

---

## 2. Criar uma “aplicação” e pegar o Access Token

1. Acesse o **Painel de Desenvolvedores**:  
   **https://www.mercadopago.com.br/developers/panel/app**

2. Faça login com a mesma conta Mercado Pago (PF ou PJ).

3. Clique em **“Suas integrações”** ou **“Criar aplicação”**.

4. Clique em **“Nova aplicação”** (ou “Criar aplicação”):
   - **Nome:** por exemplo: `DRM School – Portal Alunos`
   - **Tipo:** Pagamentos online
   - **Integração:** Loja própria / Próprio negócio
   - Salve.

5. Na tela da aplicação criada:
   - Aba **“Credenciais”** ou **“Credenciais de produção”**.
   - Você verá:
     - **Access Token (produção)** — use esse no Vercel para cobranças reais.
     - **Access Token (teste)** — use para testes (sandbox), sem dinheiro real.

6. **Copie o Access Token** (produção ou teste) e guarde em lugar seguro.  
   Ele é no formato: `APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`.

---

## 3. Colocar o token no Vercel

1. No Vercel: projeto → **Settings** → **Environment Variables**.

2. Crie a variável:
   - **Key:** `MP_ACCESS_TOKEN`
   - **Value:** o Access Token que você copiou (produção ou teste).
   - **Environment:** Production (e Preview se quiser).

3. Salve e faça um **Redeploy** do projeto para a variável passar a valer.

Sem o `MP_ACCESS_TOKEN`, os botões “Pagar com PIX” e “Gerar boleto” não vão funcionar (a API retorna erro).

---

## 4. Teste (sandbox) x Produção

- **Credenciais de teste:** pagamentos não movem dinheiro de verdade; servem para testar o fluxo (PIX, boleto, webhook).
- **Credenciais de produção:** pagamentos reais; o valor cai na conta Mercado Pago vinculada à aplicação (sua conta PF).

Para começar, você pode usar só o **token de teste** e depois trocar para o **token de produção** na variável `MP_ACCESS_TOKEN` no Vercel.

---

## 5. Receber o dinheiro (produção)

- O valor pago via PIX ou boleto (com token de **produção**) cai na **conta Mercado Pago** da pessoa que criou a aplicação — no seu caso, sua conta PF.
- No app ou no site do Mercado Pago você pode transferir esse saldo para sua conta bancária (PF).

Não é necessário ter conta jurídica: pessoa física pode criar a aplicação, usar a API e receber normalmente.

---

## 6. Webhook (confirmação automática de pagamento)

Para o sistema **dar baixa sozinho** na parcela quando o pagamento for confirmado:

1. No Painel de Desenvolvedores → sua aplicação → **Webhooks** (ou “Notificações”).
2. Cadastre a URL:
   - **Produção:** `https://drmschool.com.br/api/webhook-pix`
   - (Ou a URL do seu domínio + `/api/webhook-pix`.)
3. Selecione os eventos de **pagamento** (por exemplo: “Pagamento aprovado” / “payment.created”, “payment.updated” — conforme o que o painel oferecer).

Assim, quando o aluno pagar o PIX ou o boleto, o Mercado Pago avisa sua API e o sistema marca a parcela como paga.

---

## Resumo rápido

| Passo | O quê |
|-------|--------|
| 1 | Conta Mercado Pago (PF) em mercadopago.com.br |
| 2 | developers.mercadopago.com.br → Criar aplicação → Credenciais → copiar **Access Token** |
| 3 | Vercel → Environment Variables → `MP_ACCESS_TOKEN` = token → Redeploy |
| 4 | (Opcional) Webhook URL: `https://seu-dominio.com.br/api/webhook-pix` |

Depois disso, no portal do aluno (Minhas Parcelas), os botões **“Pagar com PIX”** e **“Gerar boleto”** passam a funcionar e os pagamentos caem na sua conta Mercado Pago (PF).
