# Plano de Integração PIX - Portal dos Alunos

## Objetivo
Permitir que parcelas geradas no sistema possam ser pagas via PIX, com geração automática de QR Code e código copia-e-cola, e baixa automática quando o pagamento for confirmado.

---

## Opções de Bancos/Gateways

### 1. **Mercado Pago** (Recomendado para início)
- ✅ API simples e bem documentada
- ✅ Sandbox gratuito para testes
- ✅ Não precisa ter conta PJ
- ✅ Webhook para confirmação automática
- 💰 Taxa: ~0,99% a 1,99% por transação PIX
- 📚 Docs: https://www.mercadopago.com.br/developers/pt/docs

### 2. **PagSeguro**
- ✅ API robusta
- ✅ Sandbox disponível
- ✅ Aceita PF e PJ
- 💰 Taxa: ~0,99% por PIX
- 📚 Docs: https://dev.pagseguro.uol.com.br/

### 3. **Asaas** (Muito usado por escolas)
- ✅ Focado em cobranças recorrentes
- ✅ Emite boleto + PIX na mesma cobrança
- ✅ API simples
- ✅ Régua de cobrança automática (lembretes)
- 💰 Taxa: R$ 0,49 a R$ 0,99 por PIX
- 📚 Docs: https://docs.asaas.com/

### 4. **Gerencianet (Efí Bank)**
- ✅ PIX instantâneo com QR Code
- ✅ Webhook em tempo real
- ✅ Sandbox completo
- 💰 Taxa: ~1% por transação
- 📚 Docs: https://dev.efipay.com.br/

### 5. **Banco do Brasil / Itaú / Bradesco / Santander**
- ⚠️ Requer conta PJ no banco
- ⚠️ Processo de homologação mais burocrático
- ⚠️ APIs mais complexas
- ✅ Taxas geralmente menores para alto volume

---

## Arquitetura Proposta

```
┌─────────────────────────────────────────────────────────────────┐
│                      PORTAL DOS ALUNOS                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. Aluno acessa "Minhas Parcelas"                              │
│  2. Clica em "Pagar com PIX"                                    │
│  3. Sistema chama API do gateway                                │
│  4. Gateway retorna QR Code + código copia-e-cola               │
│  5. Aluno paga via app do banco                                 │
│  6. Gateway envia webhook confirmando pagamento                 │
│  7. Sistema dá baixa automática na parcela                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Etapas de Implementação

### Fase 1: Configuração (1-2 dias)
- [ ] Escolher gateway de pagamento
- [ ] Criar conta e obter credenciais (Client ID, Client Secret, Access Token)
- [ ] Configurar webhook URL (ex: `https://portalalunos.vercel.app/api/webhook-pix`)
- [ ] Armazenar credenciais de forma segura (variáveis de ambiente Vercel)

### Fase 2: Backend/API (3-5 dias)
- [ ] Criar tabela `pix_charges` no Supabase:
  ```sql
  CREATE TABLE pix_charges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID REFERENCES student_enrollments(id),
    student_id UUID REFERENCES students(id),
    parcela_numero INTEGER NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    txid TEXT UNIQUE,  -- ID da transação no gateway
    qr_code TEXT,      -- Imagem base64 do QR Code
    qr_code_text TEXT, -- Código copia-e-cola
    status TEXT DEFAULT 'pending', -- pending, paid, expired, cancelled
    expires_at TIMESTAMP,
    paid_at TIMESTAMP,
    gateway_response JSONB,
    created_at TIMESTAMP DEFAULT NOW()
  );
  ```

- [ ] Criar Edge Function ou API Route para gerar cobrança PIX:
  ```typescript
  // /api/gerar-pix.ts
  export async function POST(req) {
    const { enrollmentId, parcelaNumero, valor, studentId, studentName } = await req.json();
    
    // Chamar API do gateway (ex: Mercado Pago)
    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.MP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        transaction_amount: valor,
        payment_method_id: 'pix',
        payer: { email: studentEmail },
        description: `Parcela ${parcelaNumero} - ${studentName}`
      })
    });
    
    const data = await response.json();
    
    // Salvar no banco
    await supabase.from('pix_charges').insert({
      enrollment_id: enrollmentId,
      student_id: studentId,
      parcela_numero: parcelaNumero,
      valor,
      txid: data.id,
      qr_code: data.point_of_interaction.transaction_data.qr_code_base64,
      qr_code_text: data.point_of_interaction.transaction_data.qr_code,
      expires_at: data.date_of_expiration
    });
    
    return { qrCode, qrCodeText, expiresAt };
  }
  ```

- [ ] Criar endpoint de webhook para receber confirmação:
  ```typescript
  // /api/webhook-pix.ts
  export async function POST(req) {
    const { data } = await req.json();
    
    if (data.status === 'approved') {
      // Buscar cobrança pelo txid
      const { data: charge } = await supabase
        .from('pix_charges')
        .select('*')
        .eq('txid', data.id)
        .single();
      
      if (charge) {
        // Atualizar status da cobrança
        await supabase.from('pix_charges').update({
          status: 'paid',
          paid_at: new Date().toISOString()
        }).eq('id', charge.id);
        
        // Dar baixa na parcela
        await insertFinancePayment({
          student_id: charge.student_id,
          enrollment_id: charge.enrollment_id,
          parcela_numero: charge.parcela_numero,
          valor_parcela: charge.valor,
          valor_pago: data.transaction_amount,
          data_vencimento: charge.data_vencimento,
          data_pagamento: new Date().toISOString().slice(0, 10)
        });
      }
    }
    
    return { received: true };
  }
  ```

### Fase 3: Frontend (2-3 dias)
- [ ] Adicionar botão "Pagar com PIX" na lista de parcelas
- [ ] Criar modal/página mostrando:
  - QR Code (imagem)
  - Código copia-e-cola com botão "Copiar"
  - Valor da parcela
  - Data de expiração
  - Status em tempo real (polling ou WebSocket)
- [ ] Feedback visual quando pagamento for confirmado

### Fase 4: Gestão/Admin (1-2 dias)
- [ ] Listar cobranças PIX geradas
- [ ] Mostrar status (pendente, pago, expirado)
- [ ] Permitir cancelar cobrança pendente
- [ ] Relatório de pagamentos PIX

### Fase 5: Testes e Deploy (2-3 dias)
- [ ] Testar em sandbox/homologação
- [ ] Testar webhook com ngrok ou similar
- [ ] Testar fluxo completo: gerar → pagar → baixa automática
- [ ] Deploy em produção
- [ ] Monitorar primeiras transações reais

---

## Variáveis de Ambiente Necessárias

```env
# Mercado Pago (exemplo)
MP_ACCESS_TOKEN=APP_USR-xxxxxxx
MP_PUBLIC_KEY=APP_USR-xxxxxxx
MP_WEBHOOK_SECRET=xxxxxxx

# Ou Asaas
ASAAS_API_KEY=xxxxxxx
ASAAS_WALLET_ID=xxxxxxx

# URL base para webhooks
WEBHOOK_BASE_URL=https://portalalunos.vercel.app
```

---

## Estimativa de Tempo Total
- **Mínimo**: 7-10 dias de desenvolvimento
- **Com testes completos**: 10-15 dias

---

## Próximos Passos
1. **Definir qual gateway usar** (recomendo começar com Mercado Pago ou Asaas)
2. **Criar conta no gateway escolhido**
3. **Obter credenciais de sandbox/teste**
4. **Iniciar desenvolvimento**

---

## Observações
- O Vercel suporta API Routes que podem servir como backend para as integrações
- Alternativamente, pode-se usar Supabase Edge Functions
- Para ambiente de testes, alguns gateways permitem simular pagamentos
- Considerar prazo de validade do PIX (geralmente 24h a 7 dias)

---

*Documento criado em: Março/2026*
*Status: Aguardando definição do gateway*
