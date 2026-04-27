import { useEffect, useMemo, useState } from 'react';
import { getCurrentUser } from '../lib/storage';
import { 
  getGrades, getExams, getDisciplinas, getCourses, getStudents, getEvents, getPortalStudentEnrollments,
  getTurmaExamsFromSupabase, getStudentAttemptsForExam, eventMatchesStudentEnrollments,
  type GradeItem, type DisciplinaItem, type CourseItem 
} from '../lib/supabaseService';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import { useTheme } from '../contexts/ThemeContext';
import { useStudentPreview } from '../contexts/StudentPreviewContext';
import { 
  getPracticalGrades, 
  getStudentBonuses,
  calculateStudentGrade,
  filterManualProvaGradesForDisciplina,
  pickManualProvaScoreFromLoadedGrades,
  mergeStudentGradeSummaryWithManualProva,
  type PracticalGrade,
  type ExerciseBonus,
  type StudentGradeSummary,
} from '../features/exercicios';
import jsPDF from 'jspdf';

// Verifica se é role de aluno (aceita variações)
function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

interface DisciplinaGrades {
  disciplina: DisciplinaItem;
  grades: (GradeItem & { examTitle?: string; examType?: string })[];
  average: number;
  status: 'aprovado' | 'reprovado' | 'em_andamento' | 'pendente';
  practicalGrade?: number;
  bonusTotal?: number;
  finalGrade?: number;
  /** Quando a disciplina tem nota prática: mesmo cálculo do portal (gestão/professor). */
  gradeSummary?: StudentGradeSummary | null;
}

interface AttendanceStats {
  disciplinaId: string;
  totalClasses: number;
  present: number;
  absent: number;
  percentage: number;
}

export default function StudentNotas() {
  const [disciplinaGrades, setDisciplinaGrades] = useState<DisciplinaGrades[]>([]);
  const [course, setCourse] = useState<CourseItem | null>(null);
  const [studentName, setStudentName] = useState('');
  const [loading, setLoading] = useState(true);
  const [attendanceStats, setAttendanceStats] = useState<AttendanceStats[]>([]);
  const [overallAverage, setOverallAverage] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [approvalCriteria, setApprovalCriteria] = useState({
    minAverage: 60, // Por padrão em percentual 0-100
    minFrequency: 75,
  });
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const pendingCount = useMemo(
    () => disciplinaGrades.filter((d) => d.status === 'pendente').length,
    [disciplinaGrades]
  );
  const sortedDisciplinaGrades = useMemo(() => {
    const statusPriority: Record<DisciplinaGrades['status'], number> = {
      aprovado: 0,
      reprovado: 1,
      em_andamento: 2,
      pendente: 3,
    };

    return [...disciplinaGrades].sort((a, b) => {
      const byStatus = statusPriority[a.status] - statusPriority[b.status];
      if (byStatus !== 0) return byStatus;
      return a.disciplina.name.localeCompare(b.disciplina.name, 'pt-BR');
    });
  }, [disciplinaGrades]);

  const { isPreviewMode, currentStudent } = useStudentPreview();

  useEffect(() => {
    loadData();
  }, [isPreviewMode, currentStudent?.id]);

  const loadData = async () => {
    const user = getCurrentUser();
    const isPreviewWithStudent = isPreviewMode && currentStudent;
    if (!isPreviewWithStudent && (!user || !isStudentRole(user.role))) {
      setLoading(false);
      return;
    }

    setStudentName(isPreviewWithStudent ? currentStudent!.name : (user?.name || 'Aluno'));

    try {
      const schoolSettings = await getSchoolSettings();
      const minAvgPct = schoolSettings ? (schoolSettings.min_average_approval ?? 7.0) * 10 : 60;
      const minFrequency = schoolSettings?.min_frequency_approval ?? 75;
      if (schoolSettings) {
        setApprovalCriteria({ minAverage: minAvgPct, minFrequency });
      }

      const studentsData = await getStudents();
      const student = isPreviewWithStudent
        ? studentsData.find((s: { id?: string; user_id?: string }) => s.id === currentStudent!.id || s.user_id === currentStudent!.id)
        : studentsData.find((s: { user_id?: string }) => s.user_id === user!.id);

      const effectiveId = isPreviewWithStudent ? currentStudent!.id : user!.id;
      const [allGrades, allExams, disciplinas, courses, events, enrollments] = await Promise.all([
        getGrades(),
        getExams(),
        getDisciplinas(),
        getCourses(),
        getEvents(),
        getPortalStudentEnrollments(effectiveId),
      ]);

      const enrolledCourseIds = enrollments.length > 0
        ? [...new Set(enrollments.map((e) => e.course_id).filter(Boolean))]
        : (isPreviewWithStudent ? (currentStudent!.courseId ? [currentStudent!.courseId] : []) : (user!.courseId ? [user!.courseId] : []));
      const enrolledTurmaIds = enrollments.length > 0
        ? new Set(enrollments.map((e) => e.turma_id).filter(Boolean))
        : (isPreviewWithStudent ? (currentStudent!.turmaId ? new Set([currentStudent!.turmaId]) : new Set<string>()) : (user!.turmaId ? new Set([user!.turmaId]) : new Set<string>()));

      const userCourse = enrolledCourseIds.length > 0
        ? courses.find((c) => c.id === enrolledCourseIds[0])
        : courses.find((c) => c.id === (isPreviewWithStudent ? currentStudent!.courseId : user!.courseId));
      setCourse(userCourse || null);

      // Respeitar matrícula por disciplina:
      // - enrollment.disciplina_ids preenchido => apenas essas disciplinas
      // - enrollment.disciplina_ids vazio => matrícula completa no curso/turma (todas as disciplinas do curso)
      const enrollmentScopedDisciplinaIds = new Set<string>();
      const hasAnyRestrictiveEnrollment = enrollments.some(
        (e) => Array.isArray(e.disciplina_ids) && e.disciplina_ids.length > 0
      );
      for (const e of enrollments) {
        const discs = Array.isArray(e.disciplina_ids) ? e.disciplina_ids.filter(Boolean) : [];
        if (discs.length > 0) {
          discs.forEach((id) => enrollmentScopedDisciplinaIds.add(id));
          continue;
        }
        if (!e.course_id) continue;
        disciplinas
          .filter((d) => d.course_id === e.course_id)
          .forEach((d) => enrollmentScopedDisciplinaIds.add(d.id));
      }

      const courseDisciplinas =
        enrollments.length > 0
          ? disciplinas.filter((d) => {
              // Se existe pelo menos uma matrícula por disciplina, aplica escopo estrito.
              if (hasAnyRestrictiveEnrollment) return enrollmentScopedDisciplinaIds.has(d.id);
              // Sem restrição por disciplina, mantém escopo dos cursos matriculados.
              return !!d.course_id && enrolledCourseIds.includes(d.course_id);
            })
          : disciplinas.filter((d) => d.course_id && enrolledCourseIds.includes(d.course_id));

      // Filtrar notas do aluno (tabela grades) aceitando legado em user_id
      const gradeStudentIds = student
        ? [student.id, (student as { user_id?: string }).user_id].filter(Boolean)
        : [];
      const studentGrades = student
        ? allGrades.filter(g => !!g.student_id && gradeStudentIds.includes(g.student_id))
        : [];

      // Notas de provas por turma (student_exam_attempts + turma_exams)
      const turmaGradesSynthetic: (GradeItem & { examTitle?: string; examType?: string })[] = [];
      if (student && enrolledTurmaIds.size > 0) {
        const turmaExams = await getTurmaExamsFromSupabase(Array.from(enrolledTurmaIds));
        for (const exam of turmaExams) {
          const attempts = await getStudentAttemptsForExam(student.id, exam.id);
          if (attempts.length > 0) {
            const latest = attempts[0];
            const total = exam.total_questions || 10;
            const pct = total > 0 ? Math.round((latest.score / total) * 100) : 0;
            turmaGradesSynthetic.push({
              id: `turma_${latest.id}`,
              student_id: student.id,
              exam_id: exam.id,
              disciplina_id: exam.disciplina_id,
              percentage: pct,
              score: latest.score,
              max_score: total,
              status: 'corrigida',
              examTitle: exam.title,
              examType: 'Prova por Turma'
            });
          }
        }
      }
      type GradeWithTitle = GradeItem & { examTitle?: string; examType?: string };
      const allStudentGrades: GradeWithTitle[] = [...studentGrades, ...turmaGradesSynthetic];

      // Calcular frequência por disciplina
      const attendance: AttendanceStats[] = [];
      const eventInStudentScope = (e: (typeof events)[0]) => {
        if (enrollments.length > 0) return eventMatchesStudentEnrollments(e, enrollments);
        if (enrolledTurmaIds.size > 0) return enrolledTurmaIds.has(e.turma_id || '');
        return enrolledCourseIds.includes(e.course_id || '');
      };

      for (const disciplina of courseDisciplinas) {
        const disciplinaEvents = events.filter(
          (e) =>
            e.disciplina_id === disciplina.id && eventInStudentScope(e) && e.status === 'concluido'
        );

        let present = 0;
        let absent = 0;

        for (const event of disciplinaEvents) {
          const attendanceList = event.attendance_list || [];
          const studentAttendance = attendanceList.find((a: { studentId?: string }) => 
            a.studentId === student?.id || a.studentId === (isPreviewWithStudent ? currentStudent!.id : user!.id)
          );
          if (studentAttendance?.present) {
            present++;
          } else if (studentAttendance?.present === false) {
            absent++;
          }
        }

        const total = present + absent;
        attendance.push({
          disciplinaId: disciplina.id,
          totalClasses: total,
          present,
          absent,
          percentage: total > 0 ? Math.round((present / total) * 100) : 100
        });
      }
      setAttendanceStats(attendance);

      // Organizar notas por disciplina
      const gradesByDisciplina: DisciplinaGrades[] = [];
      let totalAverage = 0;
      let disciplinasWithGrades = 0;

      // Buscar notas práticas e bônus do aluno
      const practicalGrades = student ? await getPracticalGrades({ student_id: student.id }) : [];
      const bonuses = student ? await getStudentBonuses(student.id) : [];

      for (const disciplina of courseDisciplinas) {
        const rawForDisc = allStudentGrades.filter(g => g.disciplina_id === disciplina.id && g.status === 'corrigida');
        const withExam = rawForDisc.filter(g => g.exam_id);
        const manualOnly = rawForDisc.filter(g => !g.exam_id);
        const oneManual = manualOnly.length > 0
          ? [manualOnly.sort((a, b) => (new Date((b as GradeItem & { updated_at?: string }).updated_at || b.created_at || 0)).getTime() - (new Date((a as GradeItem & { updated_at?: string }).updated_at || a.created_at || 0)).getTime())[0]]
          : [];
        // Regra de negócio: nota manual de prova substitui a nota de prova do portal, mesmo se menor.
        const combined = oneManual.length > 0 ? oneManual : withExam;
        const disciplinaGradesList = combined.map((g: GradeWithTitle): GradeWithTitle => {
            const hasPercentage = typeof g.percentage === 'number' && Number.isFinite(g.percentage);
            const hasScore = typeof g.score === 'number' && Number.isFinite(g.score);
            const hasMax = typeof g.max_score === 'number' && Number.isFinite(g.max_score) && g.max_score > 0;
            let normalizedPercentage = hasPercentage ? g.percentage : undefined;
            if (normalizedPercentage == null && hasScore && hasMax) {
              normalizedPercentage = (g.score! / g.max_score!) * 100;
            }
            if (normalizedPercentage == null && hasScore && !g.exam_id) {
              // Lançamento manual sem percentage legado: score 0-10 -> 0-100
              normalizedPercentage = g.score! * 10;
            }
            if (g.examTitle) return g;
            const exam = allExams.find(e => e.id === g.exam_id);
            return {
              ...g,
              percentage: normalizedPercentage,
              examTitle: exam?.title || 'Avaliação',
              examType: exam?.type || 'prova'
            };
          });

        let gradeSummary: StudentGradeSummary | null = null;
        if (disciplina.has_practical_grade && student) {
          const calculated = await calculateStudentGrade(student.id, disciplina.id);
          const manualGradesForDisc = filterManualProvaGradesForDisciplina(allStudentGrades, disciplina.id);
          const manualProva = pickManualProvaScoreFromLoadedGrades(manualGradesForDisc, student, {
            turmaCourseId: disciplina.course_id || null,
          });
          gradeSummary = calculated ? mergeStudentGradeSummaryWithManualProva(calculated, manualProva) : null;
        }

        let provaAverage: number;
        let praticaNota: number;
        let bonusTotal: number;
        let finalGrade: number;

        if (gradeSummary) {
          provaAverage = gradeSummary.nota_prova;
          praticaNota = gradeSummary.nota_pratica;
          bonusTotal = gradeSummary.total_bonus;
          finalGrade = gradeSummary.media_final;
        } else {
          provaAverage =
            disciplinaGradesList.length > 0
              ? disciplinaGradesList.reduce((acc, g) => acc + (g.percentage || 0), 0) /
                disciplinaGradesList.length /
                10
              : 0;

          const practicalGrade = practicalGrades.find((pg) => pg.disciplina_id === disciplina.id);
          praticaNota = practicalGrade?.grade || 0;

          const disciplinaBonuses = bonuses.filter((b) => b.disciplina_id === disciplina.id);
          bonusTotal = disciplinaBonuses.reduce((sum, b) => sum + (b.bonus_value || 0), 0);

          let notaBase = provaAverage;
          if (disciplina.has_practical_grade) {
            switch (disciplina.grade_composition) {
              case 'prova_only':
                notaBase = provaAverage;
                break;
              case 'pratica_only':
                notaBase = praticaNota;
                break;
              case 'mixed':
                notaBase = (provaAverage + praticaNota) / 2;
                break;
              default:
                notaBase = provaAverage;
            }
          }
          finalGrade = Math.min(10, notaBase + bonusTotal);
        }

        const average = finalGrade * 10;

        const attendanceData = attendance.find((a) => a.disciplinaId === disciplina.id);
        const frequencyOk = (attendanceData?.percentage || 100) >= minFrequency;

        const hasEvidence = disciplinaGradesList.length > 0 || gradeSummary != null;

        const hasConcludedClass = (attendanceData?.totalClasses || 0) > 0;
        let status: DisciplinaGrades['status'] = hasConcludedClass ? 'em_andamento' : 'pendente';
        if (hasEvidence) {
          if (average >= minAvgPct && frequencyOk) {
            status = 'aprovado';
          } else if (average < minAvgPct || !frequencyOk) {
            status = 'reprovado';
          } else {
            status = 'em_andamento';
          }
        }

        if (average > 0) {
          totalAverage += average;
          disciplinasWithGrades++;
        }

        gradesByDisciplina.push({
          disciplina,
          grades: disciplinaGradesList,
          average: Math.round(average),
          status,
          practicalGrade: praticaNota > 0 ? praticaNota : undefined,
          bonusTotal: bonusTotal > 0 ? bonusTotal : undefined,
          finalGrade: gradeSummary != null ? finalGrade : finalGrade > 0 ? finalGrade : undefined,
          gradeSummary: gradeSummary ?? undefined,
        });
      }

      setDisciplinaGrades(gradesByDisciplina);
      setOverallAverage(disciplinasWithGrades > 0 ? Math.round(totalAverage / disciplinasWithGrades) : 0);

    } catch (error) {
      console.error('Erro ao carregar notas:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateBoletimPDF = async () => {
    setGenerating(true);
    
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      
      // Cores
      const primaryColor: [number, number, number] = [30, 64, 175]; // Azul escuro
      const secondaryColor: [number, number, number] = [59, 130, 246]; // Azul
      
      // Header - Logo e informações da escola
      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, pageWidth, 45, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.text('INSTITUTO SOL', pageWidth / 2, 18, { align: 'center' });
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('Educação de Qualidade para o Futuro', pageWidth / 2, 26, { align: 'center' });
      doc.text('CNPJ: 00.000.000/0001-00 | Tel: (00) 0000-0000', pageWidth / 2, 32, { align: 'center' });
      doc.text('Endereço: Rua Exemplo, 123 - Centro - Cidade/UF', pageWidth / 2, 38, { align: 'center' });
      
      // Título do boletim
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('BOLETIM ESCOLAR', pageWidth / 2, 58, { align: 'center' });
      
      // Informações do aluno
      doc.setFillColor(240, 249, 255);
      doc.rect(14, 65, pageWidth - 28, 25, 'F');
      doc.setDrawColor(...secondaryColor);
      doc.rect(14, 65, pageWidth - 28, 25, 'S');
      
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      doc.setFont('helvetica', 'bold');
      doc.text('ALUNO(A):', 18, 74);
      doc.setFont('helvetica', 'normal');
      doc.text(studentName, 42, 74);
      
      doc.setFont('helvetica', 'bold');
      doc.text('CURSO:', 18, 82);
      doc.setFont('helvetica', 'normal');
      doc.text(course?.name || 'Não informado', 36, 82);
      
      doc.setFont('helvetica', 'bold');
      doc.text('ANO LETIVO:', 120, 74);
      doc.setFont('helvetica', 'normal');
      doc.text(new Date().getFullYear().toString(), 152, 74);
      
      doc.setFont('helvetica', 'bold');
      doc.text('DATA EMISSÃO:', 120, 82);
      doc.setFont('helvetica', 'normal');
      doc.text(new Date().toLocaleDateString('pt-BR'), 158, 82);
      
      // Tabela de notas
      let yPos = 100;
      
      // Cabeçalho da tabela
      doc.setFillColor(...primaryColor);
      doc.rect(14, yPos, pageWidth - 28, 10, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('DISCIPLINA', 18, yPos + 7);
      doc.text('MÉDIA', 100, yPos + 7, { align: 'center' });
      doc.text('FREQ.', 130, yPos + 7, { align: 'center' });
      doc.text('SITUAÇÃO', 170, yPos + 7, { align: 'center' });
      
      yPos += 10;
      
      // Linhas da tabela
      doc.setTextColor(0, 0, 0);
      doc.setFont('helvetica', 'normal');
      
      for (let i = 0; i < disciplinaGrades.length; i++) {
        const dg = disciplinaGrades[i];
        const attendance = attendanceStats.find(a => a.disciplinaId === dg.disciplina.id);
        
        // Cor de fundo alternada
        if (i % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(14, yPos, pageWidth - 28, 8, 'F');
        }
        
        // Borda
        doc.setDrawColor(226, 232, 240);
        doc.rect(14, yPos, pageWidth - 28, 8, 'S');
        
        // Nome da disciplina
        doc.text(dg.disciplina.name.substring(0, 35), 18, yPos + 6);
        
        // Média
        const mediaColor = dg.average >= approvalCriteria.minAverage ? [22, 163, 74] : dg.average > 0 ? [220, 38, 38] : [107, 114, 128];
        doc.setTextColor(...mediaColor as [number, number, number]);
        doc.setFont('helvetica', 'bold');
        doc.text(dg.average > 0 ? `${dg.average}%` : '-', 100, yPos + 6, { align: 'center' });
        
        // Frequência
        const freqColor = (attendance?.percentage || 0) >= approvalCriteria.minFrequency ? [22, 163, 74] : [220, 38, 38];
        doc.setTextColor(...freqColor as [number, number, number]);
        doc.text(attendance?.percentage ? `${attendance.percentage}%` : '-', 130, yPos + 6, { align: 'center' });
        
        // Situação
        doc.setFont('helvetica', 'normal');
        if (dg.status === 'aprovado') {
          doc.setTextColor(22, 163, 74);
          doc.text('APROVADO', 170, yPos + 6, { align: 'center' });
        } else if (dg.status === 'reprovado') {
          doc.setTextColor(220, 38, 38);
          doc.text('REPROVADO', 170, yPos + 6, { align: 'center' });
        } else {
          doc.setTextColor(107, 114, 128);
          doc.text('EM ANDAMENTO', 170, yPos + 6, { align: 'center' });
        }
        
        doc.setTextColor(0, 0, 0);
        yPos += 8;
      }
      
      // Resumo
      yPos += 10;
      doc.setFillColor(240, 249, 255);
      doc.rect(14, yPos, pageWidth - 28, 20, 'F');
      doc.setDrawColor(...secondaryColor);
      doc.rect(14, yPos, pageWidth - 28, 20, 'S');
      
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('MÉDIA GERAL:', 18, yPos + 8);
      
      const avgColor = overallAverage >= approvalCriteria.minAverage ? [22, 163, 74] : [220, 38, 38];
      doc.setTextColor(...avgColor as [number, number, number]);
      doc.setFontSize(14);
      doc.text(`${overallAverage}%`, 60, yPos + 8);
      
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.text('SITUAÇÃO FINAL:', 100, yPos + 8);
      
      const finalStatus = overallAverage >= approvalCriteria.minAverage ? 'APROVADO' : 'EM ANÁLISE';
      doc.setTextColor(...(overallAverage >= approvalCriteria.minAverage ? [22, 163, 74] : [107, 114, 128]) as [number, number, number]);
      doc.text(finalStatus, 148, yPos + 8);
      
      // Rodapé
      doc.setTextColor(107, 114, 128);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('Este documento foi gerado eletronicamente pelo Portal do Aluno - Instituto Sol', pageWidth / 2, 280, { align: 'center' });
      doc.text(`Emitido em ${new Date().toLocaleString('pt-BR')}`, pageWidth / 2, 285, { align: 'center' });
      
      // Salvar
      doc.save(`boletim_${studentName.replace(/\s/g, '_')}_${new Date().getFullYear()}.pdf`);
      
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      alert('Erro ao gerar o boletim. Tente novamente.');
    } finally {
      setGenerating(false);
    }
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Notas e Desempenho</h1>
            <p className={`mt-2 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>
              Visualize suas notas, médias e desempenho acadêmico.
            </p>
          </div>
          <button
            onClick={generateBoletimPDF}
            disabled={generating}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all disabled:opacity-50 ${isDark ? 'bg-blue-500/30 hover:bg-blue-500/50 text-blue-200' : 'bg-orange-500 hover:bg-orange-600 text-white'}`}
          >
            {generating ? (
              <>
                <div className={`animate-spin w-5 h-5 border-2 border-t-transparent rounded-full ${isDark ? 'border-blue-200' : 'border-orange-300'}`}></div>
                Gerando...
              </>
            ) : (
              <>
                <span>📄</span>
                Baixar Boletim (PDF)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Resumo geral */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`rounded-xl p-6 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="text-4xl font-bold text-amber-500">
            {pendingCount}
          </div>
          <div className={`mt-2 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Disciplinas Pendentes</div>
        </div>
        <div className={`rounded-xl p-6 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="text-4xl font-bold text-green-500">
            {disciplinaGrades.filter(d => d.status === 'aprovado').length}
          </div>
          <div className={`mt-2 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Disciplinas Aprovadas</div>
        </div>
        <div className={`rounded-xl p-6 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="text-4xl font-bold text-blue-500">
            {disciplinaGrades.length}
          </div>
          <div className={`mt-2 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Total de Disciplinas</div>
        </div>
      </div>

      {/* Curso */}
      {course && (
        <div className={`rounded-xl p-4 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎓</span>
            <div>
              <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{course.name}</div>
              <div className={`text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>{course.description}</div>
            </div>
          </div>
        </div>
      )}

      {/* Lista de disciplinas com notas */}
      {disciplinaGrades.length === 0 ? (
        <div className={`rounded-2xl p-8 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="text-5xl mb-4">📊</div>
          <p className={isDark ? 'text-blue-300' : 'text-gray-600'}>Nenhuma nota registrada ainda.</p>
          <p className={`text-sm mt-2 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Suas notas aparecerão aqui após serem lançadas.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Notas por Disciplina</h2>
          
          {sortedDisciplinaGrades.map((dg) => {
            const attendance = attendanceStats.find(a => a.disciplinaId === dg.disciplina.id);
            
            return (
              <div
                key={dg.disciplina.id}
                className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{dg.disciplina.name}</h3>
                    {dg.disciplina.description && (
                      <p className={`text-sm ${isDark ? 'text-blue-400' : 'text-gray-600'}`}>{dg.disciplina.description}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className={`text-3xl font-bold ${
                      dg.average >= approvalCriteria.minAverage ? 'text-green-500' : 
                      dg.average > 0 ? 'text-red-500' : 
                      isDark ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      {dg.average > 0 ? `${dg.average}%` : '-'}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      dg.status === 'aprovado' ? (isDark ? 'bg-green-500/30 text-green-200' : 'bg-green-100 text-green-800') :
                      dg.status === 'reprovado' ? (isDark ? 'bg-red-500/30 text-red-200' : 'bg-red-100 text-red-800') :
                      dg.status === 'pendente' ? (isDark ? 'bg-slate-500/30 text-slate-200' : 'bg-slate-100 text-slate-700') :
                      isDark ? 'bg-gray-500/30 text-gray-200' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {dg.status === 'aprovado' ? 'Aprovado' :
                       dg.status === 'reprovado' ? 'Reprovado' :
                       dg.status === 'pendente' ? 'Pendente' :
                       'Em andamento'}
                    </span>
                  </div>
                </div>

                {/* Frequência */}
                {attendance && attendance.totalClasses > 0 && (
                  <div className={`mb-4 p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className={isDark ? 'text-blue-300' : 'text-gray-600'}>Frequência</span>
                      <span className={`font-medium ${
                        attendance.percentage >= approvalCriteria.minFrequency ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {attendance.percentage}% ({attendance.present}/{attendance.totalClasses} aulas)
                      </span>
                    </div>
                    <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-orange-200'}`}>
                      <div
                        className={`h-full rounded-full ${
                          attendance.percentage >= approvalCriteria.minFrequency ? 'bg-green-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${attendance.percentage}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Composição de Notas (quando tem prática ou bônus) */}
                {(dg.disciplina.has_practical_grade || dg.bonusTotal) && (
                  <div className={`mb-4 p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-blue-50'}`}>
                    <div className={`text-sm font-medium mb-3 ${isDark ? 'text-blue-300' : 'text-blue-800'}`}>
                      Composição da Nota
                      {dg.disciplina.grade_composition === 'mixed' && (
                        <span className="ml-2 font-normal opacity-70">
                          (Prova 50% + Prática 50% — média)
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {/* Nota Prova */}
                      <div className={`text-center p-2 rounded-lg ${isDark ? 'bg-white/5' : 'bg-white'}`}>
                        <div className={`text-xs ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Prova</div>
                        <div className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                          {dg.gradeSummary != null
                            ? dg.gradeSummary.nota_prova.toFixed(1)
                            : dg.grades.length > 0
                              ? (
                                  dg.grades.reduce((acc, g) => acc + (g.percentage || 0), 0) /
                                  dg.grades.length /
                                  10
                                ).toFixed(1)
                              : '-'}
                        </div>
                      </div>
                      
                      {/* Nota Prática */}
                      {dg.disciplina.has_practical_grade && (
                        <div className={`text-center p-2 rounded-lg ${isDark ? 'bg-white/5' : 'bg-white'}`}>
                          <div className={`text-xs ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Prática</div>
                          <div className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                            {dg.gradeSummary != null
                              ? dg.gradeSummary.nota_pratica.toFixed(1)
                              : dg.practicalGrade?.toFixed(1) || '-'}
                          </div>
                        </div>
                      )}
                      
                      {/* Bônus */}
                      <div className={`text-center p-2 rounded-lg ${dg.bonusTotal ? (isDark ? 'bg-green-900/30' : 'bg-green-100') : (isDark ? 'bg-white/5' : 'bg-white')}`}>
                        <div className={`text-xs ${dg.bonusTotal ? 'text-green-600' : (isDark ? 'text-blue-400' : 'text-gray-500')}`}>Bônus</div>
                        <div className={`text-lg font-bold ${dg.bonusTotal ? 'text-green-600' : (isDark ? 'text-white' : 'text-gray-800')}`}>
                          {dg.bonusTotal ? `+${dg.bonusTotal.toFixed(1)}` : '-'}
                        </div>
                      </div>
                      
                      {/* Nota Final */}
                      <div className={`text-center p-2 rounded-lg ${isDark ? 'bg-orange-900/30' : 'bg-orange-100'}`}>
                        <div className={`text-xs ${isDark ? 'text-orange-300' : 'text-orange-700'}`}>Final</div>
                        <div className={`text-lg font-bold ${
                          (dg.finalGrade || 0) >= approvalCriteria.minAverage / 10 ? 'text-green-500' : 'text-red-500'
                        }`}>
                          {dg.finalGrade?.toFixed(1) || '-'}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Lista de avaliações */}
                {dg.grades.length > 0 ? (
                  <div className="space-y-2">
                    <div className={`text-sm mb-2 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Avaliações:</div>
                    {dg.grades.map((grade) => (
                      <div
                        key={grade.id}
                        className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-lg">
                            {grade.examType === 'prova' ? '📝' :
                             grade.examType === 'trabalho' ? '📋' :
                             grade.examType === 'atividade' ? '✏️' : '📄'}
                          </span>
                          <span className={isDark ? 'text-white' : 'text-gray-900'}>{grade.examTitle}</span>
                        </div>
                        <div className={`font-bold ${
                          (grade.percentage || 0) >= approvalCriteria.minAverage ? 'text-green-500' : 'text-red-500'
                        }`}>
                          {grade.score}/{grade.max_score || 10} ({grade.percentage}%)
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={`text-sm text-center py-4 ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>
                    Nenhuma avaliação registrada nesta disciplina.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
