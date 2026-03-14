# Registro de alterações – Portal Sol Alunos

Este arquivo lista as alterações feitas no sistema. Deve ser atualizado ao final de cada tarefa.

---

## 2026-02-11

### Menu Gestão – Configurações
- **Item do menu:** O item "CONFIGURAÇÕES DA ESCOLA" passou a exibir apenas "CONFIGURAÇÕES" no menu lateral da Gestão, mantendo a rota `/gestao/documentos/config-escola` e o acesso restrito a administradores com permissão `config_escola`.
- **Acesso direto no menu:** Configurações da Escola ganhou item próprio no menu (antes só acessível dentro de Documentos). Visível apenas para administradores com permissão `config_escola`.
- **Documentos e Configurações separados:** Corrigido destaque duplo ao clicar em Configurações — o NavLink de Documentos passou a usar `end` para não marcar subrotas como `/gestao/documentos/config-escola`.

### Modo escuro – Botão e modal "Visualizar como Aluno"
- **Botão no modo escuro:** Texto do botão "Visualizar como Aluno" no modo escuro ajustado para contraste adequado (`text-blue-300` em vez de `text-blue-600`).
- **Modal de seleção:** Textos das caixas de seleção (curso, turma, aluno) passaram a ser legíveis sempre, sem depender do hover. Uso de `useTheme` e classes condicionais para contraste em ambos os temas (claro/escuro)
- **Componente Modal:** Suporte a modo escuro com `useTheme` e estilos condicionais.

### Permissões – Modal de usuários
- **Salvamento correto:** As permissões marcadas/desmarcadas no modal de edição de usuários passaram a ser salvas no Supabase. `permissions` incluído no objeto de update e create em `Usuarios.tsx`.
- **SQL:** Execute `supabase-users-permissions.sql` no Supabase para adicionar a coluna `permissions` na tabela `users` (se não existir).

### Portal do Aluno – Seções visíveis configuráveis
- **Configuração em Configurações da Escola:** Nova seção "Portal do Aluno — Seções Visíveis" (caixa visual distintiva em azul/indigo) permite marcar/desmarcar quais itens do menu os alunos podem acessar (Início, Materiais, Agenda, Parcelas, Provas, etc.).
- **Marcado = acesso:** Item marcado aparece no menu e no portal.
- **Desmarcado = bloqueado:** Item não aparece no menu e o acesso direto é redirecionado para Início.
- **Início:** Sempre visível e não pode ser desmarcado.
- **Banco:** Coluna `portal_aluno_menu_enabled` (JSONB) em `school_settings`. Execute `supabase-portal-aluno-menu-enabled.sql` no Supabase.
- **Atualização em tempo real:** Ao salvar em Configurações da Escola, o evento `schoolSettingsSaved` dispara e o `StudentLayout` recarrega as configurações do menu sem recarregar a página.

### Modo escuro unificado e legibilidade
- **Tema unificado:** O modo escuro passou a ser compartilhado entre os três módulos (Gestão, Secretaria, Financeiro). Alterar em qualquer lugar altera em todos; a preferência é salva em `localStorage` (`portal_theme`).
- **Legibilidade no módulo financeiro:** Corrigido contraste de texto em dark mode nas tabelas de PIX, Boletos, Histórico e Previsão de Receita. Células e cabeçalhos agora usam `text-gray-100` ou `text-gray-200` em modo escuro; badges de status com variantes escuras legíveis.
- **Tela "Selecione o módulo":** Modo escuro aplicado na tela de escolha de módulos; botão de alternar tema (sol/lua) no header; cards destacados em dark mode com borda e hover visíveis.

### Verificação de status e configurações
- **Segurança do módulo financeiro (item 2):** Já implementada. APIs protegidas (dar-baixa, cancelar-cobranca, gerar-pix, gerar-boleto), login com JWT, RLS nas tabelas financeiras e senha em hash PBKDF2 conforme documentado nas seções "Segurança do módulo financeiro e login com JWT" e "Últimos ajustes de segurança" abaixo.
- **Configurações já feitas pelo usuário:** E-mail (Resend) e PIX (Mercado Pago) configurados e em uso.

### Portal do Aluno – Cor configurável sem flash
- **Cor do portal:** Cor configurável em Configurações da Escola (`portal_aluno_primary_color`). Cache em `localStorage` para carregar a cor desde o primeiro frame ao recarregar; tela de loading neutra quando não há cache (primeira visita).

### Dashboard de Indicadores e INÍCIO da Gestão
- **INÍCIO da Gestão:** Restaurada a página original com Total de Alunos, Aulas Agendadas (semana), Acessos Hoje, Materiais Publicados e **Últimos Acessos** (quem acessou, o que acessou, quando).
- **Melhorias no INÍCIO:** Adicionados cards de **Inadimplentes** e **Parcelas vencendo em 7 dias**; link para indicadores completos e para Relatório de Inadimplência.
- **INDICADORES** (`/gestao/indicadores`): Mantida como página separada com visão geral completa (faturamento, matrículas, turmas, cursos, inadimplência, etc.).

---

## 2025-02-11 (e sessões anteriores)

### Financeiro – Lembretes por e-mail (integrado aos Notificadores)
- **Tipo "Financeiro" em Notificadores:** Novo tipo de aviso em Gestão → Notificadores que envia e-mails para alunos com parcelas em atraso ou vencendo em X dias (configurável).
- **Mesma infraestrutura:** Usa a Edge Function Supabase (clever-worker) e Resend já configurados nos Notificadores. Sem variáveis novas.
- **Botão no Relatório de Inadimplência:** Botão "Enviar lembretes por e-mail" que chama `triggerSendNotifications` (mesma lógica dos Notificadores).
- **SQL:** Execute `supabase-notification-financeiro.sql` no Supabase para criar o aviso "Lembrete de Parcelas".

### Caixa / Secretaria
- **Indicadores do caixa:** Saldo passou a incluir o saldo inicial da sessão aberta (`saldo inicial + entradas - saidas`). Label do card: "Saldo (inicial + entradas - saidas)" quando o caixa está aberto.
- **Categorias no Novo Lançamento:** Corrigido carregamento das categorias no modal "Novo Lançamento" — o campo `type` das categorias passou a ser mantido no estado para o filtro por tipo (entrada/saida/ambos) funcionar.
- **Bordas e estilo da seção "Seus outros cursos e turmas":** Ajustes de destaque, animação de hover removida (apenas seleção), borda e cor alinhadas às seções "Próximas Aulas" e "Suas Disciplinas". Borda unificada com valor fixo `#FEE7B6` nas três seções.

### Portal do Aluno – Dashboard inicial e menu
- **Minhas Parcelas:** Inclusão do card/link "Minhas Parcelas" no dashboard inicial (`/dashboard`) e no menu lateral do aluno; item também adicionado na tela inicial em `StudentHome` (Acesso Rápido).

### Agenda – Link Gravação da Aula
- **Campo "Link Gravação da Aula":** Adicionado para eventos online/hibridos.
  - **Banco:** Script SQL `supabase-events-recording-link.sql` — coluna `recording_link TEXT` na tabela `events`.
  - **Backend/tipo:** `EventItem` com `recording_link`; `getEvents`, `eventToDbRow` e `upsertEvent` no `supabaseService` tratando o campo.
  - **Gestão (Staff):** Modal criar/editar evento com campo "Link Gravação da Aula" (quando tipo Online/Hibrido); lista e calendário exibem link de gravação quando existir.
  - **Portal do Aluno:** Modal de detalhes do evento e lista da agenda exibem "Link Gravação da Aula" / "Acessar Gravação" quando `recording_link` estiver preenchido.

### Outros
- **Arquivo de alterações:** Criado este arquivo (`ALTERACOES.md`) para registro continuo das mudanças. Deve ser atualizado ao final de cada tarefa e citado no resumo.

### Materiais do aluno – filtro por matricula (verificação)
- **Verificado:** A regra "aluno vê apenas materiais das disciplinas em que está matriculado" já está implementada em `StudentMaterials.tsx`.
  - Função `getAllowedDisciplinaAndCourseIds`: usa primeiro as disciplinas marcadas na matricula (`enrollment.disciplina_ids`); se vazias, usa as disciplinas da turma.
  - Os materiais exibidos são filtrados por `allowedDisciplinaIds` e `allowedCourseIds` em `buildProgress`.
  - Para o aluno ver só Reiki (ex.), a matricula em `student_enrollments` deve ter `disciplina_ids` com o ID da disciplina Reiki; o cadastro de matriculas deve salvar esse campo ao marcar as disciplinas.

### Documentos – Certificado de Conclusão (frente e verso)
- **Ação 1:** Tipo `CertificadoConclusaoData` em `features/documentos/types.ts` com campos para frente (nome, curso, periodo, horas, escola, assinaturas) e verso (programa do curso com tabela de conteudos/carga horaria, bloco de registro).
- **Ação 2:** Template `CertificadoConclusaoTemplate.tsx` exportado em `templates/index.ts` — frente: borda dupla (dourada/verde), cabeçalho institucional, titulo "Certificado", texto de certificação, local/data, três assinaturas (Docente, Coordenador, Diretor); verso: "Programa do Curso" com tabela "Conteudos Ministrados" / "Carga Horaria", total de horas, bloco "Registrado sob o n" com data e assinaturas Secretaria/Coordenador.
- **Ação 3:** "Certificado de Conclusão" incluido em `DocumentType`, `DocumentData`, `DOCUMENT_TYPE_LABELS`, `DOCUMENT_TYPE_ICONS`; em `DocumentosPage`: `DOCUMENT_ICONS` e `DOCUMENT_COLORS` com entrada `certificado_conclusao` (icone AcademicCapIcon, cor amber/yellow).
- **Ação 4:** Integração na pagina de Documentos — `certificado_conclusao` adicionado ao array `availableDocTypes` para aparecer na lista de tipos geraveis por aluno; preview e geração de PDF já utilizam `CertificadoConclusaoTemplate` e `buildCertificadoConclusaoData`.
- **Ação 5:** `buildCertificadoConclusaoData` no `documentService` implementado (dados do aluno, curso, turma, disciplinas do curso para carga horaria e programa, escola, datas e assinaturas).
- **Orientação horizontal (paisagem):** Certificado de Conclusão passou a ser gerado em **horizontal** (A4 paisagem). Template com dimensões 297x210 mm (frente e verso); exportação para PDF em `DocumentosPage.tsx` usa `orientation: 'landscape'` quando o tipo é `certificado_conclusao`.
- **Cabeçalho do Certificado:** Passou a usar exclusivamente os dados de **Configurações da Escola** (`school_settings`): logo (`logo_url`), nome da instituição (`name`) e subtitulo opcional (`login_subtitle`). Removidos textos fixos incorretos: "Serviço Publico Federal", "Ações de Extensão", "INSTITUTO FEDERAL" e "Alagoas".
- **Nome da escola em documentos:** Removido o fallback "Instituto Sol" em todo o `documentService.ts`: quando não houver nome em Configurações da Escola, o campo `school_name` fica em branco (`''`) em todos os documentos gerados.
- **Correção de corte lateral no Certificado:** No `DocumentosPage.tsx`, a geração PDF do `certificado_conclusao` passou a usar `margin: 0` (sem margem extra do html2pdf), evitando corte nas laterais.
- **Reescrita completa do template `CertificadoConclusaoTemplate.tsx`:** Template recriado do zero para eliminar o espaço vazio excessivo entre o texto e as assinaturas. Frente e verso agora usam `justify-between` no container flex, distribuindo os blocos (cabeçalho, titulo, texto, data, assinaturas / titulo, tabela, registro) uniformemente na altura da folha A4 paisagem (297x210 mm). Bordas decorativas (dourada + verde) com `inset` em mm. Padding interno em mm para consistência com impressão.

### Modulo Secretaria – Caixa
- **Saldo inicial automatico:** Ao abrir o caixa, o sistema usa automaticamente o `closing_balance` da ultima sessão fechada como saldo inicial (cumulativo). Removido o campo manual de saldo inicial. Implementado `getLastClosedSessionBalance()` em `secretariaSupabase.ts` e integrado em `CashboxPage.tsx` (modal exibe o saldo anterior, botão confirma sem input).
- **Transferencia para Cofre:** O calculo de saldo no backend (`transferCaixaToCofre`) ja soma `openingBalance + entradas - saidas` das movimentações da sessão. Vendas de produtos e consultas pagas ja criam movimentações reais em `secretaria_cash_movements` com `session_id` preenchido automaticamente via `addCashMovement()` → `getOpenSession()`.
- **Vendas de produtos no Caixa:** `VendasPage.tsx` chama `cashService.addMovement()` ao confirmar venda, criando entrada com categoria "Venda de produtos". O `addCashMovement` no backend auto-preenche o `session_id` da sessão aberta. Movimentações aparecem na lista e somam nas entradas/saldo.
- **Consultas pagas no Caixa:** `createAppointment` e `updateAppointmentPaymentStatus` em `secretariaSupabase.ts` criam entrada em `secretaria_cash_movements` com categoria "Consultas" quando o pagamento é marcado como "pago". O `session_id` é preenchido automaticamente.

- **Historico de vendas não recarregava:** `VendasPage.tsx` agora recarrega os dados (`loadData`) ao alternar entre a tela de vendas e o historico, garantindo que vendas recentes apareçam imediatamente no historico.
- **Estoque não atualizava na venda:** `createProductSale` em `secretariaSupabase.ts` agora chama `updateProductStock(productId, -quantidade)` para cada item vendido, decrementando o estoque automaticamente.

- **Correção filtro de datas (fuso horario):** Corrigido bug em que vendas e movimentações do dia selecionado so apareciam ao escolher o dia seguinte. Causa: `new Date("YYYY-MM-DD")` cria data em UTC, que no fuso BR ficava um dia atras. Corrigido em `VendasPage.tsx` (parsing local com split), `CashboxPage.tsx` (endDate com `T23:59:59`) e `MovimentacoesFechamentosPage.tsx` (parsing com `T00:00:00` / `T23:59:59`).

### Modulo Secretaria – Agenda de Pacientes
- **Recorrencia para pacotes multi-sessão:** Ao agendar um pacote com mais de 1 sessão, é possivel ativar "Recorrencia" e escolher frequencia (semanal, quinzenal, mensal). O sistema agenda automaticamente as sessões futuras, verificando conflito de sala em cada data. Sessões com conflito são reportadas ao usuario. Implementado em `AppointmentsPage.tsx` com estados `recurrenceEnabled` e `recurrenceFrequency`.
- **Capacidade de sala:** `checkRoomConflict` em `secretariaSupabase.ts` agora verifica quantos agendamentos sobrepostos existem e compara com `room.capacity`. Permite multiplos agendamentos simultaneos ate o limite da capacidade. Capacidade exibida no seletor de sala. Tabela `secretaria_rooms` ja possui coluna `capacity`.

---

## 2026-03-12

### Página de vendas – localização
- **Solicitação:** Identificação da página de vendas do curso para futuras atualizações.
- **Página de vendas (Secretaria – produtos):**
  - **Rota (URL):** `/secretaria/vendas` (acesso: menu Secretaria → Vendas Produtos; usuários admin/secretaria).
  - **Arquivo:** `src/features/secretaria/pages/VendasPage.tsx`
  - **Função:** Vendas de produtos (carrinho, cliente, formas de pagamento, histórico, integração com caixa e estoque).
- **Outras referências a “vendas”:**
  - **Landing Sistema DRM:** rota `/sistemadrm`, arquivo `src/pages/SistemaVendasPage.tsx` (página institucional do sistema, não tela de vendas).
  - **Financeiro alunos (parcelas/matrículas):** rota `/financeiro/alunos`, arquivo `src/features/financeiro-alunos/FinanceiroAlunosPage.tsx` (gestão de parcelas e baixas por aluno, não tela de “venda” de curso).

### Landing page DRM School System – refeita
- **Arquivo:** `src/pages/SistemaVendasPage.tsx` (rota `/sistemadrm`).
- **Conteúdo:** Landing profissional para o SaaS DRM School System: Hero (título, subtítulo, botões + mockup de dashboard), Sobre o sistema, Principais funcionalidades (6 cards), Benefícios, Para quem é, Comparação DRM vs tradicionais, Simulador de economia, Preços (3 planos), Prova social, Demonstração, CTA final, Rodapé.
- **Estilo:** design SaaS (indigo/violeta), responsivo. Mockup do dashboard com sidebar, cards, gráficos e tabela de turmas.

### Responsável financeiro do aluno
- **Objetivo:** Permitir cadastrar quem paga o curso quando não é o próprio aluno (menor de idade, pais, terceiros).
- **Banco:** Script `supabase-students-responsavel-financeiro.sql` — colunas na tabela `students`: `resp_financeiro_nome`, `resp_financeiro_cpf`, `resp_financeiro_phone`, `resp_financeiro_email`, `resp_financeiro_parentesco`.
- **Backend:** `StudentItem` em `supabaseService.ts` com os novos campos; `getStudent` e `upsertStudent` leem/gravam esses campos.
- **UI (Gestão → Usuários):** Ao cadastrar ou editar usuário com perfil **Aluno**, exibe checkbox **"Possui responsável financeiro (quem paga o curso: pais, terceiros, menor de idade)"**. Ao marcar, aparece bloco com: Nome do responsável, CPF, Telefone, E-mail e Parentesco/Relacionamento (select: Pai, Mãe, Pai e Mãe, Responsável legal, Cônjuge, Outro). Dados salvos na tabela `students` ao criar/atualizar o aluno.

### Observações no cadastro de usuário
- **Banco:** Script `supabase-users-observacoes.sql` — coluna `observacoes TEXT` na tabela `users`.
- **Backend:** `SystemUserItem` em `storage.ts` com campo `notes`; mapeado a partir de `users.observacoes`.
- **UI (Gestão → Usuários):** Novo campo **Observações** (textarea) no formulário de qualquer usuário. Conteúdo salvo em `users.observacoes`, visível apenas para a equipe de gestão (não aparece para o aluno).

### Fale Conosco – Portal do Aluno
- **Banco:** Script `supabase-school-settings-contact-channels.sql` — coluna `contact_channels TEXT` na tabela `school_settings` (JSON com `{ id, type, phone, message }`).
- **Configurações da Escola:** Em `ConfigEscolaPage`, seção **Contato com a escola · Fale Conosco** permite configurar linhas com **Tipo**, **Nº Telefone (WhatsApp)** e **Mensagem padrão**; armazenadas em `school_settings.contact_channels`.
- **Portal do Aluno:** Nova rota `/aluno/contato` (componente `StudentContato`) e item de menu **FALE CONOSCO** em `StudentLayout`. A página lê `school_settings` e exibe cards de contato; ao clicar em **Abrir WhatsApp**, abre `wa.me` com o telefone configurado e a mensagem padrão. Também mostra endereço, telefone fixo e e-mail da escola no rodapé.

### Segurança do módulo financeiro e login com JWT
- **Documentação:** Criados `docs/SEGURANCA_FINANCEIRO.md` (riscos, o que já está protegido, checklist) e `docs/VERCEL_PASSO_A_PASSO.md` (passo a passo para configurar variáveis no Vercel, incluindo JWT_SECRET).
- **APIs – proteção de origem e usuário:**
  - `api/gerar-pix.ts` e `api/gerar-boleto.ts`: checagem de **Origin/Referer** (origens permitidas); body com **userId** obrigatório e validação no servidor de que `studentId` pertence a esse usuário (`students.user_id`). Aceitam também **Authorization: Bearer** (JWT) para obter o userId do token.
- **Login com JWT:**
  - **api/auth/login.ts:** POST `/api/auth/login` com body `{ email, password }`; valida na tabela `users` do Supabase; retorna JWT (e dados do usuário). Exige variável **JWT_SECRET** no Vercel (mín. 16 caracteres).
  - **api/lib/jwt.ts:** assinatura e verificação de JWT (HS256) com Node `crypto`.
  - **api/lib/requireAuth.ts:** helpers `getAuthPayload`, `requireAuth`, `requireStaff`, `jsonResponse` para APIs que exigem token.
- **Front – token e login:**
  - **src/lib/authToken.ts:** `getAuthToken`, `setAuthToken`, `clearAuthToken`, **clearSession** (limpa token + currentUser + role + userId + username).
  - **src/pages/Login.tsx:** tenta primeiro POST `/api/auth/login`; em sucesso guarda token e usuário e redireciona. Fallback para adapter/database se a API falhar. Se login for via adapter, tenta obter token em seguida.
  - **Logout:** em `simpleAdapter.ts`, `database.ts`, `FinanceLayout.tsx`, `StaffLayout.tsx`, `StudentLayout.tsx`, `TeacherLayout.tsx` e `Dashboard.tsx` o logout chama **clearSession()** para limpar também o token.
  - **pixService.ts e boletoService.ts:** enviam **Authorization: Bearer** quando existe token em `authToken`.
- **APIs que exigem JWT de staff:**
  - **api/financeiro/dar-baixa.ts:** POST com body `enrollmentId`, `studentId`, `parcelaNumero`, `valorPago`, `dataPagamento`, `valorParcela`; exige JWT com role admin/funcionario/coordenador/secretaria/professor; usa service_role para inserir em `student_finance_payments`.
  - **api/financeiro/cancelar-cobranca.ts:** POST com body `{ type: 'pix' | 'boleto', chargeId }`; exige JWT de staff; atualiza status para `cancelled` na tabela correspondente.
- **Front – dar baixa e cancelar:**
  - **financeService.ts:** funções `darBaixaEnrollmentViaApi` e `cancelarCobrancaViaApi` que chamam as APIs com token.
  - **FinanceiroAlunosPage.tsx:** no Vercel (`isVercelPortal()`), usa apenas `darBaixaEnrollmentViaApi`; sem token exibe "Faça login novamente para realizar esta ação."
  - **PixCobrancasPage.tsx e BoletoCobrancasPage.tsx:** no Vercel, cancelamento apenas via `cancelarCobrancaViaApi`; sem token exibe mensagem para refazer login.

### Últimos ajustes de segurança (RLS, senha em hash)
- **RLS nas tabelas financeiras:**
  - **supabase-finance-rls-secure.sql:** migração para executar no Supabase. Remove política que permitia anon fazer tudo em `student_finance_payments`; cria política **anon só SELECT** em `student_finance_payments`, `pix_charges` e `boleto_charges`. INSERT/UPDATE/DELETE passam a ser apenas via APIs (service_role). Após aplicar, o front no Vercel já usa só as APIs para dar baixa e cancelar.
- **Senha em hash (PBKDF2):**
  - **api/lib/password.ts:** `verifyPassword(stored, plain)` (aceita formato `pbkdf2$iterations$salt$key` ou texto) e `hashPassword(plain)`.
  - **api/auth/login.ts:** passa a usar `verifyPassword` para validar senha; mantém compatibilidade com senhas em texto no banco.
  - **api/auth/set-password.ts:** POST `/api/auth/set-password` com body `{ userId, newPassword }`; exige JWT de staff; grava senha em hash PBKDF2 na tabela `users`.
  - **src/lib/setPasswordApi.ts:** helper que chama a API set-password com token.
  - **src/staff/Usuarios.tsx:** ao **editar** usuário com nova senha no Vercel (com token), não envia senha no update do Supabase e chama `setPasswordViaApi` após salvar. Ao **criar** usuário no Vercel com token, após insert chama `setPasswordViaApi` para gravar a senha em hash.

---

*Formato: data (opcional) → modulo/area → descrição objetiva da alteração.*
