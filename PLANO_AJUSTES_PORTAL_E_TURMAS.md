# Plano de Ajustes - Portal, Turmas, Matrícula e Documentos

## 1. Provas por Turma não aparecem no portal do aluno

**Problema:** Provas criadas em "Provas por Turma" (Gestão) são salvas em `localStorage` (`turma_exams`). O portal do aluno só carrega `getExams()` do Supabase e não exibe essas provas.

**Solução:**
- Em `StudentProvas.tsx`: carregar também `getTurmaExams()` (storage), filtrar por matrículas do aluno (turma_id nas enrollments) e mesclar na lista de provas.
- Exibir provas por turma com os mesmos cards, identificando tipo "Prova por Turma" quando necessário.
- Manter fallback para alunos sem matrículas (curso/turma do user).

---

## 2. Alunos do segundo curso não aparecem na lista da turma

**Problema:** Ao matricular o aluno em um segundo curso/turma (em Usuários), ele não aparece na lista de alunos da turma na página Turmas, pois a lista usa apenas `users.turma_id` e `students.turma_id` (um único valor).

**Solução:**
- Adicionar em `supabaseService`: `getEnrollmentsByTurma(turmaId)` retornando matrículas daquela turma.
- Em Turmas, ao carregar dados, buscar enrollments por turma (ou carregar todas e filtrar).
- Em `getEnrolledStudents(turma)`: incluir também usuários/alunos vindos de `student_enrollments` onde `turma_id = turma.id` (além de users com turma_id e turma.student_ids).
- Garantir que em Usuários, ao salvar várias matrículas, cada turma tenha o user adicionado em `turma.student_ids` (já ajustado no fluxo de enrollments).

---

## 3. Remover botão Matrícula da página Turmas

**Problema:** Matrícula deve ser feita apenas em Usuários; o botão "Matrícula" na Gestão de Turmas deve ser removido.

**Solução:**
- Remover o botão "Matrícula" da coluna Ações na tabela de turmas.
- Remover estado e lógica do modal de matrícula: `showEnrollModal`, `enrollingStudentId`, `selectedDisciplinasForEnrollment`, `justUnenrolledIds`, `handleEnrollClick`, `doEnrollStudent`, `confirmEnrollment`, `handleUnenrollStudent` e o modal de matrícula.
- Manter apenas a exibição da lista de alunos matriculados (leitura) e os botões Editar e Excluir da turma.

---

## 4. Aluno pode ficar sem matrícula

**Problema:** Hoje pode ser obrigatório informar curso/turma ao criar/editar aluno. Deve ser possível salvar aluno sem nenhuma matrícula.

**Solução:**
- Em Usuários (criar/editar): permitir salvar aluno com lista de matrículas vazia; não exigir pelo menos um curso/turma.
- Garantir que `users.course_id` e `users.turma_id` possam ser null e que o portal e documentos tratem aluno sem matrícula (mensagem ou lista vazia).
- Em Turmas e outras telas que listam “alunos da turma”, continuar usando apenas enrollments/turma; aluno sem matrícula não aparece em nenhuma turma.

---

## 5. Documentos: escolher qual curso/turma imprimir ✅

**Problema:** Aluno com mais de um curso/turma não tem como escolher para qual matrícula gerar o documento (carteirinha, declaração, histórico, etc.).

**Solução (implementada):**
- Em `getStudentsForDocuments`: busca `student_enrollments`, monta por aluno lista `enrollments` (course_id, course_name, turma_id, turma_name); inclui curso/turma do user quando não estiver nas matrículas.
- Em `documentService`: tipo `EnrollmentOption` e `DocumentContext`; todos os builders aceitam `context?: DocumentContext` e usam `context?.course_id ?? user.course_id` e `context?.turma_id ?? user.turma_id`.
- Na página Documentos: estado `selectedEnrollment`; quando o aluno tem `enrollments.length > 1`, exibe dropdown "Curso/Turma para o documento"; ao gerar qualquer documento, passa `docContext` para os builders.
- Se o aluno tiver só uma matrícula (ou uma opção), usa essa sem pedir escolha.

---

## Ordem de implementação

1. Provas por Turma no portal do aluno (StudentProvas + storage).
2. getEnrollmentsByTurma + getEnrolledStudents usando enrollments; remover botão e modal de Matrícula em Turmas.
3. Usuários: permitir aluno sem matrícula (validação e salvamento).
4. Documentos: seletor de curso/turma e passagem de contexto para os builders.
