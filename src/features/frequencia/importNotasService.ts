/**
 * Serviço de importação de notas (prática e prova) a partir de CSV.
 * Formato: aluno;disciplina;turma;curso;nota;tipo (curso opcional)
 * tipo: pratica | prova
 * nota: 0-10
 *
 * Usa o mesmo matching normalizado de nomes do importFrequenciaService.
 * Vincula aluno à turma/curso (matrícula) antes de lançar notas.
 */
import {
  getStudents,
  getCourses,
  getTurmas,
  getDisciplinas,
  upsertCourse,
  upsertTurma,
  upsertDisciplina,
  ensureStudentEnrolledInTurma,
  updateDisciplinaCourseId,
  type StudentItem,
  type CourseItem,
  type TurmaItem,
  type DisciplinaItem,
} from '../../lib/supabaseService';
import { upsertPracticalGrade } from '../exercicios';
import { upsertGrade } from '../../lib/supabaseService';
import { normalizeForMatch } from './importFrequenciaService';

export interface NotaImportRow {
  aluno: string;
  disciplina: string;
  turma: string;
  /** Curso (opcional). Se ausente, usa primeira parte da turma. */
  curso?: string;
  nota: number;
  tipo: 'pratica' | 'prova';
}

export interface NotaImportPreview {
  row: NotaImportRow;
  studentMatch: { id: string; name: string } | null;
  studentMatchType: 'exact' | 'normalized' | null;
  turmaMatch: TurmaItem | null;
  disciplinaMatch: DisciplinaItem | null;
  courseMatch: CourseItem | null;
  willCreate: { turma?: boolean; disciplina?: boolean; course?: boolean };
  error: string | null;
}

export interface NotaImportOptions {
  createMissingCourse?: boolean;
  createMissingTurma?: boolean;
  createMissingDisciplina?: boolean;
}

export interface NotaImportResult {
  imported: number;
  skipped: number;
  errors: string[];
  created: { courses: number; turmas: number; disciplinas: number };
}

function findStudentMatch(
  alunoNome: string,
  students: StudentItem[]
): { id: string; name: string; type: 'exact' | 'normalized' } | null {
  const exact = students.find((s) => (s.name || '').trim() === alunoNome);
  if (exact) {
    return { id: exact.user_id || exact.id, name: exact.name || alunoNome, type: 'exact' };
  }
  const norm = normalizeForMatch(alunoNome);
  if (!norm) return null;
  const normalized = students.find((s) => normalizeForMatch(s.name || '') === norm);
  if (normalized) {
    return { id: normalized.user_id || normalized.id, name: normalized.name || alunoNome, type: 'normalized' };
  }
  return null;
}

function parseCSVLine(line: string, sep = ';'): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (inQuotes) {
      current += c === '"' && line[i + 1] === '"' ? (i++, '"') : c;
    } else if (c === sep) {
      result.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseNotasCSV(text: string): NotaImportRow[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0].toLowerCase();
  const sep = header.includes(';') ? ';' : ',';
  const cols = lines[0].split(sep).map((c) => c.trim().toLowerCase().replace(/\s+/g, '_'));
  const alunoIdx = cols.findIndex((c) => c === 'aluno' || c === 'nome');
  const discIdx = cols.findIndex((c) => c === 'disciplina');
  const turmaIdx = cols.findIndex((c) => c === 'turma');
  const cursoIdx = cols.findIndex((c) => c === 'curso');
  const notaIdx = cols.findIndex((c) => c === 'nota' || c === 'nota_final');
  const tipoIdx = cols.findIndex((c) => c === 'tipo');

  if (alunoIdx < 0 || notaIdx < 0 || discIdx < 0) return [];

  const rows: NotaImportRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCSVLine(lines[i], sep);
    const aluno = (cells[alunoIdx] ?? '').trim();
    if (!aluno) continue;

    const turma = (cells[turmaIdx ?? -1] ?? '').trim();
    const cursoRaw = cursoIdx >= 0 ? (cells[cursoIdx] ?? '').trim() : '';
    const curso = cursoRaw || (turma ? turma.split(' - ')[0] : '') || undefined;

    const notaRaw = (cells[notaIdx] ?? '0').toString().replace(',', '.');
    const nota = Math.min(10, Math.max(0, parseFloat(notaRaw) || 0));

    const tipoRaw = (cells[tipoIdx ?? -1] ?? 'pratica').toLowerCase();
    const tipo: 'pratica' | 'prova' = tipoRaw === 'prova' ? 'prova' : 'pratica';

    rows.push({
      aluno,
      disciplina: (cells[discIdx ?? -1] ?? '').trim(),
      turma,
      curso,
      nota,
      tipo,
    });
  }
  return rows;
}

export async function previewNotasImport(
  rows: NotaImportRow[]
): Promise<NotaImportPreview[]> {
  const [students, courses, turmas, disciplinas] = await Promise.all([
    getStudents(),
    getCourses(),
    getTurmas(),
    getDisciplinas(),
  ]);

  const courseByName = new Map<string, CourseItem>();
  courses.forEach((c) => {
    courseByName.set(c.name.trim().toLowerCase(), c);
    courseByName.set(normalizeForMatch(c.name), c);
  });
  const turmaByName = new Map<string, TurmaItem>();
  turmas.forEach((t) => {
    turmaByName.set(t.name.trim().toLowerCase(), t);
    turmaByName.set(normalizeForMatch(t.name), t);
  });
  const disciplinaByName = new Map<string, DisciplinaItem>();
  disciplinas.forEach((d) => {
    disciplinaByName.set(d.name.trim().toLowerCase(), d);
    disciplinaByName.set(normalizeForMatch(d.name), d);
  });

  return rows.map((row) => {
    const studentMatch = findStudentMatch(row.aluno, students);
    const turmaMatch = row.turma
      ? turmaByName.get(row.turma.trim().toLowerCase()) || turmaByName.get(normalizeForMatch(row.turma))
      : null;
    const disciplinaMatch = row.disciplina
      ? disciplinaByName.get(row.disciplina.trim().toLowerCase()) || disciplinaByName.get(normalizeForMatch(row.disciplina))
      : null;
    const courseMatch = disciplinaMatch?.course_id
      ? courses.find((c) => c.id === disciplinaMatch.course_id) ?? null
      : turmaMatch?.course_id
        ? courses.find((c) => c.id === turmaMatch.course_id) ?? null
        : null;

    let error: string | null = null;
    if (!studentMatch) error = `Aluno não encontrado: ${row.aluno}`;
    else if (!disciplinaMatch && row.disciplina) error = `Disciplina não encontrada: ${row.disciplina}`;

    const willCreate = {
      turma: !turmaMatch && !!row.turma,
      disciplina: !disciplinaMatch && !!row.disciplina,
      course: !courseMatch && (!!row.disciplina || !!row.turma),
    };

    return {
      row,
      studentMatch: studentMatch ? { id: studentMatch.id, name: studentMatch.name } : null,
      studentMatchType: studentMatch?.type ?? null,
      turmaMatch: turmaMatch ?? null,
      disciplinaMatch: disciplinaMatch ?? null,
      courseMatch: courseMatch ?? null,
      willCreate,
      error,
    };
  });
}

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).replace('y', () => (Math.floor(Math.random() * 4) + 8).toString(16));
}

export async function runNotasImport(
  rows: NotaImportRow[],
  options: NotaImportOptions = {}
): Promise<NotaImportResult> {
  const result: NotaImportResult = {
    imported: 0,
    skipped: 0,
    errors: [],
    created: { courses: 0, turmas: 0, disciplinas: 0 },
    enrollments: 0,
  };
  const enrollmentsEnsured = new Set<string>();

  const previews = await previewNotasImport(rows);
  const validPreviews = previews.filter((p) => !p.error);

  const [courses, turmas, disciplinas] = await Promise.all([
    getCourses(),
    getTurmas(),
    getDisciplinas(),
  ]);

  let courseById = new Map(courses.map((c) => [c.id, c]));
  let turmaById = new Map(turmas.map((t) => [t.id, t]));
  let disciplinaById = new Map(disciplinas.map((d) => [d.id, d]));

  const getOrCreateCourse = async (nome: string): Promise<CourseItem | null> => {
    const key = nome.trim().toLowerCase();
    const existing = [...courseById.values()].find((c) => c.name.trim().toLowerCase() === key);
    if (existing) return existing;
    if (!options.createMissingCourse) return null;
    const created = await upsertCourse({ name: nome.trim(), status: 'active' });
    if (created) {
      courseById.set(created.id, created);
      result.created.courses++;
      return created;
    }
    return null;
  };

  const getOrCreateDisciplina = async (nome: string, courseId: string): Promise<DisciplinaItem | null> => {
    const key = nome.trim().toLowerCase();
    const existingByCourse = [...disciplinaById.values()].find(
      (d) => d.name.trim().toLowerCase() === key && d.course_id === courseId
    );
    if (existingByCourse) return existingByCourse;
    const existingAny = [...disciplinaById.values()].find((d) => d.name.trim().toLowerCase() === key);
    if (existingAny) {
      if (!existingAny.course_id || existingAny.course_id !== courseId) {
        await updateDisciplinaCourseId(existingAny.id, courseId);
        existingAny.course_id = courseId;
        disciplinaById.set(existingAny.id, existingAny);
      }
      return existingAny;
    }
    if (!options.createMissingDisciplina) return null;
    const created = await upsertDisciplina({
      name: nome.trim(),
      course_id: courseId,
      status: 'ativa',
    });
    if (created) {
      disciplinaById.set(created.id, created);
      result.created.disciplinas++;
      return created;
    }
    return null;
  };

  const getOrCreateTurma = async (nome: string, courseId: string, disciplinaId?: string): Promise<TurmaItem | null> => {
    const key = nome.trim().toLowerCase();
    const existing = [...turmaById.values()].find((t) => t.name.trim().toLowerCase() === key);
    if (existing) {
      const needsUpdate: Partial<TurmaItem> = {};
      if (!existing.course_id || existing.course_id !== courseId) needsUpdate.course_id = courseId;
      if (disciplinaId) {
        const discIds = Array.isArray(existing.disciplina_ids) ? existing.disciplina_ids : (existing.disciplina_id ? [existing.disciplina_id] : []);
        if (!discIds.includes(disciplinaId)) {
          needsUpdate.disciplina_ids = [...discIds, disciplinaId];
          needsUpdate.disciplina_id = discIds[0] ?? disciplinaId;
        }
      }
      if (Object.keys(needsUpdate).length > 0) {
        const updated = await upsertTurma({ ...existing, ...needsUpdate });
        if (updated) {
          turmaById.set(updated.id, updated);
          return updated;
        }
      }
      return existing;
    }
    if (!options.createMissingTurma) return null;
    const created = await upsertTurma({
      name: nome.trim(),
      course_id: courseId,
      status: 'ativa',
      disciplina_id: disciplinaId ?? undefined,
      disciplina_ids: disciplinaId ? [disciplinaId] : [],
    });
    if (created) {
      turmaById.set(created.id, created);
      result.created.turmas++;
      return created;
    }
    return null;
  };

  result.skipped += previews.filter((p) => p.error).length;
  previews.filter((p) => p.error).forEach((p) => result.errors.push(p.error!));

  for (const p of validPreviews) {
    if (!p.studentMatch) continue;

    const cursoNome = p.row.curso || (p.row.turma ? p.row.turma.split(' - ')[0] : '') || 'Curso Importado';
    const course = p.courseMatch ?? (p.row.disciplina || p.row.turma
      ? await getOrCreateCourse(cursoNome)
      : null);
    if (!course && (p.row.disciplina || p.row.turma)) {
      result.errors.push(`Curso não encontrado: ${p.row.aluno}`);
      result.skipped++;
      continue;
    }

    const disciplina = p.disciplinaMatch ?? (p.row.disciplina && course
      ? await getOrCreateDisciplina(p.row.disciplina, course.id)
      : null);
    if (!disciplina) {
      result.errors.push(`Disciplina não encontrada: ${p.row.aluno} - ${p.row.disciplina}`);
      result.skipped++;
      continue;
    }

    let turma = p.turmaMatch ?? (p.row.turma && course
      ? await getOrCreateTurma(p.row.turma, course.id, disciplina?.id)
      : null);
    if (turma && disciplina?.id) {
      const discIds = Array.isArray(turma.disciplina_ids) ? turma.disciplina_ids : (turma.disciplina_id ? [turma.disciplina_id] : []);
      if (!discIds.includes(disciplina.id)) {
        const updated = await upsertTurma({ ...turma, disciplina_ids: [...discIds, disciplina.id], disciplina_id: discIds[0] ?? disciplina.id });
        if (updated) {
          turmaById.set(updated.id, updated);
          turma = updated;
        }
      }
      if (course?.id && (!turma.course_id || turma.course_id !== course.id)) {
        const updated = await upsertTurma({ ...turma, course_id: course.id });
        if (updated) {
          turmaById.set(updated.id, updated);
          turma = updated;
        }
      }
    }

    if (course?.id && turma?.id && disciplina?.id) {
      const enrollKey = `${p.studentMatch.id}|${turma.id}`;
      if (!enrollmentsEnsured.has(enrollKey)) {
        const ok = await ensureStudentEnrolledInTurma(
          p.studentMatch.id,
          course.id,
          turma.id,
          disciplina.id,
          undefined,
          { appendDisciplina: false }
        );
        if (ok) enrollmentsEnsured.add(enrollKey);
      }
    }

    if (p.row.tipo === 'pratica') {
      const r = await upsertPracticalGrade({
        student_id: p.studentMatch.id,
        disciplina_id: disciplina.id,
        turma_id: turma?.id,
        grade: p.row.nota,
      });
      if (r) result.imported++;
      else result.skipped++;
    } else {
      const r = await upsertGrade({
        student_id: p.studentMatch.id,
        disciplina_id: disciplina.id,
        course_id: course?.id,
        score: p.row.nota,
        max_score: 10,
        percentage: p.row.nota * 10,
        status: 'corrigida',
      });
      if (r) result.imported++;
      else result.skipped++;
    }
  }

  result.enrollments = enrollmentsEnsured.size;
  return result;
}
