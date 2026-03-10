# Lista de SQLs para rodar no Supabase

Rode no **SQL Editor** do seu projeto Supabase, **nessa ordem**.  
Se o projeto já tiver tabelas criadas, pule o `database-schema.sql` e rode só os que adicionam tabelas/colunas novas (os que usam `CREATE TABLE IF NOT EXISTS` ou `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` são seguros de rodar de novo).

---

## Opção rápida: arquivo único (mega)

Use o arquivo **`supabase-mega-tudo.sql`**: ele contém todos os scripts abaixo em um só arquivo, na ordem certa. No Supabase: **SQL Editor** → **New query** → cole o conteúdo de `supabase-mega-tudo.sql` → **Run**.  
**Atenção:** ideal para projeto **novo** (banco vazio). Se o banco já tiver as tabelas do `database-schema`, o primeiro bloco vai falhar — nesse caso ignore o erro e continue, ou use a lista abaixo e rode os scripts individuais a partir do 2.

---

## Ordem recomendada

### 1. Base (se o banco estiver vazio)
| # | Arquivo | O que faz |
|---|---------|-----------|
| 1 | `database-schema.sql` | Cria tabelas principais: users, courses, disciplinas, teachers, turmas, students, events, materials, turma_exams, exam_questions, student_exam_attempts + índices + RLS básico |

### 2. Ajustes na base
| # | Arquivo | O que faz |
|---|---------|-----------|
| 2 | `add-password-field.sql` | Adiciona coluna `password` em `users` (se ainda não existir) |
| 3 | `configure-supabase-permissions.sql` | Políticas RLS em `users` (leitura/inserção/atualização) |

### 3. Configurações da escola e sistema
| # | Arquivo | O que faz |
|---|---------|-----------|
| 4 | `supabase-school-settings-table.sql` | Tabela `school_settings` (nome da escola, CNPJ, endereço, logo, etc.) |
| 5 | `supabase-school-settings-login-banner.sql` | Colunas banner do login em `school_settings` |
| 6 | `supabase-school-settings-period.sql` | Coluna período (ano/semestre) em `school_settings` |
| 7 | `supabase-school-settings-signatures.sql` | Colunas de assinaturas em `school_settings` |
| 8 | `supabase-school-settings-agenda-event-types.sql` | Tipos de evento da agenda em `school_settings` |
| 9 | `supabase-school-settings-carteirinha-validity.sql` | Validade da carteirinha em `school_settings` |

### 4. Usuários e alunos
| # | Arquivo | O que faz |
|---|---------|-----------|
| 10 | `supabase-users-last-login.sql` | Coluna último login em `users` |
| 11 | `supabase-users-course-turma-arrays.sql` | Arrays curso/turma em `users` |
| 12 | `supabase-users-turma-course-disciplinas.sql` | Campos turma/curso/disciplinas em `users` |
| 13 | `supabase-users-students-photo-url.sql` | URL da foto em `users` e `students` |
| 14 | `supabase-birth-date-columns.sql` | Colunas de data de nascimento |
| 15 | `supabase-students-birth-date.sql` | Campo `birth_date` em `students` |
| 16 | `supabase-students-contract-fields.sql` | Campos de contrato em `students` |
| 17 | `supabase-students-course-turma-arrays.sql` | Arrays curso/turma em `students` |

### 5. Cursos, turmas, eventos
| # | Arquivo | O que faz |
|---|---------|-----------|
| 18 | `supabase-courses-color.sql` | Coluna cor em `courses` |
| 19 | `supabase-turmas-dates.sql` | Colunas de data em `turmas` |
| 20 | `supabase-turmas-disciplina-ids.sql` | Array `disciplina_ids` em `turmas` |
| 21 | `supabase-turmas-student-ids.sql` | Array de alunos em `turmas` |
| 22 | `supabase-events-recurrence-series-id.sql` | Recorrência de eventos |
| 23 | `supabase-events-status-check-pt.sql` | Status em português para eventos |
| 24 | `supabase-fix-events-timezone-brt.sql` | Ajuste de timezone (BRT) em eventos |

### 6. Professores e salas
| # | Arquivo | O que faz |
|---|---------|-----------|
| 25 | `supabase-teachers-meet-link.sql` | Link do Meet em `teachers` |
| 26 | `supabase-rooms-table.sql` | Tabela `rooms` (salas) |
| 27 | `supabase-rooms-add-type-column.sql` | Coluna tipo em `rooms` |

### 7. Materiais
| # | Arquivo | O que faz |
|---|---------|-----------|
| 28 | `supabase-materials-table-columns.sql` | Colunas extras em `materials` |
| 29 | `supabase-materials-bucket-policies.sql` | Políticas do bucket de storage para materiais |

### 8. Provas e questões
| # | Arquivo | O que faz |
|---|---------|-----------|
| 30 | `supabase-turma-exams-table.sql` | Ajustes na tabela `turma_exams` |
| 31 | `supabase-exam-questions-table.sql` | Ajustes em `exam_questions` |
| 32 | `supabase-exam-questions-acupuntura.sql` | Dados/estrutura de questões (acupuntura) |
| 33 | `supabase-student-attempts-question-ids.sql` | IDs das questões em tentativas de prova |
| 34 | `supabase-student-enrollments-table.sql` | Tabela de matrículas (enrollments) |

### 9. Planejamento de aulas
| # | Arquivo | O que faz |
|---|---------|-----------|
| 35 | `supabase-planning-lessons-table.sql` | Tabela de planejamento de aulas |
| 36 | `supabase-planning-lessons-vagas.sql` | Coluna vagas no planejamento |

### 10. Férias e feriados
| # | Arquivo | O que faz |
|---|---------|-----------|
| 37 | `supabase-holidays-table.sql` | Tabela de feriados/férias |

### 11. Recados
| # | Arquivo | O que faz |
|---|---------|-----------|
| 38 | `supabase-school-recados.sql` | Tabelas de recados da escola |
| 39 | `supabase-school-recados-reads-valid-attachments.sql` | Leituras e anexos de recados |

### 12. Contratos e documentos
| # | Arquivo | O que faz |
|---|---------|-----------|
| 40 | `supabase-contract-templates-column.sql` | Coluna modelos de contrato em `school_settings` |

### 13. Secretaria (caixa, vendas, consultas)
| # | Arquivo | O que faz |
|---|---------|-----------|
| 41 | `supabase-secretaria-tables.sql` | Tabelas do módulo Secretaria (profissionais, salas, consultas, caixa, produtos, etc.) |
| 42 | `supabase-cash-movements-client-name.sql` | Nome do cliente em movimentações de caixa |

### 14. Notificações
| # | Arquivo | O que faz |
|---|---------|-----------|
| 43 | `supabase-notification-types.sql` | Tabelas de tipos e configuração de notificações (e-mail) |

### 15. Ajuda / Tutoriais
| # | Arquivo | O que faz |
|---|---------|-----------|
| 44 | `supabase-tutorials-ajuda.sql` | Tabelas de categorias e tutoriais da Central de Ajuda |
| 45 | `supabase-tutorials-ajuda-todos-menu.sql` | Dados iniciais de tutoriais para todos os itens do menu |

### 16. Import e logs
| # | Arquivo | O que faz |
|---|---------|-----------|
| 46 | `supabase-import-agenda-frequencia-notas.sql` | Estrutura para importação de agenda/frequência/notas |
| 47 | `supabase-import-alunos-acupuntura.sql` | Importação de alunos (exemplo acupuntura) |
| 48 | `supabase-access-logs-table.sql` | Tabela de logs de acesso |

---

## Resumo rápido (só os nomes dos arquivos, em ordem)

```
1.  database-schema.sql
2.  add-password-field.sql
3.  configure-supabase-permissions.sql
4.  supabase-school-settings-table.sql
5.  supabase-school-settings-login-banner.sql
6.  supabase-school-settings-period.sql
7.  supabase-school-settings-signatures.sql
8.  supabase-school-settings-agenda-event-types.sql
9.  supabase-school-settings-carteirinha-validity.sql
10. supabase-users-last-login.sql
11. supabase-users-course-turma-arrays.sql
12. supabase-users-turma-course-disciplinas.sql
13. supabase-users-students-photo-url.sql
14. supabase-birth-date-columns.sql
15. supabase-students-birth-date.sql
16. supabase-students-contract-fields.sql
17. supabase-students-course-turma-arrays.sql
18. supabase-courses-color.sql
19. supabase-turmas-dates.sql
20. supabase-turmas-disciplina-ids.sql
21. supabase-turmas-student-ids.sql
22. supabase-events-recurrence-series-id.sql
23. supabase-events-status-check-pt.sql
24. supabase-fix-events-timezone-brt.sql
25. supabase-teachers-meet-link.sql
26. supabase-rooms-table.sql
27. supabase-rooms-add-type-column.sql
28. supabase-materials-table-columns.sql
29. supabase-materials-bucket-policies.sql
30. supabase-turma-exams-table.sql
31. supabase-exam-questions-table.sql
32. supabase-exam-questions-acupuntura.sql
33. supabase-student-attempts-question-ids.sql
34. supabase-student-enrollments-table.sql
35. supabase-planning-lessons-table.sql
36. supabase-planning-lessons-vagas.sql
37. supabase-holidays-table.sql
38. supabase-school-recados.sql
39. supabase-school-recados-reads-valid-attachments.sql
40. supabase-contract-templates-column.sql
41. supabase-secretaria-tables.sql
42. supabase-cash-movements-client-name.sql
43. supabase-notification-types.sql
44. supabase-tutorials-ajuda.sql
45. supabase-tutorials-ajuda-todos-menu.sql
46. supabase-import-agenda-frequencia-notas.sql
47. supabase-import-alunos-acupuntura.sql
48. supabase-access-logs-table.sql
```

**Nota:** `setup-user.sql` está vazio no projeto, então não entra na lista.

---

## Onde rodar

1. Acesse o [Dashboard do Supabase](https://supabase.com/dashboard).
2. Abra o projeto (produção ou demo).
3. Menu **SQL Editor** → **New query**.
4. Cole o conteúdo de **um** arquivo por vez (na ordem acima).
5. Clique em **Run**.
6. Repita para o próximo arquivo.

Se algum script der erro de “já existe”, em geral pode ignorar e seguir para o próximo (principalmente os que usam `IF NOT EXISTS` ou `ADD COLUMN IF NOT EXISTS`).
