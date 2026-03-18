# Importação de Notas

## Onde importar
**Staff** → **Notas Práticas** → **📥 Importar Notas por CSV**

## Formato do CSV
```
aluno;disciplina;turma;curso;nota;tipo
ADRIANA MARIA DA SILVA DE AQUINO;Cromoterapia;Naturopatia - Terapias holísticas - 3ª/5ªN (mista) - 2025;Naturopatia;8.5;pratica
Gabriel Cardoso de Moraes;Cromoterapia;Naturopatia - Terapias holísticas - 3ª/5ªN (mista) - 2025;Naturopatia;7.0;prova
```
(Coluna `curso` é opcional; se ausente, usa a primeira parte da turma.)

| Coluna | Descrição |
|--------|-----------|
| aluno | Nome completo do aluno |
| disciplina | Nome da disciplina |
| turma | Nome da turma |
| curso | Nome do curso (opcional) |
| nota | Valor 0-10 (use ponto ou vírgula como decimal) |
| tipo | `pratica` ou `prova` |

## Matching
Usa o mesmo matching normalizado da importação de frequência (nomes com caracteres estranhos como Fëdson, Ad®lia são encontrados).

## O que é criado
- Curso, turma e disciplina se não existirem (quando a opção estiver marcada)
- **Vínculo aluno-turma** (matrícula em Curso > Turma > Disciplina) antes de lançar notas
- Nota prática → tabela `practical_grades`
- Nota prova → tabela `grades`
