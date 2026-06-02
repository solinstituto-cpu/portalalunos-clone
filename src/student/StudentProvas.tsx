import { useEffect, useState } from 'react';
import { getCurrentUser } from '../lib/storage';
import { useStudentPreview, useCurrentStudent } from '../contexts/StudentPreviewContext';
import { 
  getExams, getGrades, getDisciplinas, getStudents, getPortalStudentEnrollments, getTurmaExamsFromSupabase,
  getTurmaExamById, getExamQuestionsForDisciplinaPool, saveStudentExamAttempt, getStudentAttemptsForExam,
  getExamQuestionsByIds, getTurmaExamAllowedStudentsForExams,
  type ExamItem, type GradeItem, type ExamQuestionRow, type StudentAttemptRow 
} from '../lib/supabaseService';
import { pickExamQuestionsForStudent } from '../lib/examQuestionPicker';
import { useTheme } from '../contexts/ThemeContext';

// Verifica se é role de aluno (aceita variações)
function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

interface ExamWithGrade extends ExamItem {
  disciplinaName?: string;
  grade?: GradeItem;
}

/** Prova por turma normalizada para exibição; tentativas vêm do Supabase */
interface TurmaExamDisplay {
  id: string;
  type: 'turma_exam';
  title: string;
  exam_date?: string;
  disciplina_id?: string;
  disciplinaName: string;
  course_id?: string;
  turma_id?: string;
  status: string;
  duration?: number;
  max_attempts?: number;
  total_questions?: number;
  passing_score?: number;
  attempts?: StudentAttemptRow[];
  grade?: never;
}

function isWithinExamWindow(availableFrom?: string | null, availableUntil?: string | null): boolean {
  if (!availableFrom || !availableUntil) return false;
  const now = Date.now();
  const start = new Date(availableFrom).getTime();
  const end = new Date(availableUntil).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return now >= start && now <= end;
}

export default function StudentProvas() {
  const { isPreviewMode } = useStudentPreview();
  const currentStudent = useCurrentStudent();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [exams, setExams] = useState<(ExamWithGrade | TurmaExamDisplay)[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'todas' | 'pendentes' | 'realizadas'>('todas');
  const [showRealizarModal, setShowRealizarModal] = useState(false);
  const [selectedExamToRealizar, setSelectedExamToRealizar] = useState<(ExamWithGrade | TurmaExamDisplay) | null>(null);
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);
  /** Questões da tentativa expandida (para mostrar acerto/erro por questão) */
  const [expandedAttemptQuestions, setExpandedAttemptQuestions] = useState<Record<string, ExamQuestionRow[]>>({});
  // Tela de realizar prova (turma_exam)
  const [examScreen, setExamScreen] = useState<{
    exam: TurmaExamDisplay;
    questions: ExamQuestionRow[];
    answers: number[];
    submitting: boolean;
  } | null>(null);

  useEffect(() => {
    loadData();
  }, [isPreviewMode, currentStudent?.id]);

  useEffect(() => {
    if (!expandedResultId || expandedAttemptQuestions[expandedResultId]) return;
    const exam = exams.find((e) => e.id === expandedResultId);
    if (!exam || !('type' in exam) || exam.type !== 'turma_exam') return;
    const te = exam as TurmaExamDisplay;
    const att = getTurmaExamLatestAttempt(te);
    if (!att?.question_ids?.length) return;
    getExamQuestionsByIds(att.question_ids).then((q) =>
      setExpandedAttemptQuestions((prev) => ({ ...prev, [expandedResultId]: q }))
    );
  }, [expandedResultId, exams]);

  const loadData = async () => {
    const user = getCurrentUser();
    const isStudent = user && isStudentRole(user.role);
    const isPreviewWithStudent = isPreviewMode && currentStudent;
    if (!isStudent && !isPreviewWithStudent) {
      setLoading(false);
      return;
    }

    const effectiveId = isPreviewWithStudent ? currentStudent.id : user?.id;
    try {
      const studentsData = await getStudents();
      const student = isPreviewWithStudent
        ? studentsData.find((s: { id?: string; user_id?: string }) => s.id === effectiveId || s.user_id === effectiveId)
        : (user ? studentsData.find((s: { user_id?: string }) => s.user_id === user.id) : undefined);

      const [allExams, allGrades, disciplinas, enrollments] = await Promise.all([
        getExams(),
        getGrades(),
        getDisciplinas(),
        effectiveId ? getPortalStudentEnrollments(effectiveId) : Promise.resolve([])
      ]);

      const courseId = isPreviewWithStudent ? currentStudent.courseId : user?.courseId;
      const turmaId = isPreviewWithStudent ? currentStudent.turmaId : user?.turmaId;
      const allowedTurmaIds = enrollments.length > 0
        ? new Set(enrollments.map((e) => e.turma_id).filter(Boolean))
        : (turmaId ? new Set([turmaId]) : new Set<string>());
      const allowedPairs = new Set(
        enrollments.map((e) => `${e.course_id ?? ''}:${e.turma_id ?? ''}`)
      );
      const turmaDisciplinaAllow = new Map<string, Set<string>>();
      const turmaHasComplete = new Set<string>();
      for (const e of enrollments) {
        if (!e.turma_id) continue;
        const discIds = Array.isArray(e.disciplina_ids) ? e.disciplina_ids : [];
        if (discIds.length === 0) {
          turmaHasComplete.add(e.turma_id);
          continue;
        }
        const set = turmaDisciplinaAllow.get(e.turma_id) || new Set<string>();
        discIds.forEach((id) => set.add(id));
        turmaDisciplinaAllow.set(e.turma_id, set);
      }

      const allowsDisciplinaInTurma = (turma: string | undefined, disciplinaId?: string): boolean => {
        if (!turma) return true;
        if (!disciplinaId) return true;
        if (turmaHasComplete.has(turma)) return true;
        const set = turmaDisciplinaAllow.get(turma);
        if (!set) return false;
        return set.has(disciplinaId);
      };

      const studentExams = allExams.filter((exam) => {
        if (!exam.course_id && !exam.turma_id) return true;
        if (allowedPairs.size > 0) {
          if (!allowedPairs.has(`${exam.course_id ?? ''}:${exam.turma_id ?? ''}`)) return false;
          return allowsDisciplinaInTurma(exam.turma_id, exam.disciplina_id);
        }
        const legacyAllowed = exam.course_id === courseId || exam.turma_id === turmaId;
        if (!legacyAllowed) return false;
        return allowsDisciplinaInTurma(exam.turma_id, exam.disciplina_id);
      });

      const gradeStudentIds = student
        ? [student.id, (student as { user_id?: string }).user_id].filter(Boolean)
        : [];
      const examsWithGrades: ExamWithGrade[] = studentExams.map((exam) => {
        const grade = student
          ? allGrades.find((g) => g.exam_id === exam.id && !!g.student_id && gradeStudentIds.includes(g.student_id))
          : undefined;
        return {
          ...exam,
          disciplinaName: disciplinas.find((d) => d.id === exam.disciplina_id)?.name || 'Geral',
          grade
        };
      });

      const turmaIdsList = Array.from(allowedTurmaIds);
      const turmaExamsFromDb = await getTurmaExamsFromSupabase(turmaIdsList);
      const turmaExamsScoped = turmaExamsFromDb.filter((te) => allowsDisciplinaInTurma(te.turma_id, te.disciplina_id));
      const allowedRows = await getTurmaExamAllowedStudentsForExams(turmaExamsScoped.map((te) => te.id));
      const allowedByExam = new Map<string, Set<string>>();
      for (const row of allowedRows) {
        const cur = allowedByExam.get(row.exam_id) || new Set<string>();
        cur.add(row.student_id);
        allowedByExam.set(row.exam_id, cur);
      }
      const turmaExamsVisible = turmaExamsScoped.filter((te) => {
        // Sem linhas de liberação individual = prova liberada para a turma toda.
        const allowedSet = allowedByExam.get(te.id);
        if (!allowedSet || allowedSet.size === 0) return true;
        return Boolean(student?.id && allowedSet.has(student.id));
      });
      const turmaExamsForStudent: TurmaExamDisplay[] = await Promise.all(
        turmaExamsVisible.map(async (te) => {
          const attempts = student ? await getStudentAttemptsForExam(student.id, te.id) : [];
          return {
            id: te.id,
            type: 'turma_exam' as const,
            title: te.title,
            exam_date: te.available_from,
            disciplina_id: te.disciplina_id,
            disciplinaName: disciplinas.find((d) => d.id === te.disciplina_id)?.name || 'Geral',
            turma_id: te.turma_id,
            status: (() => {
              const now = Date.now();
              const start = new Date(te.available_from).getTime();
              const end = new Date(te.available_until).getTime();
              if (now < start) return 'agendada';
              if (now > end) return 'finalizada';
              return 'em_andamento';
            })(),
            duration: te.duration_minutes,
            max_attempts: te.max_attempts ?? 3,
            total_questions: te.total_questions,
            passing_score: te.passing_score,
            attempts
          };
        })
      );

      const merged = [...examsWithGrades, ...turmaExamsForStudent];
      merged.sort((a, b) => {
        const aDate = 'exam_date' in a ? a.exam_date : undefined;
        const bDate = 'exam_date' in b ? b.exam_date : undefined;
        const timeA = aDate ? new Date(aDate).getTime() : 0;
        const timeB = bDate ? new Date(bDate).getTime() : 0;
        if (timeA !== timeB) return timeA - timeB;
        const aDone = 'grade' in a && a.grade;
        const bDone = 'grade' in b && b.grade;
        if (!aDone && bDone) return -1;
        if (aDone && !bDone) return 1;
        return 0;
      });

      setExams(merged);
    } catch (error) {
      console.error('Erro ao carregar provas:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Data não definida';
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { 
      weekday: 'long', 
      day: '2-digit', 
      month: 'long',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (exam: ExamWithGrade | TurmaExamDisplay) => {
    const grade = 'grade' in exam ? exam.grade : undefined;
    const status = exam.status;
    const d = (db: string, lb: string) => isDark ? db : lb;
    if (grade?.status === 'corrigida') {
      const percentage = grade.percentage || 0;
      if (percentage >= 70) return d('bg-green-500/30 text-green-200 border-green-400/30', 'bg-green-100 text-green-800 border-green-300');
      if (percentage >= 50) return d('bg-amber-500/30 text-amber-200 border-amber-400/30', 'bg-amber-100 text-amber-800 border-amber-300');
      return d('bg-red-500/30 text-red-200 border-red-400/30', 'bg-red-100 text-red-800 border-red-300');
    }
    if (status === 'finalizada' && !grade) return d('bg-gray-500/30 text-gray-200 border-gray-400/30', 'bg-gray-100 text-gray-800 border-gray-300');
    if (status === 'agendada') return d('bg-blue-500/30 text-blue-200 border-blue-400/30', 'bg-blue-100 text-blue-800 border-blue-300');
    if (status === 'em_andamento') return d('bg-purple-500/30 text-purple-200 border-purple-400/30', 'bg-purple-100 text-purple-800 border-purple-300');
    return d('bg-gray-500/30 text-gray-200 border-gray-400/30', 'bg-gray-100 text-gray-800 border-gray-300');
  };

  const getStatusText = (exam: ExamWithGrade | TurmaExamDisplay) => {
    const grade = 'grade' in exam ? exam.grade : undefined;
    const status = exam.status;
    if (grade?.status === 'corrigida') return 'Corrigida';
    if (grade?.status === 'pendente') return 'Aguardando correção';
    if (status === 'finalizada' && !grade) return 'Não realizada';
    if (status === 'agendada') return 'Agendada';
    if (status === 'em_andamento') return 'Em andamento';
    if (status === 'cancelada') return 'Cancelada';
    return status;
  };

  const getTypeIcon = (type?: string) => {
    switch (type) {
      case 'prova': return '📝';
      case 'trabalho': return '📋';
      case 'atividade': return '✏️';
      case 'simulado': return '🎯';
      default: return '📄';
    }
  };

  const hasTurmaExamGrade = (exam: TurmaExamDisplay) => (exam.attempts?.length ?? 0) > 0;
  const getTurmaExamLatestAttempt = (exam: TurmaExamDisplay): StudentAttemptRow | undefined =>
    exam.attempts?.[0];

  const filteredExams = exams.filter((exam) => {
    const grade = 'grade' in exam ? exam.grade : undefined;
    const turmaDone = 'type' in exam && exam.type === 'turma_exam' && hasTurmaExamGrade(exam as TurmaExamDisplay);
    const done = grade?.status === 'corrigida' || turmaDone;
    if (filter === 'pendentes') return !done;
    if (filter === 'realizadas') return done;
    return true;
  });

  const stats = {
    total: exams.length,
    realizadas: exams.filter((e) => ('grade' in e && e.grade?.status === 'corrigida') || ('type' in e && e.type === 'turma_exam' && hasTurmaExamGrade(e as TurmaExamDisplay))).length,
    pendentes: exams.filter((e) => {
      const g = 'grade' in e ? e.grade : undefined;
      const turma = 'type' in e && e.type === 'turma_exam' ? e as TurmaExamDisplay : null;
      const done = g?.status === 'corrigida' || (turma && hasTurmaExamGrade(turma));
      return !done && (e.status === 'agendada' || e.status === 'em_andamento' || (turma && (turma.attempts?.length ?? 0) < (turma.max_attempts ?? 3)));
    }).length,
    mediaGeral: (() => {
      const fromGrades = exams.filter((e): e is ExamWithGrade => 'grade' in e && e.grade?.status === 'corrigida' && e.grade.percentage != null);
      const fromTurma = exams.filter((e): e is TurmaExamDisplay => 'type' in e && e.type === 'turma_exam' && hasTurmaExamGrade(e));
      const pctGrades = fromGrades.map((e) => e.grade!.percentage!);
      const pctTurma = fromTurma.map((e) => {
        const att = getTurmaExamLatestAttempt(e);
        const total = e.total_questions || 10;
        return att ? Math.round((att.score / total) * 100) : 0;
      });
      const all = [...pctGrades, ...pctTurma];
      if (all.length === 0) return 0;
      return Math.round(all.reduce((a, b) => a + b, 0) / all.length);
    })()
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className={`animate-spin rounded-full h-16 w-16 border-b-2 ${isDark ? 'border-blue-400' : 'border-orange-500'}`}></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Provas e Avaliações</h1>
        <p className={`mt-2 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>
          Acompanhe suas provas, trabalhos e atividades acadêmicas.
        </p>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className={`rounded-xl p-4 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.total}</div>
          <div className={`text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Total de provas</div>
        </div>
        <div className={`rounded-xl p-4 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="text-3xl font-bold text-green-500">{stats.realizadas}</div>
          <div className={`text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Realizadas</div>
        </div>
        <div className={`rounded-xl p-4 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="text-3xl font-bold text-amber-500">{stats.pendentes}</div>
          <div className={`text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Pendentes</div>
        </div>
        <div className={`rounded-xl p-4 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className={`text-3xl font-bold ${
            stats.mediaGeral >= 70 ? 'text-green-500' :
            stats.mediaGeral >= 50 ? 'text-amber-500' :
            'text-red-500'
          }`}>
            {stats.mediaGeral}%
          </div>
          <div className={`text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Média geral</div>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-2">
        {(['todas', 'pendentes', 'realizadas'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg transition-all ${
              filter === f 
                ? isDark ? 'bg-blue-500/30 text-blue-200 border border-blue-400/30' : 'bg-orange-500 text-white border border-orange-600'
                : isDark ? 'bg-white/10 text-blue-300 hover:bg-white/20' : 'bg-white border border-orange-200 text-gray-700 hover:bg-orange-50'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Lista de provas */}
      {filteredExams.length === 0 ? (
        <div className={`rounded-2xl p-8 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="text-5xl mb-4">📝</div>
          <p className={isDark ? 'text-blue-300' : 'text-gray-600'}>Nenhuma prova encontrada.</p>
          <p className={`text-sm mt-2 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>As provas serão exibidas aqui quando forem agendadas.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredExams.map((exam) => {
            const isTurmaExam = 'type' in exam && exam.type === 'turma_exam';
            const title = isTurmaExam ? exam.title : (exam as ExamWithGrade).title;
            const examDate = 'exam_date' in exam ? exam.exam_date : undefined;
            const duration = isTurmaExam ? (exam as TurmaExamDisplay).duration : (exam as ExamWithGrade).duration_minutes;
            const totalPoints = 'total_points' in exam ? (exam as ExamWithGrade).total_points : 10;
            const grade = 'grade' in exam ? (exam as ExamWithGrade).grade : undefined;
            const description = 'description' in exam ? (exam as ExamWithGrade).description : undefined;
            return (
            <div
              key={exam.id}
              className={`rounded-2xl p-6 border transition-all ${isDark ? 'bg-white/10 backdrop-blur-xl hover:bg-white/15' : 'bg-white shadow hover:bg-orange-50/50'} ${getStatusColor(exam)}`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-3xl ${isDark ? 'bg-white/10' : 'bg-orange-100'}`}>
                  {getTypeIcon(isTurmaExam ? 'prova' : (exam as ExamWithGrade).type)}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
                      <p className={isDark ? 'text-blue-300' : 'text-gray-600'}>{exam.disciplinaName}{isTurmaExam ? ' • Prova por Turma' : ''}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm ${getStatusColor(exam)}`}>
                      {getStatusText(exam)}
                    </span>
                  </div>
                  
                  {description && (
                    <p className={`text-sm mt-2 ${isDark ? 'text-blue-400' : 'text-gray-600'}`}>{description}</p>
                  )}
                  
                  <div className={`mt-4 flex flex-wrap items-center gap-4 text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>
                    <div className="flex items-center gap-2">
                      <span>📅</span>
                      <span>{formatDate(examDate)}</span>
                    </div>
                    
                    {duration != null && (
                      <div className="flex items-center gap-2">
                        <span>⏱️</span>
                        <span>{duration} min</span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2">
                      <span>📊</span>
                      <span>Valor: {totalPoints || 10} pontos</span>
                    </div>
                  </div>

                  {/* Botões Realizar / Ver resultado */}
                  <div className="mt-4 flex flex-wrap gap-3">
                    {isTurmaExam ? (
                      <>
                        {exam.status === 'em_andamento' && ((exam as TurmaExamDisplay).attempts?.length ?? 0) < ((exam as TurmaExamDisplay).max_attempts ?? 3) && (
                          <button
                            type="button"
                            onClick={async () => {
                              const te = exam as TurmaExamDisplay;
                              setSelectedExamToRealizar(exam);
                              const full = await getTurmaExamById(te.id);
                              if (!full?.disciplina_id) return;
                              if (!isWithinExamWindow(full.available_from, full.available_until)) {
                                alert('Esta prova só pode ser respondida no dia e horário agendados.');
                                await loadData();
                                return;
                              }
                              const user = getCurrentUser();
                              const isPreviewWithStudent = isPreviewMode && currentStudent;
                              const studentsData = await getStudents();
                              const studentId = isPreviewWithStudent
                                ? currentStudent!.id
                                : (user
                                    ? studentsData.find((s: { user_id?: string }) => s.user_id === user.id)?.id
                                    : undefined);
                              if (!studentId) {
                                alert('Não foi possível identificar seu cadastro de aluno. Fale com a secretaria.');
                                return;
                              }
                              const pool =
                                full.question_pool_disciplina_ids &&
                                Array.isArray(full.question_pool_disciplina_ids) &&
                                full.question_pool_disciplina_ids.length > 0
                                  ? full.question_pool_disciplina_ids
                                  : [full.disciplina_id];
                              const allQ = await getExamQuestionsForDisciplinaPool(pool);
                              const n = Math.min(full.total_questions || 10, Math.max(1, allQ.length));
                              const attemptIndex = te.attempts?.length ?? 0;
                              const seed = `${full.id}:${studentId}:${attemptIndex}`;
                              const questions = pickExamQuestionsForStudent(allQ, n, seed);
                              setExamScreen({ exam: te, questions, answers: [], submitting: false });
                            }}
                            className="px-4 py-2 bg-green-500/80 hover:bg-green-500 text-white rounded-lg font-medium transition-all"
                          >
                            Realizar prova
                          </button>
                        )}
                        {hasTurmaExamGrade(exam as TurmaExamDisplay) && (
                          <button
                            type="button"
                            onClick={() => setExpandedResultId(expandedResultId === exam.id ? null : exam.id)}
                            className="px-4 py-2 bg-blue-500/80 hover:bg-blue-500 text-white rounded-lg font-medium transition-all"
                          >
                            Ver prova corrigida
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {(exam.status === 'agendada' || exam.status === 'em_andamento') && !grade?.status && (
                          <button
                            type="button"
                            onClick={() => { setSelectedExamToRealizar(exam); setShowRealizarModal(true); }}
                            className="px-4 py-2 bg-green-500/80 hover:bg-green-500 text-white rounded-lg font-medium transition-all"
                          >
                            Realizar prova
                          </button>
                        )}
                        {grade?.status === 'corrigida' && (
                          <button
                            type="button"
                            onClick={() => setExpandedResultId(expandedResultId === exam.id ? null : exam.id)}
                            className="px-4 py-2 bg-blue-500/80 hover:bg-blue-500 text-white rounded-lg font-medium transition-all"
                          >
                            Ver resultado
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {(grade?.status === 'corrigida' || (isTurmaExam && hasTurmaExamGrade(exam as TurmaExamDisplay))) && (
                    <div id={`result-${exam.id}`} className={`mt-4 p-4 rounded-xl ${isDark ? 'bg-white/10' : 'bg-orange-50'} ${expandedResultId !== exam.id ? 'hidden' : ''}`}>
                      {grade?.status === 'corrigida' ? (
                        <>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className={isDark ? 'text-blue-300' : 'text-gray-600'}>Sua nota:</span>
                              <span className={`ml-2 text-2xl font-bold ${
                                (grade.percentage || 0) >= 70 ? 'text-green-500' :
                                (grade.percentage || 0) >= 50 ? 'text-amber-500' :
                                'text-red-500'
                              }`}>
                                {grade.score}/{grade.max_score || 10}
                              </span>
                              <span className={`ml-2 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>({grade.percentage}%)</span>
                            </div>
                            <div className={`px-3 py-1 rounded-full text-sm ${
                              (grade.percentage || 0) >= (('passing_score' in exam ? (exam as ExamWithGrade).passing_score : 60) || 60) 
                                ? isDark ? 'bg-green-500/30 text-green-200' : 'bg-green-100 text-green-800'
                                : isDark ? 'bg-red-500/30 text-red-200' : 'bg-red-100 text-red-800'
                            }`}>
                              {(grade.percentage || 0) >= (('passing_score' in exam ? (exam as ExamWithGrade).passing_score : 60) || 60) ? '✓ Aprovado' : '✗ Reprovado'}
                            </div>
                          </div>
                          {grade.feedback && (
                            <div className={`mt-3 p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-white'}`}>
                              <span className={`text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Feedback do professor:</span>
                              <p className={`mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{grade.feedback}</p>
                            </div>
                          )}
                          {(grade as { correct_count?: number; wrong_count?: number; attempt?: number }).attempt != null && (
                            <div className={`mt-3 p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-white'}`}>
                              <span className={`text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Tentativa {(grade as { attempt?: number }).attempt}:</span>
                              <p className={`mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                Acertos: <span className="text-green-500">{(grade as { correct_count?: number }).correct_count ?? '-'}</span>
                                {' · '}
                                Erros: <span className="text-red-500">{(grade as { wrong_count?: number }).wrong_count ?? '-'}</span>
                              </p>
                            </div>
                          )}
                        </>
                      ) : isTurmaExam && (() => {
                        const te = exam as TurmaExamDisplay;
                        const att = getTurmaExamLatestAttempt(te);
                        if (!att) return null;
                        const total = te.total_questions || 10;
                        const pct = total > 0 ? Math.round((att.score / total) * 100) : 0;
                        const passing = te.passing_score ?? 60;
                        const wrong = total - att.score;
                        return (
                          <>
                            <div className="flex items-center justify-between">
                              <div>
                                <span className={isDark ? 'text-blue-300' : 'text-gray-600'}>Sua nota (última tentativa):</span>
                                <span className={`ml-2 text-2xl font-bold ${
                                  pct >= 70 ? 'text-green-500' : pct >= 50 ? 'text-amber-500' : 'text-red-500'
                                }`}>
                                  {att.score}/{total}
                                </span>
                                <span className={`ml-2 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>({pct}%)</span>
                              </div>
                              <div className={`px-3 py-1 rounded-full text-sm ${pct >= passing ? (isDark ? 'bg-green-500/30 text-green-200' : 'bg-green-100 text-green-800') : (isDark ? 'bg-red-500/30 text-red-200' : 'bg-red-100 text-red-800')}`}>
                                {pct >= passing ? '✓ Aprovado' : '✗ Reprovado'}
                              </div>
                            </div>
                            <div className={`mt-3 p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-white'}`}>
                              <p className={`mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                Acertos: <span className="text-green-500">{att.score}</span>
                                {' · '}
                                Erros: <span className="text-red-500">{wrong}</span>
                              </p>
                            </div>
                            {(te.attempts?.length ?? 0) > 1 && (
                              <p className={`text-sm mt-2 ${isDark ? 'text-blue-400/80' : 'text-gray-500'}`}>Você tem {te.attempts?.length} tentativa(s). Mostrando a mais recente.</p>
                            )}
                            {att.question_ids?.length !== undefined && att.question_ids?.length > 0 && expandedAttemptQuestions[te.id] === undefined && (
                              <p className={`text-sm mt-3 ${isDark ? 'text-blue-300/80' : 'text-gray-500'}`}>Carregando quais questões você acertou e errou...</p>
                            )}
                            {expandedAttemptQuestions[te.id]?.length > 0 && att.answers?.length > 0 && (
                              <div className={`mt-4 border rounded-xl overflow-hidden ${isDark ? 'border-white/20' : 'border-orange-200'}`}>
                                <div className={`px-4 py-2 border-b ${isDark ? 'bg-white/10 border-white/20' : 'bg-orange-50 border-orange-200'}`}>
                                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Prova corrigida</p>
                                  <p className={`text-xs mt-0.5 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Veja cada questão: sua resposta e a resposta correta.</p>
                                </div>
                                <div className={isDark ? 'divide-y divide-white/10' : 'divide-y divide-orange-100'}>
                                  {expandedAttemptQuestions[te.id].map((q, idx) => {
                                    const studentChoice = att.answers[idx];
                                    const correct = studentChoice === q.correct_answer;
                                    const opts = q.options || [];
                                    const studentText = studentChoice >= 0 && opts[studentChoice] != null ? opts[studentChoice] : 'Não respondida';
                                    const correctText = opts[q.correct_answer] ?? '';
                                    return (
                                      <div key={q.id} className={`p-4 ${correct ? (isDark ? 'bg-green-500/5' : 'bg-green-50') : (isDark ? 'bg-red-500/5' : 'bg-red-50')}`}>
                                        <div className="flex items-start gap-3">
                                          <span className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${correct ? (isDark ? 'bg-green-500/30 text-green-200' : 'bg-green-100 text-green-800') : (isDark ? 'bg-red-500/30 text-red-200' : 'bg-red-100 text-red-800')}`}>
                                            {correct ? '✓' : '✗'}
                                          </span>
                                          <div className="min-w-0 flex-1 space-y-2">
                                            <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                              <span className={isDark ? 'text-blue-400' : 'text-orange-600'}>Questão {idx + 1}</span> — {q.question}
                                            </p>
                                            {q.image_url && (
                                              <img
                                                src={q.image_url}
                                                alt={`Imagem da questão ${idx + 1}`}
                                                className="max-h-56 rounded-lg border border-white/20 object-contain bg-white/80"
                                              />
                                            )}
                                            <div className="grid gap-1 text-sm">
                                              <p className={correct ? 'text-green-600' : 'text-red-600'}>
                                                <span className={isDark ? 'text-blue-300' : 'text-gray-600'}>Sua resposta:</span> {studentText}
                                                {correct ? ' (certa)' : ' (errada)'}
                                              </p>
                                              <p className="text-green-600">
                                                <span className={isDark ? 'text-blue-300' : 'text-gray-600'}>Resposta correta:</span> {correctText}
                                              </p>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                            {att.answers?.length > 0 && !(expandedAttemptQuestions[te.id]?.length > 0) && (!att.question_ids?.length || Array.isArray(expandedAttemptQuestions[te.id])) && (
                              <p className={`text-sm mt-3 p-3 rounded-lg ${isDark ? 'text-blue-400/80 bg-white/5' : 'text-gray-600 bg-orange-50'}`}>
                                O detalhe por questão não está disponível para esta tentativa. Refaça a prova para ver quais acertou e errou.
                              </p>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );})}
        </div>
      )}

      {/* Tela de realizar prova (turma_exam): questões e envio */}
      {examScreen && (
        <div className="fixed inset-0 bg-black/80 flex flex-col z-50 overflow-auto">
          <div className={`sticky top-0 border-b p-4 flex items-center justify-between ${isDark ? 'bg-slate-800/95 border-white/20' : 'bg-white border-orange-200 shadow'}`}>
            <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{examScreen.exam.title}</h2>
            <button
              type="button"
              onClick={() => !examScreen.submitting && setExamScreen(null)}
              className={`px-3 py-1.5 rounded-lg ${isDark ? 'text-blue-300 hover:text-white' : 'text-orange-600 hover:text-orange-800'}`}
            >
              Sair
            </button>
          </div>
          <div className="p-6 max-w-2xl mx-auto w-full space-y-6">
            {examScreen.questions.length === 0 ? (
              <p className={isDark ? 'text-blue-300' : 'text-gray-600'}>Nenhuma questão cadastrada para esta disciplina. Avise o professor.</p>
            ) : (
              examScreen.questions.map((q, idx) => (
                <div key={q.id} className={`rounded-xl p-4 border ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200 shadow'}`}>
                  <p className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {idx + 1}. {q.question}
                  </p>
                  {q.image_url && (
                    <img
                      src={q.image_url}
                      alt={`Imagem da questão ${idx + 1}`}
                      className="mb-3 max-h-72 w-full rounded-lg border border-white/20 object-contain bg-white/90"
                    />
                  )}
                  <div className="space-y-2">
                    {(q.options || []).map((opt, optIdx) => (
                      <label key={optIdx} className={`flex items-center gap-2 cursor-pointer ${isDark ? 'text-blue-100 hover:text-white' : 'text-gray-700 hover:text-gray-900'}`}>
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={examScreen.answers[idx] === optIdx}
                          onChange={() => {
                            const next = [...examScreen.answers];
                            next[idx] = optIdx;
                            setExamScreen((s) => s ? { ...s, answers: next } : null);
                          }}
                          className="rounded border-white/30"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))
            )}
            {examScreen.questions.length > 0 && (
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setExamScreen(null)}
                  className={`px-4 py-2 rounded-lg ${isDark ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-orange-100 hover:bg-orange-200 text-orange-800'}`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={examScreen.submitting || !examScreen.questions.every((_, i) => examScreen.answers[i] !== undefined)}
                  onClick={async () => {
                    const user = getCurrentUser();
                    const isPreviewWithStudent = isPreviewMode && currentStudent;
                    let studentId: string | undefined;
                    if (isPreviewWithStudent) {
                      studentId = currentStudent!.id;
                    } else if (user) {
                      const studentsData = await getStudents();
                      studentId = studentsData.find((s) => s.user_id === user.id)?.id;
                    }
                    if (!studentId) return;
                    const fullExam = await getTurmaExamById(examScreen.exam.id);
                    if (!fullExam || !isWithinExamWindow(fullExam.available_from, fullExam.available_until)) {
                      alert('O período desta prova expirou ou ainda não iniciou.');
                      setExamScreen(null);
                      await loadData();
                      return;
                    }
                    setExamScreen((s) => s ? { ...s, submitting: true } : null);
                    const correct = examScreen.questions.reduce((acc, q, i) => acc + (examScreen.answers[i] === q.correct_answer ? 1 : 0), 0);
                    const answers = examScreen.answers.slice(0, examScreen.questions.length);
                    for (let i = 0; i < examScreen.questions.length; i++) {
                      if (answers[i] === undefined) answers[i] = -1;
                    }
                    await saveStudentExamAttempt({
                      student_id: studentId,
                      exam_id: examScreen.exam.id,
                      answers,
                      score: correct,
                      completed_at: new Date().toISOString(),
                      question_ids: examScreen.questions.map((q) => q.id)
                    });
                    setExamScreen(null);
                    loadData();
                  }}
                  className="px-6 py-2 bg-green-500/80 hover:bg-green-500 disabled:opacity-50 text-white rounded-lg font-medium"
                >
                  {examScreen.submitting ? 'Enviando…' : 'Enviar prova'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Realizar prova (apenas para provas que não são por turma) */}
      {showRealizarModal && selectedExamToRealizar && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className={`rounded-2xl border p-6 max-w-md w-full shadow-xl ${isDark ? 'bg-slate-800 border-white/20' : 'bg-white border-orange-200'}`}>
            <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Realizar prova</h3>
            <p className={`text-sm mb-4 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>
              A prova &quot;{('title' in selectedExamToRealizar ? selectedExamToRealizar.title : (selectedExamToRealizar as ExamWithGrade).title)}&quot; estará disponível em breve nesta tela. Você poderá responder às questões, enviar e ver seu resultado com acertos e erros por tentativa.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => { setShowRealizarModal(false); setSelectedExamToRealizar(null); }}
                className={`px-4 py-2 rounded-lg ${isDark ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-orange-100 hover:bg-orange-200 text-orange-800'}`}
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
