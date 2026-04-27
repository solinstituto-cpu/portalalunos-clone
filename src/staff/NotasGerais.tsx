import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AcademicCapIcon,
  ArrowDownTrayIcon,
  ChartBarSquareIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { supabase } from '../lib/supabase';
import {
  getCourses,
  getDisciplinas,
  getEvents,
  getGrades,
  getStudents,
  getTurmas,
  getAllEnrollments,
  getTurmaExamsFromSupabase,
  getStudentAttemptsForExam,
  eventMatchesStudentEnrollments,
  type CourseItem,
  type DisciplinaItem,
  type EventItem,
  type GradeItem,
  type StudentEnrollment,
  type StudentItem,
  type TurmaItem,
} from '../lib/supabaseService';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import {
  calculateStudentGrade,
  filterManualProvaGradesForDisciplina,
  getPracticalGrades,
  mergeStudentGradeSummaryWithManualProva,
  pickManualProvaScoreFromLoadedGrades,
  type ExerciseBonus,
  type PracticalGrade,
  type StudentGradeSummary,
} from '../features/exercicios';
import Modal from '../components/Modal';
import { logGestaoAuditoria } from '../lib/storage';

type Situation = 'aprovado' | 'reprovado' | 'em_andamento' | 'pendente';

const fmt1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function studentInCursoTurma(s: StudentItem, cursoId: string, turmaId: string): boolean {
  if (!cursoId) return false;
  const cids = [s.course_id, ...(s.course_ids || [])].filter(Boolean) as string[];
  if (!cids.includes(cursoId)) return false;
  if (!turmaId) return true;
  const tids = [s.turma_id, ...(s.turma_ids || [])].filter(Boolean) as string[];
  return tids.includes(turmaId);
}

function enrollmentBelongsToStudent(e: StudentEnrollment, student: StudentItem): boolean {
  if (e.student_id === student.id) return true;
  if (student.user_id && e.student_id === student.user_id) return true;
  if (student.user_id && e.user_id === student.user_id) return true;
  return false;
}

function enrollmentCoversDiscipline(e: StudentEnrollment, disciplinaId: string): boolean {
  const discs = Array.isArray(e.disciplina_ids) ? e.disciplina_ids : [];
  if (discs.length === 0) return true;
  return discs.includes(disciplinaId);
}

function freqPctForDiscipline(
  student: StudentItem,
  disciplina: DisciplinaItem,
  events: EventItem[],
  enrollments: StudentEnrollment[],
  enrolledTurmaIds: Set<string>,
  enrolledCourseIds: string[]
): number {
  const eventInScope = (ev: EventItem) => {
    if (enrollments.length > 0) return eventMatchesStudentEnrollments(ev, enrollments);
    if (enrolledTurmaIds.size > 0) return enrolledTurmaIds.has(ev.turma_id || '');
    return enrolledCourseIds.includes(ev.course_id || '');
  };
  const list = events.filter(
    (e) =>
      e.disciplina_id === disciplina.id &&
      e.status === 'concluido' &&
      eventInScope(e)
  );
  let present = 0;
  let absent = 0;
  const sid = student.id;
  const uid = student.user_id;
  for (const ev of list) {
    const att = (ev.attendance_list || []).find(
      (a: { studentId?: string }) => a.studentId === sid || (uid && a.studentId === uid)
    );
    if (att?.present) present++;
    else if (att?.present === false) absent++;
  }
  const t = present + absent;
  return t > 0 ? Math.round((present / t) * 100) : 100;
}

function hasConcludedEventsForDiscipline(
  disciplina: DisciplinaItem,
  events: EventItem[],
  enrollments: StudentEnrollment[],
  enrolledTurmaIds: Set<string>,
  enrolledCourseIds: string[]
): boolean {
  const eventInScope = (ev: EventItem) => {
    if (enrollments.length > 0) return eventMatchesStudentEnrollments(ev, enrollments);
    if (enrolledTurmaIds.size > 0) return enrolledTurmaIds.has(ev.turma_id || '');
    return enrolledCourseIds.includes(ev.course_id || '');
  };
  return events.some(
    (e) =>
      e.disciplina_id === disciplina.id &&
      e.status === 'concluido' &&
      eventInScope(e)
  );
}

function situationFromAvgAndFreq(
  averagePct: number,
  freqPct: number,
  hasEvidence: boolean,
  hasConcludedClass: boolean,
  minAvgPct: number,
  minFreq: number
): Situation {
  if (!hasEvidence) return hasConcludedClass ? 'em_andamento' : 'pendente';
  const freqOk = freqPct >= minFreq;
  if (averagePct >= minAvgPct && freqOk) return 'aprovado';
  if (averagePct < minAvgPct || !freqOk) return 'reprovado';
  return 'em_andamento';
}

function labelSituation(s: Situation): string {
  if (s === 'aprovado') return 'Aprovado';
  if (s === 'reprovado') return 'Reprovado';
  if (s === 'pendente') return 'Pendente';
  return 'Em andamento';
}

function badgeClass(s: Situation): string {
  if (s === 'aprovado') return 'bg-green-100 text-green-800 border-green-200';
  if (s === 'reprovado') return 'bg-red-100 text-red-800 border-red-200';
  if (s === 'pendente') return 'bg-slate-100 text-slate-700 border-slate-200';
  return 'bg-amber-100 text-amber-900 border-amber-200';
}

/**
 * Lista só turmas do curso. Se a turma tem `disciplina_ids`, todas as disciplinas têm de pertencer ao curso
 * selecionado — assim turmas com `course_id` errado na BD (ex.: Massoterapia com curso de Naturopatia) deixam de aparecer.
 */
function turmaPertenceAoCurso(
  t: TurmaItem,
  cursoId: string,
  idsDisciplinasDoCurso: Set<string>
): boolean {
  const raw =
    t.disciplina_ids && t.disciplina_ids.length > 0
      ? t.disciplina_ids
      : t.disciplina_id
        ? [t.disciplina_id]
        : [];
  const discIds = raw.filter(Boolean) as string[];
  if (discIds.length > 0) {
    const todasDoCurso = discIds.every((id) => idsDisciplinasDoCurso.has(id));
    if (!todasDoCurso) return false;
    if (t.course_id && t.course_id !== cursoId) return false;
    return true;
  }
  return t.course_id === cursoId;
}

export default function NotasGerais() {
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [grades, setGrades] = useState<GradeItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [practicalAll, setPracticalAll] = useState<PracticalGrade[]>([]);
  const [bonusesAll, setBonusesAll] = useState<ExerciseBonus[]>([]);
  const [minAvgPct, setMinAvgPct] = useState(70);
  const [minFreq, setMinFreq] = useState(75);

  const [selectedCurso, setSelectedCurso] = useState('');
  const [selectedTurma, setSelectedTurma] = useState('');
  const [selectedDisciplina, setSelectedDisciplina] = useState(''); // '' = todas
  const [filterText, setFilterText] = useState('');

  const [rowsDisciplina, setRowsDisciplina] = useState<
    {
      student: StudentItem;
      turmaLabel: string;
      notaProva: number | null;
      notaPratica: number | null;
      bonus: number | null;
      final: number | null;
      freqPct: number;
      situation: Situation;
    }[]
  >([]);
  const [computing, setComputing] = useState(false);
  const [detailStudent, setDetailStudent] = useState<StudentItem | null>(null);
  const [detailRows, setDetailRows] = useState<
    {
      disciplina: DisciplinaItem;
      notaProva: number | null;
      notaPratica: number | null;
      bonus: number | null;
      final: number | null;
      freqPct: number;
      situation: Situation;
    }[]
  >([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const settings = await getSchoolSettings();
      const minA = settings ? (settings.min_average_approval ?? 7.0) * 10 : 70;
      const minF = settings?.min_frequency_approval ?? 75;
      setMinAvgPct(minA);
      setMinFreq(minF);

      const [c, t, d, st, en, gr, ev, pr] = await Promise.all([
        getCourses(),
        getTurmas(),
        getDisciplinas(),
        getStudents(),
        getAllEnrollments(),
        getGrades(),
        getEvents(),
        getPracticalGrades(),
      ]);

      const { data: bonusData } = await supabase.from('exercise_bonuses').select('*');
      setBonusesAll((bonusData || []) as ExerciseBonus[]);

      setCourses(c.filter((x) => x.status !== 'inactive'));
      setTurmas(t);
      setDisciplinas(d.filter((x) => x.status !== 'inativa'));
      setStudents(st.filter((s) => (s.status || 'ativo') !== 'inativo'));
      setEnrollments(en);
      setGrades(gr);
      setEvents(ev);
      setPracticalAll(pr);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (courses.length > 0 && !selectedCurso) {
      setSelectedCurso(courses[0].id);
    }
  }, [courses, selectedCurso]);

  const disciplinasDoCurso = useMemo(() => {
    if (!selectedCurso) return [];
    return disciplinas
      .filter((x) => x.course_id === selectedCurso)
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
  }, [disciplinas, selectedCurso]);

  const disciplinaIdsDoCurso = useMemo(
    () => new Set(disciplinasDoCurso.map((d) => d.id)),
    [disciplinasDoCurso]
  );

  const turmasDoCurso = useMemo(() => {
    if (!selectedCurso) return [];
    return turmas
      .filter((x) => turmaPertenceAoCurso(x, selectedCurso, disciplinaIdsDoCurso))
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
  }, [turmas, selectedCurso, disciplinaIdsDoCurso]);

  useEffect(() => {
    if (selectedTurma && !turmasDoCurso.some((t) => t.id === selectedTurma)) {
      setSelectedTurma('');
    }
  }, [selectedTurma, turmasDoCurso]);

  const studentsFiltered = useMemo(() => {
    let list = students.filter((s) => studentInCursoTurma(s, selectedCurso, selectedTurma));
    if (filterText.trim()) {
      const q = filterText.toLowerCase();
      list = list.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q) ||
          s.cpf?.includes(filterText.trim())
      );
    }
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
  }, [students, selectedCurso, selectedTurma, filterText]);

  const getTurmaName = (id?: string) => turmas.find((t) => t.id === id)?.name || '—';

  const enrollmentsForStudent = useCallback(
    (student: StudentItem) => enrollments.filter((e) => enrollmentBelongsToStudent(e, student)),
    [enrollments]
  );

  /** Recalcula linhas quando escolhe uma disciplina específica. */
  useEffect(() => {
    if (!selectedCurso || !selectedDisciplina) {
      setRowsDisciplina([]);
      return;
    }
    const disc = disciplinas.find((x) => x.id === selectedDisciplina);
    if (!disc) {
      setRowsDisciplina([]);
      return;
    }

    let cancelled = false;
    const run = async () => {
      setComputing(true);
      const out: typeof rowsDisciplina = [];
      const manualPool = filterManualProvaGradesForDisciplina(grades, disc.id);

      for (const student of studentsFiltered) {
        if (cancelled) break;
        const mine = enrollmentsForStudent(student);
        const enrolledCourseIds =
          mine.length > 0
            ? [...new Set(mine.map((e) => e.course_id).filter(Boolean))]
            : [selectedCurso].filter(Boolean);
        const enrolledTurmaIds =
          mine.length > 0
            ? new Set(mine.map((e) => e.turma_id).filter(Boolean))
            : new Set(
                [student.turma_id, ...(student.turma_ids || [])].filter(Boolean) as string[]
              );

        const enrolledInDisc = mine.some(
          (e) =>
            (!selectedTurma || e.turma_id === selectedTurma) &&
            e.course_id === selectedCurso &&
            enrollmentCoversDiscipline(e, disc.id)
        );
        const onTurmaMeta =
          !selectedTurma ||
          [student.turma_id, ...(student.turma_ids || [])].includes(selectedTurma);
        if (!enrolledInDisc && !onTurmaMeta) continue;

        const rawForDisc = grades.filter(
          (g) =>
            g.disciplina_id === disc.id &&
            g.status === 'corrigida' &&
            [student.id, student.user_id].filter(Boolean).includes(g.student_id as string)
        );
        const withExam = rawForDisc.filter((g) => g.exam_id);
        const manualOnly = rawForDisc.filter((g) => !g.exam_id);
        const oneManual =
          manualOnly.length > 0
            ? [
                manualOnly.sort(
                  (a, b) =>
                    new Date((b as { updated_at?: string }).updated_at || b.created_at || 0).getTime() -
                    new Date((a as { updated_at?: string }).updated_at || a.created_at || 0).getTime()
                )[0],
              ]
            : [];
        const combined = oneManual.length > 0 ? oneManual : withExam;
        let provaPct: number | null = null;
        if (combined.length > 0) {
          const g = combined[0];
          if (typeof g.percentage === 'number' && Number.isFinite(g.percentage)) provaPct = g.percentage;
          else if (typeof g.score === 'number' && typeof g.max_score === 'number' && g.max_score > 0) {
            provaPct = (g.score / g.max_score) * 100;
          } else if (typeof g.score === 'number' && !g.exam_id) {
            provaPct = g.score * 10;
          }
        }

        let turmaGradesSynthetic: GradeItem[] = [];
        if (selectedTurma) {
          try {
            const turmaExams = await getTurmaExamsFromSupabase([selectedTurma]);
            for (const exam of turmaExams) {
              if (exam.disciplina_id !== disc.id) continue;
              const attempts = await getStudentAttemptsForExam(student.id, exam.id);
              if (attempts.length > 0) {
                const latest = attempts[0];
                const total = exam.total_questions || 10;
                const pct = total > 0 ? Math.round((latest.score / total) * 100) : 0;
                turmaGradesSynthetic.push({
                  id: `syn_${latest.id}`,
                  student_id: student.id,
                  exam_id: exam.id,
                  disciplina_id: exam.disciplina_id!,
                  percentage: pct,
                  score: latest.score,
                  max_score: total,
                  status: 'corrigida',
                });
              }
            }
          } catch {
            /* ignore */
          }
        }
        const provaFromSynthetic =
          turmaGradesSynthetic.length > 0 && turmaGradesSynthetic[0].percentage != null
            ? turmaGradesSynthetic[0].percentage!
            : null;
        const provaFinalPct = provaPct ?? provaFromSynthetic;
        const prova10 = provaFinalPct != null ? provaFinalPct / 10 : null;

        let gradeSummary: StudentGradeSummary | null = null;
        if (disc.has_practical_grade) {
          const calculated = await calculateStudentGrade(student.id, disc.id);
          const manualProva = pickManualProvaScoreFromLoadedGrades(manualPool, student, {
            turmaCourseId: selectedCurso,
          });
          gradeSummary = calculated
            ? mergeStudentGradeSummaryWithManualProva(calculated, manualProva)
            : null;
        }

        const practicalRow = practicalAll.find(
          (p) =>
            p.disciplina_id === disc.id &&
            (p.student_id === student.id ||
              (student.user_id && p.student_id === student.user_id))
        );

        const bonusSum = bonusesAll
          .filter(
            (b) =>
              b.disciplina_id === disc.id &&
              (b.student_id === student.id ||
                (student.user_id && b.student_id === student.user_id))
          )
          .reduce((s, b) => s + (b.bonus_value || 0), 0);

        let notaPratica: number | null = null;
        let notaProvaOut: number | null = null;
        let bonusOut: number | null = bonusSum > 0 ? bonusSum : null;
        let final10: number | null = null;

        if (gradeSummary) {
          notaProvaOut = gradeSummary.nota_prova;
          notaPratica = gradeSummary.nota_pratica;
          final10 = gradeSummary.media_final;
        } else {
          notaProvaOut = prova10;
          notaPratica = practicalRow?.grade ?? null;
          let notaBase = prova10 ?? 0;
          if (disc.has_practical_grade) {
            switch (disc.grade_composition) {
              case 'prova_only':
                notaBase = prova10 ?? 0;
                break;
              case 'pratica_only':
                notaBase = notaPratica ?? 0;
                break;
              case 'mixed':
                notaBase = ((prova10 ?? 0) + (notaPratica ?? 0)) / 2;
                break;
              default:
                notaBase = prova10 ?? 0;
            }
          }
          final10 = Math.min(10, notaBase + bonusSum) || (notaBase + bonusSum > 0 ? Math.min(10, notaBase + bonusSum) : null);
          if (final10 === 0 && notaBase === 0 && !practicalRow && prova10 == null) final10 = null;
        }

        const freqPct = freqPctForDiscipline(
          student,
          disc,
          events,
          mine,
          enrolledTurmaIds,
          enrolledCourseIds
        );
        const hasConcludedClass = hasConcludedEventsForDiscipline(
          disc,
          events,
          mine,
          enrolledTurmaIds,
          enrolledCourseIds
        );
        const averagePct = (final10 ?? 0) * 10;
        const hasEvidence =
          provaFinalPct != null ||
          gradeSummary != null ||
          (practicalRow?.grade != null && !Number.isNaN(practicalRow.grade)) ||
          turmaGradesSynthetic.length > 0;

        const situation = situationFromAvgAndFreq(
          averagePct,
          freqPct,
          hasEvidence,
          hasConcludedClass,
          minAvgPct,
          minFreq
        );

        const turmaLabel =
          (selectedTurma && getTurmaName(selectedTurma)) ||
          getTurmaName(student.turma_id) ||
          (student.turma_ids?.[0] ? getTurmaName(student.turma_ids[0]) : '—');

        out.push({
          student,
          turmaLabel,
          notaProva: notaProvaOut,
          notaPratica: disc.has_practical_grade ? notaPratica : null,
          bonus: bonusOut,
          final: final10,
          freqPct,
          situation,
        });
      }

      if (!cancelled) setRowsDisciplina(out);
      if (!cancelled) setComputing(false);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    selectedDisciplina,
    selectedCurso,
    selectedTurma,
    studentsFiltered,
    disciplinas,
    grades,
    events,
    practicalAll,
    bonusesAll,
    minAvgPct,
    minFreq,
    enrollmentsForStudent,
  ]);

  const resumoPorAluno = useMemo(() => {
    if (!selectedCurso || selectedDisciplina) return [];
    return studentsFiltered.map((student) => {
      const mine = enrollmentsForStudent(student);
      const enrolledCourseIds =
        mine.length > 0
          ? [...new Set(mine.map((e) => e.course_id).filter(Boolean))]
          : [selectedCurso].filter(Boolean);
      const enrolledTurmaIds =
        mine.length > 0
          ? new Set(mine.map((e) => e.turma_id).filter(Boolean))
          : new Set([student.turma_id, ...(student.turma_ids || [])].filter(Boolean) as string[]);

      let aprov = 0;
      let reprov = 0;
      let andam = 0;
      let sumProva = 0;
      let nProva = 0;
      let sumPratica = 0;
      let nPratica = 0;
      for (const disc of disciplinasDoCurso) {
        const enrolledInDisc = mine.some(
          (e) =>
            (!selectedTurma || e.turma_id === selectedTurma) &&
            e.course_id === selectedCurso &&
            enrollmentCoversDiscipline(e, disc.id)
        );
        const onTurma =
          !selectedTurma ||
          [student.turma_id, ...(student.turma_ids || [])].includes(selectedTurma);
        if (!enrolledInDisc && !onTurma) continue;

        const rawForDisc = grades.filter(
          (g) =>
            g.disciplina_id === disc.id &&
            g.status === 'corrigida' &&
            [student.id, student.user_id].filter(Boolean).includes(g.student_id as string)
        );
        const withExam = rawForDisc.filter((g) => g.exam_id);
        const manualOnly = rawForDisc.filter((g) => !g.exam_id);
        const oneManual =
          manualOnly.length > 0
            ? [
                manualOnly.sort(
                  (a, b) =>
                    new Date((b as { updated_at?: string }).updated_at || b.created_at || 0).getTime() -
                    new Date((a as { updated_at?: string }).updated_at || a.created_at || 0).getTime()
                )[0],
              ]
            : [];
        const combined = oneManual.length > 0 ? oneManual : withExam;
        let provaPct: number | null = null;
        if (combined.length > 0) {
          const g = combined[0];
          if (typeof g.percentage === 'number' && Number.isFinite(g.percentage)) provaPct = g.percentage;
          else if (typeof g.score === 'number' && typeof g.max_score === 'number' && g.max_score > 0) {
            provaPct = (g.score / g.max_score) * 100;
          } else if (typeof g.score === 'number' && !g.exam_id) provaPct = g.score * 10;
        }
        const prova10 = provaPct != null ? provaPct / 10 : null;
        const practicalRow = practicalAll.find(
          (p) =>
            p.disciplina_id === disc.id &&
            (p.student_id === student.id ||
              (student.user_id && p.student_id === student.user_id))
        );
        const bonusSum = bonusesAll
          .filter(
            (b) =>
              b.disciplina_id === disc.id &&
              (b.student_id === student.id ||
                (student.user_id && b.student_id === student.user_id))
          )
          .reduce((s, b) => s + (b.bonus_value || 0), 0);
        const notaPratica = practicalRow?.grade ?? null;
        let notaBase = prova10 ?? 0;
        if (disc.has_practical_grade) {
          switch (disc.grade_composition) {
            case 'prova_only':
              notaBase = prova10 ?? 0;
              break;
            case 'pratica_only':
              notaBase = notaPratica ?? 0;
              break;
            case 'mixed':
              notaBase = ((prova10 ?? 0) + (notaPratica ?? 0)) / 2;
              break;
            default:
              notaBase = prova10 ?? 0;
          }
        }
        const final10 = Math.min(10, notaBase + bonusSum);
        const hasEvidence =
          provaPct != null ||
          (practicalRow?.grade != null && !Number.isNaN(practicalRow.grade!));
        const freqPct = freqPctForDiscipline(
          student,
          disc,
          events,
          mine,
          enrolledTurmaIds,
          enrolledCourseIds
        );
        const hasConcludedClass = hasConcludedEventsForDiscipline(
          disc,
          events,
          mine,
          enrolledTurmaIds,
          enrolledCourseIds
        );
        const sit = situationFromAvgAndFreq(
          final10 * 10,
          freqPct,
          hasEvidence,
          hasConcludedClass,
          minAvgPct,
          minFreq
        );
        if (sit === 'aprovado') aprov++;
        else if (sit === 'reprovado') reprov++;
        else andam++;

        if (prova10 != null) {
          sumProva += prova10;
          nProva++;
        }
        if (
          disc.has_practical_grade &&
          practicalRow?.grade != null &&
          Number.isFinite(Number(practicalRow.grade))
        ) {
          sumPratica += Number(practicalRow.grade);
          nPratica++;
        }
      }
      return {
        student,
        turmaLabel:
          (selectedTurma && getTurmaName(selectedTurma)) ||
          getTurmaName(student.turma_id) ||
          (student.turma_ids?.[0] ? getTurmaName(student.turma_ids[0]) : '—'),
        total: aprov + reprov + andam,
        aprov,
        reprov,
        andam,
        mediaProva: nProva > 0 ? sumProva / nProva : null,
        mediaPratica: nPratica > 0 ? sumPratica / nPratica : null,
      };
    });
  }, [
    selectedCurso,
    selectedTurma,
    selectedDisciplina,
    studentsFiltered,
    disciplinasDoCurso,
    grades,
    practicalAll,
    bonusesAll,
    events,
    minAvgPct,
    minFreq,
    enrollmentsForStudent,
    turmas,
  ]);

  const openDetail = async (student: StudentItem) => {
    setDetailStudent(student);
    setDetailLoading(true);
    setDetailRows([]);
    const mine = enrollmentsForStudent(student);
    const enrolledCourseIds =
      mine.length > 0
        ? [...new Set(mine.map((e) => e.course_id).filter(Boolean))]
        : [selectedCurso].filter(Boolean);
    const enrolledTurmaIds =
      mine.length > 0
        ? new Set(mine.map((e) => e.turma_id).filter(Boolean))
        : new Set([student.turma_id, ...(student.turma_ids || [])].filter(Boolean) as string[]);

    const rows: typeof detailRows = [];
    for (const disc of disciplinasDoCurso) {
      const enrolledInDisc = mine.some(
        (e) =>
          (!selectedTurma || e.turma_id === selectedTurma) &&
          e.course_id === selectedCurso &&
          enrollmentCoversDiscipline(e, disc.id)
      );
      const onTurma =
        !selectedTurma ||
        [student.turma_id, ...(student.turma_ids || [])].includes(selectedTurma);
      if (!enrolledInDisc && !onTurma) continue;

      const manualPool = filterManualProvaGradesForDisciplina(grades, disc.id);
      let gradeSummary: StudentGradeSummary | null = null;
      if (disc.has_practical_grade) {
        const calculated = await calculateStudentGrade(student.id, disc.id);
        const manualProva = pickManualProvaScoreFromLoadedGrades(manualPool, student, {
          turmaCourseId: selectedCurso,
        });
        gradeSummary = calculated
          ? mergeStudentGradeSummaryWithManualProva(calculated, manualProva)
          : null;
      }

      const rawForDisc = grades.filter(
        (g) =>
          g.disciplina_id === disc.id &&
          g.status === 'corrigida' &&
          [student.id, student.user_id].filter(Boolean).includes(g.student_id as string)
      );
      const withExam = rawForDisc.filter((g) => g.exam_id);
      const manualOnly = rawForDisc.filter((g) => !g.exam_id);
      const oneManual =
        manualOnly.length > 0
          ? [
              manualOnly.sort(
                (a, b) =>
                  new Date((b as { updated_at?: string }).updated_at || b.created_at || 0).getTime() -
                  new Date((a as { updated_at?: string }).updated_at || a.created_at || 0).getTime()
              )[0],
            ]
          : [];
      const combined = oneManual.length > 0 ? oneManual : withExam;
      let provaPct: number | null = null;
      if (combined.length > 0) {
        const g = combined[0];
        if (typeof g.percentage === 'number' && Number.isFinite(g.percentage)) provaPct = g.percentage;
        else if (typeof g.score === 'number' && typeof g.max_score === 'number' && g.max_score > 0) {
          provaPct = (g.score / g.max_score) * 100;
        } else if (typeof g.score === 'number' && !g.exam_id) provaPct = g.score * 10;
      }
      const prova10 = provaPct != null ? provaPct / 10 : null;
      const practicalRow = practicalAll.find(
        (p) =>
          p.disciplina_id === disc.id &&
          (p.student_id === student.id ||
            (student.user_id && p.student_id === student.user_id))
      );
      const bonusSum = bonusesAll
        .filter(
          (b) =>
            b.disciplina_id === disc.id &&
            (b.student_id === student.id ||
              (student.user_id && b.student_id === student.user_id))
        )
        .reduce((s, b) => s + (b.bonus_value || 0), 0);

      let final10: number | null = null;
      if (gradeSummary) {
        final10 = gradeSummary.media_final;
      } else {
        const notaPratica = practicalRow?.grade ?? null;
        let notaBase = prova10 ?? 0;
        if (disc.has_practical_grade) {
          switch (disc.grade_composition) {
            case 'prova_only':
              notaBase = prova10 ?? 0;
              break;
            case 'pratica_only':
              notaBase = notaPratica ?? 0;
              break;
            case 'mixed':
              notaBase = ((prova10 ?? 0) + (notaPratica ?? 0)) / 2;
              break;
            default:
              notaBase = prova10 ?? 0;
          }
        }
        final10 = Math.min(10, notaBase + bonusSum) || null;
        if (final10 === 0 && notaBase === 0 && !practicalRow && prova10 == null) final10 = null;
      }

      const freqPct = freqPctForDiscipline(
        student,
        disc,
        events,
        mine,
        enrolledTurmaIds,
        enrolledCourseIds
      );
      const hasConcludedClass = hasConcludedEventsForDiscipline(
        disc,
        events,
        mine,
        enrolledTurmaIds,
        enrolledCourseIds
      );
      const hasEvidence =
        provaPct != null ||
        gradeSummary != null ||
        (practicalRow?.grade != null && !Number.isNaN(practicalRow.grade!));
      const situation = situationFromAvgAndFreq(
        (final10 ?? 0) * 10,
        freqPct,
        hasEvidence,
        hasConcludedClass,
        minAvgPct,
        minFreq
      );
      const notaProvaCell = gradeSummary != null ? gradeSummary.nota_prova : prova10;
      const notaPraticaCell = disc.has_practical_grade
        ? gradeSummary != null
          ? gradeSummary.nota_pratica
          : (practicalRow?.grade ?? null)
        : null;
      rows.push({
        disciplina: disc,
        notaProva: notaProvaCell ?? null,
        notaPratica: notaPraticaCell ?? null,
        bonus: bonusSum > 0 ? bonusSum : null,
        final: final10,
        freqPct,
        situation,
      });
    }
    setDetailRows(rows);
    setDetailLoading(false);
  };

  const exportCsvDisciplina = () => {
    const disc = disciplinas.find((d) => d.id === selectedDisciplina);
    const headers = ['Aluno', 'Email', 'Turma', 'Nota prova', 'Nota prática', 'Bônus', 'Final', 'Freq%', 'Situação'];
    const lines = rowsDisciplina.map((r) =>
      [
        r.student.name || '',
        r.student.email || '',
        r.turmaLabel,
        r.notaProva != null ? fmt1.format(r.notaProva) : '',
        r.notaPratica != null ? fmt1.format(r.notaPratica) : '',
        r.bonus != null ? fmt1.format(r.bonus) : '',
        r.final != null ? fmt1.format(r.final) : '',
        String(r.freqPct),
        labelSituation(r.situation),
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(';')
    );
    const blob = new Blob([headers.join(';') + '\n' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `notas_gerais_${(disc?.name || 'disciplina').replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    logGestaoAuditoria('Exportação', 'Notas Gerais', `CSV · ${disc?.name || selectedDisciplina}`);
  };

  const exportCsvResumo = () => {
    const headers = [
      'Aluno',
      'Email',
      'Turma',
      'Média prova (0–10)',
      'Média prática (0–10)',
      'Disciplinas contadas',
      'Aprovadas',
      'Em andamento',
      'Reprovadas',
    ];
    const lines = resumoPorAluno.map((r) =>
      [
        r.student.name,
        r.student.email,
        r.turmaLabel,
        r.mediaProva != null ? fmt1.format(r.mediaProva) : '',
        r.mediaPratica != null ? fmt1.format(r.mediaPratica) : '',
        String(r.total),
        String(r.aprov),
        String(r.andam),
        String(r.reprov),
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(';')
    );
    const blob = new Blob([headers.join(';') + '\n' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `notas_gerais_resumo_curso.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    logGestaoAuditoria('Exportação', 'Notas Gerais', 'CSV resumo por aluno');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
      </div>
    );
  }

  const cursoNome = courses.find((c) => c.id === selectedCurso)?.name || '—';

  return (
    <div className="space-y-6 p-6 max-w-[1400px] mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <ChartBarSquareIcon className="w-8 h-8 text-orange-500" />
            Notas Gerais
          </h1>
          <p className="text-gray-600 text-sm mt-1 max-w-3xl">
            Visão da secretaria: acompanhe por <strong>curso</strong>, <strong>turma</strong> e{' '}
            <strong>disciplina</strong> (ou resumo em todas as disciplinas do curso). O filtro de turmas usa as
            disciplinas vinculadas à turma para não misturar cursos quando o vínculo do curso na turma estiver incorreto
            na base. Critérios de aprovação: média mínima {minAvgPct / 10} (0–10) e frequência mínima {minFreq}% —
            iguais às configurações da escola e à tela de Notas do aluno.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Curso</label>
            <select
              value={selectedCurso}
              onChange={(e) => {
                setSelectedCurso(e.target.value);
                setSelectedTurma('');
                setSelectedDisciplina('');
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Turma</label>
            <select
              value={selectedTurma}
              onChange={(e) => setSelectedTurma(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
            >
              <option value="">Todas as turmas do curso</option>
              {turmasDoCurso.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
            <select
              value={selectedDisciplina}
              onChange={(e) => setSelectedDisciplina(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
            >
              <option value="">Todas (resumo por aluno)</option>
              {disciplinasDoCurso.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Buscar aluno</label>
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Nome, e-mail ou CPF…"
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          Curso: <strong>{cursoNome}</strong>
          {selectedTurma ? (
            <>
              {' '}
              · Turma: <strong>{getTurmaName(selectedTurma)}</strong>
            </>
          ) : null}
          {selectedDisciplina ? (
            <>
              {' '}
              · Disciplina:{' '}
              <strong>{disciplinas.find((d) => d.id === selectedDisciplina)?.name || '—'}</strong>
            </>
          ) : (
            <> · Modo resumo: todas as disciplinas do curso (somatório por situação)</>
          )}
        </p>
      </div>

      {!selectedDisciplina ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-gray-800 flex items-center gap-2">
              <AcademicCapIcon className="w-5 h-5 text-orange-500" />
              Resumo por aluno ({resumoPorAluno.length})
            </h2>
            <button
              type="button"
              onClick={exportCsvResumo}
              disabled={resumoPorAluno.length === 0}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg border border-green-200 bg-green-50 text-green-800 hover:bg-green-100 disabled:opacity-40"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              Exportar CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-700">
                <tr>
                  <th className="text-left px-4 py-2">Aluno</th>
                  <th className="text-left px-4 py-2">Turma</th>
                  <th className="text-center px-4 py-2" title="Média das notas de prova (0–10) nas disciplinas contadas">
                    Méd. prova
                  </th>
                  <th className="text-center px-4 py-2" title="Média das notas de prática onde existir">
                    Méd. prática
                  </th>
                  <th className="text-center px-4 py-2">Com dados</th>
                  <th className="text-center px-4 py-2 text-green-700">Aprovadas</th>
                  <th className="text-center px-4 py-2 text-amber-700">Em andamento</th>
                  <th className="text-center px-4 py-2 text-red-700">Reprovadas</th>
                  <th className="text-right px-4 py-2">Detalhe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {resumoPorAluno.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                      Nenhum aluno no filtro ou curso sem disciplinas.
                    </td>
                  </tr>
                ) : (
                  resumoPorAluno.map((r) => (
                    <tr key={r.student.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2">
                        <div className="font-medium text-gray-900">{r.student.name}</div>
                        <div className="text-xs text-gray-500">{r.student.email}</div>
                      </td>
                      <td className="px-4 py-2 text-gray-700">{r.turmaLabel}</td>
                      <td className="px-4 py-2 text-center text-gray-800">
                        {r.mediaProva != null ? fmt1.format(r.mediaProva) : '—'}
                      </td>
                      <td className="px-4 py-2 text-center text-gray-800">
                        {r.mediaPratica != null ? fmt1.format(r.mediaPratica) : '—'}
                      </td>
                      <td className="px-4 py-2 text-center">{r.total}</td>
                      <td className="px-4 py-2 text-center font-medium text-green-700">{r.aprov}</td>
                      <td className="px-4 py-2 text-center font-medium text-amber-800">{r.andam}</td>
                      <td className="px-4 py-2 text-center font-medium text-red-700">{r.reprov}</td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => void openDetail(r.student)}
                          className="text-orange-600 hover:underline text-sm font-medium"
                        >
                          Ver disciplinas
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-gray-800">
              Notas na disciplina ({rowsDisciplina.length})
              {computing && (
                <span className="ml-2 text-sm font-normal text-orange-600">Calculando…</span>
              )}
            </h2>
            <button
              type="button"
              onClick={exportCsvDisciplina}
              disabled={rowsDisciplina.length === 0 || computing}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg border border-green-200 bg-green-50 text-green-800 hover:bg-green-100 disabled:opacity-40"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              Exportar CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-700">
                <tr>
                  <th className="text-left px-4 py-2">Aluno</th>
                  <th className="text-left px-4 py-2">Turma</th>
                  <th className="text-center px-4 py-2">Prova</th>
                  <th className="text-center px-4 py-2">Prática</th>
                  <th className="text-center px-4 py-2">Bônus</th>
                  <th className="text-center px-4 py-2">Final</th>
                  <th className="text-center px-4 py-2">Freq.</th>
                  <th className="text-center px-4 py-2">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rowsDisciplina.length === 0 && !computing ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      Nenhum aluno com vínculo nesta disciplina / turma ou ainda a calcular.
                    </td>
                  </tr>
                ) : (
                  rowsDisciplina.map((r) => (
                    <tr key={r.student.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2">
                        <div className="font-medium text-gray-900">{r.student.name}</div>
                        <div className="text-xs text-gray-500">{r.student.email}</div>
                      </td>
                      <td className="px-4 py-2 text-gray-700">{r.turmaLabel}</td>
                      <td className="px-4 py-2 text-center">
                        {r.notaProva != null ? fmt1.format(r.notaProva) : '—'}
                      </td>
                      <td className="px-4 py-2 text-center">
                        {r.notaPratica != null ? fmt1.format(r.notaPratica) : '—'}
                      </td>
                      <td className="px-4 py-2 text-center">
                        {r.bonus != null ? `+${fmt1.format(r.bonus)}` : '—'}
                      </td>
                      <td className="px-4 py-2 text-center font-semibold">
                        {r.final != null ? fmt1.format(r.final) : '—'}
                      </td>
                      <td className="px-4 py-2 text-center">{r.freqPct}%</td>
                      <td className="px-4 py-2 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${badgeClass(r.situation)}`}
                        >
                          {labelSituation(r.situation)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={!!detailStudent}
        onClose={() => {
          setDetailStudent(null);
          setDetailRows([]);
        }}
        title={detailStudent ? `Disciplinas — ${detailStudent.name}` : ''}
      >
        {detailLoading ? (
          <div className="py-12 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-orange-500 border-t-transparent" />
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[70vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="text-left px-3 py-2">Disciplina</th>
                  <th className="text-center px-3 py-2">Prova (0–10)</th>
                  <th className="text-center px-3 py-2">Prática (0–10)</th>
                  <th className="text-center px-3 py-2">Bônus</th>
                  <th className="text-center px-3 py-2">Final</th>
                  <th className="text-center px-3 py-2">Freq.</th>
                  <th className="text-center px-3 py-2">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {detailRows.map((row) => (
                  <tr key={row.disciplina.id}>
                    <td className="px-3 py-2 font-medium text-gray-800">{row.disciplina.name}</td>
                    <td className="px-3 py-2 text-center">
                      {row.notaProva != null ? fmt1.format(row.notaProva) : '—'}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {row.notaPratica != null ? fmt1.format(row.notaPratica) : '—'}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {row.bonus != null ? `+${fmt1.format(row.bonus)}` : '—'}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {row.final != null ? fmt1.format(row.final) : '—'}
                    </td>
                    <td className="px-3 py-2 text-center">{row.freqPct}%</td>
                    <td className="px-3 py-2 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${badgeClass(row.situation)}`}
                      >
                        {labelSituation(row.situation)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
