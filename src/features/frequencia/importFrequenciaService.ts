/**
 * Serviço de importação de frequência a partir de CSV.
 * Formato: aluno;status;data_aula;horario;professor;disciplina;turma;curso
 * (curso opcional - se ausente, usa primeira parte da turma)
 * Status: presente | ausente | justificado | atrasado
 *
 * Matching de alunos: exato primeiro, depois normalizado (remove acentos e caracteres especiais).
 * Cria curso, turma, disciplina e professor se não existirem (opcional).
 * Vincula aluno à turma/curso (matrícula) antes de lançar frequências.
 * Não cria aula duplicada se já existir evento com mesma data/horário/turma/disciplina.
 */
import {
  getStudents,
  getCourses,
  getTurmas,
  getDisciplinas,
  getTeachers,
  upsertCourse,
  upsertTurma,
  upsertDisciplina,
  upsertTeacher,
  upsertAttendanceBatch,
  upsertEvent,
  findEventByTurmaDisciplinaDateTime,
  ensureStudentEnrolledInTurma,
  updateDisciplinaCourseId,
  type StudentItem,
  type CourseItem,
  type TurmaItem,
  type DisciplinaItem,
  type TeacherItem,
  type AttendanceItem,
} from '../../lib/supabaseService';

/**
 * Normaliza texto para comparação: remove acentos, caracteres especiais, lowercase, trim.
 * Também trata corrupções de encoding comuns (ex: "Édson" → "Fëdson" quando UTF-8 é lido como Latin-1).
 * "Normalizado" = comparação após essas conversões, para encontrar alunos mesmo com caracteres estranhos.
 */
export function normalizeForMatch(text: string): string {
  if (!text || typeof text !== 'string') return '';
  let s = text.trim().toLowerCase();
  // Corrupções de encoding comuns (UTF-8 lido como Latin-1):
  // "É" (U+00C9) pode virar "Fë" — ex: "Édson" → "Fëdson"
  const encodingFixes: Record<string, string> = {
    'fë': 'e',
    'fÃ«': 'e',
    'Ã©': 'e',
    'Ã¨': 'e',
    'Ãª': 'e',
    'Ã¡': 'a',
    'Ã¢': 'a',
    'Ã£': 'a',
    'Ã­': 'i',
    'Ã³': 'o',
    'Ãº': 'u',
  };
  for (const [from, to] of Object.entries(encodingFixes)) {
    s = s.split(from).join(to);
  }
  // Caracteres especiais em nomes (®, ©, ë etc.)
  const map: Record<string, string> = {
    'ë': 'e', 'ê': 'e', 'é': 'e', 'è': 'e', 'ẽ': 'e',
    'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a',
    'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i',
    'ó': 'o', 'ò': 'o', 'ô': 'o', 'õ': 'o', 'ö': 'o',
    'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u',
    'ç': 'c', 'ñ': 'n',
    '®': 'e', '©': 'e', '™': '', '´': '', '`': '', "'": '',
  };
  for (const [from, to] of Object.entries(map)) {
    s = s.split(from).join(to);
  }
  // NFD + remover combining chars (remove acentos restantes)
  s = s.normalize('NFD').replace(/\p{Diacritic}/gu, '');
  // Remover caracteres não-alfanuméricos exceto espaço
  s = s.replace(/[^a-z0-9\s]/g, '');
  return s.replace(/\s+/g, ' ').trim();
}

export interface FrequenciaImportRow {
  aluno: string;
  status: 'presente' | 'ausente' | 'justificado' | 'atrasado';
  data_aula: string;
  horario: string;
  professor: string;
  disciplina: string;
  turma: string;
  /** Curso (opcional). Se ausente, usa primeira parte da turma. */
  curso?: string;
}

export interface FrequenciaImportPreview {
  row: FrequenciaImportRow;
  studentMatch: { id: string; name: string } | null;
  studentMatchType: 'exact' | 'normalized' | null;
  turmaMatch: TurmaItem | null;
  disciplinaMatch: DisciplinaItem | null;
  courseMatch: CourseItem | null;
  teacherMatch: TeacherItem | null;
  willCreate: { turma?: boolean; disciplina?: boolean; course?: boolean; teacher?: boolean };
  error: string | null;
}

export interface FrequenciaImportOptions {
  createMissingCourse?: boolean;
  createMissingTurma?: boolean;
  createMissingDisciplina?: boolean;
  createMissingTeacher?: boolean;
  /** Cria eventos (aulas) na agenda para cada data+horário único do CSV */
  createEvents?: boolean;
}

/** Linha ignorada na importação (para você corrigir no CSV ou no cadastro). */
export interface FrequenciaImportSkippedRow {
  aluno: string;
  data_aula: string;
  horario: string;
  turma: string;
  disciplina: string;
  status: string;
  motivo: string;
}

export interface FrequenciaImportResult {
  imported: number;
  skipped: number;
  /** Detalhe de cada linha ignorada (mesmo contador que `skipped` quando preenchido aqui). */
  skippedRows: FrequenciaImportSkippedRow[];
  errors: string[];
  created: { courses: number; turmas: number; disciplinas: number; teachers: number; events: number };
  enrollments: number;
}

function skippedFromRow(row: FrequenciaImportRow, motivo: string): FrequenciaImportSkippedRow {
  return {
    aluno: row.aluno,
    data_aula: row.data_aula,
    horario: row.horario || '',
    turma: row.turma || '',
    disciplina: row.disciplina || '',
    status: row.status,
    motivo,
  };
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

function cleanImportedText(value: string): string {
  if (!value) return '';
  let s = value.replace(/\u00A0/g, ' ').trim();
  s = s.replace(/\s+/g, ' ');

  // Remove rótulos que às vezes vêm junto no cabeçalho convertido.
  s = s.replace(/^(disciplina|turma|curso|nome do curso|professor|prof|turno|unidade)\s*:\s*/i, '');

  // Remove preenchimentos de planilha no final (___ ou --- repetidos).
  s = s.replace(/\s*(?:[_-]\s*){4,}$/g, '');

  // Remove sufixos de colunas vazias exportadas como " - - - -".
  s = s.replace(/\s*(?:-\s*){4,}$/g, '');

  // Remove separador final solto.
  s = s.replace(/\s*-\s*$/g, '');

  return s.trim();
}

export function parseFrequenciaCSV(text: string): FrequenciaImportRow[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0].toLowerCase();
  const sep = header.includes(';') ? ';' : ',';
  const cols = lines[0].split(sep).map((c) => c.trim().toLowerCase().replace(/\s+/g, '_'));
  const alunoIdx = cols.findIndex((c) => c === 'aluno' || c === 'nome');
  const statusIdx = cols.findIndex((c) => c === 'status');
  const dataIdx = cols.findIndex((c) => c === 'data_aula' || c === 'data');
  const horarioIdx = cols.findIndex((c) => c === 'horario' || c === 'horário');
  const profIdx = cols.findIndex((c) => c === 'professor');
  const discIdx = cols.findIndex((c) => c === 'disciplina');
  const turmaIdx = cols.findIndex((c) => c === 'turma');
  const cursoIdx = cols.findIndex((c) => c === 'curso');

  if (alunoIdx < 0 || statusIdx < 0 || dataIdx < 0) return [];

  const rows: FrequenciaImportRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCSVLine(lines[i], sep);
    const aluno = cleanImportedText((cells[alunoIdx] ?? '').trim());
    if (!aluno) continue;

    const statusRaw = (cells[statusIdx] ?? 'presente').toLowerCase();
    const status: FrequenciaImportRow['status'] =
      statusRaw === 'ausente' ? 'ausente' :
      statusRaw === 'justificado' ? 'justificado' :
      statusRaw === 'atrasado' ? 'atrasado' : 'presente';

    let dataAula = (cells[dataIdx] ?? '').trim();
    if (dataAula && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dataAula)) {
      const [d, m, y] = dataAula.split('/');
      dataAula = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    const horario = cleanImportedText((cells[horarioIdx] ?? '').trim());
    const professor = cleanImportedText((cells[profIdx ?? -1] ?? '').trim());
    const disciplina = cleanImportedText((cells[discIdx ?? -1] ?? '').trim());
    const turma = cleanImportedText((cells[turmaIdx ?? -1] ?? '').trim());
    const cursoRaw = cursoIdx >= 0 ? cleanImportedText((cells[cursoIdx] ?? '').trim()) : '';
    const curso = cursoRaw || (turma ? turma.split(' - ')[0] || 'Curso Importado' : 'Curso Importado');

    rows.push({
      aluno,
      status,
      data_aula: dataAula,
      horario,
      professor,
      disciplina,
      turma,
      curso,
    });
  }
  return rows;
}

function findStudentMatch(
  alunoNome: string,
  students: StudentItem[]
): { id: string; name: string; type: 'exact' | 'normalized' } | null {
  const exact = students.find((s) => (s.name || '').trim() === alunoNome);
  if (exact) {
    return { id: exact.id, name: exact.name || alunoNome, type: 'exact' };
  }
  const norm = normalizeForMatch(alunoNome);
  if (!norm) return null;
  const normalized = students.find((s) => normalizeForMatch(s.name || '') === norm);
  if (normalized) {
    return { id: normalized.id, name: normalized.name || alunoNome, type: 'normalized' };
  }
  return null;
}

export async function previewFrequenciaImport(
  rows: FrequenciaImportRow[]
): Promise<FrequenciaImportPreview[]> {
  const [students, courses, turmas, disciplinas, teachers] = await Promise.all([
    getStudents(),
    getCourses(),
    getTurmas(),
    getDisciplinas(),
    getTeachers(),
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
  const teacherByName = new Map<string, TeacherItem>();
  teachers.forEach((t) => {
    teacherByName.set(t.name.trim().toLowerCase(), t);
    teacherByName.set(normalizeForMatch(t.name), t);
  });

  return rows.map((row) => {
    const studentMatch = findStudentMatch(row.aluno, students);
    const turmaMatch = row.turma
      ? turmaByName.get(row.turma.trim().toLowerCase()) || turmaByName.get(normalizeForMatch(row.turma))
      : null;
    const disciplinaMatch = row.disciplina
      ? disciplinaByName.get(row.disciplina.trim().toLowerCase()) || disciplinaByName.get(normalizeForMatch(row.disciplina))
      : null;
    const cursoNome = row.curso || (row.turma ? row.turma.split(' - ')[0] : '') || 'Curso Importado';
    let courseMatch: CourseItem | null = disciplinaMatch?.course_id
      ? courses.find((c) => c.id === disciplinaMatch!.course_id) ?? null
      : turmaMatch?.course_id
        ? courses.find((c) => c.id === turmaMatch!.course_id) ?? null
        : null;
    if (!courseMatch) {
      courseMatch = courseByName.get(cursoNome.trim().toLowerCase()) || courseByName.get(normalizeForMatch(cursoNome)) || null;
    }
    const teacherMatch = row.professor
      ? teacherByName.get(row.professor.trim().toLowerCase()) || teacherByName.get(normalizeForMatch(row.professor))
      : null;

    let error: string | null = null;
    if (!studentMatch) error = `Aluno não encontrado: ${row.aluno}`;
    else if (!row.data_aula || !/^\d{4}-\d{2}-\d{2}$/.test(row.data_aula)) error = 'Data inválida';

    const willCreate = {
      turma: !turmaMatch && !!row.turma,
      disciplina: !disciplinaMatch && !!row.disciplina,
      course: !courseMatch && (!!row.disciplina || !!row.turma),
      teacher: !teacherMatch && !!row.professor,
    };

    return {
      row,
      studentMatch: studentMatch ? { id: studentMatch.id, name: studentMatch.name } : null,
      studentMatchType: studentMatch?.type ?? null,
      turmaMatch: turmaMatch ?? null,
      disciplinaMatch: disciplinaMatch ?? null,
      courseMatch: courseMatch ?? null,
      teacherMatch: teacherMatch ?? null,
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

/** Parse horario "19:00-22:30" ou "19:00 às 22:30" → { start: "19:00", end: "22:30" } */
function parseHorario(horario: string): { start: string; end: string } {
  const s = (horario || '').trim();
  const m = s.match(/(\d{1,2}:\d{2})\s*(?:[-–—às]|a[s]?)\s*(\d{1,2}:\d{2})/i) ||
    s.match(/(\d{1,2}:\d{2})-(\d{1,2}:\d{2})/);
  if (m) {
    return { start: m[1], end: m[2] };
  }
  const single = s.match(/(\d{1,2}:\d{2})/);
  if (single) {
    return { start: single[1], end: single[1] };
  }
  return { start: '08:00', end: '09:00' };
}

export async function runFrequenciaImport(
  rows: FrequenciaImportRow[],
  options: FrequenciaImportOptions = {}
): Promise<FrequenciaImportResult> {
  const result: FrequenciaImportResult = {
    imported: 0,
    skipped: 0,
    skippedRows: [],
    errors: [],
    created: { courses: 0, turmas: 0, disciplinas: 0, teachers: 0, events: 0 },
    enrollments: 0,
  };

  const previews = await previewFrequenciaImport(rows);
  const validPreviews = previews.filter((p) => !p.error);

  const [students, courses, turmas, disciplinas, teachers] = await Promise.all([
    getStudents(),
    getCourses(),
    getTurmas(),
    getDisciplinas(),
    getTeachers(),
  ]);

  let courseById = new Map(courses.map((c) => [c.id, c]));
  let turmaById = new Map(turmas.map((t) => [t.id, t]));
  let disciplinaById = new Map(disciplinas.map((d) => [d.id, d]));
  let teacherById = new Map(teachers.map((t) => [t.id, t]));

  const getOrCreateCourse = async (nome: string): Promise<CourseItem | null> => {
    const key = nome.trim().toLowerCase();
    const existing = [...courseById.values()].find((c) => c.name.trim().toLowerCase() === key);
    if (existing) return existing;
    if (!options.createMissingCourse) return null;
    const created = await upsertCourse({
      name: nome.trim(),
      status: 'active',
    });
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
      if (!existing.course_id || existing.course_id !== courseId) {
        needsUpdate.course_id = courseId;
      }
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

  const getOrCreateTeacher = async (nome: string): Promise<TeacherItem | null> => {
    const key = nome.trim().toLowerCase();
    const existing = [...teacherById.values()].find((t) => t.name.trim().toLowerCase() === key);
    if (existing) return existing;
    if (!options.createMissingTeacher) return null;
    const email = `${normalizeForMatch(nome).replace(/\s+/g, '.')}@import.sol.local`;
    const { data: created } = await upsertTeacher({
      id: newId(),
      name: nome.trim(),
      email,
      status: 'ativo',
    });
    if (created) {
      teacherById.set(created.id, created);
      result.created.teachers++;
      return created;
    }
    return null;
  };

  const attendances: Partial<AttendanceItem>[] = [];
  const seenKeys = new Set<string>();
  const eventByKey = new Map<string, string>();
  const enrollmentsEnsured = new Set<string>(); // "studentId|turmaId"

  const getOrCreateEvent = async (
    date: string,
    horario: string,
    turmaId: string,
    disciplinaId: string,
    courseId: string,
    teacherId: string | undefined,
    disciplinaName: string,
    turmaName: string
  ): Promise<string | null> => {
    const key = `${date}_${horario}_${turmaId}_${disciplinaId}`;
    const cached = eventByKey.get(key);
    if (cached) return cached;
    if (!options.createEvents) return null;
    const { start, end } = parseHorario(horario);
    const startTime = `${date}T${start}:00`;
    const endTime = `${date}T${end}:00`;
    const existing = await findEventByTurmaDisciplinaDateTime(turmaId, disciplinaId, startTime);
    if (existing) {
      // Se a aula já existe, força como concluída para refletir no fluxo de frequência confirmada.
      if (existing.status !== 'concluido') {
        await upsertEvent({ id: existing.id, status: 'concluido' });
      }
      eventByKey.set(key, existing.id);
      return existing.id;
    }
    const ev = await upsertEvent({
      title: `${disciplinaName} - ${turmaName}`,
      start_time: startTime,
      end_time: endTime,
      turma_id: turmaId,
      disciplina_id: disciplinaId,
      course_id: courseId,
      teacher_id: teacherId,
      status: 'concluido',
    });
    if (ev) {
      eventByKey.set(key, ev.id);
      result.created.events++;
      return ev.id;
    }
    return null;
  };

  for (const p of validPreviews) {
    if (!p.studentMatch) {
      result.skippedRows.push(
        skippedFromRow(p.row, 'Aluno não encontrado no cadastro (nome não bate com nenhum aluno).')
      );
      continue;
    }

    const cursoNome = p.row.curso || (p.row.turma ? p.row.turma.split(' - ')[0] : '') || 'Curso Importado';
    const course = p.courseMatch ?? (p.row.disciplina || p.row.turma
      ? await getOrCreateCourse(cursoNome)
      : null);
    if (!course && (p.row.disciplina || p.row.turma)) {
      result.skippedRows.push(
        skippedFromRow(
          p.row,
          options.createMissingCourse
            ? `Curso "${cursoNome.trim()}" não pôde ser criado ou vinculado.`
            : `Curso "${cursoNome.trim()}" não encontrado e a opção "Criar curso se não existir" está desmarcada.`
        )
      );
      continue;
    }

    const disciplina = p.disciplinaMatch ?? (p.row.disciplina && course
      ? await getOrCreateDisciplina(p.row.disciplina, course.id)
      : null);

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

    const teacher = p.teacherMatch ?? (p.row.professor ? await getOrCreateTeacher(p.row.professor) : null);

    if (course?.id && turma?.id && disciplina?.id) {
      const enrollKey = `${p.studentMatch.id}|${turma.id}|${disciplina.id}`;
      if (!enrollmentsEnsured.has(enrollKey)) {
        const ok = await ensureStudentEnrolledInTurma(
          p.studentMatch.id,
          course.id,
          turma.id,
          disciplina.id,
          undefined,
          { appendDisciplina: false }
        );
        if (ok) {
          enrollmentsEnsured.add(enrollKey);
        }
      }
    }

    let eventId: string | null = null;
    if (options.createEvents && turma?.id && disciplina?.id && course?.id) {
      eventId = await getOrCreateEvent(
        p.row.data_aula,
        p.row.horario,
        turma.id,
        disciplina.id,
        course.id,
        teacher?.id,
        p.row.disciplina || disciplina.name,
        p.row.turma || turma.name
      );
    }

    const dedupeKey = `${p.studentMatch.id}_${p.row.data_aula}_${p.row.horario}_${turma?.id ?? ''}_${disciplina?.id ?? ''}`;
    if (seenKeys.has(dedupeKey)) {
      result.skippedRows.push(
        skippedFromRow(
          p.row,
          'Linha duplicada no arquivo (mesmo aluno, data, horário, turma e disciplina); foi mantido apenas o primeiro registro.'
        )
      );
      continue;
    }
    seenKeys.add(dedupeKey);

    attendances.push({
      event_id: eventId ?? undefined,
      student_id: p.studentMatch.id,
      date: p.row.data_aula,
      status: p.row.status,
      turma_id: turma?.id,
      disciplina_id: disciplina?.id,
      course_id: course?.id,
    });
  }

  for (const p of previews) {
    if (p.error) {
      result.skippedRows.push(skippedFromRow(p.row, p.error));
    }
  }

  result.enrollments = enrollmentsEnsured.size;

  const success = await upsertAttendanceBatch(attendances);
  if (success) {
    result.imported = attendances.length;
  } else {
    result.errors.push('Erro ao salvar frequências no banco.');
    const studentById = new Map(students.map((s) => [s.id, s]));
    for (const a of attendances) {
      const stu = a.student_id ? studentById.get(a.student_id) : undefined;
      const turmaName = a.turma_id ? turmaById.get(a.turma_id)?.name ?? '' : '';
      const discName = a.disciplina_id ? disciplinaById.get(a.disciplina_id)?.name ?? '' : '';
      result.skippedRows.push(
        skippedFromRow(
          {
            aluno: stu?.name || (a.student_id ? String(a.student_id) : '—'),
            status: (a.status as FrequenciaImportRow['status']) || 'presente',
            data_aula: String(a.date || ''),
            horario: '',
            professor: '',
            disciplina: discName,
            turma: turmaName,
            curso: '',
          },
          'Falha ao gravar no banco (erro na operação em lote). Verifique permissões e conexão.'
        )
      );
    }
  }

  result.skipped = result.skippedRows.length;

  return result;
}
