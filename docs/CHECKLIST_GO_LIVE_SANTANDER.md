# Checklist de Go-Live Santander

Use este checklist quando for ativar Santander em homologacao/producao.

## 1) Cadastro e credenciais

- [ ] App Santander aprovado (PIX e/ou boleto).
- [ ] Chaves de API/Client ID/Client Secret emitidas.
- [ ] Certificado (se exigido) instalado no ambiente server.
- [ ] Webhook URL cadastrada no painel Santander.

## 2) Ambiente e variaveis

- [ ] `FINANCE_PROVIDER` configurado para `santander` no ambiente alvo.
- [ ] Variaveis Santander configuradas (endpoint, credenciais, webhook secret).
- [ ] Variaveis antigas mantidas para rollback rapido.

## 3) Banco de dados

- [ ] Script `supabase-santander-prep.sql` executado.
- [ ] Script `supabase-santander-rls.sql` executado (RLS leitura anon).
- [ ] Tabelas `bank_charges` e `bank_webhook_events` criadas.
- [ ] Indices e constraints validados.

## 4) Segurança

- [ ] Validacao de assinatura de webhook habilitada.
- [ ] Bloqueio de origem indevida no endpoint.
- [ ] Segredos apenas em variaveis de ambiente.
- [ ] Logs sem vazar dados sensiveis.

## 5) Regras de negocio

- [ ] Correlacao de parcela garantida (`student_id`, `enrollment_id`, `parcela_numero`).
- [ ] Idempotencia implementada (evento duplicado nao duplica baixa).
- [ ] Divergencia de valor tratada (pago menor/maior).
- [ ] Estorno/cancelamento com tratamento definido.

## 6) Testes de homologacao

- [ ] PIX pago com webhook recebido e baixa aplicada.
- [ ] Boleto pago com webhook/retorno e baixa aplicada.
- [ ] Cobranca expirada nao baixa parcela.
- [ ] Webhook duplicado processa uma vez.
- [ ] Falha temporaria de API reprocessa sem duplicar.

## 7) Operacao e monitoramento

- [ ] Dashboard/consulta para `bank_charges` pendentes sem baixa.
- [ ] Dashboard/consulta para `bank_webhook_events` com erro.
- [ ] Procedimento de reconciliacao diaria definido.
- [ ] Procedimento de rollback para provedor anterior definido.

## 8) Entrada em producao

- [ ] Janela de deploy aprovada.
- [ ] Time operacional informado.
- [ ] Rollback testado.
- [ ] Validacao pos-deploy executada em 1-3 cobrancas reais.

