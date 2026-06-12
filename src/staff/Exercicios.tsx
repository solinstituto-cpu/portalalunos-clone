import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  AcademicCapIcon,
  DocumentTextIcon,
  ClipboardDocumentListIcon,
  XMarkIcon,
  CheckIcon,
  GiftIcon,
  ChartBarIcon,
  UserGroupIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import { getDisciplinas, getCourses, getTurmas, getStudents, getEnrollmentsByTurma } from '../lib/supabaseService';
import type { DisciplinaItem, CourseItem, TurmaItem, StudentItem, StudentEnrollment } from '../lib/supabaseService';
import { normalizeDisciplinaNameKey } from '../lib/disciplinaNameNormalize';
import {
  getExerciseQuestions,
  getExerciseSets,
  getExercises,
  createExerciseQuestion,
  updateExerciseQuestion,
  deleteExerciseQuestion,
  createExerciseSet,
  updateExerciseSet,
  deleteExerciseSet,
  createExercise,
  updateExercise,
  deleteExercise,
  updateExerciseQuestions,
  getExerciseWithQuestions,
  getExerciseAllowedStudentIds,
  replaceExerciseAllowedStudents,
  getExerciseSetAllowedStudentIds,
  replaceExerciseSetAllowedStudents,
  normalizeExerciseSetTurmaPayload,
  resolveExerciseSetTurmaIds,
  getExerciseStatistics,
  getStudentExerciseStatistics,
  type ExerciseQuestion,
  type ExerciseSet,
  type Exercise,
  type ExerciseStats,
  type StudentExerciseStats
} from '../features/exercicios';
import { logGestaoAuditoria } from '../lib/storage';

type Tab = 'questions' | 'sets' | 'exercises' | 'relatorios';

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Fácil',
  medium: 'Médio',
  hard: 'Difícil'
};

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: 'bg-green-100 text-green-800',
  medium: 'bg-yellow-100 text-yellow-800',
  hard: 'bg-red-100 text-red-800'
};

const BONUS_TYPE_LABELS: Record<string, string> = {
  add_to_lower: 'Soma na menor nota',
  add_to_prova: 'Soma na prova',
  add_to_pratica: 'Soma na prática'
};

export default function ExerciciosGestao() {
  const [activeTab, setActiveTab] = useState<Tab>('questions');
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');

  // Data
  const [questions, setQuestions] = useState<ExerciseQuestion[]>([]);
  const [sets, setSets] = useState<ExerciseSet[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);

  // Estatísticas
  const [exerciseStats, setExerciseStats] = useState<ExerciseStats[]>([]);
  const [studentStats, setStudentStats] = useState<StudentExerciseStats[]>([]);
  const [statsView, setStatsView] = useState<'exercises' | 'students'>('exercises');
  const [statsFilterDisciplina, setStatsFilterDisciplina] = useState('');
  const [loadingStats, setLoadingStats] = useState(false);
  const [exerciseStatsFilter, setExerciseStatsFilter] = useState<'high_completion' | 'in_progress' | 'high_avg' | 'low_avg' | null>(null);
  const [studentStatsFilter, setStudentStatsFilter] = useState<'completed' | 'in_progress' | 'with_bonus' | 'high_avg' | 'low_avg' | null>(null);

  // Modals
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [showSetForm, setShowSetForm] = useState(false);
  const [showExerciseForm, setShowExerciseForm] = useState(false);

  // Editing
  const [editingQuestion, setEditingQuestion] = useState<ExerciseQuestion | null>(null);
  const [editingSet, setEditingSet] = useState<ExerciseSet | null>(null);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);

  /** Modal: questões do exercício + respostas corretas (visão professor) */
  const [showGabaritoModal, setShowGabaritoModal] = useState(false);
  const [gabaritoExercise, setGabaritoExercise] = useState<Exercise | null>(null);
  const [gabaritoLoading, setGabaritoLoading] = useState(false);

  // ============= LOAD DATA =============
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [questionsData, setsData, exercisesData, disciplinasData, coursesData, turmasData, studentsData] = await Promise.all([
        getExerciseQuestions({ is_active: true }),
        getExerciseSets(),
        getExercises(),
        getDisciplinas(),
        getCourses(),
        getTurmas(),
        getStudents()
      ]);
      setQuestions(questionsData);
      setSets(setsData);
      setExercises(exercisesData);
      setDisciplinas(disciplinasData);
      setCourses(coursesData);
      setTurmas(turmasData);
      setStudents(studentsData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const filters = statsFilterDisciplina ? { disciplina_id: statsFilterDisciplina } : undefined;
      const [exStats, stuStats] = await Promise.all([
        getExerciseStatistics(filters),
        getStudentExerciseStatistics(filters)
      ]);
      setExerciseStats(exStats);
      setStudentStats(stuStats);
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    } finally {
      setLoadingStats(false);
    }
  }, [statsFilterDisciplina]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeTab === 'relatorios') {
      loadStats();
    }
  }, [activeTab, loadStats]);

  useEffect(() => {
    setExerciseStatsFilter(null);
    setStudentStatsFilter(null);
  }, [statsView, statsFilterDisciplina]);

  const exerciseStatsData = useMemo(() => {
    const total = exerciseStats.length;
    const highCompletion = exerciseStats.filter(s => s.completionRate >= 70).length;
    const inProgress = exerciseStats.filter(s => s.studentsInProgress > 0).length;
    const highAvg = exerciseStats.filter(s => s.averageScore >= 70).length;
    const lowAvg = exerciseStats.filter(s => s.averageScore < 50 && s.studentsCompleted > 0).length;
    return { total, highCompletion, inProgress, highAvg, lowAvg };
  }, [exerciseStats]);

  const studentStatsData = useMemo(() => {
    const total = studentStats.length;
    const completed = studentStats.filter(s => s.completedExercises === s.totalExercises && s.totalExercises > 0).length;
    const inProgress = studentStats.filter(s => s.completedExercises < s.totalExercises && s.totalExercises > 0).length;
    const withBonus = studentStats.filter(s => s.totalBonusEarned > 0).length;
    const highAvg = studentStats.filter(s => s.averageScore >= 70).length;
    const lowAvg = studentStats.filter(s => s.averageScore < 50 && s.completedExercises > 0).length;
    return { total, completed, inProgress, withBonus, highAvg, lowAvg };
  }, [studentStats]);

  const displayedExerciseStats = useMemo(() => {
    if (!exerciseStatsFilter) return exerciseStats;
    switch (exerciseStatsFilter) {
      case 'high_completion': return exerciseStats.filter(s => s.completionRate >= 70);
      case 'in_progress': return exerciseStats.filter(s => s.studentsInProgress > 0);
      case 'high_avg': return exerciseStats.filter(s => s.averageScore >= 70);
      case 'low_avg': return exerciseStats.filter(s => s.averageScore < 50 && s.studentsCompleted > 0);
      default: return exerciseStats;
    }
  }, [exerciseStats, exerciseStatsFilter]);

  const displayedStudentStats = useMemo(() => {
    if (!studentStatsFilter) return studentStats;
    switch (studentStatsFilter) {
      case 'completed': return studentStats.filter(s => s.completedExercises === s.totalExercises && s.totalExercises > 0);
      case 'in_progress': return studentStats.filter(s => s.completedExercises < s.totalExercises && s.totalExercises > 0);
      case 'with_bonus': return studentStats.filter(s => s.totalBonusEarned > 0);
      case 'high_avg': return studentStats.filter(s => s.averageScore >= 70);
      case 'low_avg': return studentStats.filter(s => s.averageScore < 50 && s.completedExercises > 0);
      default: return studentStats;
    }
  }, [studentStats, studentStatsFilter]);

  // ============= HELPERS =============
  const getDisciplinaName = (id?: string) => disciplinas.find(d => d.id === id)?.name || '-';

  // ============= QUESTION FORM =============
  const [questionForm, setQuestionForm] = useState({
    question_text: '',
    question_type: 'multiple_choice' as 'multiple_choice' | 'true_false' | 'essay',
    disciplina_id: '',
    course_id: '',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard',
    points: 1,
    explanation: '',
    options: [
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false }
    ],
    correct_answer: ''
  });

  const resetQuestionForm = () => {
    setQuestionForm({
      question_text: '',
      question_type: 'multiple_choice',
      disciplina_id: '',
      course_id: '',
      difficulty: 'medium',
      points: 1,
      explanation: '',
      options: [
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false }
      ],
      correct_answer: ''
    });
    setEditingQuestion(null);
  };

  const openQuestionForm = (question?: ExerciseQuestion) => {
    if (question) {
      setEditingQuestion(question);
      setQuestionForm({
        question_text: question.question_text,
        question_type: question.question_type,
        disciplina_id: question.disciplina_id || '',
        course_id: question.course_id || '',
        difficulty: question.difficulty,
        points: question.points,
        explanation: question.explanation || '',
        options: question.options || [
          { text: '', isCorrect: false },
          { text: '', isCorrect: false },
          { text: '', isCorrect: false },
          { text: '', isCorrect: false }
        ],
        correct_answer: question.correct_answer || ''
      });
    } else {
      resetQuestionForm();
    }
    setShowQuestionForm(true);
  };

  const saveQuestion = async () => {
    if (!questionForm.question_text.trim()) {
      alert('Digite o texto da questão');
      return;
    }

    const data: Partial<ExerciseQuestion> = {
      question_text: questionForm.question_text,
      question_type: questionForm.question_type,
      disciplina_id: questionForm.disciplina_id || undefined,
      course_id: questionForm.course_id || undefined,
      difficulty: questionForm.difficulty,
      points: questionForm.points,
      explanation: questionForm.explanation || undefined,
      is_active: true
    };

    if (questionForm.question_type === 'multiple_choice') {
      data.options = questionForm.options.filter(o => o.text.trim());
    } else if (questionForm.question_type === 'true_false') {
      data.correct_answer = questionForm.correct_answer;
    }

    let result;
    if (editingQuestion) {
      result = await updateExerciseQuestion(editingQuestion.id, data);
    } else {
      result = await createExerciseQuestion(data);
    }

    if (result) {
      logGestaoAuditoria(
        editingQuestion ? 'Edição' : 'Criação',
        'Exercícios — questões',
        `${editingQuestion ? 'Alterou' : 'Cadastrou'} questão (${questionForm.question_type}) · ${getDisciplinaName(questionForm.disciplina_id)}`
      );
      await loadData();
      setShowQuestionForm(false);
      resetQuestionForm();
    } else {
      alert('Erro ao salvar questão');
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Excluir esta questão?')) return;
    const q = questions.find((x) => x.id === id);
    const success = await deleteExerciseQuestion(id);
    if (success) {
      logGestaoAuditoria(
        'Exclusão',
        'Exercícios — questões',
        `Excluiu questão (${q?.question_type ?? '?'}) · ${(q?.question_text ?? id).slice(0, 80)}${(q?.question_text?.length ?? 0) > 80 ? '…' : ''}`
      );
      await loadData();
    } else {
      alert('Erro ao excluir questão');
    }
  };

  // ============= SET FORM =============
  const [setForm, setSetForm] = useState({
    title: '',
    description: '',
    disciplina_id: '',
    course_id: '',
    turma_ids: [] as string[],
    bonus_value: 0.5,
    bonus_type: 'add_to_lower' as 'add_to_lower' | 'add_to_prova' | 'add_to_pratica',
    requires_all_exercises: true,
    min_score_percent: 60,
    available_from: '',
    available_until: ''
  });
  const [setAllowedStudentIds, setSetAllowedStudentIds] = useState<string[]>([]);
  const [setEnrollments, setSetEnrollments] = useState<StudentEnrollment[]>([]);

  // Filtros cascata para SET: Curso -> Disciplina -> Turma
  const setFilteredDisciplinas = useMemo(() => {
    if (!setForm.course_id) return disciplinas;
    return disciplinas.filter(d => d.course_id === setForm.course_id);
  }, [disciplinas, setForm.course_id]);

  const setFilteredTurmas = useMemo(() => {
    if (!setForm.disciplina_id) {
      if (!setForm.course_id) return turmas;
      return turmas.filter(t => t.course_id === setForm.course_id);
    }
    return turmas.filter(t => 
      t.disciplina_ids?.includes(setForm.disciplina_id) || 
      t.disciplina_id === setForm.disciplina_id
    );
  }, [turmas, setForm.course_id, setForm.disciplina_id]);

  /** Turmas usadas para listar alunos: apenas as marcadas no conjunto. */
  const setEffectiveTurmaIdsForEnrollments = useMemo(
    () => (setForm.turma_ids.length > 0 ? [...new Set(setForm.turma_ids)] : []),
    [setForm.turma_ids]
  );

  const setTurmaStudents = useMemo(() => {
    if (setEffectiveTurmaIdsForEnrollments.length === 0) return [] as StudentItem[];
    const ids = new Set(setEnrollments.map((e) => e.student_id));
    return students.filter((s) => ids.has(s.id));
  }, [setEffectiveTurmaIdsForEnrollments, setEnrollments, students]);

  useEffect(() => {
    if (!showSetForm || setEffectiveTurmaIdsForEnrollments.length === 0) {
      setSetEnrollments([]);
      return;
    }
    let cancelled = false;
    Promise.all(setEffectiveTurmaIdsForEnrollments.map((tid) => getEnrollmentsByTurma(tid))).then((lists) => {
      if (cancelled) return;
      const byStudent = new Map<string, StudentEnrollment>();
      for (const rows of lists) {
        for (const row of rows) {
          if (!byStudent.has(row.student_id)) byStudent.set(row.student_id, row);
        }
      }
      setSetEnrollments([...byStudent.values()]);
    });
    return () => { cancelled = true; };
  }, [showSetForm, setEffectiveTurmaIdsForEnrollments.join(',')]);

  useEffect(() => {
    if (setEffectiveTurmaIdsForEnrollments.length === 0) return;
    const validIds = new Set(setEnrollments.map((e) => e.student_id));
    setSetAllowedStudentIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [setEffectiveTurmaIdsForEnrollments.join(','), setEnrollments]);

  const resetSetForm = () => {
    setSetForm({
      title: '',
      description: '',
      disciplina_id: '',
      course_id: '',
      turma_ids: [],
      bonus_value: 0.5,
      bonus_type: 'add_to_lower',
      requires_all_exercises: true,
      min_score_percent: 60,
      available_from: '',
      available_until: ''
    });
    setEditingSet(null);
    setSetAllowedStudentIds([]);
    setSetEnrollments([]);
  };

  const openSetForm = async (set?: ExerciseSet) => {
    if (set) {
      setEditingSet(set);
      setSetForm({
        title: set.title,
        description: set.description || '',
        disciplina_id: set.disciplina_id || '',
        course_id: set.course_id || '',
        turma_ids: resolveExerciseSetTurmaIds(set),
        bonus_value: set.bonus_value,
        bonus_type: set.bonus_type,
        requires_all_exercises: set.requires_all_exercises,
        min_score_percent: set.min_score_percent,
        available_from: set.available_from ? set.available_from.slice(0, 16) : '',
        available_until: set.available_until ? set.available_until.slice(0, 16) : ''
      });
      const allowedIds = await getExerciseSetAllowedStudentIds(set.id);
      setSetAllowedStudentIds(allowedIds);
    } else {
      resetSetForm();
    }
    setShowSetForm(true);
  };

  const saveSet = async () => {
    if (!setForm.title.trim()) {
      alert('Digite o título do conjunto');
      return;
    }

    const turmaPayload = normalizeExerciseSetTurmaPayload(setForm.turma_ids);
    const payload: Partial<ExerciseSet> & { turma_id?: string | null; turma_ids?: string[] | null } = {
      title: setForm.title,
      description: setForm.description || undefined,
      disciplina_id: setForm.disciplina_id || undefined,
      course_id: setForm.course_id || undefined,
      turma_ids: turmaPayload.turma_ids,
      turma_id: turmaPayload.turma_id,
      bonus_value: setForm.bonus_value,
      bonus_type: setForm.bonus_type,
      requires_all_exercises: setForm.requires_all_exercises,
      min_score_percent: setForm.min_score_percent,
      available_from: setForm.available_from ? new Date(setForm.available_from).toISOString() : undefined,
      available_until: setForm.available_until ? new Date(setForm.available_until).toISOString() : undefined,
      is_active: true,
    };

    let result;
    if (editingSet) {
      result = await updateExerciseSet(editingSet.id, payload);
    } else {
      result = await createExerciseSet(payload);
    }

    if (result) {
      const enrollmentStudentIds = new Set(setEnrollments.map((e) => e.student_id));
      const normalizedSetAllowed = [...new Set(setAllowedStudentIds.filter((id) => enrollmentStudentIds.has(id)))];
      const allowedResult = await replaceExerciseSetAllowedStudents(result.id, normalizedSetAllowed);
      if (!allowedResult.ok) {
        if (allowedResult.missingTable) {
          alert(
            'O conjunto foi salvo, mas a liberação de alunos não pôde ser gravada: execute no Supabase o arquivo\n' +
              'supabase-exercise-set-allowed-students.sql\n\n' +
              'Depois abra o conjunto de novo e salve a lista de alunos.'
          );
        } else {
          alert('Conjunto salvo, mas houve erro ao salvar a liberação individual de alunos.');
        }
      }
      logGestaoAuditoria(
        editingSet ? 'Edição' : 'Criação',
        'Exercícios — conjuntos',
        `${editingSet ? 'Alterou' : 'Criou'} conjunto "${setForm.title.trim()}" · ${getDisciplinaName(setForm.disciplina_id)}`
      );
      await loadData();
      setShowSetForm(false);
      resetSetForm();
    } else {
      alert('Erro ao salvar conjunto');
    }
  };

  const handleDeleteSet = async (id: string) => {
    if (!confirm('Excluir este conjunto? Os exercícios ficarão sem conjunto.')) return;
    const s = sets.find((x) => x.id === id);
    const success = await deleteExerciseSet(id);
    if (success) {
      logGestaoAuditoria('Exclusão', 'Exercícios — conjuntos', `Excluiu conjunto "${s?.title ?? id}"`);
      await loadData();
    } else {
      alert('Erro ao excluir conjunto');
    }
  };

  // ============= EXERCISE FORM =============
  const [exerciseForm, setExerciseForm] = useState({
    title: '',
    description: '',
    instructions: '',
    exercise_set_id: '',
    disciplina_id: '',
    course_id: '',
    turma_id: '',
    standalone_bonus_value: 0,
    standalone_bonus_type: 'add_to_lower' as 'add_to_lower' | 'add_to_prova' | 'add_to_pratica',
    time_limit_minutes: 0,
    max_attempts: 3,
    questions_per_attempt: 0, // 0 = usar todas as questões
    shuffle_questions: true,
    shuffle_options: true,
    show_correct_answers: true,
    show_explanation: true,
    available_from: '',
    available_until: '',
    selected_questions: [] as string[]
  });

  const [exerciseSharePoolByName, setExerciseSharePoolByName] = useState(false);
  const [exerciseSharePoolCourseIds, setExerciseSharePoolCourseIds] = useState<string[]>([]);
  const [exerciseAllowedStudentIds, setExerciseAllowedStudentIds] = useState<string[]>([]);
  const [exerciseEnrollments, setExerciseEnrollments] = useState<StudentEnrollment[]>([]);

  // Filtros cascata para EXERCISE: Curso -> Disciplina -> Turma
  const exerciseFilteredDisciplinas = useMemo(() => {
    if (!exerciseForm.course_id) return disciplinas;
    return disciplinas.filter(d => d.course_id === exerciseForm.course_id);
  }, [disciplinas, exerciseForm.course_id]);

  const exerciseFilteredTurmas = useMemo(() => {
    if (!exerciseForm.disciplina_id) {
      if (!exerciseForm.course_id) return turmas;
      return turmas.filter(t => t.course_id === exerciseForm.course_id);
    }
    return turmas.filter(t => 
      t.disciplina_ids?.includes(exerciseForm.disciplina_id) || 
      t.disciplina_id === exerciseForm.disciplina_id
    );
  }, [turmas, exerciseForm.course_id, exerciseForm.disciplina_id]);

  const exerciseEffectiveDisciplinaId = useMemo(() => {
    if (exerciseForm.exercise_set_id) {
      const selectedSet = sets.find((s) => s.id === exerciseForm.exercise_set_id);
      return selectedSet?.disciplina_id || '';
    }
    return exerciseForm.disciplina_id;
  }, [exerciseForm.exercise_set_id, exerciseForm.disciplina_id, sets]);

  const exerciseEffectiveCourseId = useMemo(() => {
    if (exerciseForm.exercise_set_id) {
      const selectedSet = sets.find((s) => s.id === exerciseForm.exercise_set_id);
      return selectedSet?.course_id || '';
    }
    return exerciseForm.course_id;
  }, [exerciseForm.exercise_set_id, exerciseForm.course_id, sets]);

  const exerciseNamesakeOtherCourses = useMemo(() => {
    const sel = disciplinas.find((d) => d.id === exerciseEffectiveDisciplinaId);
    const selCourseId = sel?.course_id || exerciseEffectiveCourseId;
    if (!sel?.id || !selCourseId) return [] as { courseId: string; courseName: string; disciplinaId: string }[];
    const key = normalizeDisciplinaNameKey(sel.name);
    const map = new Map<string, { courseId: string; courseName: string; disciplinaId: string }>();
    for (const d of disciplinas) {
      if (d.id === sel.id) continue;
      if (!d.course_id || d.course_id === selCourseId) continue;
      if (normalizeDisciplinaNameKey(d.name) !== key) continue;
      if (!map.has(d.course_id)) {
        map.set(d.course_id, {
          courseId: d.course_id,
          courseName: courses.find((c) => c.id === d.course_id)?.name ?? d.course_id,
          disciplinaId: d.id
        });
      }
    }
    return [...map.values()];
  }, [disciplinas, courses, exerciseEffectiveDisciplinaId, exerciseEffectiveCourseId]);

  const exerciseQuestionPoolDisciplinaIds = useMemo(() => {
    const selId = exerciseEffectiveDisciplinaId;
    if (!selId) return [] as string[];
    if (!exerciseSharePoolByName || exerciseSharePoolCourseIds.length === 0) return [selId];
    const extra = exerciseNamesakeOtherCourses
      .filter((x) => exerciseSharePoolCourseIds.includes(x.courseId))
      .map((x) => x.disciplinaId);
    return [...new Set([selId, ...extra])];
  }, [
    exerciseEffectiveDisciplinaId,
    exerciseSharePoolByName,
    exerciseSharePoolCourseIds,
    exerciseNamesakeOtherCourses
  ]);

  const exercisePoolDisciplinaIdSet = useMemo(
    () => new Set(exerciseQuestionPoolDisciplinaIds),
    [exerciseQuestionPoolDisciplinaIds]
  );

  const exerciseEffectiveTurmaIds = useMemo(() => {
    if (exerciseForm.turma_id) return [exerciseForm.turma_id];
    if (exerciseForm.exercise_set_id) {
      const selectedSet = sets.find((s) => s.id === exerciseForm.exercise_set_id);
      if (selectedSet) {
        return resolveExerciseSetTurmaIds(selectedSet);
      }
    }
    if (exerciseForm.disciplina_id || exerciseForm.course_id) {
      return turmas
        .filter((t) => {
          if (exerciseForm.course_id && t.course_id !== exerciseForm.course_id) return false;
          if (!exerciseForm.disciplina_id) return true;
          return (
            t.disciplina_ids?.includes(exerciseForm.disciplina_id) ||
            t.disciplina_id === exerciseForm.disciplina_id
          );
        })
        .map((t) => t.id);
    }
    return [] as string[];
  }, [exerciseForm.turma_id, exerciseForm.exercise_set_id, exerciseForm.disciplina_id, exerciseForm.course_id, sets, turmas]);

  const exerciseTurmaStudents = useMemo(() => {
    if (exerciseEffectiveTurmaIds.length === 0) return [] as StudentItem[];
    const ids = new Set(exerciseEnrollments.map((e) => e.student_id));
    return students.filter((s) => ids.has(s.id));
  }, [exerciseEffectiveTurmaIds, exerciseEnrollments, students]);

  useEffect(() => {
    if (!showExerciseForm || exerciseEffectiveTurmaIds.length === 0) {
      setExerciseEnrollments([]);
      return;
    }
    let cancelled = false;
    Promise.all(exerciseEffectiveTurmaIds.map((tid) => getEnrollmentsByTurma(tid))).then((lists) => {
      if (cancelled) return;
      const byStudent = new Map<string, StudentEnrollment>();
      for (const rows of lists) {
        for (const row of rows) {
          if (!byStudent.has(row.student_id)) byStudent.set(row.student_id, row);
        }
      }
      setExerciseEnrollments([...byStudent.values()]);
    });
    return () => { cancelled = true; };
  }, [showExerciseForm, exerciseEffectiveTurmaIds.join(',')]);

  useEffect(() => {
    if (exerciseEffectiveTurmaIds.length === 0) return;
    const validIds = new Set(exerciseEnrollments.map((e) => e.student_id));
    setExerciseAllowedStudentIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [exerciseEffectiveTurmaIds.join(','), exerciseEnrollments]);

  const resetExerciseForm = () => {
    setExerciseForm({
      title: '',
      description: '',
      instructions: '',
      exercise_set_id: '',
      disciplina_id: '',
      course_id: '',
      turma_id: '',
      standalone_bonus_value: 0,
      standalone_bonus_type: 'add_to_lower',
      time_limit_minutes: 0,
      max_attempts: 3,
      questions_per_attempt: 0,
      shuffle_questions: true,
      shuffle_options: true,
      show_correct_answers: true,
      show_explanation: true,
      available_from: '',
      available_until: '',
      selected_questions: []
    });
    setExerciseSharePoolByName(false);
    setExerciseSharePoolCourseIds([]);
    setExerciseAllowedStudentIds([]);
    setExerciseEnrollments([]);
    setEditingExercise(null);
  };

  const openExerciseForm = async (exercise?: Exercise) => {
    if (exercise) {
      setEditingExercise(exercise);
      // Buscar exercício completo com questões vinculadas
      const fullExercise = await getExerciseWithQuestions(exercise.id);
      const ex = fullExercise || exercise; // Usar dados atualizados
      setExerciseForm({
        title: ex.title,
        description: ex.description || '',
        instructions: ex.instructions || '',
        exercise_set_id: ex.exercise_set_id || '',
        disciplina_id: ex.disciplina_id || '',
        course_id: ex.course_id || '',
        turma_id: ex.turma_id || '',
        standalone_bonus_value: ex.standalone_bonus_value || 0,
        standalone_bonus_type: ex.standalone_bonus_type || 'add_to_lower',
        time_limit_minutes: ex.time_limit_minutes || 0,
        max_attempts: ex.max_attempts,
        questions_per_attempt: ex.questions_per_attempt || 0,
        shuffle_questions: ex.shuffle_questions,
        shuffle_options: ex.shuffle_options,
        show_correct_answers: ex.show_correct_answers,
        show_explanation: ex.show_explanation,
        available_from: ex.available_from ? ex.available_from.slice(0, 16) : '',
        available_until: ex.available_until ? ex.available_until.slice(0, 16) : '',
        selected_questions: fullExercise?.questions?.map(q => q.id) || []
      });
      const pool = ex.question_pool_disciplina_ids;
      const extraIds = pool?.filter((id) => id !== ex.disciplina_id) ?? [];
      const extraCourseIds = [
        ...new Set(
          extraIds
            .map((id) => disciplinas.find((d) => d.id === id)?.course_id)
            .filter((cid): cid is string => Boolean(cid))
        )
      ];
      setExerciseSharePoolByName(extraCourseIds.length > 0);
      setExerciseSharePoolCourseIds(extraCourseIds);
      const allowedIds = await getExerciseAllowedStudentIds(exercise.id);
      setExerciseAllowedStudentIds(allowedIds);
    } else {
      resetExerciseForm();
    }
    setShowExerciseForm(true);
  };

  const saveExercise = async () => {
    if (!exerciseForm.title.trim()) {
      alert('Digite o título do exercício');
      return;
    }

    const data: Partial<Exercise> = {
      title: exerciseForm.title,
      description: exerciseForm.description || undefined,
      instructions: exerciseForm.instructions || undefined,
      exercise_set_id: exerciseForm.exercise_set_id || undefined,
      disciplina_id: exerciseForm.disciplina_id || undefined,
      course_id: exerciseForm.course_id || undefined,
      turma_id: exerciseForm.turma_id || undefined,
      standalone_bonus_value: exerciseForm.standalone_bonus_value,
      standalone_bonus_type: exerciseForm.standalone_bonus_type,
      time_limit_minutes: exerciseForm.time_limit_minutes || undefined,
      max_attempts: exerciseForm.max_attempts,
      questions_per_attempt: exerciseForm.questions_per_attempt, // 0 = todas
      shuffle_questions: exerciseForm.shuffle_questions,
      shuffle_options: exerciseForm.shuffle_options,
      show_correct_answers: exerciseForm.show_correct_answers,
      show_explanation: exerciseForm.show_explanation,
      available_from: exerciseForm.available_from ? new Date(exerciseForm.available_from).toISOString() : undefined,
      available_until: exerciseForm.available_until ? new Date(exerciseForm.available_until).toISOString() : undefined,
      question_pool_disciplina_ids:
        exerciseQuestionPoolDisciplinaIds.length > 1 ? exerciseQuestionPoolDisciplinaIds : null,
      is_active: true
    };

    let result;
    if (editingExercise) {
      result = await updateExercise(editingExercise.id, data);
    } else {
      result = await createExercise(data);
    }

    if (result) {
      await updateExerciseQuestions(result.id, exerciseForm.selected_questions);
      const turmaEnrollmentStudentIds = new Set(exerciseEnrollments.map((e) => e.student_id));
      const normalizedAllowed = [...new Set(exerciseAllowedStudentIds.filter((id) => turmaEnrollmentStudentIds.has(id)))];
      const allowedResult = await replaceExerciseAllowedStudents(result.id, normalizedAllowed);
      if (!allowedResult.ok) {
        if (allowedResult.missingTable) {
          alert(
            'O exercício foi salvo, mas a liberação individual não pôde ser gravada: a tabela exercise_allowed_students ainda não existe no Supabase.\n\n' +
              'Correção: no Dashboard do Supabase → SQL → New query, execute o arquivo:\n' +
              'supabase-exercises-pool-and-allowed-students.sql\n\n' +
              'Depois disso, abra de novo o exercício e salve a lista de alunos.'
          );
        } else {
          alert('Exercício salvo, mas houve erro ao salvar a liberação individual de alunos.');
        }
      }
      logGestaoAuditoria(
        editingExercise ? 'Edição' : 'Criação',
        'Exercícios',
        `${editingExercise ? 'Alterou' : 'Criou'} exercício "${exerciseForm.title.trim()}" · ${getDisciplinaName(exerciseForm.disciplina_id)} · ${exerciseForm.selected_questions.length} questão(ões)${normalizedAllowed.length > 0 ? ` · liberação individual (${normalizedAllowed.length} aluno(s))` : exerciseForm.turma_id ? ' · liberado para turma toda' : ''}`
      );
      await loadData();
      setShowExerciseForm(false);
      resetExerciseForm();
    } else {
      alert('Erro ao salvar exercício');
    }
  };

  const handleDeleteExercise = async (id: string) => {
    if (!confirm('Excluir este exercício?')) return;
    const ex = exercises.find((x) => x.id === id);
    const success = await deleteExercise(id);
    if (success) {
      logGestaoAuditoria('Exclusão', 'Exercícios', `Excluiu exercício "${ex?.title ?? id}"`);
      await loadData();
    } else {
      alert('Erro ao excluir exercício');
    }
  };

  const openGabaritoModal = async (exercise: Exercise) => {
    setShowGabaritoModal(true);
    setGabaritoLoading(true);
    setGabaritoExercise(null);
    try {
      const full = await getExerciseWithQuestions(exercise.id);
      setGabaritoExercise(full);
    } catch (err) {
      console.error(err);
      alert('Não foi possível carregar as questões deste exercício.');
      setShowGabaritoModal(false);
    } finally {
      setGabaritoLoading(false);
    }
  };

  const closeGabaritoModal = () => {
    setShowGabaritoModal(false);
    setGabaritoExercise(null);
  };

  const toggleQuestionSelection = (qId: string) => {
    setExerciseForm(prev => ({
      ...prev,
      selected_questions: prev.selected_questions.includes(qId)
        ? prev.selected_questions.filter(id => id !== qId)
        : [...prev.selected_questions, qId]
    }));
  };

  const exerciseAvailableQuestions = useMemo(() => {
    if (!exerciseEffectiveDisciplinaId) return questions;
    return questions.filter((q) => q.disciplina_id && exercisePoolDisciplinaIdSet.has(q.disciplina_id));
  }, [questions, exerciseEffectiveDisciplinaId, exercisePoolDisciplinaIdSet]);

  // ============= FILTERED DATA =============
  const filteredQuestions = questions.filter(q =>
    q.question_text.toLowerCase().includes(filterText.toLowerCase()) ||
    getDisciplinaName(q.disciplina_id).toLowerCase().includes(filterText.toLowerCase())
  );

  const filteredSets = sets.filter(s =>
    s.title.toLowerCase().includes(filterText.toLowerCase()) ||
    getDisciplinaName(s.disciplina_id).toLowerCase().includes(filterText.toLowerCase())
  );

  const filteredExercises = exercises.filter(e =>
    e.title.toLowerCase().includes(filterText.toLowerCase()) ||
    getDisciplinaName(e.disciplina_id).toLowerCase().includes(filterText.toLowerCase())
  );

  // ============= RENDER TABS =============
  const tabs: { id: Tab; label: string; icon: typeof DocumentTextIcon }[] = [
    { id: 'questions', label: 'Banco de Questões', icon: DocumentTextIcon },
    { id: 'sets', label: 'Conjuntos', icon: ClipboardDocumentListIcon },
    { id: 'exercises', label: 'Exercícios', icon: AcademicCapIcon },
    { id: 'relatorios', label: 'Relatórios', icon: ChartBarIcon }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <AcademicCapIcon className="w-7 h-7 text-orange-500" />
            Exercícios
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Gerencie questões, conjuntos e exercícios com bônus configurável
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
              {tab.id === 'questions' && <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">{questions.length}</span>}
              {tab.id === 'sets' && <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">{sets.length}</span>}
              {tab.id === 'exercises' && <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">{exercises.length}</span>}
            </button>
          ))}
        </nav>
      </div>

      {/* Search + Add Button */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar..."
            value={filterText}
            onChange={e => setFilterText(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        </div>
        {activeTab !== 'relatorios' && (
          <button
            onClick={() => {
              if (activeTab === 'questions') openQuestionForm();
              else if (activeTab === 'sets') openSetForm();
              else openExerciseForm();
            }}
            className="flex items-center gap-2 px-4 py-2 btn-primary-dynamic text-white rounded-lg transition-colors"
          >
            <PlusIcon className="w-5 h-5" />
            {activeTab === 'questions' ? 'Nova Questão' : activeTab === 'sets' ? 'Novo Conjunto' : 'Novo Exercício'}
          </button>
        )}
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        {/* QUESTIONS TAB */}
        {activeTab === 'questions' && (
          <div className="divide-y divide-gray-200">
            {filteredQuestions.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Nenhuma questão cadastrada
              </div>
            ) : (
              filteredQuestions.map(q => (
                <div key={q.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="text-gray-800 font-medium">{q.question_text}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className={`px-2 py-0.5 rounded text-xs ${DIFFICULTY_COLORS[q.difficulty]}`}>
                          {DIFFICULTY_LABELS[q.difficulty]}
                        </span>
                        <span className="px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-800">
                          {q.question_type === 'multiple_choice' ? 'Múltipla Escolha' : q.question_type === 'true_false' ? 'V ou F' : 'Dissertativa'}
                        </span>
                        <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                          {q.points} pt{q.points !== 1 ? 's' : ''}
                        </span>
                        {q.disciplina_id && (
                          <span className="px-2 py-0.5 rounded text-xs bg-orange-100 text-orange-700">
                            {getDisciplinaName(q.disciplina_id)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openQuestionForm(q)}
                        className="p-2 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg"
                      >
                        <PencilIcon className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SETS TAB */}
        {activeTab === 'sets' && (
          <div className="divide-y divide-gray-200">
            {filteredSets.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Nenhum conjunto cadastrado
              </div>
            ) : (
              filteredSets.map(s => (
                <div key={s.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-gray-800 font-semibold">{s.title}</h3>
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-green-100 text-green-800">
                          <GiftIcon className="w-3 h-3" />
                          +{s.bonus_value} pts
                        </span>
                      </div>
                      {s.description && <p className="text-gray-600 text-sm mt-1">{s.description}</p>}
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="px-2 py-0.5 rounded text-xs bg-purple-100 text-purple-800">
                          {BONUS_TYPE_LABELS[s.bonus_type]}
                        </span>
                        <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                          {s.exercise_count || 0} exercício(s)
                        </span>
                        <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                          Mín. {s.min_score_percent}%
                        </span>
                        {s.disciplina_id && (
                          <span className="px-2 py-0.5 rounded text-xs bg-orange-100 text-orange-700">
                            {getDisciplinaName(s.disciplina_id)}
                          </span>
                        )}
                        {(() => {
                          const tIds = resolveExerciseSetTurmaIds(s);
                          if (tIds.length === 0) {
                            return (
                              <span className="px-2 py-0.5 rounded text-xs bg-amber-100 text-amber-900">
                                Sem turma — não liberado
                              </span>
                            );
                          }
                          const names = tIds.map((id) => turmas.find((t) => t.id === id)?.name || id);
                          return (
                            <span className="px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-800" title={names.join(', ')}>
                              {tIds.length} turma(s)
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openSetForm(s)}
                        className="p-2 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg"
                      >
                        <PencilIcon className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteSet(s.id)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* EXERCISES TAB */}
        {activeTab === 'exercises' && (
          <div className="divide-y divide-gray-200">
            {filteredExercises.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Nenhum exercício cadastrado
              </div>
            ) : (
              filteredExercises.map(e => (
                <div key={e.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-gray-800 font-semibold">{e.title}</h3>
                        {e.exercise_set_id && (
                          <span className="px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-800">
                            {sets.find(s => s.id === e.exercise_set_id)?.title || 'Conjunto'}
                          </span>
                        )}
                        {!e.exercise_set_id && e.standalone_bonus_value > 0 && (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-green-100 text-green-800">
                            <GiftIcon className="w-3 h-3" />
                            +{e.standalone_bonus_value} pts
                          </span>
                        )}
                      </div>
                      {e.description && <p className="text-gray-600 text-sm mt-1">{e.description}</p>}
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                          {e.question_count || 0} questão(ões)
                        </span>
                        <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                          {e.max_attempts} tentativa(s)
                        </span>
                        {e.time_limit_minutes && (
                          <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                            {e.time_limit_minutes} min
                          </span>
                        )}
                        {e.disciplina_id && (
                          <span className="px-2 py-0.5 rounded text-xs bg-orange-100 text-orange-700">
                            {getDisciplinaName(e.disciplina_id)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        title="Ver questões, gabarito e o que o aluno vê"
                        onClick={() => openGabaritoModal(e)}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                      >
                        <EyeIcon className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        title="Editar exercício"
                        onClick={() => openExerciseForm(e)}
                        className="p-2 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg"
                      >
                        <PencilIcon className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        title="Excluir"
                        onClick={() => handleDeleteExercise(e.id)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* RELATORIOS TAB */}
        {activeTab === 'relatorios' && (
          <div className="p-6">
            {/* Filtros */}
            <div className="flex flex-wrap gap-4 items-center mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
                <select
                  value={statsFilterDisciplina}
                  onChange={e => setStatsFilterDisciplina(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 min-w-[200px]"
                >
                  <option value="">Todas</option>
                  {disciplinas.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Visualizar</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setStatsView('exercises')}
                    className={`flex items-center gap-1 px-3 py-2 rounded-lg border text-sm ${
                      statsView === 'exercises' 
                        ? 'btn-primary-dynamic border-transparent' 
                        : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <AcademicCapIcon className="w-4 h-4" />
                    Por Exercício
                  </button>
                  <button
                    onClick={() => setStatsView('students')}
                    className={`flex items-center gap-1 px-3 py-2 rounded-lg border text-sm ${
                      statsView === 'students' 
                        ? 'btn-primary-dynamic border-transparent' 
                        : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <UserGroupIcon className="w-4 h-4" />
                    Por Aluno
                  </button>
                </div>
              </div>
            </div>

            {loadingStats ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              </div>
            ) : (
              <>
                {/* Stats por Exercício */}
                {statsView === 'exercises' && (
                  <div className="space-y-4">
                    {/* Cards e gráfico - Por Exercício */}
                    {exerciseStats.length > 0 && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                          <button
                            type="button"
                            onClick={() => setExerciseStatsFilter(null)}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${!exerciseStatsFilter ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
                          >
                            <div className="text-2xl font-bold text-gray-900">{exerciseStatsData.total}</div>
                            <div className="text-xs text-gray-500">Total exercícios</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExerciseStatsFilter(exerciseStatsFilter === 'high_completion' ? null : 'high_completion')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${exerciseStatsFilter === 'high_completion' ? 'ring-2 ring-green-500 border-green-300 bg-green-50' : 'border-green-200 bg-white hover:border-green-100'}`}
                          >
                            <div className="text-2xl font-bold text-green-600">{exerciseStatsData.highCompletion}</div>
                            <div className="text-xs text-gray-500">Alta conclusão (≥70%)</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExerciseStatsFilter(exerciseStatsFilter === 'in_progress' ? null : 'in_progress')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${exerciseStatsFilter === 'in_progress' ? 'ring-2 ring-blue-500 border-blue-300 bg-blue-50' : 'border-blue-200 bg-white hover:border-blue-100'}`}
                          >
                            <div className="text-2xl font-bold text-blue-600">{exerciseStatsData.inProgress}</div>
                            <div className="text-xs text-gray-500">Em progresso</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExerciseStatsFilter(exerciseStatsFilter === 'high_avg' ? null : 'high_avg')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${exerciseStatsFilter === 'high_avg' ? 'ring-2 ring-emerald-500 border-emerald-300 bg-emerald-50' : 'border-emerald-200 bg-white hover:border-emerald-100'}`}
                          >
                            <div className="text-2xl font-bold text-emerald-600">{exerciseStatsData.highAvg}</div>
                            <div className="text-xs text-gray-500">Média alta (≥70%)</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExerciseStatsFilter(exerciseStatsFilter === 'low_avg' ? null : 'low_avg')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${exerciseStatsFilter === 'low_avg' ? 'ring-2 ring-red-500 border-red-300 bg-red-50' : 'border-red-200 bg-white hover:border-red-100'}`}
                          >
                            <div className="text-2xl font-bold text-red-600">{exerciseStatsData.lowAvg}</div>
                            <div className="text-xs text-gray-500">Média baixa (&lt;50%)</div>
                          </button>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-4">
                          <h3 className="font-semibold text-gray-700 mb-3">Distribuição por exercício</h3>
                          <div className="space-y-2">
                            {[
                              { label: 'Alta conclusão (≥70%)', value: exerciseStatsData.highCompletion, key: 'high_completion' as const, color: 'from-green-500 to-emerald-500' },
                              { label: 'Em progresso', value: exerciseStatsData.inProgress, key: 'in_progress' as const, color: 'from-blue-500 to-indigo-500' },
                              { label: 'Média alta (≥70%)', value: exerciseStatsData.highAvg, key: 'high_avg' as const, color: 'from-emerald-500 to-teal-500' },
                              { label: 'Média baixa (&lt;50%)', value: exerciseStatsData.lowAvg, key: 'low_avg' as const, color: 'from-red-500 to-rose-500' },
                            ].filter(d => d.value > 0).map((d) => {
                              const pct = exerciseStatsData.total > 0 ? (d.value / exerciseStatsData.total) * 100 : 0;
                              return (
                                <button
                                  key={d.key}
                                  type="button"
                                  onClick={() => setExerciseStatsFilter(exerciseStatsFilter === d.key ? null : d.key)}
                                  className="w-full flex items-center gap-3 text-left hover:bg-white/60 rounded-lg p-1 -m-1 transition-colors"
                                >
                                  <span className="w-44 shrink-0 text-sm text-gray-700">{d.label}</span>
                                  <div className="flex-1 h-6 min-w-0 rounded bg-gray-200 overflow-hidden">
                                    <div className={`h-full rounded bg-gradient-to-r ${d.color} transition-all`} style={{ width: `${pct}%` }} />
                                  </div>
                                  <span className="w-10 text-right text-sm font-medium">{d.value}</span>
                                </button>
                              );
                            })}
                          </div>
                          {exerciseStatsFilter && (
                            <button
                              type="button"
                              onClick={() => setExerciseStatsFilter(null)}
                              className="mt-3 text-sm text-orange-600 hover:text-orange-700 font-medium"
                            >
                              Limpar filtro
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="overflow-x-auto">
                    {exerciseStats.length === 0 ? (
                      <div className="text-center text-gray-500 py-8">
                        Nenhuma estatística disponível
                      </div>
                    ) : (
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">Exercício</th>
                            <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">Disciplina</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Alunos</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Concluídos</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Em Progresso</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Média</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Taxa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {displayedExerciseStats.map(stat => (
                            <tr key={stat.exerciseId} className="hover:bg-gray-50">
                              <td className="px-4 py-3 font-medium text-gray-800">{stat.exerciseTitle}</td>
                              <td className="px-4 py-3 text-gray-600">{stat.disciplinaName || '-'}</td>
                              <td className="px-4 py-3 text-center text-gray-600">{stat.totalStudents}</td>
                              <td className="px-4 py-3 text-center">
                                <span className="text-green-600 font-medium">{stat.studentsCompleted}</span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className="text-yellow-600">{stat.studentsInProgress}</span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className={`font-medium ${stat.averageScore >= 70 ? 'text-green-600' : stat.averageScore >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                                  {stat.averageScore.toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-2">
                                  <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div 
                                      className={`h-full ${stat.completionRate >= 70 ? 'bg-green-500' : stat.completionRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                      style={{ width: `${Math.min(stat.completionRate, 100)}%` }}
                                    />
                                  </div>
                                  <span className="text-xs text-gray-500">{stat.completionRate.toFixed(0)}%</span>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                  </div>
                )}

                {/* Stats por Aluno */}
                {statsView === 'students' && (
                  <div className="space-y-4">
                    {/* Cards e gráfico - Por Aluno */}
                    {studentStats.length > 0 && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                          <button
                            type="button"
                            onClick={() => setStudentStatsFilter(null)}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${!studentStatsFilter ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
                          >
                            <div className="text-2xl font-bold text-gray-900">{studentStatsData.total}</div>
                            <div className="text-xs text-gray-500">Total alunos</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatsFilter(studentStatsFilter === 'completed' ? null : 'completed')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${studentStatsFilter === 'completed' ? 'ring-2 ring-green-500 border-green-300 bg-green-50' : 'border-green-200 bg-white hover:border-green-100'}`}
                          >
                            <div className="text-2xl font-bold text-green-600">{studentStatsData.completed}</div>
                            <div className="text-xs text-gray-500">Concluídos</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatsFilter(studentStatsFilter === 'in_progress' ? null : 'in_progress')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${studentStatsFilter === 'in_progress' ? 'ring-2 ring-blue-500 border-blue-300 bg-blue-50' : 'border-blue-200 bg-white hover:border-blue-100'}`}
                          >
                            <div className="text-2xl font-bold text-blue-600">{studentStatsData.inProgress}</div>
                            <div className="text-xs text-gray-500">Em progresso</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatsFilter(studentStatsFilter === 'with_bonus' ? null : 'with_bonus')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${studentStatsFilter === 'with_bonus' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-amber-200 bg-white hover:border-amber-100'}`}
                          >
                            <div className="text-2xl font-bold text-amber-600">{studentStatsData.withBonus}</div>
                            <div className="text-xs text-gray-500">Com bônus</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatsFilter(studentStatsFilter === 'high_avg' ? null : 'high_avg')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${studentStatsFilter === 'high_avg' ? 'ring-2 ring-emerald-500 border-emerald-300 bg-emerald-50' : 'border-emerald-200 bg-white hover:border-emerald-100'}`}
                          >
                            <div className="text-2xl font-bold text-emerald-600">{studentStatsData.highAvg}</div>
                            <div className="text-xs text-gray-500">Média alta</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatsFilter(studentStatsFilter === 'low_avg' ? null : 'low_avg')}
                            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${studentStatsFilter === 'low_avg' ? 'ring-2 ring-red-500 border-red-300 bg-red-50' : 'border-red-200 bg-white hover:border-red-100'}`}
                          >
                            <div className="text-2xl font-bold text-red-600">{studentStatsData.lowAvg}</div>
                            <div className="text-xs text-gray-500">Média baixa</div>
                          </button>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-4">
                          <h3 className="font-semibold text-gray-700 mb-3">Distribuição por aluno</h3>
                          <div className="space-y-2">
                            {[
                              { label: 'Concluídos', value: studentStatsData.completed, key: 'completed' as const, color: 'from-green-500 to-emerald-500' },
                              { label: 'Em progresso', value: studentStatsData.inProgress, key: 'in_progress' as const, color: 'from-blue-500 to-indigo-500' },
                              { label: 'Com bônus', value: studentStatsData.withBonus, key: 'with_bonus' as const, color: 'from-amber-500 to-orange-500' },
                              { label: 'Média alta (≥70%)', value: studentStatsData.highAvg, key: 'high_avg' as const, color: 'from-emerald-500 to-teal-500' },
                              { label: 'Média baixa (&lt;50%)', value: studentStatsData.lowAvg, key: 'low_avg' as const, color: 'from-red-500 to-rose-500' },
                            ].filter(d => d.value > 0).map((d) => {
                              const pct = studentStatsData.total > 0 ? (d.value / studentStatsData.total) * 100 : 0;
                              return (
                                <button
                                  key={d.key}
                                  type="button"
                                  onClick={() => setStudentStatsFilter(studentStatsFilter === d.key ? null : d.key)}
                                  className="w-full flex items-center gap-3 text-left hover:bg-white/60 rounded-lg p-1 -m-1 transition-colors"
                                >
                                  <span className="w-40 shrink-0 text-sm text-gray-700">{d.label}</span>
                                  <div className="flex-1 h-6 min-w-0 rounded bg-gray-200 overflow-hidden">
                                    <div className={`h-full rounded bg-gradient-to-r ${d.color} transition-all`} style={{ width: `${pct}%` }} />
                                  </div>
                                  <span className="w-10 text-right text-sm font-medium">{d.value}</span>
                                </button>
                              );
                            })}
                          </div>
                          {studentStatsFilter && (
                            <button
                              type="button"
                              onClick={() => setStudentStatsFilter(null)}
                              className="mt-3 text-sm text-orange-600 hover:text-orange-700 font-medium"
                            >
                              Limpar filtro
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="overflow-x-auto">
                    {studentStats.length === 0 ? (
                      <div className="text-center text-gray-500 py-8">
                        Nenhuma estatística disponível
                      </div>
                    ) : (
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">Aluno</th>
                            <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">Email</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Exercícios</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Concluídos</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Bônus</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Média</th>
                            <th className="text-center px-4 py-3 text-sm font-semibold text-gray-600">Taxa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {displayedStudentStats.map(stat => (
                            <tr key={stat.studentId} className="hover:bg-gray-50">
                              <td className="px-4 py-3 font-medium text-gray-800">{stat.studentName}</td>
                              <td className="px-4 py-3 text-gray-600 text-sm">{stat.studentEmail || '-'}</td>
                              <td className="px-4 py-3 text-center text-gray-600">{stat.totalExercises}</td>
                              <td className="px-4 py-3 text-center">
                                <span className="text-green-600 font-medium">{stat.completedExercises}</span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                {stat.totalBonusEarned > 0 ? (
                                  <span className="flex items-center justify-center gap-1 text-green-600">
                                    <GiftIcon className="w-4 h-4" />
                                    +{stat.totalBonusEarned.toFixed(1)}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className={`font-medium ${stat.averageScore >= 70 ? 'text-green-600' : stat.averageScore >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                                  {stat.averageScore.toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-2">
                                  <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div 
                                      className={`h-full ${stat.completionRate >= 70 ? 'bg-green-500' : stat.completionRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                      style={{ width: `${Math.min(stat.completionRate, 100)}%` }}
                                    />
                                  </div>
                                  <span className="text-xs text-gray-500">{stat.completionRate.toFixed(0)}%</span>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* ============= QUESTION MODAL ============= */}
      {showQuestionForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">
                {editingQuestion ? 'Editar Questão' : 'Nova Questão'}
              </h3>
              <button onClick={() => setShowQuestionForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Texto da Questão *</label>
                <textarea
                  rows={3}
                  value={questionForm.question_text}
                  onChange={e => setQuestionForm({ ...questionForm, question_text: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Digite a pergunta..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select
                    value={questionForm.question_type}
                    onChange={e => setQuestionForm({ ...questionForm, question_type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="multiple_choice">Múltipla Escolha</option>
                    <option value="true_false">Verdadeiro ou Falso</option>
                    <option value="essay">Dissertativa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dificuldade</label>
                  <select
                    value={questionForm.difficulty}
                    onChange={e => setQuestionForm({ ...questionForm, difficulty: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="easy">Fácil</option>
                    <option value="medium">Médio</option>
                    <option value="hard">Difícil</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
                  <select
                    value={questionForm.disciplina_id}
                    onChange={e => setQuestionForm({ ...questionForm, disciplina_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Selecione...</option>
                    {disciplinas.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pontos</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={questionForm.points}
                    onChange={e => setQuestionForm({ ...questionForm, points: parseFloat(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              {/* Multiple Choice Options */}
              {questionForm.question_type === 'multiple_choice' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Alternativas (marque a correta)</label>
                  <div className="space-y-2">
                    {questionForm.options.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const newOptions = questionForm.options.map((o, i) => ({
                              ...o,
                              isCorrect: i === idx
                            }));
                            setQuestionForm({ ...questionForm, options: newOptions });
                          }}
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            opt.isCorrect ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300'
                          }`}
                        >
                          {opt.isCorrect && <CheckIcon className="w-4 h-4" />}
                        </button>
                        <input
                          type="text"
                          value={opt.text}
                          onChange={e => {
                            const newOptions = [...questionForm.options];
                            newOptions[idx] = { ...newOptions[idx], text: e.target.value };
                            setQuestionForm({ ...questionForm, options: newOptions });
                          }}
                          placeholder={`Alternativa ${String.fromCharCode(65 + idx)}`}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* True/False */}
              {questionForm.question_type === 'true_false' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Resposta Correta</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correct_answer"
                        checked={questionForm.correct_answer === 'true'}
                        onChange={() => setQuestionForm({ ...questionForm, correct_answer: 'true' })}
                        className="w-4 h-4 text-orange-500"
                      />
                      Verdadeiro
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correct_answer"
                        checked={questionForm.correct_answer === 'false'}
                        onChange={() => setQuestionForm({ ...questionForm, correct_answer: 'false' })}
                        className="w-4 h-4 text-orange-500"
                      />
                      Falso
                    </label>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Explicação (opcional)</label>
                <textarea
                  rows={2}
                  value={questionForm.explanation}
                  onChange={e => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Explicação da resposta correta..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50">
              <button
                onClick={() => setShowQuestionForm(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={saveQuestion}
                className="px-4 py-2 btn-primary-dynamic text-white rounded-lg"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============= SET MODAL ============= */}
      {showSetForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">
                {editingSet ? 'Editar Conjunto' : 'Novo Conjunto'}
              </h3>
              <button onClick={() => setShowSetForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
                <input
                  type="text"
                  value={setForm.title}
                  onChange={e => setSetForm({ ...setForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Ex: Exercícios de Revisão - Módulo 1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <textarea
                  rows={2}
                  value={setForm.description}
                  onChange={e => setSetForm({ ...setForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Curso</label>
                  <select
                    value={setForm.course_id}
                    onChange={e => setSetForm({ ...setForm, course_id: e.target.value, disciplina_id: '', turma_ids: [] })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Todos</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
                  <select
                    value={setForm.disciplina_id}
                    onChange={e => setSetForm({ ...setForm, disciplina_id: e.target.value, turma_ids: [] })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Selecione...</option>
                    {setFilteredDisciplinas.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="border border-gray-200 rounded-lg p-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Turmas</label>
                <p className="text-xs text-gray-600 mb-2">
                  Marque pelo menos uma turma para liberar o conjunto. Sem turma marcada, nenhum aluno vê os exercícios.
                </p>
                {!setForm.disciplina_id && !setForm.course_id ? (
                  <p className="text-xs text-gray-500">Selecione curso ou disciplina para listar as turmas.</p>
                ) : setFilteredTurmas.length === 0 ? (
                  <p className="text-xs text-gray-500">Nenhuma turma encontrada para o filtro atual.</p>
                ) : (
                  <>
                    <div className="flex items-center gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => setSetForm((prev) => ({ ...prev, turma_ids: setFilteredTurmas.map((t) => t.id) }))}
                        className="px-2 py-1 text-xs rounded bg-white border border-gray-300 hover:bg-gray-50"
                      >
                        Selecionar todas
                      </button>
                      <button
                        type="button"
                        onClick={() => setSetForm((prev) => ({ ...prev, turma_ids: [], }))}
                        className="px-2 py-1 text-xs rounded bg-white border border-gray-300 hover:bg-gray-50"
                      >
                        Limpar turmas
                      </button>
                      <span className="text-xs text-gray-600">
                        {setForm.turma_ids.length === 0
                          ? 'Nenhuma turma — conjunto não liberado'
                          : `${setForm.turma_ids.length} turma(s) selecionada(s)`}
                      </span>
                    </div>
                    <div className="max-h-40 overflow-y-auto border border-gray-200 rounded bg-white p-2 space-y-1">
                      {setFilteredTurmas.map((turma) => {
                        const checked = setForm.turma_ids.includes(turma.id);
                        return (
                          <label key={turma.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked;
                                setSetForm((prev) => ({
                                  ...prev,
                                  turma_ids: next
                                    ? [...new Set([...prev.turma_ids, turma.id])]
                                    : prev.turma_ids.filter((id) => id !== turma.id),
                                }));
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className="rounded border-gray-300 text-orange-600 focus:ring-orange-500 shrink-0"
                            />
                            <span>{turma.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {setEffectiveTurmaIdsForEnrollments.length > 0 && (
                <div className="border border-orange-100 rounded-lg p-3 bg-orange-50/50">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alunos que farão os exercícios deste conjunto
                  </label>
                  <p className="text-xs text-gray-600 mb-2">
                    Opcional: marque alunos específicos. Se não marcar nenhum, todos os alunos das turmas acima terão acesso.
                    Também é possível restringir alunos em cada exercício dentro do conjunto.
                  </p>
                  {setTurmaStudents.length === 0 ? (
                    <p className="text-xs text-gray-500">Nenhum aluno matriculado nas turmas selecionadas.</p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => setSetAllowedStudentIds(setTurmaStudents.map((s) => s.id))}
                          className="px-2 py-1 text-xs rounded bg-white border border-gray-300 hover:bg-gray-50"
                        >
                          Selecionar todos
                        </button>
                        <button
                          type="button"
                          onClick={() => setSetAllowedStudentIds([])}
                          className="px-2 py-1 text-xs rounded bg-white border border-gray-300 hover:bg-gray-50"
                        >
                          Liberar turmas inteiras
                        </button>
                        <span className="text-xs text-gray-600">
                          {setAllowedStudentIds.length === 0
                            ? 'Turmas inteiras'
                            : `${setAllowedStudentIds.length} aluno(s) selecionado(s)`}
                        </span>
                      </div>
                      <div className="max-h-40 overflow-y-auto border border-gray-200 rounded bg-white p-2 space-y-1">
                        {setTurmaStudents.map((student) => {
                          const studentChecked = setAllowedStudentIds.includes(student.id);
                          return (
                            <label
                              key={student.id}
                              className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={studentChecked}
                                onChange={(e) => {
                                  const next = e.target.checked;
                                  setSetAllowedStudentIds((prev) =>
                                    next
                                      ? [...new Set([...prev, student.id])]
                                      : prev.filter((id) => id !== student.id)
                                  );
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="rounded border-gray-300 text-orange-600 focus:ring-orange-500 shrink-0"
                              />
                              <span className="truncate">{student.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-800 flex items-center gap-2 mb-3">
                  <GiftIcon className="w-5 h-5" />
                  Configuração do Bônus
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Valor do Bônus (pontos)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={setForm.bonus_value}
                      onChange={e => setSetForm({ ...setForm, bonus_value: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Aplicar bônus em</label>
                    <select
                      value={setForm.bonus_type}
                      onChange={e => setSetForm({ ...setForm, bonus_type: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="add_to_lower">Menor nota (prova ou prática)</option>
                      <option value="add_to_prova">Nota da Prova</option>
                      <option value="add_to_pratica">Nota Prática</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">% Mínimo para bônus</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={setForm.min_score_percent}
                      onChange={e => setSetForm({ ...setForm, min_score_percent: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div className="flex items-center">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={setForm.requires_all_exercises}
                        onChange={e => setSetForm({ ...setForm, requires_all_exercises: e.target.checked })}
                        className="w-4 h-4 text-orange-500 rounded"
                      />
                      <span className="text-sm text-gray-700">Requer completar todos os exercícios</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disponível a partir de</label>
                  <input
                    type="datetime-local"
                    value={setForm.available_from}
                    onChange={e => setSetForm({ ...setForm, available_from: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disponível até</label>
                  <input
                    type="datetime-local"
                    value={setForm.available_until}
                    onChange={e => setSetForm({ ...setForm, available_until: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50">
              <button
                onClick={() => setShowSetForm(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={saveSet}
                className="px-4 py-2 btn-primary-dynamic text-white rounded-lg"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============= EXERCISE MODAL ============= */}
      {showExerciseForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">
                {editingExercise ? 'Editar Exercício' : 'Novo Exercício'}
              </h3>
              <button onClick={() => setShowExerciseForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
                <input
                  type="text"
                  value={exerciseForm.title}
                  onChange={e => setExerciseForm({ ...exerciseForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Ex: Exercício de Fixação - Anatomia"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                  <textarea
                    rows={2}
                    value={exerciseForm.description}
                    onChange={e => setExerciseForm({ ...exerciseForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Instruções para o aluno</label>
                  <textarea
                    rows={2}
                    value={exerciseForm.instructions}
                    onChange={e => setExerciseForm({ ...exerciseForm, instructions: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Conjunto (opcional)</label>
                  <select
                    value={exerciseForm.exercise_set_id}
                    onChange={e => {
                      const setId = e.target.value;
                      const selectedSet = sets.find(s => s.id === setId);
                      setExerciseForm({ 
                        ...exerciseForm, 
                        exercise_set_id: setId,
                        // Herdar disciplina do conjunto se selecionado
                        disciplina_id: setId ? (selectedSet?.disciplina_id || '') : exerciseForm.disciplina_id,
                        course_id: setId ? (selectedSet?.course_id || '') : exerciseForm.course_id,
                        turma_id: setId ? (selectedSet?.turma_id || '') : exerciseForm.turma_id
                      });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Avulso (sem conjunto)</option>
                    {sets.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </div>
                {exerciseForm.exercise_set_id ? (
                  <div className="flex items-center">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 text-blue-700 text-sm">
                      <span className="font-medium">Herda do conjunto:</span> Disciplina, Curso e Turma são definidos pelo conjunto selecionado.
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Curso</label>
                    <select
                      value={exerciseForm.course_id}
                      onChange={e => setExerciseForm({ ...exerciseForm, course_id: e.target.value, disciplina_id: '', turma_id: '' })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Todos</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                )}
              </div>

              {/* Campos de Disciplina e Turma - apenas para exercícios avulsos */}
              {!exerciseForm.exercise_set_id && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina *</label>
                    <select
                      value={exerciseForm.disciplina_id}
                      onChange={e => {
                        setExerciseForm({ ...exerciseForm, disciplina_id: e.target.value, turma_id: '' });
                        setExerciseSharePoolByName(false);
                        setExerciseSharePoolCourseIds([]);
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Selecione...</option>
                      {exerciseFilteredDisciplinas.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Turma (opcional)</label>
                    <select
                      value={exerciseForm.turma_id}
                      onChange={e => {
                        setExerciseForm({ ...exerciseForm, turma_id: e.target.value });
                        setExerciseAllowedStudentIds([]);
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Todas</option>
                      {exerciseFilteredTurmas.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {exerciseEffectiveDisciplinaId && exerciseNamesakeOtherCourses.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-sm">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 rounded border-gray-300"
                      checked={exerciseSharePoolByName}
                      onChange={(e) => {
                        const on = e.target.checked;
                        setExerciseSharePoolByName(on);
                        if (on) {
                          setExerciseSharePoolCourseIds(exerciseNamesakeOtherCourses.map((x) => x.courseId));
                        } else {
                          setExerciseSharePoolCourseIds([]);
                        }
                      }}
                    />
                    <span>
                      <span className="font-medium text-gray-800">Ampliar banco de questões</span>
                      <span className="block text-xs text-gray-600 mt-0.5">
                        Incluir questões cadastradas na mesma disciplina (mesmo nome) em outros cursos. Marque abaixo quais cursos entram no pool — o exercício continua vinculado à disciplina e turma que você escolheu.
                      </span>
                    </span>
                  </label>
                  {exerciseSharePoolByName && (
                    <div className="mt-3 pl-6 space-y-2 border-t border-amber-200/80 pt-2">
                      <p className="text-xs font-medium text-gray-700">Cursos adicionais no pool:</p>
                      {exerciseNamesakeOtherCourses.map((row) => {
                        const checked = exerciseSharePoolCourseIds.includes(row.courseId);
                        return (
                          <label key={row.courseId} className="flex items-center gap-2 cursor-pointer text-xs text-gray-800">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300"
                              checked={checked}
                              onChange={() => {
                                setExerciseSharePoolCourseIds((prev) =>
                                  checked ? prev.filter((id) => id !== row.courseId) : [...prev, row.courseId]
                                );
                              }}
                            />
                            {row.courseName}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {exerciseEffectiveTurmaIds.length > 0 && (
                <div className="border border-orange-100 rounded-lg p-3 bg-orange-50/50">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Liberação do exercício
                  </label>
                  <p className="text-xs text-gray-600 mb-2">
                    Se não selecionar nenhum aluno, vale a liberação do conjunto (se houver) ou toda a turma.
                  </p>
                  {exerciseTurmaStudents.length === 0 ? (
                    <p className="text-xs text-gray-500">Nenhum aluno matriculado nesta turma.</p>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => setExerciseAllowedStudentIds(exerciseTurmaStudents.map((s) => s.id))}
                          className="px-2 py-1 text-xs rounded bg-white border border-gray-300 hover:bg-gray-50"
                        >
                          Selecionar todos
                        </button>
                        <button
                          type="button"
                          onClick={() => setExerciseAllowedStudentIds([])}
                          className="px-2 py-1 text-xs rounded bg-white border border-gray-300 hover:bg-gray-50"
                        >
                          Liberar turma toda
                        </button>
                        <span className="text-xs text-gray-600">
                          {exerciseAllowedStudentIds.length === 0
                            ? 'Turma inteira'
                            : `${exerciseAllowedStudentIds.length} aluno(s) selecionado(s)`}
                        </span>
                      </div>
                      <div className="max-h-32 overflow-y-auto border border-gray-200 rounded bg-white p-2 space-y-1">
                        {exerciseTurmaStudents.map((student) => {
                          const checked = exerciseAllowedStudentIds.includes(student.id);
                          return (
                            <label key={student.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  setExerciseAllowedStudentIds((prev) =>
                                    e.target.checked
                                      ? [...new Set([...prev, student.id])]
                                      : prev.filter((id) => id !== student.id)
                                  );
                                }}
                                className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                              />
                              <span>{student.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Bônus para exercício avulso */}
              {!exerciseForm.exercise_set_id && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h4 className="font-medium text-green-800 flex items-center gap-2 mb-3">
                    <GiftIcon className="w-5 h-5" />
                    Bônus do Exercício Avulso
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Valor do Bônus</label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={exerciseForm.standalone_bonus_value}
                        onChange={e => setExerciseForm({ ...exerciseForm, standalone_bonus_value: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Aplicar em</label>
                      <select
                        value={exerciseForm.standalone_bonus_type}
                        onChange={e => setExerciseForm({ ...exerciseForm, standalone_bonus_type: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="add_to_lower">Menor nota</option>
                        <option value="add_to_prova">Nota da Prova</option>
                        <option value="add_to_pratica">Nota Prática</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tempo (min)</label>
                  <input
                    type="number"
                    min="0"
                    value={exerciseForm.time_limit_minutes}
                    onChange={e => setExerciseForm({ ...exerciseForm, time_limit_minutes: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="0 = sem limite"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Máx. tentativas</label>
                  <input
                    type="number"
                    min="1"
                    value={exerciseForm.max_attempts}
                    onChange={e => setExerciseForm({ ...exerciseForm, max_attempts: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Questões/tent.</label>
                  <input
                    type="number"
                    min="0"
                    value={exerciseForm.questions_per_attempt}
                    onChange={e => setExerciseForm({ ...exerciseForm, questions_per_attempt: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="0 = todas"
                    title="Número de questões por tentativa. 0 = usar todas as questões selecionadas"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disponível de</label>
                  <input
                    type="datetime-local"
                    value={exerciseForm.available_from}
                    onChange={e => setExerciseForm({ ...exerciseForm, available_from: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disponível até</label>
                  <input
                    type="datetime-local"
                    value={exerciseForm.available_until}
                    onChange={e => setExerciseForm({ ...exerciseForm, available_until: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exerciseForm.shuffle_questions}
                    onChange={e => setExerciseForm({ ...exerciseForm, shuffle_questions: e.target.checked })}
                    className="w-4 h-4 text-orange-500 rounded"
                  />
                  <span className="text-sm text-gray-700">Embaralhar questões</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exerciseForm.shuffle_options}
                    onChange={e => setExerciseForm({ ...exerciseForm, shuffle_options: e.target.checked })}
                    className="w-4 h-4 text-orange-500 rounded"
                  />
                  <span className="text-sm text-gray-700">Embaralhar alternativas</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exerciseForm.show_correct_answers}
                    onChange={e => setExerciseForm({ ...exerciseForm, show_correct_answers: e.target.checked })}
                    className="w-4 h-4 text-orange-500 rounded"
                  />
                  <span className="text-sm text-gray-700">Mostrar respostas corretas</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exerciseForm.show_explanation}
                    onChange={e => setExerciseForm({ ...exerciseForm, show_explanation: e.target.checked })}
                    className="w-4 h-4 text-orange-500 rounded"
                  />
                  <span className="text-sm text-gray-700">Mostrar explicações</span>
                </label>
              </div>

              {/* Question Selection */}
              <div className="border border-gray-200 rounded-lg">
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
                  <h4 className="font-medium text-gray-800">
                    Selecionar Questões ({exerciseForm.selected_questions.length} selecionada(s)
                    {exerciseForm.questions_per_attempt > 0 && ` - ${exerciseForm.questions_per_attempt} por tentativa`})
                  </h4>
                  {exerciseEffectiveDisciplinaId && (
                    <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                      {exerciseAvailableQuestions.length} questão(ões) no banco
                      {exerciseQuestionPoolDisciplinaIds.length > 1 && (
                        <span className="block text-amber-800 mt-0.5">
                          ({exerciseQuestionPoolDisciplinaIds.length} disciplinas no pool)
                        </span>
                      )}
                    </span>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
                  {exerciseAvailableQuestions.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">
                      {questions.length === 0 
                        ? 'Nenhuma questão cadastrada. Crie questões primeiro.'
                        : 'Nenhuma questão disponível para a disciplina selecionada.'}
                    </div>
                  ) : (
                    exerciseAvailableQuestions.map(q => (
                        <label key={q.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={exerciseForm.selected_questions.includes(q.id)}
                            onChange={() => toggleQuestionSelection(q.id)}
                            className="w-4 h-4 text-orange-500 rounded mt-1"
                          />
                          <div className="flex-1">
                            <p className="text-sm text-gray-800">{q.question_text}</p>
                            <div className="flex gap-2 mt-1">
                              <span className={`px-1.5 py-0.5 rounded text-xs ${DIFFICULTY_COLORS[q.difficulty]}`}>
                                {DIFFICULTY_LABELS[q.difficulty]}
                              </span>
                              <span className="px-1.5 py-0.5 rounded text-xs bg-gray-100 text-gray-600">
                                {q.points} pt
                              </span>
                            </div>
                          </div>
                        </label>
                      ))
                  )}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50">
              <button
                onClick={() => setShowExerciseForm(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={saveExercise}
                className="px-4 py-2 btn-primary-dynamic text-white rounded-lg"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============= VER QUESTÕES + GABARITO (visão professor) ============= */}
      {showGabaritoModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Questões e gabarito
                </h3>
                {gabaritoExercise && (
                  <p className="text-sm text-gray-600 mt-0.5">{gabaritoExercise.title}</p>
                )}
              </div>
              <button
                type="button"
                onClick={closeGabaritoModal}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6">
              {gabaritoLoading && (
                <div className="flex justify-center py-16">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
                </div>
              )}

              {!gabaritoLoading && gabaritoExercise && (
                <div className="space-y-6">
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                    <p className="font-semibold mb-2">O que o aluno vê na tela</p>
                    <ul className="list-disc list-inside space-y-1 text-blue-800">
                      {gabaritoExercise.instructions ? (
                        <li>
                          <span className="font-medium">Instruções:</span>{' '}
                          {gabaritoExercise.instructions}
                        </li>
                      ) : (
                        <li>Sem texto extra de instruções (só título e questões).</li>
                      )}
                      <li>
                        {gabaritoExercise.shuffle_questions
                          ? 'As questões podem aparecer em ordem aleatória a cada tentativa.'
                          : 'Ordem das questões fixa (como na lista abaixo).'}
                      </li>
                      <li>
                        {gabaritoExercise.shuffle_options
                          ? 'Alternativas de múltipla escolha embaralhadas para o aluno.'
                          : 'Ordem das alternativas como cadastrada no banco.'}
                      </li>
                      <li>
                        {gabaritoExercise.questions_per_attempt && gabaritoExercise.questions_per_attempt > 0
                          ? `Cada tentativa sorteia ${gabaritoExercise.questions_per_attempt} questão(ões) entre as ${gabaritoExercise.questions?.length ?? 0} vinculadas.`
                          : `Todas as ${gabaritoExercise.questions?.length ?? 0} questão(ões) vinculadas entram em cada tentativa.`}
                      </li>
                      <li>
                        Após enviar:{' '}
                        {gabaritoExercise.show_correct_answers
                          ? 'pode ver quais estavam corretas'
                          : 'não vê o gabarito automático'}
                        {gabaritoExercise.show_explanation ? ' e as explicações.' : '.'}
                      </li>
                    </ul>
                  </div>

                  {!gabaritoExercise.questions?.length ? (
                    <p className="text-center text-gray-500 py-8">
                      Nenhuma questão vinculada a este exercício.
                    </p>
                  ) : (
                    [...gabaritoExercise.questions]
                      .sort(
                        (a, b) =>
                          ((a as ExerciseQuestion & { order_index?: number }).order_index ?? 0) -
                          ((b as ExerciseQuestion & { order_index?: number }).order_index ?? 0)
                      )
                      .map((q, idx) => (
                        <div
                          key={q.id}
                          className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
                        >
                          <div className="flex items-start gap-2 mb-2">
                            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-orange-100 text-orange-800 text-sm font-bold flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-gray-900 font-medium whitespace-pre-wrap">
                                {q.question_text}
                              </p>
                              <div className="flex flex-wrap gap-2 mt-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-xs ${DIFFICULTY_COLORS[q.difficulty]}`}
                                >
                                  {DIFFICULTY_LABELS[q.difficulty]}
                                </span>
                                <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                                  {q.question_type === 'multiple_choice' && 'Múltipla escolha'}
                                  {q.question_type === 'true_false' && 'Verdadeiro / Falso'}
                                  {q.question_type === 'essay' && 'Dissertativa'}
                                </span>
                                <span className="px-2 py-0.5 rounded text-xs bg-amber-100 text-amber-800">
                                  {q.points} pt
                                </span>
                              </div>
                            </div>
                          </div>

                          {q.question_type === 'multiple_choice' && Array.isArray(q.options) && q.options.length > 0 && (
                            <div className="ml-10 space-y-2">
                              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Alternativas (gabarito)
                              </p>
                              {q.options.map((opt, i) => {
                                const raw = opt as { text?: string; isCorrect?: boolean; is_correct?: boolean };
                                const isCor = Boolean(raw.isCorrect ?? raw.is_correct);
                                const text = raw.text ?? '';
                                return (
                                <div
                                  key={i}
                                  className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
                                    isCor
                                      ? 'bg-green-50 border border-green-300 text-green-900'
                                      : 'bg-gray-50 border border-gray-100 text-gray-700'
                                  }`}
                                >
                                  {isCor ? (
                                    <CheckIcon className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                                  ) : (
                                    <span className="w-5 h-5 shrink-0" />
                                  )}
                                  <span className="whitespace-pre-wrap">{text}</span>
                                  {isCor && (
                                    <span className="ml-auto text-xs font-semibold text-green-700 shrink-0">
                                      Correta
                                    </span>
                                  )}
                                </div>
                                );
                              })}
                            </div>
                          )}

                          {q.question_type === 'true_false' && (
                            <div className="ml-10 mt-2 rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-900">
                              <span className="font-semibold">Resposta correta: </span>
                              {q.correct_answer === 'true'
                                ? 'Verdadeiro'
                                : q.correct_answer === 'false'
                                  ? 'Falso'
                                  : q.correct_answer || '(não definida)'}
                            </div>
                          )}

                          {q.question_type === 'essay' && (
                            <div className="ml-10 mt-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">
                              <span className="font-semibold">Resposta modelo / comentário: </span>
                              <span className="whitespace-pre-wrap">
                                {q.correct_answer?.trim()
                                  ? q.correct_answer
                                  : '— (correção manual ou sem modelo cadastrado)'}
                              </span>
                            </div>
                          )}

                          {q.explanation?.trim() && (
                            <div className="ml-10 mt-3 text-sm text-gray-600 border-l-2 border-gray-300 pl-3">
                              <span className="font-medium text-gray-700">Explicação: </span>
                              {q.explanation}
                            </div>
                          )}
                        </div>
                      ))
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t bg-gray-50 shrink-0 flex justify-end">
              <button
                type="button"
                onClick={closeGabaritoModal}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
