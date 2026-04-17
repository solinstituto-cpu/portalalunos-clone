# Plano de Integracao Santander (Futuro)

Este documento descreve como integrar o financeiro do portal com o Banco Santander, mantendo a baixa automatica de parcelas.

## O que ja da para fazer **sem** conta Santander (preparacao)

1. **SQL:** executar `supabase-santander-prep.sql` e em seguida `supabase-santander-rls.sql` no Supabase.
2. **Codigo:** tipos e helpers em `src/lib/bankCharges.ts`, `src/lib/financeProvider.ts`; persistencia em `api/lib/bankChargesDb.ts` e espelho automatico do Mercado Pago em `api/lib/mirrorMercadoPagoCharge.ts` (chamado por `gerar-pix` e `gerar-boleto` apos sucesso).
3. **Config:** definir no Vercel apenas placeholders documentados em `docs/CONFIGURACAO-FINANCEIRO.md` secao Santander (`FINANCE_PROVIDER`, `VITE_FINANCE_PROVIDER`); manter `mercado_pago` ate ter credenciais.
4. **Fase 2 em diante** (chamadas API Santander, webhook real): depende de credenciais e homologacao no banco.

## Objetivo

- Gerar cobrancas (PIX e boleto) via Santander.
- Receber confirmacao de pagamento automaticamente.
- Dar baixa da parcela automaticamente em `student_finance_payments`.
- Preservar o fluxo atual com Mercado Pago durante transicao.

## Estado atual (ja existente no sistema)

- Geracao de cobrancas via API:
  - `api/gerar-pix.ts`
  - `api/gerar-boleto.ts`
- Webhook de confirmacao:
  - `api/webhook-pix.ts`
- Baixa de parcela:
  - tabela `student_finance_payments`
  - rota `api/financeiro/dar-baixa.ts`

## Estrategia de migracao recomendada

### Fase 1 - Preparacao (sem mudar comportamento atual)

1. Criar tabelas de conciliacao e webhook (script SQL preparado em `supabase-santander-prep.sql`).
2. Incluir variaveis de ambiente de Santander (sem habilitar em producao).
3. Definir padrao de idempotencia para eventos de webhook.

### Fase 2 - Integracao tecnica Santander

1. Implementar endpoint para criar cobranca PIX no Santander.
2. Implementar endpoint para criar boleto no Santander.
3. Salvar resposta do banco em tabela de conciliacao (`bank_charges`).
4. Implementar webhook Santander:
   - validar assinatura/token;
   - registrar evento bruto;
   - conciliar por identificador unico;
   - aplicar baixa automatica.

### Fase 3 - Rollout controlado

1. Habilitar por feature flag (`FINANCE_PROVIDER=santander`) apenas em homologacao.
2. Testar cenarios: pago, expirado, cancelado, duplicidade, webhook repetido.
3. Habilitar producao gradualmente.

## Modelo funcional proposto

### 1) Criacao de cobranca

Entrada:
- `student_id`, `enrollment_id`, `parcela_numero`, `valor`, `data_vencimento`.

Saida esperada:
- `provider_charge_id` (id da cobranca no Santander),
- `txid` (PIX) ou `nosso_numero`/linha digitavel (boleto),
- payload completo para auditoria.

Persistencia:
- registrar em `bank_charges` com status `pending`.

### 2) Recebimento de webhook

Fluxo:
1. Recebe notificacao do Santander.
2. Valida autenticidade (assinatura/certificado/token).
3. Busca cobranca por `provider_charge_id` ou campo de correlacao.
4. Se status de pagamento confirmado:
   - atualiza `bank_charges` para `paid`;
   - cria registro em `student_finance_payments` (idempotente).

### 3) Regra de baixa automatica

Mapeamento minimo para baixa:
- `student_id`
- `enrollment_id` (opcional, recomendado)
- `parcela_numero`
- `valor_parcela`
- `valor_pago`
- `data_vencimento`
- `data_pagamento`

Regra:
- Se ja existir baixa para `(enrollment_id, parcela_numero)` ou `(student_id, parcela_numero)`, nao duplicar.

## Requisitos de seguranca

- Segredo de webhook fora do codigo (env vars).
- Validacao forte de origem/assinatura.
- Idempotencia por `provider_event_id` (nao processar 2x o mesmo evento).
- Logs de auditoria com payload original.

## Tabelas propostas

Ver script:
- `supabase-santander-prep.sql`

Tabelas:
- `bank_charges`: cobrancas unificadas por provedor.
- `bank_webhook_events`: historico de eventos recebidos.

## Campos de correlacao recomendados

No momento de criar cobranca no banco, enviar e persistir:
- `metadata.student_id`
- `metadata.enrollment_id`
- `metadata.parcela_numero`
- `metadata.system_ref` (`enrollmentId:parcelaNumero`)

Isso simplifica conciliacao no webhook.

## Feature flags sugeridas

- `FINANCE_PROVIDER=mercado_pago|santander`
- `SANTANDER_ENABLED=true|false`
- `SANTANDER_WEBHOOK_STRICT=true|false`

## Cenarios de teste obrigatorios

1. PIX pago dentro do prazo.
2. Boleto pago apos emissao.
3. Cobranca vencida/expirada.
4. Webhook duplicado.
5. Webhook fora de ordem.
6. Divergencia de valor (pago menor/maior).
7. Cancelamento/estorno.

## Plano de contingencia

- Se webhook falhar, usar reconciliacao por consulta ativa (job periodico por status pending).
- Manter fluxo manual de baixa disponivel para excecoes.

## Resultado esperado da integracao

- Baixa automatica confiavel em `student_finance_payments`.
- Rastreabilidade ponta a ponta (cobranca -> webhook -> baixa).
- Troca de provedor sem reescrever regras de negocio de parcelas.

