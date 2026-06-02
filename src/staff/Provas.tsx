import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ExamItem, QuestionItem, DisciplinaItem, CourseItem, TurmaItem, StudentItem } from '../lib/storage';
import { 
  getExams, getStudents,
  upsertExam, deleteExam,
  uid, currentUserHasPermission, logGestaoAuditoria
} from '../lib/storage';
import { getDisciplinas as getSupabaseDisciplinas, getCourses as getSupabaseCourses, getTurmas as getSupabaseTurmas, getAllTurmaExams, upsertTurmaExamSupabase, deleteTurmaExamSupabase, getAllExamQuestions, upsertExamQuestion, deleteExamQuestion, getAttemptsForExam, getAttemptById, getExamQuestionsByIds, getStudents as getStudentsFromSupabase, getEnrollmentsByTurma, getGrades, upsertGrade, deleteGrade, getTurmaExamAllowedStudentIds, replaceTurmaExamAllowedStudents, getEnrollmentStatuses, uploadExamQuestionImage, MAX_QUESTION_IMAGE_SIZE_MB, type StudentAttemptRow, type ExamQuestionRow, type GradeItem, type StudentEnrollment, type TurmaExamRow } from '../lib/supabaseService';
import { buildEnrollmentStatusNameMap, filterEnrollmentsForManualProvaGrade, resolveNotasLaunchAllowedStatusIds } from '../lib/enrollmentLaunchFilter';
import Modal from '../components/Modal';
import { normalizeDisciplinaNameKey } from '../lib/disciplinaNameNormalize';

type Tab = 'exams' | 'questions' | 'turma-exams' | 'grades' | 'manual-grade';

// Novo tipo para prova da turma
type TurmaExamItem = {
  id: string;
  turmaId: string;
  examTitle: string;
  disciplinaId: string;
  /** Pool de disciplinas para contagem do banco (homônimos em outros cursos). */
  questionPoolDisciplinaIds?: string[] | null;
  questionCount: number;
  maxAttempts: number;
  /** Total de envios/tentativas já registrados em `student_exam_attempts` para esta prova. */
  registeredAttemptsCount: number;
  totalPoints: number;
  duration: number; // em minutos
  startDate: number;
  endDate: number;
  status: 'agendada' | 'em-andamento' | 'finalizada';
  createdAt: number;
};

// Novo tipo para resposta do aluno (reservado para futura funcionalidade)
// type StudentAnswerItem = {
//   id: string;
//   turmaExamId: string;
//   studentId: string;
//   questionId: string;
//   answer: string | number;
//   isCorrect: boolean;
//   points: number;
//   answeredAt: number;
// };

// Novo tipo para nota final do aluno
type StudentGradeItem = {
  id: string;
  turmaExamId: string;
  studentId: string;
  totalPoints: number;
  earnedPoints: number;
  grade: number; // 0-10
  status: 'em-andamento' | 'finalizada';
  startedAt: number;
  finishedAt?: number;
};

function computeTurmaExamStatusFromRow(r: TurmaExamRow): 'agendada' | 'em-andamento' | 'finalizada' {
  const now = Date.now();
  const start = new Date(r.available_from).getTime();
  const end = new Date(r.available_until).getTime();
  if (now < start) return 'agendada';
  if (now > end) return 'finalizada';
  return 'em-andamento';
}

async function buildTurmaExamListAndGrades(rows: TurmaExamRow[]): Promise<{ items: TurmaExamItem[]; grades: StudentGradeItem[] }> {
  const items: TurmaExamItem[] = [];
  const grades: StudentGradeItem[] = [];
  for (const r of rows) {
    const attempts = await getAttemptsForExam(r.id);
    const totalQ = r.total_questions || 10;
    items.push({
      id: r.id,
      turmaId: r.turma_id,
      examTitle: r.title,
      disciplinaId: r.disciplina_id,
      questionPoolDisciplinaIds: r.question_pool_disciplina_ids,
      questionCount: r.total_questions,
      maxAttempts: r.max_attempts ?? 3,
      registeredAttemptsCount: attempts.length,
      totalPoints: r.total_questions * 10,
      duration: r.duration_minutes,
      startDate: new Date(r.available_from).getTime(),
      endDate: new Date(r.available_until).getTime(),
      status: computeTurmaExamStatusFromRow(r),
      createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
    });
    for (const a of attempts) {
      grades.push({
        id: a.id,
        turmaExamId: r.id,
        studentId: a.student_id,
        totalPoints: totalQ,
        earnedPoints: a.score,
        grade: totalQ > 0 ? (a.score / totalQ) * 10 : 0,
        status: 'finalizada',
        startedAt: new Date(a.completed_at).getTime(),
        finishedAt: new Date(a.completed_at).getTime(),
      });
    }
  }
  return { items, grades };
}

function toDateTimeLocalValue(value?: number | string | Date | null): string {
  if (value === null || value === undefined || value === '') return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export default function ProvasGestao() {
  const [activeTab, setActiveTab] = useState<Tab>('exams');
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [turmaExams, setTurmaExams] = useState<TurmaExamItem[]>([]);
  const [studentGrades, setStudentGrades] = useState<StudentGradeItem[]>([]);
  const [verNotasModalExam, setVerNotasModalExam] = useState<TurmaExamItem | null>(null);
  const [verNotasAttempts, setVerNotasAttempts] = useState<StudentAttemptRow[]>([]);
  const [verNotasLoading, setVerNotasLoading] = useState(false);
  const [verRespostasGrade, setVerRespostasGrade] = useState<StudentGradeItem | null>(null);
  const [verRespostasAttempt, setVerRespostasAttempt] = useState<StudentAttemptRow | null>(null);
  const [verRespostasQuestions, setVerRespostasQuestions] = useState<ExamQuestionRow[]>([]);
  const [verRespostasLoading, setVerRespostasLoading] = useState(false);
  
  const canDeleteExams = currentUserHasPermission('delete_exams');
  const [loadingData, setLoadingData] = useState(true);
  const [filterText, setFilterText] = useState('');

  // Lançar nota manual
  const [manualGradeCourseId, setManualGradeCourseId] = useState('');
  const [manualGradeTurmaId, setManualGradeTurmaId] = useState('');
  const [manualGradeDisciplinaId, setManualGradeDisciplinaId] = useState('');
  const [manualGradeInputs, setManualGradeInputs] = useState<Record<string, string>>({});
  const [manualGradeSaving, setManualGradeSaving] = useState(false);
  const [savedGrades, setSavedGrades] = useState<GradeItem[]>([]);
  const [manualGradeEnrollments, setManualGradeEnrollments] = useState<StudentEnrollment[]>([]);
  const [manualGradeLaunchAllowedStatusIds, setManualGradeLaunchAllowedStatusIds] = useState<Set<string>>(new Set());
  const [manualGradeStatusIdToName, setManualGradeStatusIdToName] = useState<Map<string, string>>(new Map());
  const [supabaseGrades, setSupabaseGrades] = useState<GradeItem[]>([]);
  const [gradeFilterCourseId, setGradeFilterCourseId] = useState('');
  const [gradeFilterTurmaId, setGradeFilterTurmaId] = useState('');
  const [gradeFilterDisciplinaId, setGradeFilterDisciplinaId] = useState('');
  const [gradeFilterStudentId, setGradeFilterStudentId] = useState('');
  const [turmaExamFilterStatus, setTurmaExamFilterStatus] = useState<'agendada' | 'em-andamento' | 'finalizada' | null>(null);
  const [gradeStatsFilter, setGradeStatsFilter] = useState<'approved' | 'below_avg' | 'recovery' | 'reproved' | null>(null);
  const [questionFilterDisciplina, setQuestionFilterDisciplina] = useState('');
  const [questionFilterCourse, setQuestionFilterCourse] = useState('');
  const [turmaExamAllowedStudentIds, setTurmaExamAllowedStudentIds] = useState<string[]>([]);
  const [turmaExamEnrollments, setTurmaExamEnrollments] = useState<StudentEnrollment[]>([]);

  // Forms
  const [showExamForm, setShowExamForm] = useState(false);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [showTurmaExamForm, setShowTurmaExamForm] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamItem | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [editingTurmaExam, setEditingTurmaExam] = useState<TurmaExamItem | null>(null);

  // Exam form data
  const [examFormData, setExamFormData] = useState({
    title: '',
    description: '',
    disciplinaId: '',
    courseId: '',
    duration: '60',
    startDate: '',
    endDate: '',
    maxAttempts: '3',
    examValue: '10', // Novo campo: valor/peso da prova
    shuffleQuestions: true,
    selectedQuestions: [] as string[]
  });

  // Question form data
  const [questionFormData, setQuestionFormData] = useState({
    disciplinaId: '',
    courseId: '',
    question: '',
    type: 'multiple' as 'multiple' | 'essay' | 'truefalse',
    options: ['', '', '', ''],
    correctAnswer: '',
    points: '1',
    difficulty: 'medio' as 'facil' | 'medio' | 'dificil',
    imageUrl: '' as string,
  });
  const [questionImageUploading, setQuestionImageUploading] = useState(false);

  // Turma exam form data (filtro cascata: Curso → Disciplina → Turma)
  const [turmaExamFormData, setTurmaExamFormData] = useState({
    courseId: '',
    turmaId: '',
    examTitle: '',
    disciplinaId: '',
    questionCount: '10',
    maxAttempts: '1',
    duration: '60',
    startDate: '',
    endDate: ''
  });
  /** Incluir no banco questões de disciplinas com o mesmo nome em outros cursos (escolha de cursos abaixo). */
  const [turmaExamSharePoolByName, setTurmaExamSharePoolByName] = useState(false);
  const [turmaExamSharePoolCourseIds, setTurmaExamSharePoolCourseIds] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    try {
      // Disciplinas, cursos e turmas vêm do Supabase (cadastros reais)
      const [disciplinasData, coursesData, turmasData] = await Promise.all([
        getSupabaseDisciplinas(),
        getSupabaseCourses(),
        getSupabaseTurmas()
      ]);
      // Mapear para o formato esperado pelo componente (courseId, status ativo/ativa)
      setDisciplinas(disciplinasData.map((d) => ({
        id: d.id,
        name: d.name,
        courseId: d.course_id ?? undefined,
        status: (d.status === 'ativa' ? 'ativa' : 'inativa') as 'ativa' | 'inativa',
        description: undefined,
        hours: undefined,
        semester: undefined,
        createdAt: Date.now()
      })));
      setCourses(coursesData.map((c: { id: string; name: string; status: string }) => ({
        id: c.id,
        name: c.name,
        status: (c.status === 'active' ? 'ativo' : 'inativo') as 'ativo' | 'inativo',
        description: undefined,
        duration: undefined,
        createdAt: Date.now()
      })));
      setTurmas(turmasData.map((t: { id: string; name: string; course_id?: string; disciplina_id?: string; disciplina_ids?: string[]; status: string }) => ({
        id: t.id,
        name: t.name,
        courseId: t.course_id || '',
        disciplinaId: t.disciplina_id || '',
        disciplinaIds: Array.isArray(t.disciplina_ids) ? t.disciplina_ids : (t.disciplina_id ? [t.disciplina_id] : []),
        status: (t.status === 'ativa' ? 'ativa' : t.status === 'concluida' ? 'finalizada' : 'inativa') as 'ativa' | 'inativa' | 'finalizada',
        teacherId: undefined,
        startDate: Date.now(),
        endDate: undefined,
        maxStudents: undefined,
        schedule: undefined,
        studentIds: [],
        createdAt: Date.now()
      })));
    } catch (e) {
      console.error('Erro ao carregar disciplinas/cursos/turmas:', e);
    }
    setExams(getExams());
    try {
      const questionsData = await getAllExamQuestions();
      setQuestions(questionsData as QuestionItem[]);
    } catch (e) {
      console.error('Erro ao carregar questões:', e);
    }
    try {
      const studentsData = await getStudentsFromSupabase();
      setStudents(studentsData as StudentItem[]);
    } catch (e) {
      setStudents(getStudents());
    }
    try {
      const rows = await getAllTurmaExams();
      const { items, grades } = await buildTurmaExamListAndGrades(rows);
      setTurmaExams(items);
      setStudentGrades(grades);
    } catch (e) {
      console.error('Erro ao carregar provas por turma:', e);
    }
    try {
      const allGrades = await getGrades();
      setSupabaseGrades(allGrades || []);
    } catch (e) {
      console.error('Erro ao carregar notas manuais:', e);
    }
    try {
      const enrollmentStatuses = await getEnrollmentStatuses();
      const { ids: allowedIds } = resolveNotasLaunchAllowedStatusIds(enrollmentStatuses);
      setManualGradeLaunchAllowedStatusIds(allowedIds);
      setManualGradeStatusIdToName(buildEnrollmentStatusNameMap(enrollmentStatuses));
    } catch (e) {
      console.error('Erro ao carregar status de matrícula:', e);
    }
    setLoadingData(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Carregar alunos da turma e notas existentes para o lançamento manual
  useEffect(() => {
    if (activeTab !== 'manual-grade' || !manualGradeTurmaId || !manualGradeDisciplinaId) return;
    let cancelled = false;
    (async () => {
      const allGrades = await getGrades();
      const byDisciplina = (allGrades || []).filter((g: GradeItem) => g.disciplina_id === manualGradeDisciplinaId);
      setSavedGrades(byDisciplina);
      const enrollments = await getEnrollmentsByTurma(manualGradeTurmaId);
      const filtered = filterEnrollmentsForManualProvaGrade(enrollments, {
        disciplinaId: manualGradeDisciplinaId,
        courseId: manualGradeCourseId,
        turmaId: manualGradeTurmaId,
        statusIdToName: manualGradeStatusIdToName,
        allowedStatusIds: manualGradeLaunchAllowedStatusIds,
      });
      if (!cancelled) setManualGradeEnrollments(filtered);
      const studentIds = enrollments.map((e) => e.student_id);
      const prefill: Record<string, string> = {};
      for (const g of byDisciplina) {
        const sid = g.student_id;
        if (sid && g.score != null) {
          const student = students.find((s: StudentItem & { user_id?: string }) => (s as { user_id?: string }).user_id === sid || s.id === sid);
          if (student && studentIds.includes(student.id)) prefill[student.id] = String(g.score);
        }
      }
      if (!cancelled) setManualGradeInputs(prefill);
    })();
    return () => { cancelled = true; };
  }, [
    activeTab,
    manualGradeTurmaId,
    manualGradeDisciplinaId,
    manualGradeCourseId,
    students.length,
    manualGradeLaunchAllowedStatusIds,
    manualGradeStatusIdToName,
  ]);

  // Carregar matrículas da turma ao selecionar turma (para listar alunos no lançamento manual)
  useEffect(() => {
    if (activeTab !== 'manual-grade' || !manualGradeTurmaId) return;
    let cancelled = false;
    getEnrollmentsByTurma(manualGradeTurmaId).then((e) => {
      const filtered = manualGradeDisciplinaId
        ? filterEnrollmentsForManualProvaGrade(e, {
            disciplinaId: manualGradeDisciplinaId,
            courseId: manualGradeCourseId,
            turmaId: manualGradeTurmaId,
            statusIdToName: manualGradeStatusIdToName,
            allowedStatusIds: manualGradeLaunchAllowedStatusIds,
          })
        : e;
      if (!cancelled) setManualGradeEnrollments(filtered);
    });
    return () => { cancelled = true; };
  }, [
    activeTab,
    manualGradeTurmaId,
    manualGradeDisciplinaId,
    manualGradeCourseId,
    manualGradeLaunchAllowedStatusIds,
    manualGradeStatusIdToName,
  ]);

  // Carregar alunos da turma para liberação individual da prova por turma.
  useEffect(() => {
    if (!showTurmaExamForm || !turmaExamFormData.turmaId) {
      setTurmaExamEnrollments([]);
      return;
    }
    let cancelled = false;
    getEnrollmentsByTurma(turmaExamFormData.turmaId).then((rows) => {
      if (!cancelled) setTurmaExamEnrollments(rows);
    });
    return () => { cancelled = true; };
  }, [showTurmaExamForm, turmaExamFormData.turmaId]);

  useEffect(() => {
    if (!turmaExamFormData.turmaId) return;
    const validIds = new Set(turmaExamEnrollments.map((e) => e.student_id));
    setTurmaExamAllowedStudentIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [turmaExamFormData.turmaId, turmaExamEnrollments]);

  const openVerNotasModal = async (turmaExam: TurmaExamItem) => {
    setVerNotasModalExam(turmaExam);
    setVerNotasLoading(true);
    setVerNotasAttempts([]);
    try {
      const attempts = await getAttemptsForExam(turmaExam.id);
      setVerNotasAttempts(attempts);
    } catch (e) {
      console.error('Erro ao carregar notas da prova:', e);
    } finally {
      setVerNotasLoading(false);
    }
  };

  // Função reservada para futura funcionalidade
  // const saveStudentGrades = (data: StudentGradeItem[]) => {
  //   localStorage.setItem('student_grades', JSON.stringify(data));
  //   setStudentGrades(data);
  // };

  // Função para calcular e selecionar questões inteligentemente
  const generateQuestionSelection = (disciplinaId: string, maxAttempts: number, examValue: number, shuffleQuestions: boolean) => {
    // Busca todas as questões da disciplina
    const availableQuestions = questions.filter(q => q.disciplinaId === disciplinaId);
    
    if (availableQuestions.length === 0) {
      alert('Nenhuma questão encontrada para esta disciplina!');
      return [];
    }

    // Calcula quantas questões precisamos no total para todas as tentativas
    const questionsPerAttempt = Math.min(examValue, availableQuestions.length);
    const totalQuestionsNeeded = questionsPerAttempt * maxAttempts;

    if (totalQuestionsNeeded > availableQuestions.length) {
      alert(`Atenção: Você precisa de ${totalQuestionsNeeded} questões (${questionsPerAttempt} por tentativa × ${maxAttempts} tentativas), mas só há ${availableQuestions.length} questões disponíveis na disciplina. 

Algumas questões podem se repetir entre tentativas.`);
    }

    // Se embaralhar está ativo, ordena aleatoriamente
    let questionPool = [...availableQuestions];
    if (shuffleQuestions) {
      questionPool = questionPool.sort(() => Math.random() - 0.5);
    }

    // Para esta prova, seleciona apenas as questões da primeira tentativa
    const selectedQuestions = questionPool.slice(0, questionsPerAttempt).map(q => q.id);
    
    return selectedQuestions;
  };

  // Exam functions
  const handleExamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!examFormData.title.trim() || !examFormData.disciplinaId) {
      alert('Título e disciplina são obrigatórios!');
      return;
    }

    if (!examFormData.startDate || !examFormData.endDate) {
      alert('Datas de início e fim são obrigatórias!');
      return;
    }

    const examValue = parseInt(examFormData.examValue);
    const maxAttempts = parseInt(examFormData.maxAttempts);

    // Gera seleção inteligente de questões
    const selectedQuestions = generateQuestionSelection(
      examFormData.disciplinaId, 
      maxAttempts, 
      examValue, 
      examFormData.shuffleQuestions
    );

    const exam: ExamItem = {
      id: editingExam?.id || uid('exam'),
      title: examFormData.title.trim(),
      description: examFormData.description.trim() || undefined,
      disciplinaId: examFormData.disciplinaId,
      courseId: examFormData.courseId,
      questions: selectedQuestions,
      duration: parseInt(examFormData.duration),
      startDate: new Date(examFormData.startDate).getTime(),
      endDate: new Date(examFormData.endDate).getTime(),
      status: 'rascunho',
      maxAttempts: maxAttempts,
      examValue: examValue, // Novo campo
      shuffleQuestions: examFormData.shuffleQuestions,
      createdAt: editingExam?.createdAt || Date.now()
    };

    upsertExam(exam);
    logGestaoAuditoria(
      editingExam ? 'Edição' : 'Criação',
      'Provas',
      `${editingExam ? 'Alterou' : 'Criou'} prova (modelo) "${exam.title}" · disciplina: ${getDisciplinaNameById(exam.disciplinaId)}`
    );
    loadData();
    resetExamForm();
  };

  const resetExamForm = () => {
    setExamFormData({
      title: '',
      description: '',
      disciplinaId: '',
      courseId: '',
      duration: '60',
      startDate: '',
      endDate: '',
      maxAttempts: '3',
      examValue: '10',
      shuffleQuestions: true,
      selectedQuestions: []
    });
    setEditingExam(null);
    setShowExamForm(false);
  };

  // Question functions (Banco de Questões no Supabase)
  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!questionFormData.question.trim() || !questionFormData.disciplinaId) {
      alert('Pergunta e disciplina são obrigatórios!');
      return;
    }

    if (questionFormData.type === 'multiple' && (!questionFormData.correctAnswer || questionFormData.options.some(opt => !opt.trim()))) {
      alert('Para questões múltipla escolha, todas as alternativas e a resposta correta são obrigatórias!');
      return;
    }

    if (questionFormData.type === 'truefalse' && !questionFormData.correctAnswer) {
      alert('Para questões verdadeiro/falso, a resposta correta é obrigatória!');
      return;
    }

    const question: QuestionItem = {
      id: editingQuestion?.id || uid('question'),
      disciplinaId: questionFormData.disciplinaId,
      courseId: questionFormData.courseId,
      question: questionFormData.question.trim(),
      type: questionFormData.type,
      options: questionFormData.type === 'multiple' ? questionFormData.options : undefined,
      correctAnswer: questionFormData.correctAnswer,
      points: parseFloat(questionFormData.points),
      difficulty: questionFormData.difficulty,
      createdAt: editingQuestion?.createdAt || Date.now(),
      imageUrl: questionFormData.imageUrl?.trim() ? questionFormData.imageUrl.trim() : null,
    };

    const saved = await upsertExamQuestion(question as import('../lib/supabaseService').QuestionItemForExam);
    if (saved) {
      logGestaoAuditoria(
        editingQuestion ? 'Edição' : 'Criação',
        'Provas — questões',
        `${editingQuestion ? 'Alterou' : 'Cadastrou'} questão (${getTypeLabel(question.type)}) · ${getDisciplinaNameById(question.disciplinaId)}`
      );
      loadData();
      resetQuestionForm();
    } else {
      alert('Erro ao salvar questão. Tente novamente.');
    }
  };

  const resetQuestionForm = () => {
    setQuestionFormData({
      disciplinaId: '',
      courseId: '',
      question: '',
      type: 'multiple',
      options: ['', '', '', ''],
      correctAnswer: '',
      points: '1',
      difficulty: 'medio',
      imageUrl: '',
    });
    setEditingQuestion(null);
    setShowQuestionForm(false);
    setQuestionImageUploading(false);
  };

  const handleQuestionImageUpload = async (file: File) => {
    setQuestionImageUploading(true);
    try {
      const url = await uploadExamQuestionImage(file);
      setQuestionFormData((prev) => ({ ...prev, imageUrl: url }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao enviar a imagem.';
      alert(msg);
    } finally {
      setQuestionImageUploading(false);
    }
  };

  // Turma Exam functions
  // Filtro cascata para o modal Nova Prova da Turma: Curso → Disciplina → Turma
  const turmasComDisciplinaIds = turmas as (TurmaItem & { disciplinaIds?: string[] })[];
  const filteredTurmasForExam = useMemo(() => {
    if (!turmaExamFormData.courseId) return [];
    const byCourse = turmas.filter((t) => t.courseId === turmaExamFormData.courseId);
    if (!turmaExamFormData.disciplinaId) return byCourse;
    return byCourse.filter((t) => {
      const ids = (t as TurmaItem & { disciplinaIds?: string[] }).disciplinaIds ?? (t.disciplinaId ? [t.disciplinaId] : []);
      return ids.includes(turmaExamFormData.disciplinaId);
    });
  }, [turmaExamFormData.courseId, turmaExamFormData.disciplinaId, turmas]);

  const filteredDisciplinasForExam = useMemo(() => {
    if (!turmaExamFormData.courseId) return [];
    let list = disciplinas.filter((d) => d.courseId === turmaExamFormData.courseId);
    if (turmaExamFormData.turmaId) {
      const turma = turmasComDisciplinaIds.find((t) => t.id === turmaExamFormData.turmaId);
      const ids = turma?.disciplinaIds ?? (turma?.disciplinaId ? [turma.disciplinaId] : []);
      if (ids.length) list = list.filter((d) => ids.includes(d.id));
    }
    return list;
  }, [turmaExamFormData.courseId, turmaExamFormData.turmaId, disciplinas, turmasComDisciplinaIds]);

  const turmaExamNamesakeOtherCourses = useMemo(() => {
    const sel = disciplinas.find((d) => d.id === turmaExamFormData.disciplinaId);
    if (!sel?.courseId) return [] as { courseId: string; courseName: string; disciplinaId: string }[];
    const key = normalizeDisciplinaNameKey(sel.name);
    const map = new Map<string, { courseId: string; courseName: string; disciplinaId: string }>();
    for (const d of disciplinas) {
      if (d.id === sel.id) continue;
      if (!d.courseId || d.courseId === sel.courseId) continue;
      if (normalizeDisciplinaNameKey(d.name) !== key) continue;
      if (!map.has(d.courseId)) {
        map.set(d.courseId, {
          courseId: d.courseId,
          courseName: courses.find((c) => c.id === d.courseId)?.name ?? d.courseId,
          disciplinaId: d.id
        });
      }
    }
    return [...map.values()];
  }, [disciplinas, courses, turmaExamFormData.disciplinaId]);

  const turmaExamQuestionPoolDisciplinaIds = useMemo(() => {
    const selId = turmaExamFormData.disciplinaId;
    if (!selId) return [] as string[];
    if (!turmaExamSharePoolByName || turmaExamSharePoolCourseIds.length === 0) return [selId];
    const extra = turmaExamNamesakeOtherCourses
      .filter((x) => turmaExamSharePoolCourseIds.includes(x.courseId))
      .map((x) => x.disciplinaId);
    return [...new Set([selId, ...extra])];
  }, [
    turmaExamFormData.disciplinaId,
    turmaExamSharePoolByName,
    turmaExamSharePoolCourseIds,
    turmaExamNamesakeOtherCourses
  ]);

  const turmaExamPoolDisciplinaIdSet = useMemo(
    () => new Set(turmaExamQuestionPoolDisciplinaIds),
    [turmaExamQuestionPoolDisciplinaIds]
  );

  const turmaExamStudents = useMemo(() => {
    if (!turmaExamFormData.turmaId) return [] as StudentItem[];
    const ids = new Set(turmaExamEnrollments.map((e) => e.student_id));
    return students.filter((s) => ids.has(s.id));
  }, [turmaExamFormData.turmaId, turmaExamEnrollments, students]);

  const turmaExamAvailableQuestions = useMemo(
    () => questions.filter((q) => turmaExamPoolDisciplinaIdSet.has(q.disciplinaId)).length,
    [questions, turmaExamPoolDisciplinaIdSet]
  );

  const turmaExamQuestionCountNum = Math.max(1, parseInt(turmaExamFormData.questionCount || '1', 10) || 1);
  const turmaExamSelectedAttemptsNum = Math.max(1, parseInt(turmaExamFormData.maxAttempts || '1', 10) || 1);
  const turmaExamMaxPossibleAttempts = Math.max(
    1,
    Math.floor(turmaExamAvailableQuestions / turmaExamQuestionCountNum) || 1
  );

  const handleTurmaExamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!turmaExamFormData.courseId || !turmaExamFormData.examTitle.trim() || !turmaExamFormData.turmaId || !turmaExamFormData.disciplinaId) {
      alert('Curso, título, turma e disciplina são obrigatórios!');
      return;
    }

    if (!turmaExamFormData.startDate || !turmaExamFormData.endDate) {
      alert('Datas de início e fim são obrigatórias!');
      return;
    }

    const questionCount = parseInt(turmaExamFormData.questionCount);
    const availableQuestions = questions.filter((q) => turmaExamPoolDisciplinaIdSet.has(q.disciplinaId));
    const maxAttempts = Math.max(1, parseInt(turmaExamFormData.maxAttempts || '1', 10) || 1);

    if (availableQuestions.length < questionCount) {
      alert(`Não há questões suficientes! Disponível: ${availableQuestions.length}, Solicitado: ${questionCount}`);
      return;
    }
    const maxPossibleAttempts = Math.max(1, Math.floor(availableQuestions.length / Math.max(1, questionCount)) || 1);
    if (maxAttempts > maxPossibleAttempts) {
      alert(`Tentativas acima do permitido para o banco de questões.\nDisponível: ${availableQuestions.length} questões\nQuestões por tentativa: ${questionCount}\nMáximo de tentativas possível: ${maxPossibleAttempts}`);
      return;
    }

    const startDate = new Date(turmaExamFormData.startDate);
    const endDate = new Date(turmaExamFormData.endDate);
    const availableFrom = startDate.toISOString();
    const availableUntil = endDate.toISOString();

    const saved = await upsertTurmaExamSupabase({
      id: editingTurmaExam?.id,
      title: turmaExamFormData.examTitle.trim(),
      turma_id: turmaExamFormData.turmaId,
      disciplina_id: turmaExamFormData.disciplinaId,
      question_pool_disciplina_ids:
        turmaExamQuestionPoolDisciplinaIds.length > 1 ? turmaExamQuestionPoolDisciplinaIds : null,
      total_questions: questionCount,
      max_attempts: maxAttempts,
      duration_minutes: parseInt(turmaExamFormData.duration),
      available_from: availableFrom,
      available_until: availableUntil,
      is_active: true
    });

    if (!saved) {
      alert('Erro ao salvar prova da turma. Tente novamente.');
      return;
    }

    const turmaEnrollmentStudentIds = new Set(turmaExamEnrollments.map((e) => e.student_id));
    const normalizedAllowed = [...new Set(turmaExamAllowedStudentIds.filter((id) => turmaEnrollmentStudentIds.has(id)))];
    const allowedResult = await replaceTurmaExamAllowedStudents(saved.id, normalizedAllowed);
    if (!allowedResult.ok) {
      if (allowedResult.missingTable) {
        alert(
          'A prova foi salva, mas a liberação individual não pôde ser gravada: a tabela turma_exam_allowed_students ainda não existe no seu Supabase.\n\n' +
            'Correção: no Dashboard do Supabase → SQL → New query, execute o arquivo do projeto:\n' +
            'supabase-turma-exam-allowed-students.sql\n\n' +
            'Depois disso, abra de novo a prova e salve a lista de alunos.'
        );
      } else {
        alert('Prova salva, mas houve erro ao salvar a liberação individual de alunos.');
      }
    }

    const rows = await getAllTurmaExams();
    const { items, grades } = await buildTurmaExamListAndGrades(rows);
    setTurmaExams(items);
    setStudentGrades(grades);

    const turmaNome = getTurmaNameById(turmaExamFormData.turmaId);
    const wasEditingTurmaExam = Boolean(editingTurmaExam);
    logGestaoAuditoria(
      wasEditingTurmaExam ? 'Edição' : 'Criação',
      'Provas — prova da turma',
      `${wasEditingTurmaExam ? 'Atualizou' : 'Agendou'} "${turmaExamFormData.examTitle.trim()}" · turma ${turmaNome} · ${questionCount} questões${normalizedAllowed.length > 0 ? ` · liberação individual (${normalizedAllowed.length} aluno(s))` : ' · liberada para turma toda'}`
    );
    alert(`Prova da turma ${wasEditingTurmaExam ? 'atualizada' : 'criada'} com sucesso! ${questionCount} questões selecionadas automaticamente.`);
    resetTurmaExamForm();
  };

  const resetTurmaExamForm = () => {
    setTurmaExamFormData({
      courseId: '',
      turmaId: '',
      examTitle: '',
      disciplinaId: '',
      questionCount: '10',
      maxAttempts: '1',
      duration: '60',
      startDate: '',
      endDate: ''
    });
    setTurmaExamSharePoolByName(false);
    setTurmaExamSharePoolCourseIds([]);
    setTurmaExamAllowedStudentIds([]);
    setTurmaExamEnrollments([]);
    setEditingTurmaExam(null);
    setShowTurmaExamForm(false);
  };

  // Função para editar prova
  const handleEditExam = (exam: ExamItem) => {
    setExamFormData({
      title: exam.title,
      description: exam.description || '',
      disciplinaId: exam.disciplinaId,
      courseId: exam.courseId || '',
      duration: exam.duration.toString(),
      startDate: toDateTimeLocalValue(exam.startDate),
      endDate: toDateTimeLocalValue(exam.endDate),
      maxAttempts: exam.maxAttempts?.toString() || '3',
      examValue: exam.examValue?.toString() || '10', // Novo campo
      shuffleQuestions: exam.shuffleQuestions ?? true,
      selectedQuestions: exam.questions || []
    });
    setEditingExam(exam);
    setShowExamForm(true);
  };

  // Função para editar questão (correctAnswer pode ser 0 = alternativa A; 0 || '' daria '' por isso usamos != null)
  const handleEditQuestion = (question: QuestionItem) => {
    const rawCorrect = question.correctAnswer ?? (question as { correct_answer?: number }).correct_answer;
    const correctAnswer = (rawCorrect !== undefined && rawCorrect !== null) ? String(rawCorrect) : '';
    setQuestionFormData({
      disciplinaId: question.disciplinaId,
      courseId: question.courseId || '',
      question: question.question,
      type: question.type,
      options: question.options || ['', '', '', ''],
      correctAnswer,
      points: question.points.toString(),
      difficulty: question.difficulty,
      imageUrl: question.imageUrl ?? '',
    });
    setEditingQuestion(question);
    setShowQuestionForm(true);
  };

  const getDisciplinaNameById = (disciplinaId: string) => {
    return disciplinas.find(d => d.id === disciplinaId)?.name || 'Disciplina não encontrada';
  };

  // Função reservada para futura funcionalidade
  // const getCourseNameById = (courseId?: string) => {
  //   if (!courseId) return '-';
  //   return courses.find(c => c.id === courseId)?.name || 'Curso não encontrado';
  // };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'rascunho': return 'bg-gray-100 text-gray-800';
      case 'publicada': return 'bg-green-100 text-green-800';
      case 'finalizada': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'rascunho': return 'Rascunho';
      case 'publicada': return 'Publicada';
      case 'finalizada': return 'Finalizada';
      default: return status;
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'facil': return 'bg-green-100 text-green-800';
      case 'medio': return 'bg-yellow-100 text-yellow-800';
      case 'dificil': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDifficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case 'facil': return 'Fácil';
      case 'medio': return 'Médio';
      case 'dificil': return 'Difícil';
      default: return difficulty;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'multiple': return 'Múltipla Escolha';
      case 'essay': return 'Dissertativa';
      case 'truefalse': return 'Verdadeiro/Falso';
      default: return type;
    }
  };

  // Helper functions for turma exams and grades
  const getTurmaNameById = (turmaId: string) => {
    const turma = turmas.find(t => t.id === turmaId);
    return turma?.name || 'Turma não encontrada';
  };

  const getTurmaExamStatusColor = (status: string) => {
    switch (status) {
      case 'agendada': return 'bg-yellow-100 text-yellow-800';
      case 'em-andamento': return 'bg-blue-100 text-blue-800';
      case 'finalizada': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getGradeStatusLabel = (status: string) => {
    switch (status) {
      case 'em-andamento': return 'Em Andamento';
      case 'finalizada': return 'Finalizada';
      default: return status;
    }
  };

  const match = (q: string, ...parts: (string | number | undefined)[]) => {
    const s = parts.map(p => String(p ?? '').toLowerCase()).join(' ');
    return s.includes(q.toLowerCase());
  };

  const filteredExams = filterText.trim()
    ? exams.filter(exam => match(filterText, exam.title, exam.description, getDisciplinaNameById(exam.disciplinaId), exam.duration, getStatusLabel(exam.status)))
    : exams;
  const filteredQuestions = filterText.trim()
    ? questions.filter(q => match(filterText, q.question, getDisciplinaNameById(q.disciplinaId), getTypeLabel(q.type), getDifficultyLabel(q.difficulty), q.points))
    : questions;

  const questionStatsByDisciplina = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const d of disciplinas) {
      const count = questions.filter(q => q.disciplinaId === d.id).length;
      if (count > 0) map.set(d.id, { name: d.name, count });
    }
    return Array.from(map.entries()).map(([id, { name, count }]) => ({ disciplinaId: id, disciplinaName: name, count }));
  }, [questions, disciplinas]);

  const questionStatsByCourse = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const c of courses || []) {
      const count = questions.filter(q => {
        const d = disciplinas.find(d => d.id === q.disciplinaId);
        return d?.courseId === c.id;
      }).length;
      if (count > 0) map.set(c.id, { name: c.name, count });
    }
    return Array.from(map.entries()).map(([id, { name, count }]) => ({ courseId: id, courseName: name, count }));
  }, [questions, disciplinas, courses]);

  const displayedQuestions = useMemo(() => {
    let list = filteredQuestions;
    if (questionFilterDisciplina) list = list.filter(q => q.disciplinaId === questionFilterDisciplina);
    if (questionFilterCourse) list = list.filter(q => disciplinas.find(d => d.id === q.disciplinaId)?.courseId === questionFilterCourse);
    return list;
  }, [filteredQuestions, questionFilterDisciplina, questionFilterCourse, disciplinas]);
  const filteredTurmaExams = filterText.trim()
    ? turmaExams.filter((te) =>
        match(
          filterText,
          te.examTitle,
          getTurmaNameById(te.turmaId),
          getDisciplinaNameById(te.disciplinaId),
          te.questionCount,
          te.maxAttempts,
          te.registeredAttemptsCount,
          te.duration,
          te.status,
          new Date(te.startDate).toLocaleDateString('pt-BR')
        )
      )
    : turmaExams;

  const displayedTurmaExams = turmaExamFilterStatus
    ? filteredTurmaExams.filter(te => te.status === turmaExamFilterStatus)
    : filteredTurmaExams;

  const turmaExamStatsData = useMemo(() => {
    const agendadas = filteredTurmaExams.filter(te => te.status === 'agendada').length;
    const emAndamento = filteredTurmaExams.filter(te => te.status === 'em-andamento').length;
    const finalizadas = filteredTurmaExams.filter(te => te.status === 'finalizada').length;
    return {
      total: filteredTurmaExams.length,
      agendadas,
      emAndamento,
      finalizadas
    };
  }, [filteredTurmaExams]);

  const getStudentById = (studentId: string) => students.find(s => s.id === studentId);
  const getStudentByUserIdOrId = (userIdOrId: string) =>
    students.find(s => (s as { user_id?: string }).user_id === userIdOrId || s.id === userIdOrId);
  const getStudentGradeIds = (student: StudentItem & { user_id?: string }) =>
    [student.id, (student as { user_id?: string }).user_id].filter(Boolean) as string[];
  const getTurmaExamById = (turmaExamId: string) => turmaExams.find(te => te.id === turmaExamId);

  // Filtro por seletores (Curso, Turma, Disciplina, Aluno) para Histórico de Notas - deve vir antes de gradeStatsData/displayedStudentGrades
  const gradeBelongsToStudent = (userIdOrStudentId: string, filterStudentId: string) => {
    const gradeStudent = getStudentByUserIdOrId(userIdOrStudentId) || getStudentById(userIdOrStudentId);
    return gradeStudent?.id === filterStudentId;
  };

  const gradesFilteredBySelectorsProva = studentGrades.filter((grade) => {
    const te = getTurmaExamById(grade.turmaExamId);
    const turma = te ? turmas.find((t) => t.id === te.turmaId) : null;
    if (gradeFilterCourseId && (!turma || turma.courseId !== gradeFilterCourseId)) return false;
    if (gradeFilterTurmaId && (!te || te.turmaId !== gradeFilterTurmaId)) return false;
    if (gradeFilterDisciplinaId && (!te || te.disciplinaId !== gradeFilterDisciplinaId)) return false;
    if (gradeFilterStudentId && !gradeBelongsToStudent(grade.studentId, gradeFilterStudentId)) return false;
    return true;
  });

  const gradesFilteredBySelectorsManual = supabaseGrades.filter((g) => {
    if (gradeFilterCourseId && g.course_id !== gradeFilterCourseId) return false;
    if (gradeFilterDisciplinaId && g.disciplina_id !== gradeFilterDisciplinaId) return false;
    if (gradeFilterStudentId && !gradeBelongsToStudent(g.student_id || '', gradeFilterStudentId)) return false;
    return true;
  });

  const filteredStudentGrades = filterText.trim()
    ? gradesFilteredBySelectorsProva.filter(grade => {
        const student = getStudentById(grade.studentId);
        const te = getTurmaExamById(grade.turmaExamId);
        return match(filterText, student?.name, te?.examTitle, te ? getTurmaNameById(te.turmaId) : '', grade.grade, grade.earnedPoints, grade.totalPoints, getGradeStatusLabel(grade.status), new Date(grade.startedAt).toLocaleDateString('pt-BR'));
      })
    : gradesFilteredBySelectorsProva;

  const filteredManualGrades = filterText.trim()
    ? gradesFilteredBySelectorsManual.filter((g) => {
        const student = getStudentByUserIdOrId(g.student_id || '');
        const courseName = g.course_id && courses.find((c) => c.id === g.course_id)?.name;
        const discName = g.disciplina_id && disciplinas.find((d) => d.id === g.disciplina_id)?.name;
        return match(filterText, student?.name, courseName, discName, g.score, g.status, g.graded_at || g.created_at);
      })
    : gradesFilteredBySelectorsManual;

  const gradeStatsData = useMemo(() => {
    const MEDIA = 7;
    const RECUPERACAO_MIN = 5;
    let aprovadosProva = 0;
    let abaixoMediaProva = 0;
    let recuperacaoProva = 0;
    let reprovadosProva = 0;
    let aprovadosManual = 0;
    let abaixoMediaManual = 0;
    let recuperacaoManual = 0;
    let reprovadosManual = 0;
    for (const g of gradesFilteredBySelectorsProva) {
      if (g.grade >= MEDIA) aprovadosProva++;
      else abaixoMediaProva++;
      if (g.grade >= RECUPERACAO_MIN && g.grade < MEDIA) recuperacaoProva++;
      else if (g.grade < RECUPERACAO_MIN) reprovadosProva++;
    }
    for (const g of gradesFilteredBySelectorsManual) {
      const s = g.score ?? 0;
      if (s >= MEDIA) aprovadosManual++;
      else abaixoMediaManual++;
      if (s >= RECUPERACAO_MIN && s < MEDIA) recuperacaoManual++;
      else if (s < RECUPERACAO_MIN) reprovadosManual++;
    }
    return {
      totalProva: gradesFilteredBySelectorsProva.length,
      totalManual: gradesFilteredBySelectorsManual.length,
      total: gradesFilteredBySelectorsProva.length + gradesFilteredBySelectorsManual.length,
      aprovados: aprovadosProva + aprovadosManual,
      abaixoMedia: abaixoMediaProva + abaixoMediaManual,
      recuperacao: recuperacaoProva + recuperacaoManual,
      reprovados: reprovadosProva + reprovadosManual
    };
  }, [gradesFilteredBySelectorsProva, gradesFilteredBySelectorsManual]);

  const handleDeleteManualGrade = async (grade: GradeItem) => {
    if (!grade.id) return;
    const studentName = getStudentByUserIdOrId(grade.student_id || '')?.name || 'aluno';
    const disciplinaName = (grade.disciplina_id && disciplinas.find((d) => d.id === grade.disciplina_id)?.name) || 'disciplina';
    const ok = confirm(`Excluir este lançamento manual?\n\nAluno: ${studentName}\nDisciplina: ${disciplinaName}`);
    if (!ok) return;

    try {
      const deleted = await deleteGrade(grade.id);
      if (!deleted) {
        alert('Não foi possível excluir a nota.');
        return;
      }
      const allGrades = await getGrades();
      setSupabaseGrades(allGrades || []);
      if (manualGradeDisciplinaId) {
        setSavedGrades((allGrades || []).filter((g: GradeItem) => g.disciplina_id === manualGradeDisciplinaId));
      }
      logGestaoAuditoria(
        'Exclusão',
        'Provas — notas manuais',
        `Excluiu nota manual · aluno ${studentName} · ${disciplinaName}`
      );
      alert('Lançamento manual excluído com sucesso.');
    } catch (e) {
      console.error(e);
      alert('Erro ao excluir lançamento manual.');
    }
  };

  const gradeMatchesFilter = (grade: number | null | undefined, filter: typeof gradeStatsFilter): boolean => {
    if (!filter) return true;
    const g = grade ?? 0;
    switch (filter) {
      case 'approved': return g >= 7;
      case 'below_avg': return g < 7;
      case 'recovery': return g >= 5 && g < 7;
      case 'reproved': return g < 5;
      default: return true;
    }
  };

  const displayedStudentGrades = useMemo(() => {
    if (!gradeStatsFilter) return filteredStudentGrades;
    return filteredStudentGrades.filter(g => gradeMatchesFilter(g.grade, gradeStatsFilter));
  }, [filteredStudentGrades, gradeStatsFilter]);

  const displayedManualGrades = useMemo(() => {
    if (!gradeStatsFilter) return filteredManualGrades;
    return filteredManualGrades.filter(g => gradeMatchesFilter(g.score, gradeStatsFilter));
  }, [filteredManualGrades, gradeStatsFilter]);

  const getTurmaExamStatusLabel = (status: string) => {
    switch (status) {
      case 'agendada': return 'Agendada';
      case 'em-andamento': return 'Em Andamento';
      case 'finalizada': return 'Finalizada';
      default: return status;
    }
  };

  const getGradeColor = (grade: number) => {
    if (grade >= 7) return 'bg-green-100 text-green-800';
    if (grade >= 5) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const getGradeStatusColor = (status: string) => {
    switch (status) {
      case 'em-andamento': return 'bg-blue-100 text-blue-800';
      case 'finalizada': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Função para verificar se há questões suficientes
  const getQuestionBankStatus = (
    disciplinaId: string,
    examValue: number,
    maxAttempts: number,
    poolDisciplinaIds?: string[] | null
  ) => {
    const pool = poolDisciplinaIds?.length ? poolDisciplinaIds : [disciplinaId];
    const set = new Set(pool);
    const availableQuestions = questions.filter((q) => set.has(q.disciplinaId)).length;
    const neededQuestions = examValue * maxAttempts;
    
    if (availableQuestions === 0) {
      return { status: 'empty', color: 'text-red-600', message: 'Sem questões' };
    } else if (availableQuestions < examValue) {
      return { status: 'insufficient', color: 'text-red-600', message: `Insuficiente (${availableQuestions}/${examValue})` };
    } else if (availableQuestions < neededQuestions) {
      return { status: 'warning', color: 'text-yellow-600', message: `Limitado (${availableQuestions}/${neededQuestions})` };
    } else {
      return { status: 'ok', color: 'text-green-600', message: `Suficiente (${availableQuestions})` };
    }
  };

  // Handlers for turma exams
  const handleEditTurmaExam = async (turmaExam: TurmaExamItem) => {
    const turma = turmas.find((t) => t.id === turmaExam.turmaId);
    const pool = turmaExam.questionPoolDisciplinaIds;
    const extraIds = pool?.filter((id) => id !== turmaExam.disciplinaId) ?? [];
    const extraCourseIds = [
      ...new Set(
        extraIds
          .map((id) => disciplinas.find((d) => d.id === id)?.courseId)
          .filter((cid): cid is string => Boolean(cid))
      )
    ];
    setTurmaExamSharePoolByName(extraCourseIds.length > 0);
    setTurmaExamSharePoolCourseIds(extraCourseIds);
    setTurmaExamFormData({
      courseId: turma?.courseId || '',
      turmaId: turmaExam.turmaId,
      examTitle: turmaExam.examTitle,
      disciplinaId: turmaExam.disciplinaId,
      questionCount: turmaExam.questionCount.toString(),
      maxAttempts: turmaExam.maxAttempts.toString(),
      duration: turmaExam.duration.toString(),
      startDate: toDateTimeLocalValue(turmaExam.startDate),
      endDate: toDateTimeLocalValue(turmaExam.endDate)
    });
    const allowedIds = await getTurmaExamAllowedStudentIds(turmaExam.id);
    setTurmaExamAllowedStudentIds(allowedIds);
    setEditingTurmaExam(turmaExam);
    setShowTurmaExamForm(true);
  };

  const deleteTurmaExam = async (id: string) => {
    if (!confirm('Excluir esta prova da turma?')) return;
    const te = turmaExams.find((t) => t.id === id);
    const ok = await deleteTurmaExamSupabase(id);
    if (ok) {
      logGestaoAuditoria('Exclusão', 'Provas — prova da turma', `Excluiu "${te?.examTitle ?? id}"`);
      loadData();
    } else alert('Erro ao excluir prova.');
  };

  const viewTurmaExamGrades = (turmaExam: TurmaExamItem) => {
    openVerNotasModal(turmaExam);
  };

  const viewStudentAnswers = async (grade: StudentGradeItem) => {
    setVerRespostasGrade(grade);
    setVerRespostasAttempt(null);
    setVerRespostasQuestions([]);
    setVerRespostasLoading(true);
    try {
      const attempt = await getAttemptById(grade.id);
      setVerRespostasAttempt(attempt);
      if (attempt?.question_ids?.length) {
        const qs = await getExamQuestionsByIds(attempt.question_ids);
        setVerRespostasQuestions(qs);
      }
    } catch (e) {
      console.error('Erro ao carregar respostas:', e);
    } finally {
      setVerRespostasLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {loadingData && (
        <div className="flex items-center justify-center py-4 text-orange-600">
          <span className="animate-pulse">Carregando disciplinas, cursos e turmas...</span>
        </div>
      )}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Gestão de Provas</h1>
        <div className="flex gap-2">
          {activeTab === 'questions' && (
            <button
              onClick={() => setShowQuestionForm(true)}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all"
            >
              + Nova Questão
            </button>
          )}
          {activeTab === 'exams' && (
            <button
              onClick={() => setShowExamForm(true)}
              className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600 transition-all"
            >
              + Nova Prova
            </button>
          )}
          {activeTab === 'turma-exams' && (
            <button
              onClick={() => {
                resetTurmaExamForm();
                setShowTurmaExamForm(true);
              }}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all"
            >
              + Nova Prova da Turma
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('exams')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-all ${
              activeTab === 'exams'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Provas ({exams.length})
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-all ${
              activeTab === 'questions'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Banco de Questões ({questions.length})
          </button>
          <button
            onClick={() => setActiveTab('turma-exams')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-all ${
              activeTab === 'turma-exams'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Provas por Turma ({turmaExams.length})
          </button>
          <button
            onClick={() => setActiveTab('grades')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-all ${
              activeTab === 'grades'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Histórico de Notas
          </button>
          <button
            onClick={() => setActiveTab('manual-grade')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-all ${
              activeTab === 'manual-grade'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Lançar nota
          </button>
        </nav>
      </div>

      {/* Question Form Modal */}
      {showQuestionForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-gray-800">
              {editingQuestion ? 'Editar Questão' : 'Nova Questão'}
            </h2>
            
            <form onSubmit={handleQuestionSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Curso
                  </label>
                  <select
                    value={questionFormData.courseId}
                    onChange={(e) => {
                      setQuestionFormData({ ...questionFormData, courseId: e.target.value, disciplinaId: '' });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                  >
                    <option value="">Selecione um curso</option>
                    {courses.filter(c => c.status === 'ativo').map(course => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Disciplina *
                  </label>
                  <select
                    value={questionFormData.disciplinaId}
                    onChange={(e) => setQuestionFormData({ ...questionFormData, disciplinaId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    required
                  >
                    <option value="">Selecione uma disciplina</option>
                    {disciplinas
                      .filter(d => d.status === 'ativa' && (!questionFormData.courseId || d.courseId === questionFormData.courseId))
                      .map(disciplina => (
                        <option key={disciplina.id} value={disciplina.id}>
                          {disciplina.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pergunta *
                </label>
                <textarea
                  value={questionFormData.question}
                  onChange={(e) => setQuestionFormData({ ...questionFormData, question: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  rows={3}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Imagem da pergunta (opcional)
                </label>
                <div className="flex flex-wrap items-start gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={questionImageUploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleQuestionImageUpload(file);
                      e.target.value = '';
                    }}
                    className="text-sm"
                  />
                  {questionImageUploading && (
                    <span className="text-xs text-gray-500 self-center">Enviando imagem…</span>
                  )}
                  {questionFormData.imageUrl && !questionImageUploading && (
                    <button
                      type="button"
                      onClick={() => setQuestionFormData({ ...questionFormData, imageUrl: '' })}
                      className="text-xs text-red-600 hover:text-red-800 underline self-center"
                    >
                      Remover imagem
                    </button>
                  )}
                </div>
                {questionFormData.imageUrl && (
                  <div className="mt-2">
                    <img
                      src={questionFormData.imageUrl}
                      alt="Pré-visualização da imagem da questão"
                      className="max-h-48 rounded-lg border border-gray-200 object-contain bg-gray-50"
                    />
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Formatos: JPG, PNG, WEBP. Máx. {MAX_QUESTION_IMAGE_SIZE_MB}MB. A imagem será exibida ao aluno junto da pergunta.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo
                  </label>
                  <select
                    value={questionFormData.type}
                    onChange={(e) => setQuestionFormData({ 
                      ...questionFormData, 
                      type: e.target.value as any,
                      correctAnswer: '',
                      options: ['', '', '', '']
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  >
                    <option value="multiple">Múltipla Escolha</option>
                    <option value="essay">Dissertativa</option>
                    <option value="truefalse">Verdadeiro/Falso</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pontos
                  </label>
                  <input
                    type="number"
                    value={questionFormData.points}
                    onChange={(e) => setQuestionFormData({ ...questionFormData, points: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dificuldade
                  </label>
                  <select
                    value={questionFormData.difficulty}
                    onChange={(e) => setQuestionFormData({ ...questionFormData, difficulty: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  >
                    <option value="facil">Fácil</option>
                    <option value="medio">Médio</option>
                    <option value="dificil">Difícil</option>
                  </select>
                </div>
              </div>

              {/* Multiple Choice Options */}
              {questionFormData.type === 'multiple' && (
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Opções de Resposta
                  </label>
                  {questionFormData.options.map((option, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <input
                        type="radio"
                        name="correctAnswer"
                        value={index.toString()}
                        checked={questionFormData.correctAnswer === index.toString()}
                        onChange={(e) => setQuestionFormData({ ...questionFormData, correctAnswer: e.target.value })}
                        className="text-orange-500"
                      />
                      <input
                        type="text"
                        value={option}
                        onChange={(e) => {
                          const newOptions = [...questionFormData.options];
                          newOptions[index] = e.target.value;
                          setQuestionFormData({ ...questionFormData, options: newOptions });
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder={`Opção ${index + 1}`}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* True/False Options */}
              {questionFormData.type === 'truefalse' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Resposta Correta
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="correctAnswer"
                        value="true"
                        checked={questionFormData.correctAnswer === 'true'}
                        onChange={(e) => setQuestionFormData({ ...questionFormData, correctAnswer: e.target.value })}
                        className="text-orange-500"
                      />
                      <span className="ml-2">Verdadeiro</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="correctAnswer"
                        value="false"
                        checked={questionFormData.correctAnswer === 'false'}
                        onChange={(e) => setQuestionFormData({ ...questionFormData, correctAnswer: e.target.value })}
                        className="text-orange-500"
                      />
                      <span className="ml-2">Falso</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Essay Answer */}
              {questionFormData.type === 'essay' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Resposta Esperada (opcional)
                  </label>
                  <textarea
                    value={questionFormData.correctAnswer}
                    onChange={(e) => setQuestionFormData({ ...questionFormData, correctAnswer: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    rows={3}
                    placeholder="Critérios ou resposta esperada para avaliação..."
                  />
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all"
                >
                  {editingQuestion ? 'Atualizar' : 'Criar'} Questão
                </button>
                <button
                  type="button"
                  onClick={resetQuestionForm}
                  className="flex-1 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-all"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Content based on active tab */}
      {activeTab === 'exams' && (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {exams.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-4xl mb-4">📝</div>
              <p>Nenhuma prova cadastrada ainda.</p>
              <p className="text-sm mt-1">Clique em &quot;Nova Prova&quot; para criar uma avaliação geral (por curso/disciplina).</p>
              <p className="text-xs mt-3 text-gray-400 max-w-md mx-auto">
                <strong>Provas (esta aba):</strong> avaliações não vinculadas a uma turma específica; você define disciplina, curso e datas. As notas são lançadas no &quot;Histórico de Notas&quot;. <strong>Provas por Turma</strong> são para uma turma específica e os alunos fazem pelo portal; as notas aparecem em &quot;Ver Notas&quot; na própria prova.
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-1">Filtrar por qualquer coluna</label>
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Título, disciplina, duração, status..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
                {filterText.trim() && (
                  <p className="text-xs text-gray-500 mt-1">{filteredExams.length} de {exams.length} resultado(s)</p>
                )}
              </div>
              <div className="max-h-[60vh] overflow-y-auto overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-orange-500 to-amber-500 text-white sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium">Título</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Disciplina</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Questões</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Duração</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredExams.map((exam) => (
                    <tr key={exam.id} className="hover:bg-orange-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium text-gray-900">{exam.title}</div>
                          {exam.description && (
                            <div className="text-sm text-gray-500">{exam.description}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {getDisciplinaNameById(exam.disciplinaId)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <div>
                          <div className="font-medium">{exam.examValue || exam.questions.length} questões</div>
                          <div className={`text-xs ${getQuestionBankStatus(exam.disciplinaId, exam.examValue || exam.questions.length, exam.maxAttempts).color}`}>
                            {getQuestionBankStatus(exam.disciplinaId, exam.examValue || exam.questions.length, exam.maxAttempts).message}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {exam.duration} min
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(exam.status)}`}>
                          {getStatusLabel(exam.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditExam(exam)}
                            className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-all"
                          >
                            Editar
                          </button>
                          {canDeleteExams && (
                            <button
                              onClick={() => {
                                if (confirm('Tem certeza que deseja excluir esta prova?')) {
                                  deleteExam(exam.id);
                                  logGestaoAuditoria('Exclusão', 'Provas', `Excluiu prova (modelo) "${exam.title}"`);
                                  loadData();
                                }
                              }}
                              className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-all"
                            >
                              Excluir
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              {exams.length > 0 && filteredExams.length === 0 && (
                <p className="text-center text-gray-500 py-4">Nenhum resultado para &quot;{filterText}&quot;</p>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'questions' && (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {questions.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-4xl mb-4">❓</div>
              <p>Nenhuma questão cadastrada ainda.</p>
              <p className="text-sm">Clique em "Nova Questão" para começar.</p>
            </div>
          ) : (
            <>
              {/* Cards - questões por disciplina e por curso */}
              <div className="p-4 space-y-3 border-b border-gray-200">
                <div className="flex flex-wrap gap-2 items-center">
                  <button
                    type="button"
                    onClick={() => { setQuestionFilterDisciplina(''); setQuestionFilterCourse(''); }}
                    className={`rounded-xl border p-3 text-left transition-all hover:shadow-md min-w-[100px] ${!questionFilterDisciplina && !questionFilterCourse ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
                  >
                    <div className="text-xl font-bold text-gray-900">{questions.length}</div>
                    <div className="text-xs text-gray-500">Total questões</div>
                  </button>
                  {questionStatsByDisciplina.length > 0 && (
                    <>
                      <span className="text-xs text-gray-500 self-center">Por disciplina:</span>
                      {questionStatsByDisciplina.map(({ disciplinaId, disciplinaName, count }) => (
                        <button
                          key={disciplinaId}
                          type="button"
                          onClick={() => { setQuestionFilterDisciplina(questionFilterDisciplina === disciplinaId ? '' : disciplinaId); setQuestionFilterCourse(''); }}
                          className={`rounded-lg border px-3 py-2 text-left transition-all hover:shadow min-w-[100px] ${questionFilterDisciplina === disciplinaId ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
                        >
                          <span className="font-bold text-orange-600">{count}</span>
                          <span className="text-xs text-gray-600 ml-1 truncate max-w-[120px] block" title={disciplinaName}>{disciplinaName}</span>
                        </button>
                      ))}
                    </>
                  )}
                </div>
                {questionStatsByCourse.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs text-gray-500">Por curso:</span>
                    {questionStatsByCourse.map(({ courseId, courseName, count }) => (
                      <button
                        key={courseId}
                        type="button"
                        onClick={() => { setQuestionFilterCourse(questionFilterCourse === courseId ? '' : courseId); setQuestionFilterDisciplina(''); }}
                        className={`rounded-lg border px-3 py-2 text-left transition-all hover:shadow min-w-[100px] ${questionFilterCourse === courseId ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
                      >
                        <span className="font-bold text-orange-600">{count}</span>
                        <span className="text-xs text-gray-600 ml-1 truncate max-w-[120px] block" title={courseName}>{courseName}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-4 border-b border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-1">Filtrar por qualquer coluna</label>
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Pergunta, disciplina, tipo, dificuldade..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
                {(filterText.trim() || questionFilterDisciplina || questionFilterCourse) && (
                  <p className="text-xs text-gray-500 mt-1">{displayedQuestions.length} de {questions.length} resultado(s)</p>
                )}
              </div>
              <div className="max-h-[60vh] overflow-y-auto overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-orange-500 to-amber-500 text-white sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium">Pergunta</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Disciplina</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Tipo</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Dificuldade</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Pontos</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {displayedQuestions.map((question) => (
                    <tr key={question.id} className="hover:bg-orange-50">
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-2">
                          {question.imageUrl && (
                            <img
                              src={question.imageUrl}
                              alt="Imagem da questão"
                              className="w-12 h-12 object-cover rounded border border-gray-200 shrink-0"
                              title="Esta questão possui imagem"
                            />
                          )}
                          <div className="font-medium text-gray-900 max-w-xs truncate">
                            {question.question}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {getDisciplinaNameById(question.disciplinaId)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {getTypeLabel(question.type)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getDifficultyColor(question.difficulty)}`}>
                          {getDifficultyLabel(question.difficulty)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {question.points}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditQuestion(question)}
                            className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-all"
                          >
                            Editar
                          </button>
                          {canDeleteExams && (
                            <button
                              onClick={async () => {
                                if (confirm('Tem certeza que deseja excluir esta questão?')) {
                                  const ok = await deleteExamQuestion(question.id);
                                  if (ok) {
                                    logGestaoAuditoria(
                                      'Exclusão',
                                      'Provas — questões',
                                      `Excluiu questão (${getTypeLabel(question.type)}) · ${question.question.slice(0, 80)}${question.question.length > 80 ? '…' : ''}`
                                    );
                                    loadData();
                                  } else alert('Erro ao excluir questão.');
                                }
                              }}
                              className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-all"
                            >
                              Excluir
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              {questions.length > 0 && displayedQuestions.length === 0 && (
                <p className="text-center text-gray-500 py-4">
                  {questionFilterDisciplina ? `Nenhuma questão na disciplina ${disciplinas.find(d => d.id === questionFilterDisciplina)?.name || ''}` : questionFilterCourse ? `Nenhuma questão no curso ${courses.find(c => c.id === questionFilterCourse)?.name || ''}` : filterText ? `Nenhum resultado para "${filterText}"` : 'Nenhum resultado'}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'turma-exams' && (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {turmaExams.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-4xl mb-4">🎯</div>
              <p>Nenhuma prova de turma cadastrada ainda.</p>
              <p className="text-sm">Clique em "Nova Prova da Turma" para começar.</p>
            </div>
          ) : (
            <>
              {/* Cards e gráfico - Provas por Turma */}
              <div className="p-4 space-y-4 border-b border-gray-200">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => setTurmaExamFilterStatus(null)}
                    className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${!turmaExamFilterStatus ? 'ring-2 ring-green-500 border-green-300 bg-green-50' : 'border-gray-200 bg-white hover:border-green-200'}`}
                  >
                    <div className="text-2xl font-bold text-gray-900">{turmaExamStatsData.total}</div>
                    <div className="text-xs text-gray-500">Total</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTurmaExamFilterStatus(turmaExamFilterStatus === 'agendada' ? null : 'agendada')}
                    className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${turmaExamFilterStatus === 'agendada' ? 'ring-2 ring-yellow-500 border-yellow-300 bg-yellow-50' : 'border-yellow-200 bg-white hover:border-yellow-100'}`}
                  >
                    <div className="text-2xl font-bold text-yellow-600">{turmaExamStatsData.agendadas}</div>
                    <div className="text-xs text-gray-500">Agendadas</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTurmaExamFilterStatus(turmaExamFilterStatus === 'em-andamento' ? null : 'em-andamento')}
                    className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${turmaExamFilterStatus === 'em-andamento' ? 'ring-2 ring-blue-500 border-blue-300 bg-blue-50' : 'border-blue-200 bg-white hover:border-blue-100'}`}
                  >
                    <div className="text-2xl font-bold text-blue-600">{turmaExamStatsData.emAndamento}</div>
                    <div className="text-xs text-gray-500">Em andamento</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTurmaExamFilterStatus(turmaExamFilterStatus === 'finalizada' ? null : 'finalizada')}
                    className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${turmaExamFilterStatus === 'finalizada' ? 'ring-2 ring-green-500 border-green-300 bg-green-50' : 'border-green-200 bg-white hover:border-green-100'}`}
                  >
                    <div className="text-2xl font-bold text-green-600">{turmaExamStatsData.finalizadas}</div>
                    <div className="text-xs text-gray-500">Finalizadas</div>
                  </button>
                </div>
                {turmaExamStatsData.total > 0 && (
                  <div className="bg-gray-50 rounded-xl p-4">
                    <h3 className="font-semibold text-gray-700 mb-3">Distribuição por status</h3>
                    <div className="space-y-2">
                      {[
                        { label: 'Agendadas', value: turmaExamStatsData.agendadas, key: 'agendada' as const, color: 'from-yellow-500 to-amber-500' },
                        { label: 'Em andamento', value: turmaExamStatsData.emAndamento, key: 'em-andamento' as const, color: 'from-blue-500 to-indigo-500' },
                        { label: 'Finalizadas', value: turmaExamStatsData.finalizadas, key: 'finalizada' as const, color: 'from-green-500 to-emerald-500' },
                      ].filter(d => d.value > 0).map((d) => {
                        const pct = turmaExamStatsData.total > 0 ? (d.value / turmaExamStatsData.total) * 100 : 0;
                        return (
                          <button
                            key={d.key}
                            type="button"
                            onClick={() => setTurmaExamFilterStatus(turmaExamFilterStatus === d.key ? null : d.key)}
                            className="w-full flex items-center gap-3 text-left hover:bg-white/60 rounded-lg p-1 -m-1 transition-colors"
                          >
                            <span className="w-32 shrink-0 text-sm text-gray-700">{d.label}</span>
                            <div className="flex-1 h-6 min-w-0 rounded bg-gray-200 overflow-hidden">
                              <div className={`h-full rounded bg-gradient-to-r ${d.color} transition-all`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-10 text-right text-sm font-medium">{d.value}</span>
                          </button>
                        );
                      })}
                    </div>
                    {turmaExamFilterStatus && (
                      <button
                        type="button"
                        onClick={() => setTurmaExamFilterStatus(null)}
                        className="mt-3 text-sm text-green-600 hover:text-green-700 font-medium"
                      >
                        Limpar filtro
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="p-4 border-b border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-1">Filtrar por qualquer coluna</label>
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Título, turma, disciplina, questões, tentativas, liberadas, status..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
                {(filterText.trim() || turmaExamFilterStatus) && (
                  <p className="text-xs text-gray-500 mt-1">{displayedTurmaExams.length} de {turmaExams.length} resultado(s)</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-gray-600">Legenda:</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    Banco OK
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    No limite
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                    <span className="w-2 h-2 rounded-full bg-red-500" />
                    Insuficiente
                  </span>
                </div>
              </div>
              <div className="max-h-[60vh] overflow-y-auto overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-green-500 to-green-600 text-white sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium">Título</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Turma</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Disciplina</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Questões / Tentativas</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Duração</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {displayedTurmaExams.map((turmaExam) => {
                    const bank = getQuestionBankStatus(
                      turmaExam.disciplinaId,
                      turmaExam.questionCount,
                      turmaExam.maxAttempts,
                      turmaExam.questionPoolDisciplinaIds
                    );
                    const rowClass =
                      bank.status === 'insufficient' || bank.status === 'empty'
                        ? 'bg-red-50 hover:bg-red-100'
                        : bank.status === 'warning'
                          ? 'bg-amber-50 hover:bg-amber-100'
                          : 'hover:bg-green-50';
                    return (
                    <tr key={turmaExam.id} className={rowClass}>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{turmaExam.examTitle}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {getTurmaNameById(turmaExam.turmaId)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {getDisciplinaNameById(turmaExam.disciplinaId)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <div>{turmaExam.questionCount} questões</div>
                        <div className="text-xs text-gray-500">até {turmaExam.maxAttempts} tentativa(s)</div>
                        <div
                          className="text-xs text-gray-600 mt-0.5"
                          title="Total de tentativas já registradas (cada envio concluído no portal conta como uma)."
                        >
                          {turmaExam.registeredAttemptsCount} tentativa(s) liberada(s)
                        </div>
                        {bank.status !== 'ok' && (
                          <div className={`text-xs mt-1 font-medium ${bank.color}`}>
                            ⚠ Banco: {bank.message}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {turmaExam.duration} min
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTurmaExamStatusColor(turmaExam.status)}`}>
                          {getTurmaExamStatusLabel(turmaExam.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditTurmaExam(turmaExam)}
                            className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-all"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => viewTurmaExamGrades(turmaExam)}
                            className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200 transition-all"
                          >
                            Ver Notas
                          </button>
                          {canDeleteExams && (
                            <button
                              onClick={() => {
                                if (confirm('Tem certeza que deseja excluir esta prova da turma?')) {
                                  deleteTurmaExam(turmaExam.id);
                                }
                              }}
                              className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-all"
                            >
                              Excluir
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
              {turmaExams.length > 0 && displayedTurmaExams.length === 0 && (
                <p className="text-center text-gray-500 py-4">
                  {turmaExamFilterStatus ? `Nenhuma prova com status "${getTurmaExamStatusLabel(turmaExamFilterStatus)}"` : `Nenhum resultado para "${filterText}"`}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'grades' && (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Histórico de Notas dos Alunos</h3>
                <p className="text-sm text-gray-500 mt-1">Notas de provas (portal) e notas manuais (lançamento direto). No boletim do aluno, a nota da prova tem prioridade sobre a manual quando existir.</p>
              </div>
              {(displayedStudentGrades.length > 0 || displayedManualGrades.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    const BOM = '\uFEFF';
                    const headers = ['Origem', 'Aluno', 'Curso', 'Turma', 'Disciplina', 'Prova', 'Nota', 'Pontos', 'Status', 'Data'];
                    const rows: string[][] = [];
                    displayedStudentGrades.forEach((g) => {
                      const student = getStudentById(g.studentId);
                      const te = getTurmaExamById(g.turmaExamId);
                      const turma = te ? turmas.find((t) => t.id === te.turmaId) : null;
                      const courseName = (turma && courses.find((c) => c.id === turma.courseId)?.name) ?? '';
                      rows.push([
                        'Prova',
                        (student?.name ?? '').replace(/"/g, '""'),
                        courseName.replace(/"/g, '""'),
                        (te ? getTurmaNameById(te.turmaId) : '').replace(/"/g, '""'),
                        (te && disciplinas.find((d) => d.id === te.disciplinaId)?.name) ?? '',
                        (te?.examTitle ?? '').replace(/"/g, '""'),
                        g.grade.toFixed(1),
                        `${g.earnedPoints}/${g.totalPoints}`,
                        getGradeStatusLabel(g.status),
                        new Date(g.startedAt).toLocaleDateString('pt-BR')
                      ]);
                    });
                    displayedManualGrades.forEach((g) => {
                      const student = getStudentByUserIdOrId(g.student_id || '');
                      const courseName = (g.course_id && courses.find((c) => c.id === g.course_id)?.name) || '';
                      const discName = (g.disciplina_id && disciplinas.find((d) => d.id === g.disciplina_id)?.name) || '';
                      rows.push([
                        'Manual',
                        (student?.name ?? '').replace(/"/g, '""'),
                        courseName.replace(/"/g, '""'),
                        '',
                        discName.replace(/"/g, '""'),
                        '',
                        (g.score != null ? g.score.toFixed(1) : '-'),
                        '-',
                        (g.status || '').replace(/"/g, '""'),
                        (g.graded_at || g.created_at) ? new Date(g.graded_at || g.created_at!).toLocaleDateString('pt-BR') : '-'
                      ]);
                    });
                    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${c}"`).join(';'))].join('\r\n');
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `historico_notas_${new Date().toISOString().slice(0, 10)}.csv`;
                    a.click();
                    URL.revokeObjectURL(a.href);
                  }}
                  className="px-4 py-2 bg-purple-100 text-purple-800 rounded-lg hover:bg-purple-200 text-sm font-medium"
                >
                  📥 Exportar relatório (CSV)
                </button>
              )}
            </div>
            {(studentGrades.length > 0 || supabaseGrades.length > 0) && (
              <div className="mt-4 space-y-4">
                {/* Cards e gráfico - Histórico de Notas */}
                {gradeStatsData.total > 0 && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <button
                        type="button"
                        onClick={() => setGradeStatsFilter(null)}
                        className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${!gradeStatsFilter ? 'ring-2 ring-purple-500 border-purple-300 bg-purple-50' : 'border-gray-200 bg-white hover:border-purple-200'}`}
                      >
                        <div className="text-2xl font-bold text-gray-900">{gradeStatsData.total}</div>
                        <div className="text-xs text-gray-500">Total de notas</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGradeStatsFilter(gradeStatsFilter === 'approved' ? null : 'approved')}
                        className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${gradeStatsFilter === 'approved' ? 'ring-2 ring-green-500 border-green-300 bg-green-50' : 'border-green-200 bg-white hover:border-green-100'}`}
                      >
                        <div className="text-2xl font-bold text-green-600">{gradeStatsData.aprovados}</div>
                        <div className="text-xs text-gray-500">Aprovados (≥7)</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGradeStatsFilter(gradeStatsFilter === 'below_avg' ? null : 'below_avg')}
                        className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${gradeStatsFilter === 'below_avg' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-amber-200 bg-white hover:border-amber-100'}`}
                      >
                        <div className="text-2xl font-bold text-amber-600">{gradeStatsData.abaixoMedia}</div>
                        <div className="text-xs text-gray-500">Abaixo da média</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGradeStatsFilter(gradeStatsFilter === 'recovery' ? null : 'recovery')}
                        className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${gradeStatsFilter === 'recovery' ? 'ring-2 ring-yellow-500 border-yellow-300 bg-yellow-50' : 'border-yellow-200 bg-white hover:border-yellow-100'}`}
                      >
                        <div className="text-2xl font-bold text-yellow-600">{gradeStatsData.recuperacao}</div>
                        <div className="text-xs text-gray-500">Recuperação (5-7)</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGradeStatsFilter(gradeStatsFilter === 'reproved' ? null : 'reproved')}
                        className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${gradeStatsFilter === 'reproved' ? 'ring-2 ring-red-500 border-red-300 bg-red-50' : 'border-red-200 bg-white hover:border-red-100'}`}
                      >
                        <div className="text-2xl font-bold text-red-600">{gradeStatsData.reprovados}</div>
                        <div className="text-xs text-gray-500">Reprovados (&lt;5)</div>
                      </button>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4">
                      <h3 className="font-semibold text-gray-700 mb-3">Distribuição das notas</h3>
                      <div className="space-y-2">
                        {[
                          { label: 'Aprovados (≥7)', value: gradeStatsData.aprovados, key: 'approved' as const, color: 'from-green-500 to-emerald-500' },
                          { label: 'Abaixo da média', value: gradeStatsData.abaixoMedia, key: 'below_avg' as const, color: 'from-amber-500 to-orange-500' },
                          { label: 'Recuperação (5-7)', value: gradeStatsData.recuperacao, key: 'recovery' as const, color: 'from-yellow-500 to-amber-500' },
                          { label: 'Reprovados (&lt;5)', value: gradeStatsData.reprovados, key: 'reproved' as const, color: 'from-red-500 to-rose-500' },
                        ].filter(d => d.value > 0).map((d) => {
                          const pct = gradeStatsData.total > 0 ? (d.value / gradeStatsData.total) * 100 : 0;
                          return (
                            <button
                              key={d.key}
                              type="button"
                              onClick={() => setGradeStatsFilter(gradeStatsFilter === d.key ? null : d.key)}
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
                      {gradeStatsFilter && (
                        <button
                          type="button"
                          onClick={() => setGradeStatsFilter(null)}
                          className="mt-3 text-sm text-purple-600 hover:text-purple-700 font-medium"
                        >
                          Limpar filtro
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Curso</label>
                    <select
                      value={gradeFilterCourseId}
                      onChange={(e) => {
                        setGradeFilterCourseId(e.target.value);
                        setGradeFilterTurmaId('');
                        setGradeFilterDisciplinaId('');
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Todos</option>
                      {courses.filter((c) => c.status === 'ativo').map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Turma</label>
                    <select
                      value={gradeFilterTurmaId}
                      onChange={(e) => {
                        setGradeFilterTurmaId(e.target.value);
                        setGradeFilterDisciplinaId('');
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Todas</option>
                      {turmas.filter((t) => t.status === 'ativa' && (!gradeFilterCourseId || t.courseId === gradeFilterCourseId)).map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Disciplina</label>
                    <select
                      value={gradeFilterDisciplinaId}
                      onChange={(e) => setGradeFilterDisciplinaId(e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Todas</option>
                      {disciplinas.filter((d) => d.status === 'ativa' && (!gradeFilterCourseId || d.courseId === gradeFilterCourseId)).map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Aluno</label>
                    <select
                      value={gradeFilterStudentId}
                      onChange={(e) => setGradeFilterStudentId(e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Todos</option>
                      {students.filter((s) => s.status === 'ativo').map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        setGradeFilterCourseId('');
                        setGradeFilterTurmaId('');
                        setGradeFilterDisciplinaId('');
                        setGradeFilterStudentId('');
                        setGradeStatsFilter(null);
                        setFilterText('');
                      }}
                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      Limpar filtros
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Busca por texto (opcional)</label>
                  <input
                    type="text"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Aluno, prova, turma, disciplina, nota, status..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
                <p className="text-xs text-gray-500">
                  Exibindo: Provas {displayedStudentGrades.length} de {gradesFilteredBySelectorsProva.length} (após seletores) · Manuais {displayedManualGrades.length} de {gradesFilteredBySelectorsManual.length}. O CSV exporta somente o que está filtrado.
                </p>
              </div>
            )}
          </div>
          {studentGrades.length === 0 && supabaseGrades.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-4xl mb-4">📊</div>
              <p>Nenhuma nota registrada ainda.</p>
              <p className="text-sm">Use &quot;Lançar nota&quot; para notas manuais ou aguarde as notas das provas realizadas no portal.</p>
            </div>
          ) : (
            <>
              {studentGrades.length > 0 && (
                <div className="p-4 border-b border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-800 mb-2">📝 Notas de provas (realizadas no portal)</h4>
                  <div className="max-h-[45vh] overflow-y-auto overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-purple-100 text-purple-900 sticky top-0 z-10">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium">Aluno</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Prova</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Turma</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Nota</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Pontos</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Status</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Data</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {displayedStudentGrades.map((grade) => {
                          const student = getStudentById(grade.studentId);
                          const turmaExam = getTurmaExamById(grade.turmaExamId);
                          return (
                            <tr key={grade.id} className="hover:bg-purple-50">
                              <td className="px-4 py-2 text-sm font-medium text-gray-900">{student?.name || '—'}</td>
                              <td className="px-4 py-2 text-sm text-gray-700">{turmaExam?.examTitle || '—'}</td>
                              <td className="px-4 py-2 text-sm text-gray-700">{turmaExam ? getTurmaNameById(turmaExam.turmaId) : '—'}</td>
                              <td className="px-4 py-2">
                                <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${getGradeColor(grade.grade)}`}>{grade.grade.toFixed(1)}</span>
                              </td>
                              <td className="px-4 py-2 text-sm text-gray-700">{grade.earnedPoints}/{grade.totalPoints}</td>
                              <td className="px-4 py-2">
                                <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${getGradeStatusColor(grade.status)}`}>{getGradeStatusLabel(grade.status)}</span>
                              </td>
                              <td className="px-4 py-2 text-sm text-gray-700">{new Date(grade.startedAt).toLocaleDateString('pt-BR')}</td>
                              <td className="px-4 py-2">
                                <button onClick={() => viewStudentAnswers(grade)} className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200">Ver Respostas</button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {(filterText.trim() || gradeStatsFilter) && displayedStudentGrades.length === 0 && (
                    <p className="text-center text-gray-500 py-2 text-sm">
                      {gradeStatsFilter ? `Nenhuma nota ${gradeStatsFilter === 'approved' ? 'aprovada' : gradeStatsFilter === 'reproved' ? 'reprovada' : gradeStatsFilter === 'recovery' ? 'em recuperação' : 'abaixo da média'}` : `Nenhuma nota de prova para "${filterText}"`}
                    </p>
                  )}
                </div>
              )}
              {supabaseGrades.length > 0 && (
                <div className="p-4">
                  <h4 className="text-sm font-semibold text-gray-800 mb-2">✏️ Notas manuais (lançamento direto)</h4>
                  <div className="max-h-[45vh] overflow-y-auto overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-amber-50 text-amber-900 sticky top-0 z-10">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium">Aluno</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Curso</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Disciplina</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Nota</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Status</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Data</th>
                          <th className="px-4 py-2 text-left text-xs font-medium">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {displayedManualGrades.map((g) => {
                          const student = getStudentByUserIdOrId(g.student_id || '');
                          const courseName = (g.course_id && courses.find((c) => c.id === g.course_id)?.name) || '—';
                          const discName = (g.disciplina_id && disciplinas.find((d) => d.id === g.disciplina_id)?.name) || '—';
                          const dateStr = (g.graded_at || g.created_at) ? new Date(g.graded_at || g.created_at!).toLocaleDateString('pt-BR') : '—';
                          return (
                            <tr key={g.id} className="hover:bg-amber-50">
                              <td className="px-4 py-2 text-sm font-medium text-gray-900">{student?.name || '—'}</td>
                              <td className="px-4 py-2 text-sm text-gray-700">{courseName}</td>
                              <td className="px-4 py-2 text-sm text-gray-700">{discName}</td>
                              <td className="px-4 py-2">
                                <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${g.score != null ? getGradeColor(g.score) : 'bg-gray-100 text-gray-700'}`}>
                                  {g.score != null ? g.score.toFixed(1) : '—'}
                                </span>
                              </td>
                              <td className="px-4 py-2 text-sm text-gray-600">{g.status || '—'}</td>
                              <td className="px-4 py-2 text-sm text-gray-700">{dateStr}</td>
                              <td className="px-4 py-2">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteManualGrade(g)}
                                  className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                                >
                                  Excluir
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {displayedManualGrades.length === 0 && (gradesFilteredBySelectorsManual.length > 0 || filterText.trim() || gradeStatsFilter) && (
                    <p className="text-center text-gray-500 py-2 text-sm">Nenhuma nota manual com os filtros aplicados.</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'manual-grade' && (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Lançar nota manual</h3>
            <p className="text-sm text-gray-500 mt-1">Escolha curso, turma e disciplina e informe a nota (0–10) para cada aluno. Não é necessário ter prova vinculada.</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Curso</label>
                <select
                  value={manualGradeCourseId}
                  onChange={(e) => {
                    setManualGradeCourseId(e.target.value);
                    setManualGradeTurmaId('');
                    setManualGradeDisciplinaId('');
                    setManualGradeInputs({});
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                >
                  <option value="">Selecione o curso</option>
                  {courses.filter((c) => c.status === 'ativo').map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Turma</label>
                <select
                  value={manualGradeTurmaId}
                  onChange={(e) => {
                    setManualGradeTurmaId(e.target.value);
                    setManualGradeDisciplinaId('');
                    setManualGradeInputs({});
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                >
                  <option value="">Selecione a turma</option>
                  {turmas
                    .filter((t) => t.status === 'ativa' && (!manualGradeCourseId || t.courseId === manualGradeCourseId))
                    .map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
                <select
                  value={manualGradeDisciplinaId}
                  onChange={(e) => {
                    setManualGradeDisciplinaId(e.target.value);
                    setManualGradeInputs({});
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                >
                  <option value="">Selecione a disciplina</option>
                  {disciplinas
                    .filter((d) => d.status === 'ativa' && (!manualGradeCourseId || d.courseId === manualGradeCourseId))
                    .map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                </select>
              </div>
            </div>
          </div>
          {manualGradeTurmaId && manualGradeDisciplinaId && (() => {
            const enrollments = manualGradeEnrollments;
            const studentsInTurma = enrollments
              .map((e) => students.find((s) => s.id === e.student_id))
              .filter(Boolean)
              .sort((a, b) => (a?.name || '').localeCompare(b?.name || '', 'pt-BR')) as (StudentItem & { user_id?: string })[];
            const disciplinaName = disciplinas.find((d) => d.id === manualGradeDisciplinaId)?.name ?? '';
            const turmaName = turmas.find((t) => t.id === manualGradeTurmaId)?.name ?? '';
            return (
              <div className="p-6">
                <p className="text-sm text-gray-600 mb-4">
                  <strong>{turmaName}</strong> · <strong>{disciplinaName}</strong> — Informe a nota (0 a 10) para cada aluno e clique em Salvar. Deixe em branco para remover a nota.
                </p>
                <div className="overflow-x-auto max-h-[50vh] overflow-y-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Aluno</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase w-32">Nota (0–10)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {studentsInTurma.length === 0 ? (
                        <tr><td colSpan={2} className="px-4 py-6 text-center text-gray-500">Nenhum aluno matriculado nesta turma.</td></tr>
                      ) : (
                        studentsInTurma.map((student) => {
                          const gradeStudentIds = getStudentGradeIds(student as StudentItem & { user_id?: string });
                          const existing = savedGrades.find((g: GradeItem) => g.student_id && gradeStudentIds.includes(g.student_id));
                          return (
                            <tr key={student.id} className="hover:bg-gray-50">
                              <td className="px-4 py-2">
                                <span className="font-medium text-gray-900">{student.name}</span>
                                {existing != null && (
                                  <span className="ml-2 text-xs text-gray-500">(atual: {existing.score})</span>
                                )}
                              </td>
                              <td className="px-4 py-2">
                                <input
                                  type="number"
                                  min={0}
                                  max={10}
                                  step={0.1}
                                  placeholder="0–10"
                                  value={manualGradeInputs[student.id] ?? ''}
                                  onChange={(e) => setManualGradeInputs((prev) => ({ ...prev, [student.id]: e.target.value }))}
                                  className="w-full max-w-[120px] px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                {studentsInTurma.length > 0 && (
                  <div className="mt-4">
                    <button
                      type="button"
                      disabled={manualGradeSaving}
                      onClick={async () => {
                        setManualGradeSaving(true);
                        try {
                          const allGradesNow = await getGrades();
                          const gradesForDisciplina = (allGradesNow || []).filter((g: GradeItem) => g.disciplina_id === manualGradeDisciplinaId);
                          const enrollments = await getEnrollmentsByTurma(manualGradeTurmaId);
                          const toSave = enrollments
                            .map((e) => students.find((s) => s.id === e.student_id))
                            .filter(Boolean) as (StudentItem & { user_id?: string })[];
                          for (const student of toSave) {
                            const rawValue = manualGradeInputs[student.id] ?? '';
                            const val = rawValue.trim().replace(',', '.');
                            const gradeStudentIds = getStudentGradeIds(student);
                            const existingList = gradesForDisciplina.filter(
                              (g: GradeItem) => g.student_id && gradeStudentIds.includes(g.student_id) && !g.exam_id
                            );
                            const existing = existingList.length > 0 ? existingList[existingList.length - 1] : null;

                            if (!val) {
                              if (existing?.id) {
                                await deleteGrade(existing.id);
                              }
                              continue;
                            }

                            const num = parseFloat(val);
                            if (!Number.isFinite(num) || num < 0 || num > 10) {
                              alert(`Nota inválida para ${student.name}. Use um valor entre 0 e 10, ou deixe em branco para remover.`);
                              continue;
                            }

                            if (Number.isFinite(num) && num >= 0 && num <= 10) {
                              await upsertGrade({
                                ...(existing?.id && { id: existing.id }),
                                student_id: student.id,
                                disciplina_id: manualGradeDisciplinaId,
                                course_id: manualGradeCourseId || undefined,
                                score: Math.round(num * 100) / 100,
                                max_score: 10,
                                percentage: Math.round(num * 10 * 100) / 100,
                                graded_at: new Date().toISOString(),
                                status: 'corrigida'
                              });
                            }
                          }
                          const allGrades = await getGrades();
                          setSavedGrades((allGrades || []).filter((g: GradeItem) => g.disciplina_id === manualGradeDisciplinaId));
                          setSupabaseGrades(allGrades || []);
                          logGestaoAuditoria(
                            'Edição',
                            'Provas — notas manuais',
                            `Salvou notas manuais · turma ${getTurmaNameById(manualGradeTurmaId)} · ${getDisciplinaNameById(manualGradeDisciplinaId)}`
                          );
                          alert('Notas salvas. No boletim do aluno, se houver prova da disciplina no portal, a nota da prova é usada; caso contrário, a nota manual.');
                        } catch (e) {
                          console.error(e);
                          alert('Erro ao salvar notas.');
                        } finally {
                          setManualGradeSaving(false);
                        }
                      }}
                      className="px-4 py-2 btn-primary-dynamic rounded-lg disabled:opacity-50 text-sm font-medium"
                    >
                      {manualGradeSaving ? 'Salvando…' : 'Salvar notas'}
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Modal Ver Respostas (prova corrigida do aluno) */}
      <Modal open={!!verRespostasGrade} onClose={() => { setVerRespostasGrade(null); setVerRespostasAttempt(null); setVerRespostasQuestions([]); }}>
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <h2 className="text-xl font-bold text-gray-900 mb-1">
            Prova corrigida
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            {verRespostasGrade && (() => {
              const student = getStudentById(verRespostasGrade.studentId);
              const te = getTurmaExamById(verRespostasGrade.turmaExamId);
              return `${student?.name ?? 'Aluno'} · ${te?.examTitle ?? 'Prova'} · ${verRespostasGrade.earnedPoints}/${verRespostasGrade.totalPoints}`;
            })()}
          </p>
          {verRespostasLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-2 border-purple-500 border-t-transparent" />
            </div>
          ) : !verRespostasAttempt ? (
            <p className="text-gray-500 py-6 text-center">Não foi possível carregar as respostas.</p>
          ) : !verRespostasAttempt.question_ids?.length || verRespostasQuestions.length === 0 ? (
            <p className="text-gray-500 py-6 text-center p-3 bg-gray-50 rounded-lg">Detalhe por questão não disponível para esta tentativa (prova antiga). Nota: {verRespostasAttempt.score}/{verRespostasGrade?.totalPoints ?? 10}.</p>
          ) : (
            <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100 overflow-y-auto flex-1">
              <div className="bg-gray-50 px-4 py-2 sticky top-0">
                <p className="text-sm font-medium text-gray-700">Quais o aluno acertou e errou (igual à visão do aluno)</p>
              </div>
              {verRespostasQuestions.map((q, idx) => {
                const studentChoice = verRespostasAttempt.answers?.[idx];
                const correct = studentChoice === q.correct_answer;
                const opts = q.options || [];
                const studentText = studentChoice >= 0 && opts[studentChoice] != null ? opts[studentChoice] : 'Não respondida';
                const correctText = opts[q.correct_answer] ?? '';
                return (
                  <div key={q.id} className={`p-4 ${correct ? 'bg-green-50' : 'bg-red-50'}`}>
                    <div className="flex items-start gap-3">
                      <span className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${correct ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                        {correct ? '✓' : '✗'}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-gray-900 font-medium text-sm">Questão {idx + 1} — {q.question}</p>
                        {q.image_url && (
                          <img
                            src={q.image_url}
                            alt={`Imagem da questão ${idx + 1}`}
                            className="my-2 max-h-56 rounded-lg border border-gray-200 object-contain bg-white"
                          />
                        )}
                        <p className={`text-sm ${correct ? 'text-green-700' : 'text-red-700'}`}>
                          <span className="text-gray-600">Sua resposta:</span> {studentText} {correct ? '(certa)' : '(errada)'}
                        </p>
                        <p className="text-sm text-green-700"><span className="text-gray-600">Resposta correta:</span> {correctText}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={() => { setVerRespostasGrade(null); setVerRespostasAttempt(null); setVerRespostasQuestions([]); }} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg">Fechar</button>
          </div>
        </div>
      </Modal>

      {/* Modal Ver Notas da prova por turma */}
      <Modal open={!!verNotasModalExam} onClose={() => { setVerNotasModalExam(null); setVerNotasAttempts([]); }}>
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Notas: {verNotasModalExam?.examTitle ?? ''}
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            {verNotasModalExam ? getTurmaNameById(verNotasModalExam.turmaId) : ''} · {verNotasModalExam?.questionCount ?? 0} questões
          </p>
          {verNotasLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-2 border-green-500 border-t-transparent" />
            </div>
          ) : verNotasAttempts.length === 0 ? (
            <p className="text-gray-500 py-6 text-center">Nenhum aluno realizou esta prova ainda.</p>
          ) : (
            <div className="overflow-y-auto flex-1 border border-gray-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-green-100 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left font-semibold text-gray-800">Aluno</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-800">Nota</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-800">%</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-800">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {verNotasAttempts.map((a) => {
                    const total = verNotasModalExam?.questionCount ?? 10;
                    const pct = total > 0 ? Math.round((a.score / total) * 100) : 0;
                    const student = getStudentById(a.student_id);
                    return (
                      <tr key={a.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium text-gray-900">{student?.name ?? `Aluno`}</td>
                        <td className="px-4 py-2 text-gray-700">{a.score}/{total}</td>
                        <td className="px-4 py-2">{pct}%</td>
                        <td className="px-4 py-2 text-gray-600">{new Date(a.completed_at).toLocaleString('pt-BR')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={() => { setVerNotasModalExam(null); setVerNotasAttempts([]); }} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg">
              Fechar
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal para Criar/Editar Prova */}
      <Modal open={showExamForm} onClose={() => { setShowExamForm(false); resetExamForm(); }}>
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            {editingExam ? 'Editar Prova' : 'Nova Prova'}
          </h2>
          
          <form onSubmit={handleExamSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Título da Prova *
              </label>
              <input
                type="text"
                value={examFormData.title}
                onChange={(e) => setExamFormData(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                placeholder="Ex: Prova de Matemática - 1º Bimestre"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descrição
              </label>
              <textarea
                value={examFormData.description}
                onChange={(e) => setExamFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                placeholder="Descrição opcional da prova"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disciplina *
                </label>
                <select
                  value={examFormData.disciplinaId}
                  onChange={(e) => setExamFormData(prev => ({ ...prev, disciplinaId: e.target.value, courseId: disciplinas.find(d => d.id === e.target.value)?.courseId || '' }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white text-gray-900"
                  required
                >
                  <option value="">Selecione uma disciplina</option>
                  {disciplinas.map(disciplina => (
                    <option key={disciplina.id} value={disciplina.id}>{disciplina.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Duração (minutos) *
                </label>
                <input
                  type="number"
                  value={examFormData.duration}
                  onChange={(e) => setExamFormData(prev => ({ ...prev, duration: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Valor da Prova (número de questões) *
                </label>
                <input
                  type="number"
                  value={examFormData.examValue}
                  onChange={(e) => setExamFormData(prev => ({ ...prev, examValue: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  min="1"
                  max="50"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Número de questões que será selecionado automaticamente do banco de questões desta disciplina
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Data de Início *
                </label>
                <input
                  type="datetime-local"
                  value={examFormData.startDate}
                  onChange={(e) => setExamFormData(prev => ({ ...prev, startDate: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Data de Fim *
                </label>
                <input
                  type="datetime-local"
                  value={examFormData.endDate}
                  onChange={(e) => setExamFormData(prev => ({ ...prev, endDate: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Máximo de Tentativas
                </label>
                <input
                  type="number"
                  value={examFormData.maxAttempts}
                  onChange={(e) => setExamFormData(prev => ({ ...prev, maxAttempts: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  min="1"
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="shuffleQuestions"
                  checked={examFormData.shuffleQuestions}
                  onChange={(e) => setExamFormData(prev => ({ ...prev, shuffleQuestions: e.target.checked }))}
                  className="w-4 h-4 text-orange-600 bg-gray-100 border-gray-300 rounded focus:ring-orange-500"
                />
                <label htmlFor="shuffleQuestions" className="ml-2 text-sm font-medium text-gray-700">
                  Embaralhar questões
                </label>
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={() => { setShowExamForm(false); resetExamForm(); }}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-200"
              >
                {editingExam ? 'Atualizar' : 'Criar'} Prova
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Modal para Criar/Editar Questão */}
      <Modal open={showQuestionForm} onClose={() => { setShowQuestionForm(false); resetQuestionForm(); }}>
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            {editingQuestion ? 'Editar Questão' : 'Nova Questão'}
          </h2>
          
          <form onSubmit={handleQuestionSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disciplina *
                </label>
                <select
                  value={questionFormData.disciplinaId}
                  onChange={(e) => setQuestionFormData(prev => ({ ...prev, disciplinaId: e.target.value, courseId: disciplinas.find(d => d.id === e.target.value)?.courseId || '' }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white text-gray-900"
                  required
                >
                  <option value="">Selecione uma disciplina</option>
                  {disciplinas.map(disciplina => (
                    <option key={disciplina.id} value={disciplina.id}>{disciplina.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Questão *
                </label>
                <select
                  value={questionFormData.type}
                  onChange={(e) => setQuestionFormData(prev => ({ ...prev, type: e.target.value as 'multiple' | 'essay' | 'truefalse' }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  required
                >
                  <option value="multiple">Múltipla Escolha</option>
                  <option value="essay">Dissertativa</option>
                  <option value="truefalse">Verdadeiro/Falso</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pergunta *
              </label>
              <textarea
                value={questionFormData.question}
                onChange={(e) => setQuestionFormData(prev => ({ ...prev, question: e.target.value }))}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                placeholder="Digite aqui a pergunta da questão"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Imagem da pergunta (opcional)
              </label>
              <div className="flex flex-wrap items-start gap-3">
                <input
                  type="file"
                  accept="image/*"
                  disabled={questionImageUploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleQuestionImageUpload(file);
                    e.target.value = '';
                  }}
                  className="text-sm"
                />
                {questionImageUploading && (
                  <span className="text-xs text-gray-500 self-center">Enviando imagem…</span>
                )}
                {questionFormData.imageUrl && !questionImageUploading && (
                  <button
                    type="button"
                    onClick={() => setQuestionFormData(prev => ({ ...prev, imageUrl: '' }))}
                    className="text-xs text-red-600 hover:text-red-800 underline self-center"
                  >
                    Remover imagem
                  </button>
                )}
              </div>
              {questionFormData.imageUrl && (
                <div className="mt-2">
                  <img
                    src={questionFormData.imageUrl}
                    alt="Pré-visualização da imagem da questão"
                    className="max-h-48 rounded-lg border border-gray-200 object-contain bg-gray-50"
                  />
                </div>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Formatos: JPG, PNG, WEBP. Máx. {MAX_QUESTION_IMAGE_SIZE_MB}MB. A imagem aparece para o aluno junto da pergunta.
              </p>
            </div>

            {questionFormData.type === 'multiple' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Alternativas *
                </label>
                <div className="space-y-2">
                  {questionFormData.options.map((option, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-gray-500 w-6">
                        {String.fromCharCode(65 + index)}:
                      </span>
                      <input
                        type="text"
                        value={option}
                        onChange={(e) => {
                          const newOptions = [...questionFormData.options];
                          newOptions[index] = e.target.value;
                          setQuestionFormData(prev => ({ ...prev, options: newOptions }));
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        placeholder={`Alternativa ${String.fromCharCode(65 + index)}`}
                        required
                      />
                    </div>
                  ))}
                </div>
                
                <div className="mt-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Resposta Correta *
                  </label>
                  <select
                    value={questionFormData.correctAnswer}
                    onChange={(e) => setQuestionFormData(prev => ({ ...prev, correctAnswer: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                    required
                  >
                    <option value="">Selecione a resposta correta</option>
                    {questionFormData.options.map((option, index) => (
                      <option key={index} value={index.toString()}>
                        {String.fromCharCode(65 + index)}: {option || `Alternativa ${String.fromCharCode(65 + index)}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {questionFormData.type === 'truefalse' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Resposta Correta *
                </label>
                <select
                  value={questionFormData.correctAnswer}
                  onChange={(e) => setQuestionFormData(prev => ({ ...prev, correctAnswer: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  required
                >
                  <option value="">Selecione a resposta correta</option>
                  <option value="true">Verdadeiro</option>
                  <option value="false">Falso</option>
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pontuação *
                </label>
                <input
                  type="number"
                  value={questionFormData.points}
                  onChange={(e) => setQuestionFormData(prev => ({ ...prev, points: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  min="0.1"
                  step="0.1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Dificuldade *
                </label>
                <select
                  value={questionFormData.difficulty}
                  onChange={(e) => setQuestionFormData(prev => ({ ...prev, difficulty: e.target.value as 'facil' | 'medio' | 'dificil' }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  required
                >
                  <option value="facil">Fácil</option>
                  <option value="medio">Médio</option>
                  <option value="dificil">Difícil</option>
                </select>
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={() => { setShowQuestionForm(false); resetQuestionForm(); }}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-200"
              >
                {editingQuestion ? 'Atualizar' : 'Criar'} Questão
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Modal Nova Prova da Turma — largura reduzida para evitar espaços vazios; X de fechar no canto */}
      <Modal
        open={showTurmaExamForm}
        onClose={resetTurmaExamForm}
        title={editingTurmaExam ? 'Editar Prova da Turma' : 'Nova Prova da Turma'}
        maxWidth="md"
      >
        <form onSubmit={handleTurmaExamSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Título da Prova *
                </label>
                <input
                  type="text"
                  value={turmaExamFormData.examTitle}
                  onChange={(e) => setTurmaExamFormData(prev => ({ ...prev, examTitle: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  placeholder="Ex: Avaliação de MTC - 1º Bimestre"
                  required
                />
              </div>

              {/* Filtro cascata: Curso → Disciplina → Turma (todos obrigatórios) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Curso *
                </label>
                <select
                  value={turmaExamFormData.courseId}
                  onChange={(e) => {
                    setTurmaExamSharePoolByName(false);
                    setTurmaExamSharePoolCourseIds([]);
                    setTurmaExamFormData(prev => ({
                      ...prev,
                      courseId: e.target.value,
                      disciplinaId: '',
                      turmaId: ''
                    }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900"
                  required
                >
                  <option value="">Selecione um curso</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disciplina *
                </label>
                <select
                  value={turmaExamFormData.disciplinaId}
                  onChange={(e) => {
                    const v = e.target.value;
                    setTurmaExamSharePoolByName(false);
                    setTurmaExamSharePoolCourseIds([]);
                    setTurmaExamFormData(prev => ({
                      ...prev,
                      disciplinaId: v,
                      turmaId: prev.turmaId ? (() => {
                        const turma = turmasComDisciplinaIds.find((t) => t.id === prev.turmaId);
                        const ids = turma?.disciplinaIds ?? (turma?.disciplinaId ? [turma.disciplinaId] : []);
                        return ids.includes(v) ? prev.turmaId : '';
                      })() : ''
                    }));
                  }}
                  disabled={!turmaExamFormData.courseId}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900 disabled:bg-gray-100"
                  required
                >
                  <option value="">
                    {turmaExamFormData.courseId ? 'Selecione uma disciplina' : 'Selecione um curso primeiro'}
                  </option>
                  {filteredDisciplinasForExam.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
                {turmaExamFormData.turmaId && (
                  <p className="text-xs text-gray-500 mt-0.5">Apenas disciplinas desta turma.</p>
                )}
              </div>

              {turmaExamFormData.disciplinaId && turmaExamNamesakeOtherCourses.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-sm">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 rounded border-gray-300"
                      checked={turmaExamSharePoolByName}
                      onChange={(e) => {
                        const on = e.target.checked;
                        setTurmaExamSharePoolByName(on);
                        if (on) {
                          setTurmaExamSharePoolCourseIds(turmaExamNamesakeOtherCourses.map((x) => x.courseId));
                        } else {
                          setTurmaExamSharePoolCourseIds([]);
                        }
                      }}
                    />
                    <span>
                      <span className="font-medium text-gray-800">Ampliar banco de questões</span>
                      <span className="block text-xs text-gray-600 mt-0.5">
                        Incluir questões cadastradas na mesma disciplina (mesmo nome) em outros cursos. Marque abaixo quais cursos entram no pool — a prova continua vinculada à disciplina e turma que você escolheu.
                      </span>
                    </span>
                  </label>
                  {turmaExamSharePoolByName && (
                    <div className="mt-3 pl-6 space-y-2 border-t border-amber-200/80 pt-2">
                      <p className="text-xs font-medium text-gray-700">Cursos adicionais no pool:</p>
                      {turmaExamNamesakeOtherCourses.map((row) => {
                        const checked = turmaExamSharePoolCourseIds.includes(row.courseId);
                        return (
                          <label key={row.courseId} className="flex items-center gap-2 cursor-pointer text-xs text-gray-800">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300"
                              checked={checked}
                              onChange={() => {
                                setTurmaExamSharePoolCourseIds((prev) =>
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Turma *
                </label>
                <select
                  value={turmaExamFormData.turmaId}
                  onChange={(e) => {
                    const newTurmaId = e.target.value;
                    const turma = turmasComDisciplinaIds.find((t) => t.id === newTurmaId);
                    const ids = turma?.disciplinaIds ?? (turma?.disciplinaId ? [turma.disciplinaId] : []);
                    const keepDisciplina = !turmaExamFormData.disciplinaId || ids.includes(turmaExamFormData.disciplinaId);
                    setTurmaExamAllowedStudentIds([]);
                    if (!keepDisciplina) {
                      setTurmaExamSharePoolByName(false);
                      setTurmaExamSharePoolCourseIds([]);
                    }
                    setTurmaExamFormData(prev => ({
                      ...prev,
                      turmaId: newTurmaId,
                      disciplinaId: keepDisciplina ? prev.disciplinaId : ''
                    }));
                  }}
                  disabled={!turmaExamFormData.courseId}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900 disabled:bg-gray-100"
                  required
                >
                  <option value="">
                    {turmaExamFormData.courseId ? 'Selecione uma turma' : 'Selecione um curso primeiro'}
                  </option>
                  {filteredTurmasForExam.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                {turmaExamFormData.courseId && !turmaExamFormData.disciplinaId && (
                  <p className="text-xs text-gray-500 mt-0.5">Selecione uma disciplina para filtrar as turmas.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 border border-green-100 rounded-lg p-3 bg-green-50/50">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Liberação da prova
                  </label>
                  <p className="text-xs text-gray-600 mb-2">
                    Se não selecionar nenhum aluno, a prova fica liberada para toda a turma.
                  </p>
                  {!turmaExamFormData.turmaId ? (
                    <p className="text-xs text-gray-500">Selecione a turma para liberar individualmente.</p>
                  ) : turmaExamStudents.length === 0 ? (
                    <p className="text-xs text-gray-500">Nenhum aluno matriculado nesta turma.</p>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => setTurmaExamAllowedStudentIds(turmaExamStudents.map((s) => s.id))}
                          className="px-2 py-1 text-xs rounded bg-white border border-gray-300 hover:bg-gray-50"
                        >
                          Selecionar todos
                        </button>
                        <button
                          type="button"
                          onClick={() => setTurmaExamAllowedStudentIds([])}
                          className="px-2 py-1 text-xs rounded bg-white border border-gray-300 hover:bg-gray-50"
                        >
                          Liberar turma toda
                        </button>
                        <span className="text-xs text-gray-600">
                          {turmaExamAllowedStudentIds.length === 0
                            ? 'Turma inteira'
                            : `${turmaExamAllowedStudentIds.length} aluno(s) selecionado(s)`}
                        </span>
                      </div>
                      <div className="max-h-32 overflow-y-auto border border-gray-200 rounded bg-white p-2 space-y-1">
                        {turmaExamStudents.map((student) => {
                          const checked = turmaExamAllowedStudentIds.includes(student.id);
                          return (
                            <label key={student.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  setTurmaExamAllowedStudentIds((prev) => (
                                    e.target.checked
                                      ? [...new Set([...prev, student.id])]
                                      : prev.filter((id) => id !== student.id)
                                  ));
                                }}
                                className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                              />
                              <span>{student.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Número de Questões *
                  </label>
                  <input
                    type="number"
                    value={turmaExamFormData.questionCount}
                    onChange={(e) => {
                      const nextQuestionCount = Math.max(1, parseInt(e.target.value || '1', 10) || 1);
                      const nextMaxPossible = Math.max(
                        1,
                        Math.floor(turmaExamAvailableQuestions / nextQuestionCount) || 1
                      );
                      const currentAttempts = Math.max(1, parseInt(turmaExamFormData.maxAttempts || '1', 10) || 1);
                      setTurmaExamFormData((prev) => ({
                        ...prev,
                        questionCount: String(nextQuestionCount),
                        maxAttempts: String(Math.min(currentAttempts, nextMaxPossible)),
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    min="1"
                    max="50"
                    required
                  />
                  {turmaExamFormData.disciplinaId && (
                    <p className="text-xs text-gray-500 mt-1">
                      {turmaExamAvailableQuestions} questões disponíveis
                      {turmaExamQuestionPoolDisciplinaIds.length > 1 && (
                        <span className="block text-amber-800 mt-0.5">
                          (contando {turmaExamQuestionPoolDisciplinaIds.length} disciplinas no pool — homônimos em outros cursos)
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tentativas permitidas *
                  </label>
                  <input
                    type="number"
                    value={turmaExamFormData.maxAttempts}
                    onChange={(e) => {
                      const next = Math.max(1, parseInt(e.target.value || '1', 10) || 1);
                      setTurmaExamFormData((prev) => ({
                        ...prev,
                        maxAttempts: String(Math.min(next, turmaExamMaxPossibleAttempts)),
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    min="1"
                    max={Math.max(1, turmaExamMaxPossibleAttempts)}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Máximo possível agora: {turmaExamMaxPossibleAttempts} tentativa(s) ({turmaExamAvailableQuestions} questões ÷ {turmaExamQuestionCountNum} por tentativa)
                  </p>
                  {turmaExamFormData.disciplinaId && turmaExamAvailableQuestions < turmaExamQuestionCountNum && (
                    <p className="text-xs text-red-600 mt-1 font-medium">
                      Banco insuficiente para 1 tentativa com {turmaExamQuestionCountNum} questões.
                    </p>
                  )}
                  {turmaExamFormData.disciplinaId &&
                    turmaExamAvailableQuestions >= turmaExamQuestionCountNum &&
                    turmaExamSelectedAttemptsNum >= turmaExamMaxPossibleAttempts && (
                    <p className="text-xs text-amber-600 mt-1 font-medium">
                      No limite do banco de questões para esta configuração.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duração (min) *
                  </label>
                  <input
                    type="number"
                    value={turmaExamFormData.duration}
                    onChange={(e) => setTurmaExamFormData(prev => ({ ...prev, duration: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    min="5"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Data de Início *
                </label>
                <input
                  type="datetime-local"
                  value={turmaExamFormData.startDate}
                  onChange={(e) => setTurmaExamFormData(prev => ({ ...prev, startDate: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Data de Fim *
                </label>
                <input
                  type="datetime-local"
                  value={turmaExamFormData.endDate}
                  onChange={(e) => setTurmaExamFormData(prev => ({ ...prev, endDate: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={() => { setShowTurmaExamForm(false); resetTurmaExamForm(); }}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-200"
              >
                {editingTurmaExam ? 'Atualizar' : 'Criar'} Prova da Turma
              </button>
            </div>
          </form>
      </Modal>
    </div>
  );
}
