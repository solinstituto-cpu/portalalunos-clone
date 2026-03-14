# Plano de Ação: Templates de WhatsApp (sem API oficial)

## Objetivo
Adicionar botões "Enviar WhatsApp" em telas onde faz sentido contatar alunos/pacientes, usando links `wa.me` com mensagens pré-preenchidas. **Sem integração oficial** — apenas abre o WhatsApp Web/App com o texto pronto. O admin define os textos (templates) em Configurações.

## Princípio: não quebrar nada
- Não alterar: StudentContato, contact_channels, SistemaVendasPage, PortfolioDeni
- Apenas **adicionar** novos elementos (botões, seção de templates)
- Se telefone estiver vazio: botão desabilitado ou oculto

---

## Etapa 1: Infraestrutura (tipos + storage)

### 1.1 Tipos
- Adicionar em `types.ts`: interface `WhatsAppTemplate` com `key`, `label`, `message`
- Adicionar em `SchoolSettings`: `whatsapp_templates?: WhatsAppTemplate[]`
- Placeholders suportados: `{{nome}}`, `{{curso}}`, `{{turma}}`, `{{valor}}`, `{{parcelas}}`, `{{dias}}`, `{{data}}`, etc.

### 1.2 Banco de dados
- Criar `supabase-whatsapp-templates.sql`: `ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS whatsapp_templates text;`
- Armazenar JSON: `[{ "key": "inadimplencia", "label": "Cobrança inadimplência", "message": "..." }]`

### 1.3 Utilitário
- Criar `src/lib/whatsappUtils.ts`:
  - `buildWhatsAppLink(phone: string, message: string): string` (já existe em StudentContato — reutilizar lógica)
  - `getTemplateMessage(templates: WhatsAppTemplate[], key: string, vars: Record<string, string>): string` — substitui placeholders

---

## Etapa 2: Configuração dos templates (ConfigEscolaPage)

### 2.1 Nova seção
- Em ConfigEscolaPage, após "Canais de contato" ou em seção própria:
- Título: "Templates de WhatsApp"
- Descrição: "Textos usados ao clicar em 'Enviar WhatsApp' nas telas. Use {{nome}}, {{curso}}, {{valor}}, etc. como placeholders."
- Lista de templates editáveis, cada um com:
  - **Chave** (fixa, ex: `inadimplencia`, `aluno_recado`, `risco_cancelamento`)
  - **Rótulo** (ex: "Cobrança de inadimplência")
  - **Mensagem** (textarea com placeholder de exemplo)

### 2.2 Templates padrão (se vazio)
| Chave | Rótulo | Mensagem padrão |
|-------|--------|-----------------|
| `inadimplencia` | Cobrança inadimplência | Olá {{nome}}, identificamos parcelas em aberto no valor de {{valor}}. Entre em contato para regularizar. |
| `lembrete_parcela` | Lembrete de parcela | Olá {{nome}}, sua parcela de {{valor}} vence em {{data}}. Acesse o portal para pagar. |
| `aluno_recado` | Recado geral (alunos) | Olá {{nome}}, temos um recado importante para você. Acesse o portal do aluno. |
| `risco_cancelamento` | Aluno em risco | Olá {{nome}}, estamos aqui para ajudar. Entre em contato para conversarmos sobre sua matrícula no curso {{curso}}. |
| `paciente_consulta` | Lembrete de consulta | Olá {{nome}}, lembrete: sua consulta está agendada para {{data}}. Confirme sua presença. |
| `paciente_geral` | Contato paciente | Olá {{nome}}, entramos em contato sobre seu atendimento. |

---

## Etapa 3: Implementação por tela (uma por vez)

### 3.1 Gestão — Alunos
- **Arquivo:** `src/staff/Alunos.tsx`
- **Onde:** Na tabela/lista de alunos, coluna de ações ou ao lado do telefone
- **Telefone:** `student.phone` ou `resp_financeiro_phone` (priorizar responsável se for cobrança)
- **Template:** `aluno_recado` (ou criar `aluno_contato` genérico)
- **Vars:** `{ nome, curso, turma }`

### 3.2 Gestão — Riscos de Cancelamento
- **Arquivo:** `src/staff/RiscosCancelamento.tsx`
- **Onde:** Na linha do aluno, botão WhatsApp
- **Telefone:** `student.phone`
- **Template:** `risco_cancelamento`
- **Vars:** `{ nome, curso, turma }`

### 3.3 Gestão — Recados
- **Arquivo:** `src/staff/Recados.tsx`
- **Onde:** Ao criar/enviar recado, checkbox "Abrir WhatsApp para copiar mensagem" (opcional) ou botão "Enviar por WhatsApp" que abre para cada destinatário — **avaliar**: Recados são internos; talvez só um link "Enviar cópia por WhatsApp" que abre com o texto do recado pré-preenchido para o primeiro destinatário. **Simplificar:** não integrar no fluxo de recados na Etapa 3; deixar para fase posterior se fizer sentido.

### 3.4 Financeiro — Inadimplência
- **Arquivo:** `src/features/financeiro-alunos/InadimplenciaPage.tsx`
- **Onde:** Na linha de cada inadimplente, ícone/botão WhatsApp
- **Telefone:** `student.phone` ou `resp_financeiro_phone`
- **Template:** `inadimplencia`
- **Vars:** `{ nome, valor, parcelas, dias }`

### 3.5 Financeiro — Dashboard / Financeiro Alunos
- **Arquivo:** `src/features/financeiro-alunos/DashboardFinanceiroPage.tsx` ou lista de parcelas
- **Onde:** Em parcelas vencendo/vencidas, botão lembrete
- **Template:** `lembrete_parcela`
- **Vars:** `{ nome, valor, data }`

### 3.6 Secretaria — Pacientes
- **Arquivo:** `src/features/secretaria/pages/PatientsPage.tsx`
- **Onde:** Na lista de pacientes, coluna ações
- **Telefone:** `patient.phone`
- **Template:** `paciente_geral` ou `paciente_consulta` (se tiver data de consulta)

### 3.7 Secretaria — Consultas
- **Arquivo:** `src/features/secretaria/pages/AppointmentsPage.tsx`
- **Onde:** Na lista de consultas, botão "Lembrete WhatsApp"
- **Telefone:** do paciente vinculado
- **Template:** `paciente_consulta`
- **Vars:** `{ nome, data }`

---

## Etapa 4: Componente reutilizável (opcional, para consistência)

- Criar `WhatsAppButton.tsx`:
  - Props: `phone`, `templateKey`, `vars`, `disabled`, `size`, `className`
  - Busca template em `school_settings.whatsapp_templates` (via context ou prop)
  - Se phone vazio: `disabled` ou não renderiza
  - Ícone WhatsApp (SVG ou emoji)
  - `onClick` → `window.open(buildWhatsAppLink(phone, message), '_blank')`

---

## Ordem sugerida de implementação

1. **Etapa 1** — Tipos, SQL, utilitário
2. **Etapa 2** — Seção de templates em ConfigEscolaPage
3. **Etapa 3.4** — Inadimplência (maior demanda)
4. **Etapa 3.1** — Alunos
5. **Etapa 3.2** — Riscos de Cancelamento
6. **Etapa 3.5** — Dashboard Financeiro (lembrete parcela)
7. **Etapa 3.6** — Pacientes
8. **Etapa 3.7** — Consultas
9. **Etapa 4** — Refatorar para usar WhatsAppButton (se quiser padronizar)

---

## Placeholders por contexto

| Placeholder | Onde usar | Exemplo |
|-------------|-----------|---------|
| `{{nome}}` | Todos | Nome do aluno/paciente |
| `{{curso}}` | Alunos, Riscos | Nome do curso |
| `{{turma}}` | Alunos, Riscos | Nome da turma |
| `{{valor}}` | Inadimplência, Parcela | R$ 450,00 |
| `{{parcelas}}` | Inadimplência | 2 parcelas |
| `{{dias}}` | Inadimplência | 15 dias em atraso |
| `{{data}}` | Parcela, Consulta | 15/03/2026 |
| `{{mensagem}}` | Recados | Texto do recado |

---

## Checklist antes de cada alteração

- [ ] Fazer backup ou commit do estado atual
- [ ] Alterar apenas o arquivo da etapa
- [ ] Testar: botão só aparece/habilita se tiver telefone
- [ ] Testar: link abre WhatsApp com texto correto
- [ ] Não remover ou alterar código existente de WhatsApp (StudentContato, etc.)
