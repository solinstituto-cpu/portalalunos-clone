# Plano de Ação: Radar de Risco de Cancelamento de Aluno

## Objetivo

Criar uma funcionalidade **Radar de Risco de Cancelamento** (ou **Riscos de Cancelamento**) que:

- Identifique alunos com maior probabilidade de cancelar a matrícula.
- Use apenas dados que o sistema já possui: faltas, atraso de mensalidade, pouco acesso ao portal, notas baixas e tempo sem atividade.
- Exiba o resultado em uma **página dedicada** e, opcionalmente, em um bloco **“Alunos em risco”** no dashboard inicial do portal gestão.
- Permita à escola **agir antes do aluno sair**, com indicadores visuais (Alto / Médio / Baixo) e motivos resumidos.

Escopo: **Portal Gestão** (staff), sem alteração no portal do aluno. Cálculo pode ser em tempo real (sem nova tabela) ou com cache/agendado em fase futura.

---

## Premissas

- **Fonte dos alunos:** tabela `students` (e vínculo com `users` para `last_login`).
- **Faltas:** tabela `attendance` (status: presente, ausente, falta, justificado, atrasado).
- **Financeiro:** matrículas/enrollments com parcelas (vencimento, baixas em `student_finance_payments`); “atraso” = parcela vencida e não paga.
- **Acesso ao portal:** coluna `users.last_login` e/ou tabela de logs de acesso (ex.: `access_logs`).
- **Notas:** notas por disciplina (provas, práticas, bônus) já utilizadas em relatórios/documentos (ex.: `calculateStudentGrade`).
- **Risco:** pontuação por critérios; faixas de pontos definem Alto / Médio / Baixo.

---

## 1. Dados utilizados no algoritmo

| Dado | Fonte no sistema | Uso no risco |
|------|------------------|--------------|
| Faltas | `attendance` (por aluno) | % de faltas > 30% → soma pontos |
| Atraso de mensalidade | Enrollments + `student_finance_payments` / parcelas calculadas | Parcela vencida não paga → soma pontos |
| Pouco acesso ao portal | `users.last_login` e/ou `access_logs` | Sem acesso há X dias (ex.: 15) → soma pontos |
| Notas baixas | Notas por disciplina (provas, práticas, bônus) | Média abaixo de um limiar (ex.: 5 ou 6) → soma pontos |
| Tempo sem atividade | `last_login` ou último registro em `access_logs` | Pode ser o mesmo critério de “pouco acesso” |

Nenhuma tabela nova é obrigatória para a primeira versão; o cálculo usa apenas tabelas e funções já existentes.

---

## 2. Algoritmo de pontuação (exemplo)

Pontos acumulados por aluno (valores ajustáveis depois):

| Critério | Condição | Pontos |
|---------|----------|--------|
| Faltas altas | Faltas > 30% das aulas (considerando aulas com chamada) | +40 |
| Mensalidade atrasada | Ao menos 1 parcela vencida e não paga | +30 |
| Sem acessar portal há 15 dias | `last_login` (ou último acesso) &gt; 15 dias atrás | +15 |
| Nota baixa | Média geral (ou por disciplina) abaixo de limiar (ex.: 6,0) | +15 |

**Faixas de risco (sugestão):**

- **Alto:** total ≥ 55 pontos (ex.: faltas + atraso = 70).
- **Médio:** total entre 15 e 54 pontos.
- **Baixo / Normal:** total &lt; 15 pontos.

Cada critério que “disparou” deve ser guardado para exibir o **motivo** na tela (ex.: “faltas altas + atraso financeiro”, “baixo acesso ao portal”, “situação normal”).

---

## 3. Banco de dados

- **Nenhuma migração obrigatória** para a primeira versão.
- Opcional (fase 2): tabela `student_risk_snapshot` (id, student_id, score, level, reasons JSONB, calculated_at) para cache e histórico; cálculo pode ser por job agendado ou ao abrir a página.

---

## 4. Backend / serviço

- **Funções (no front, chamando Supabase):**
  1. **Listar alunos ativos** (já existe: `getAllStudentUsers` ou `getStudents` com paginação).
  2. **Por aluno:**
     - Faltas: `getAttendanceByStudent(studentId)` → calcular % de faltas sobre total de aulas com chamada.
     - Financeiro: usar lógica já existente (ex.: `computeParcelasFromEnrollment` + baixas) para saber se tem parcela em atraso.
     - Último acesso: `users.last_login` (join por user_id) ou última linha em `access_logs` para o usuário.
     - Notas: usar `calculateStudentGrade` (ou equivalente) por disciplina e definir média geral ou “pior disciplina”.
  3. **Calcular pontuação e nível** (alto/médio/baixo) e montar lista de “motivos” (texto curto por critério que somou pontos).
  4. **Ordenar** por pontuação decrescente para exibir os em maior risco primeiro.

- **Performance:** para muitos alunos, considerar:
  - Paginação ou limite (ex.: top 100 em risco) na página dedicada;
  - Cálculo em lote no backend (Edge Function ou job) e leitura de cache na fase 2.

---

## 5. Interface – Página “Radar de Risco de Cancelamento”

- **Rota sugerida:** `/gestao/radar-risco` ou `/gestao/riscos-cancelamento`.
- **Menu:** novo item no `StaffLayout`, ex.: **“RADAR DE RISCO”** ou **“RISCOS DE CANCELAMENTO”**, com as mesmas permissões de Alunos (admin, funcionário, coordenador).
- **Conteúdo:**
  - Título: “Radar de Risco de Cancelamento” (ou “Riscos de Cancelamento”).
  - Subtítulo explicando que são alunos com maior chance de cancelar, para a escola poder agir antes.
  - Filtros opcionais: por curso, turma, nível de risco (Alto / Médio / Baixo).
  - Lista/tabela de alunos com:
    - Nome do aluno
    - Indicador visual de risco: **Alto** (bolinha vermelha), **Médio** (amarela), **Baixo** (verde)
    - Texto resumido dos motivos (ex.: “faltas altas + atraso financeiro”, “baixo acesso ao portal”, “situação normal”)
    - Opcional: pontuação numérica, curso, turma
  - Mensagem final: “A escola pode agir antes do aluno sair.”
  - Exportar lista (CSV) opcional.

---

## 6. Interface – Bloco no Dashboard (StaffHome)

- **Seção “ALUNOS EM RISCO”** no dashboard inicial do portal gestão.
- Exibir os primeiros N alunos (ex.: 5 ou 10) em risco **Alto** ou **Médio**, com:
  - Nome
  - Bolinha vermelha/amarela
  - Motivo em uma linha (ex.: “faltas altas + atraso financeiro”, “baixo acesso ao portal”).
- Link “Ver todos” para a página `/gestao/radar-risco`.

---

## 7. Checklist de implementação (ordem sugerida)

1. **Serviço de cálculo de risco**
   - [ ] Criar `riskRadarService.ts` (ou dentro de um módulo existente):
     - [ ] Função que, dado um `studentId` (e `userId` se necessário), retorna: `{ score, level: 'alto'|'medio'|'baixo', reasons: string[] }`.
     - [ ] Usar: attendance (faltas), finance (parcelas em atraso), `last_login`, notas (média).
     - [ ] Definir constantes (limiares de %, dias sem acesso, nota mínima, faixas de pontos).
   - [ ] Função que recebe lista de alunos e retorna lista enriquecida com risco (com paginação/limite se necessário).

2. **Página “Radar de Risco de Cancelamento”**
   - [ ] Criar componente de página (ex.: `RadarRiscoCancelamento.tsx` em `src/staff/`).
   - [ ] Registrar rota em `App.tsx`: `/gestao/radar-risco` (ou nome escolhido).
   - [ ] Adicionar item no menu em `StaffLayout.tsx` e em `PATH_TO_RESOURCE`.
   - [ ] Na página: carregar alunos (ativos), calcular risco, exibir tabela com indicador e motivos; filtros por curso/turma/risco; opcional exportar CSV.

3. **Bloco “Alunos em risco” no Dashboard**
   - [ ] Em `StaffHome.tsx`: chamar serviço de risco para os primeiros N alunos (ou para todos e pegar top N por score).
   - [ ] Renderizar seção “ALUNOS EM RISCO” com lista (nome, cor, motivo) e link “Ver todos” para a nova página.

4. **Ajustes e documentação**
   - [ ] Ajustar limiares (%, dias, nota, faixas) conforme regra de negócio.
   - [ ] Documentar no código (ou neste plano) o significado de cada critério e da pontuação.
   - [ ] (Opcional) Testes unitários para o cálculo de pontuação.

---

## 8. Nomes e textos sugeridos

- **Menu:** “RADAR DE RISCO” ou “RISCOS DE CANCELAMENTO”.
- **Título da página:** “Radar de Risco de Cancelamento” ou “Riscos de Cancelamento”.
- **Bloco no dashboard:** “ALUNOS EM RISCO”.
- **Mensagem:** “A escola pode agir antes do aluno sair.”

---

## 9. Resumo

| Item | Decisão |
|------|--------|
| Nome | Radar de Risco de Cancelamento / Riscos de Cancelamento |
| Rota | `/gestao/radar-risco` (ou `/gestao/riscos-cancelamento`) |
| Dados | Faltas, atraso financeiro, último acesso, notas |
| Cálculo | Pontuação por critério; faixas Alto / Médio / Baixo |
| UI | Página dedicada + bloco “Alunos em risco” no dashboard |
| Banco | Nenhuma tabela nova na primeira versão |

Com isso, a escola passa a ter uma tela e um widget no dashboard para priorizar contato e ações com os alunos em maior risco de cancelamento.
