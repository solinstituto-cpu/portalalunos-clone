/**
 * Serviço de importação de alunos a partir de planilha (TSV).
 * Colunas: SENHA(CPF)	CURSO	TURMA	TURNO	ANO	INICIO	TERMINO	DISCIPLINAS	MAX ALUNOS	STATUS
 * O que não existir no banco é criado (curso, disciplinas, turma, aluno).
 */
import {
  getCourses,
  getTurmas,
  getDisciplinas,
  getStudents,
  upsertCourse,
  upsertDisciplina,
  upsertTurma,
  upsertStudent,
  type CourseItem,
  type TurmaItem,
  type DisciplinaItem,
  type StudentItem
} from '../lib/supabaseService';

function normalizeCpf(val: string): string {
  return (val || '').replace(/\D/g, '').trim();
}

function parseDateBr(str: string): string | null {
  const s = (str || '').trim();
  if (!s) return null;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

function shiftToDb(turno: string): 'manha' | 'tarde' | 'noite' {
  const t = (turno || '').toLowerCase();
  if (t.includes('tarde')) return 'tarde';
  if (t.includes('noite')) return 'noite';
  return 'manha';
}

function statusToDb(status: string): 'ativa' | 'inativa' | 'concluida' {
  const s = (status || '').toLowerCase();
  if (s.includes('inativa') || s === 'inativo') return 'inativa';
  if (s.includes('concluida') || s === 'concluído') return 'concluida';
  return 'ativa';
}

export type ImportRow = {
  cpf: string;
  curso: string;
  turma: string;
  turno: string;
  ano: string;
  inicio: string;
  termino: string;
  disciplinas: string;
  maxAlunos: string;
  status: string;
};

export type ImportResult = {
  created: { courses: number; disciplinas: number; turmas: number; students: number };
  updated: { students: number };
  errors: string[];
};

export function parseImportText(text: string): ImportRow[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0].toUpperCase();
  const hasHeader = header.includes('SENHA') && (header.includes('CURSO') || header.includes('CPF'));
  const dataLines = hasHeader ? lines.slice(1) : lines;
  const rows: ImportRow[] = [];
  for (const line of dataLines) {
    const cells = line.split(/\t/).map((c) => c.trim());
    if (cells.length < 6) continue;
    const cpf = (cells[0] || '').trim();
    if (!cpf) continue;
    rows.push({
      cpf,
      curso: cells[1] || '',
      turma: cells[2] || '',
      turno: cells[3] || 'Manhã',
      ano: cells[4] || '',
      inicio: cells[5] || '',
      termino: cells[6] || '',
      disciplinas: cells[7] || '',
      maxAlunos: cells[8] || '35',
      status: cells[9] || 'ATIVA'
    });
  }
  return rows;
}

export async function runImport(rows: ImportRow[]): Promise<ImportResult> {
  const result: ImportResult = {
    created: { courses: 0, disciplinas: 0, turmas: 0, students: 0 },
    updated: { students: 0 },
    errors: []
  };

  const [courses, turmas, disciplinas, students] = await Promise.all([
    getCourses(),
    getTurmas(),
    getDisciplinas(),
    getStudents()
  ]);

  const courseByName = new Map<string, CourseItem>();
  courses.forEach((c) => courseByName.set(c.name.trim().toLowerCase(), c));

  const turmaByName = new Map<string, TurmaItem>();
  turmas.forEach((t) => turmaByName.set(t.name.trim().toLowerCase(), t));

  const studentByCpf = new Map<string, StudentItem>();
  students.forEach((s) => {
    const cpfNorm = normalizeCpf(s.cpf || '');
    if (cpfNorm) studentByCpf.set(cpfNorm, s);
  });

  const disciplinasByCourse = new Map<string, DisciplinaItem[]>();
  disciplinas.forEach((d) => {
    const key = (d.course_id || '').toLowerCase();
    if (!disciplinasByCourse.has(key)) disciplinasByCourse.set(key, []);
    disciplinasByCourse.get(key)!.push(d);
  });

  async function ensureCourse(name: string): Promise<CourseItem | null> {
    const key = name.trim().toLowerCase();
    if (courseByName.has(key)) return courseByName.get(key)!;
    const created = await upsertCourse({
      name: name.trim(),
      status: 'active'
    });
    if (created) {
      courseByName.set(key, created);
      result.created.courses++;
    }
    return created;
  }

  async function ensureDisciplinas(courseId: string, namesStr: string): Promise<string[]> {
    const names = namesStr.split(';').map((n) => n.trim()).filter(Boolean);
    const ids: string[] = [];
    let list = disciplinasByCourse.get(courseId.toLowerCase()) || [];
    for (const name of names) {
      const found = list.find((d) => d.name.trim().toLowerCase() === name.toLowerCase());
      if (found) {
        ids.push(found.id);
        continue;
      }
      const created = await upsertDisciplina({
        name: name.trim(),
        course_id: courseId,
        status: 'ativa'
      });
      if (created) {
        list = [...list, created];
        disciplinasByCourse.set(courseId.toLowerCase(), list);
        ids.push(created.id);
        result.created.disciplinas++;
      }
    }
    return ids;
  }

  async function ensureTurma(
    name: string,
    courseId: string,
    shift: 'manha' | 'tarde' | 'noite',
    year: number,
    startDate: string | null,
    endDate: string | null,
    disciplinaIds: string[],
    maxStudents: number,
    status: 'ativa' | 'inativa' | 'concluida'
  ): Promise<TurmaItem | null> {
    const key = name.trim().toLowerCase();
    if (turmaByName.has(key)) return turmaByName.get(key)!;
    const created = await upsertTurma({
      name: name.trim(),
      course_id: courseId,
      shift,
      year,
      semester: 1,
      start_date: startDate,
      end_date: endDate,
      disciplina_ids: disciplinaIds.length ? disciplinaIds : undefined,
      disciplina_id: disciplinaIds[0],
      max_students: maxStudents,
      status
    });
    if (created) {
      turmaByName.set(key, created);
      result.created.turmas++;
    }
    return created;
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    try {
      const cpfNorm = normalizeCpf(row.cpf);
      if (!cpfNorm || cpfNorm.length < 8) {
        result.errors.push(`Linha ${i + 2}: CPF inválido (${row.cpf})`);
        continue;
      }

      const course = await ensureCourse(row.curso);
      if (!course) {
        result.errors.push(`Linha ${i + 2}: Não foi possível obter/criar curso "${row.curso}"`);
        continue;
      }

      const disciplinaIds = await ensureDisciplinas(course.id, row.disciplinas);
      const year = parseInt(row.ano, 10) || new Date().getFullYear();
      const startDate = parseDateBr(row.inicio);
      const endDate = parseDateBr(row.termino);
      const maxStudents = parseInt(row.maxAlunos, 10) || 35;
      const turma = await ensureTurma(
        row.turma,
        course.id,
        shiftToDb(row.turno),
        year,
        startDate,
        endDate,
        disciplinaIds,
        maxStudents,
        statusToDb(row.status)
      );
      if (!turma) {
        result.errors.push(`Linha ${i + 2}: Não foi possível obter/criar turma "${row.turma}"`);
        continue;
      }

      const existing = studentByCpf.get(cpfNorm);
      const email = existing?.email || `${cpfNorm}@importado.local`;
      const name = existing?.name || `Aluno ${row.cpf}`;

      if (existing) {
        const updated = await upsertStudent({
          id: existing.id,
          name: existing.name,
          email: existing.email,
          cpf: row.cpf.trim(),
          course_id: course.id,
          turma_id: turma.id,
          course_ids: [course.id],
          turma_ids: [turma.id],
          enrollments_extra: [{ disciplina_ids: disciplinaIds }],
          status: 'ativo'
        });
        if (updated) result.updated.students++;
      } else {
        const created = await upsertStudent({
          name,
          email,
          cpf: row.cpf.trim(),
          course_id: course.id,
          turma_id: turma.id,
          course_ids: [course.id],
          turma_ids: [turma.id],
          enrollments_extra: [{ disciplina_ids: disciplinaIds }],
          status: 'ativo'
        });
        if (created) {
          studentByCpf.set(cpfNorm, created);
          result.created.students++;
        } else {
          result.errors.push(`Linha ${i + 2}: Não foi possível criar aluno CPF ${row.cpf}`);
        }
      }
    } catch (err) {
      result.errors.push(`Linha ${i + 2}: ${(err as Error).message}`);
    }
  }

  return result;
}
