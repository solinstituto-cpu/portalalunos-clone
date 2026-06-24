import { getCurrentUser } from '../lib/storage';
import { getCourses, getTurmas, getDisciplinas, getPortalStudentEnrollments, getEvents, getEnrollmentsFromTable, getFinancePaymentsForStudent, eventMatchesStudentEnrollments, type DisciplinaItem, type EventItem, type StudentEnrollment } from '../lib/supabaseService';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStudentPreview } from '../contexts/StudentPreviewContext';
import { useTheme } from '../contexts/ThemeContext';
import { isVercelPortal } from '../lib/vercelFinance';
import { getParcelaOverridesBatch, getParcelaExclusionsBatch, buildEnrollmentParcelasList } from '../features/financeiro-alunos/financeService';
import { VideoCameraIcon, PlayIcon } from '@heroicons/react/24/solid';
import { BookOpenIcon } from '@heroicons/react/24/outline';

function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

export default function StudentHome() {
  const { isPreviewMode, currentStudent, previewCourse, previewTurma, previewDisciplinas } = useStudentPreview();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [studentInfo, setStudentInfo] = useState<any>(null);
  const [nextClasses, setNextClasses] = useState<(EventItem & { disciplinaName?: string; turmaName?: string })[]>([]);
  const [now, setNow] = useState(Date.now());
  const [financeAlerts, setFinanceAlerts] = useState<{ emAtraso: number; proxVencer: number; totalAtraso: number }>({ emAtraso: 0, proxVencer: 0, totalAtraso: 0 });

  useEffect(() => {
    loadData();
    if (isVercelPortal()) loadFinanceAlerts();
  }, [isPreviewMode, currentStudent?.id]);

  // Atualizar 'now' a cada 30 segundos para verificar aulas ao vivo
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  // Verificar se aula está ao vivo (5 min antes até 30 min depois)
  const canJoinOnlineClass = (event: EventItem) => {
    if (event.modality === 'presencial') return false;
    const startTime = new Date(event.start_time).getTime();
    const endTime = new Date(event.end_time).getTime();
    return now >= startTime - 5 * 60 * 1000 && now <= endTime + 30 * 60 * 1000;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const loadFinanceAlerts = async () => {
    try {
      const user = getCurrentUser();
      if (!user?.id) return;
      const enrollments = await getEnrollmentsFromTable(user.id);
      const myEnrollments = enrollments;
      const hoje = new Date().toISOString().slice(0, 10);
      const em5dias = new Date();
      em5dias.setDate(em5dias.getDate() + 5);
      const limiteProx = em5dias.toISOString().slice(0, 10);

      const overrides = await getParcelaOverridesBatch(myEnrollments.map(e => e.id));
      const exclusions = await getParcelaExclusionsBatch(myEnrollments.map(e => e.id));
      let emAtraso = 0, proxVencer = 0, totalAtraso = 0;
      for (const enrollment of myEnrollments) {
        const parcelas = buildEnrollmentParcelasList(
          enrollment,
          overrides.get(enrollment.id) ?? new Map(),
          exclusions.get(enrollment.id) ?? new Set()
        );
        const payments = await getFinancePaymentsForStudent(enrollment.student_id, enrollment.id);
        const payMap = new Map(payments.map(p => [p.parcela_numero, true]));
        for (const p of parcelas) {
          if (payMap.has(p.numero)) continue;
          if (p.data_vencimento < hoje) { emAtraso++; totalAtraso += p.valor_parcela; }
          else if (p.data_vencimento <= limiteProx) { proxVencer++; }
        }
      }
      setFinanceAlerts({ emAtraso, proxVencer, totalAtraso });
    } catch (err) {
      console.error('Erro ao carregar alertas financeiros:', err);
    }
  };

  const loadData = async () => {
    // Modo "Visualizar como Aluno": usar dados do contexto
    if (isPreviewMode && currentStudent) {
      const course = previewCourse ? { id: previewCourse.id, name: previewCourse.name, description: '' } : null;
      const turma = previewTurma ? { id: previewTurma.id, name: previewTurma.name, description: '', disciplina_id: undefined } : null;
      setStudentInfo({
        student: {
          name: currentStudent.name,
          email: currentStudent.email,
          courseId: currentStudent.courseId,
          turmaId: currentStudent.turmaId
        },
        course,
        turma,
        disciplinas: Array.isArray(previewDisciplinas) ? previewDisciplinas : []
      });
      return;
    }

    const currentUser = getCurrentUser();
    if (currentUser && isStudentRole(currentUser.role)) {
      const [courses, turmas, disciplinasData, enrollments, allEvents] = await Promise.all([
        getCourses(),
        getTurmas(),
        getDisciplinas(),
        getPortalStudentEnrollments(currentUser.id),
        getEvents()
      ]);
      const enrollmentsWithData = enrollments.length > 0
        ? enrollments.map((e) => ({
            enrollment: e,
            course: courses.find((c) => c.id === e.course_id),
            turma: turmas.find((t) => t.id === e.turma_id)
          })).filter((x) => x.course && x.turma) as { enrollment: StudentEnrollment; course: NonNullable<typeof courses[0]>; turma: NonNullable<typeof turmas[0]> }[]
        : [];
      const course = enrollmentsWithData[0]?.course ?? courses.find((c) => c.id === currentUser.courseId);
      const turma = enrollmentsWithData[0]?.turma ?? turmas.find((t) => t.id === currentUser.turmaId);
      let turmaDisciplinas: DisciplinaItem[] = [];
      if (enrollments.length > 0) {
        const selectedIds = new Set<string>();
        for (const e of enrollments) {
          const discIds = Array.isArray(e.disciplina_ids) ? e.disciplina_ids.filter(Boolean) : [];
          if (discIds.length > 0) {
            discIds.forEach((id) => selectedIds.add(id));
            continue;
          }
          if (!e.course_id) continue;
          disciplinasData
            .filter((d) => d.course_id === e.course_id)
            .forEach((d) => selectedIds.add(d.id));
        }
        turmaDisciplinas = disciplinasData.filter((d) => selectedIds.has(d.id));
      } else {
        // Fallback legado sem matrículas formais: curso/turma do perfil.
        if (turma?.disciplina_id) {
          const disc = disciplinasData.find((d) => d.id === turma.disciplina_id);
          if (disc) turmaDisciplinas = [disc];
        }
        const courseIds = currentUser.courseId ? [currentUser.courseId] : [];
        if (courseIds.length > 0) {
          const courseDisciplinas = disciplinasData.filter((d) => d.course_id && courseIds.includes(d.course_id));
          const existingIds = turmaDisciplinas.map((d) => d.id);
          courseDisciplinas.forEach((d) => {
            if (!existingIds.includes(d.id)) turmaDisciplinas.push(d);
          });
        }
      }
      setStudentInfo({
        student: {
          name: currentUser.name,
          email: currentUser.email,
          courseId: course?.id,
          turmaId: turma?.id
        },
        course: course ?? null,
        turma: turma ?? null,
        disciplinas: turmaDisciplinas,
        enrollmentsList: enrollmentsWithData
      });

      const nowDate = new Date();
      const startOfToday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate(), 0, 0, 0, 0);

      const studentEvents = allEvents.filter((event) => {
        if (event.status === 'cancelado') return false;
        if (!event.turma_id && !event.course_id) return true;
        if (enrollments.length > 0) return eventMatchesStudentEnrollments(event, enrollments);
        if (currentUser.turmaId) {
          const synthetic: StudentEnrollment[] = [
            {
              id: 'legacy',
              user_id: currentUser.id,
              student_id: currentUser.id,
              course_id: currentUser.courseId || '',
              turma_id: currentUser.turmaId,
              disciplina_ids: [],
            },
          ];
          return eventMatchesStudentEnrollments(event, synthetic);
        }
        if (currentUser.courseId) return event.course_id === currentUser.courseId;
        return false;
      }).filter((event) => new Date(event.start_time) >= startOfToday)
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
        .slice(0, 5)
        .map((event) => ({
          ...event,
          disciplinaName: disciplinasData.find(d => d.id === event.disciplina_id)?.name || 'Não definida',
          turmaName: turmas.find(t => t.id === event.turma_id)?.name || ''
        }));

      setNextClasses(studentEvents);
    }
  };

  if (!studentInfo) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-400"></div>
      </div>
    );
  }

  const { student, course, turma, disciplinas, enrollmentsList = [] } = studentInfo;
  const getDisciplinaNameById = (id: string) => disciplinas.find((d: DisciplinaItem) => d.id === id)?.name || '';
  const formatEnrollmentCourseLabel = (item?: { enrollment?: { disciplina_ids?: string[] }; course?: { name?: string } }) => {
    const discIds = Array.isArray(item?.enrollment?.disciplina_ids) ? item!.enrollment!.disciplina_ids! : [];
    if (discIds.length === 0) return item?.course?.name || course?.name || 'Não informado';
    const names = discIds.map((id) => getDisciplinaNameById(id)).filter(Boolean);
    if (names.length === 0) return 'Disciplina contratada';
    return names.length === 1 ? `Disciplina contratada: ${names[0]}` : `Disciplinas contratadas: ${names.join(', ')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header de boas-vindas */}
      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Bem-vindo(a), {student.name}!</h1>
        <p className={`mt-2 ${isDark ? 'text-blue-200' : 'text-gray-600'}`}>
          Aqui você pode acompanhar suas disciplinas, materiais e atividades acadêmicas.
        </p>
        <Link
          to="/aluno/manual"
          className={`mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
            isDark
              ? 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
              : 'bg-orange-100 text-orange-900 hover:bg-orange-200 border border-orange-200'
          }`}
        >
          <BookOpenIcon className="w-5 h-5 shrink-0" />
          Manual do aluno (acesso, menus e dicas)
        </Link>
      </div>

      {/* Cards de informações */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Card do Curso */}
        <div className={`rounded-2xl p-6 border transition-all ${isDark ? 'bg-white/10 border-white/20 hover:bg-white/15' : 'bg-white border-orange-200 shadow hover:shadow-md'}`}>
          <div className="flex items-center">
            <div className={`rounded-xl p-3 ${isDark ? 'bg-blue-500/30' : 'bg-orange-100'}`}>
              <svg className={`w-6 h-6 ${isDark ? 'text-blue-300' : 'text-orange-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Seu Curso</h3>
              <p className={`font-medium ${isDark ? 'text-blue-300' : 'text-orange-700'}`}>{formatEnrollmentCourseLabel(enrollmentsList[0])}</p>
              <p className={`text-sm ${isDark ? 'text-blue-400' : 'text-gray-600'}`}>{course?.description || ''}</p>
            </div>
          </div>
        </div>

        {/* Card da Turma */}
        <div className={`rounded-2xl p-6 border transition-all ${isDark ? 'bg-white/10 border-white/20 hover:bg-white/15' : 'bg-white border-orange-200 shadow hover:shadow-md'}`}>
          <div className="flex items-center">
            <div className={`rounded-xl p-3 ${isDark ? 'bg-green-500/30' : 'bg-green-100'}`}>
              <svg className={`w-6 h-6 ${isDark ? 'text-green-300' : 'text-green-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Sua Turma</h3>
              <p className={`font-medium ${isDark ? 'text-green-300' : 'text-green-700'}`}>{turma?.name || 'Não informado'}</p>
              <p className={`text-sm ${isDark ? 'text-green-400' : 'text-gray-600'}`}>{turma?.description || ''}</p>
            </div>
          </div>
        </div>

        {/* Card de Disciplinas */}
        <div className={`rounded-2xl p-6 border transition-all ${isDark ? 'bg-white/10 border-white/20 hover:bg-white/15' : 'bg-white border-orange-200 shadow hover:shadow-md'}`}>
          <div className="flex items-center">
            <div className={`rounded-xl p-3 ${isDark ? 'bg-purple-500/30' : 'bg-purple-100'}`}>
              <svg className={`w-6 h-6 ${isDark ? 'text-purple-300' : 'text-purple-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Disciplinas</h3>
              <p className={`font-medium ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>{disciplinas.length} disciplina(s)</p>
              <p className={`text-sm ${isDark ? 'text-purple-400' : 'text-gray-600'}`}>Ativas neste período</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alertas financeiros */}
      {isVercelPortal() && (financeAlerts.emAtraso > 0 || financeAlerts.proxVencer > 0) && (
        <Link to="/aluno/parcelas" className="block">
          <div className={`rounded-2xl p-5 border transition-all hover:scale-[1.01] ${
            financeAlerts.emAtraso > 0
              ? (isDark ? 'bg-red-500/20 border-red-400/30' : 'bg-red-50 border-red-200')
              : (isDark ? 'bg-yellow-500/20 border-yellow-400/30' : 'bg-yellow-50 border-yellow-200')
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                financeAlerts.emAtraso > 0 ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'
              }`}>
                {financeAlerts.emAtraso > 0 ? '!' : '⏰'}
              </div>
              <div className="flex-1">
                {financeAlerts.emAtraso > 0 && (
                  <p className={`font-semibold text-sm ${isDark ? 'text-red-300' : 'text-red-700'}`}>
                    {financeAlerts.emAtraso} parcela{financeAlerts.emAtraso > 1 ? 's' : ''} em atraso
                    {' '}({new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(financeAlerts.totalAtraso)})
                  </p>
                )}
                {financeAlerts.proxVencer > 0 && (
                  <p className={`text-sm ${isDark ? 'text-yellow-300' : 'text-yellow-700'}`}>
                    {financeAlerts.proxVencer} parcela{financeAlerts.proxVencer > 1 ? 's' : ''} vencendo nos próximos 5 dias
                  </p>
                )}
              </div>
              <span className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Ver parcelas →</span>
            </div>
          </div>
        </Link>
      )}

      {/* Próximas Aulas */}
      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-[#FEE7B6] shadow'}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`rounded-xl p-3 ${isDark ? 'bg-orange-500/30' : 'bg-orange-100'}`}>
              <VideoCameraIcon className={`w-6 h-6 ${isDark ? 'text-orange-300' : 'text-orange-600'}`} />
            </div>
            <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Próximas Aulas</h2>
          </div>
          <Link to="/aluno/agenda" className={`text-sm ${isDark ? 'text-orange-300 hover:text-orange-200' : 'text-orange-600 hover:text-orange-700'}`}>
            Ver todas →
          </Link>
        </div>
        
        {nextClasses.length === 0 ? (
          <div className={`rounded-xl p-4 text-center ${isDark ? 'bg-white/5 border border-white/10 text-orange-300' : 'bg-orange-50 border border-orange-200 text-gray-600'}`}>
            <p>Nenhuma aula agendada para os próximos dias.</p>
            <p className={`text-sm mt-1 ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>Suas próximas aulas aparecerão aqui.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {nextClasses.map((event) => {
              const isLive = canJoinOnlineClass(event);
              const hasLink = !!event.online_link;
              return (
                <div key={event.id} className={`rounded-xl p-4 border transition-all ${isDark ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-orange-50 border-orange-100 hover:bg-orange-100'}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{event.title}</h4>
                        {isLive && hasLink && (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full animate-pulse">
                            <span className="w-2 h-2 bg-white rounded-full"></span>
                            AO VIVO
                          </span>
                        )}
                      </div>
                      <p className={`text-sm ${isDark ? 'text-orange-300' : 'text-orange-700'}`}>{event.disciplinaName}</p>
                      {event.turmaName && (
                        <p className={`text-xs ${isDark ? 'text-orange-400' : 'text-gray-600'}`}>{event.turmaName}</p>
                      )}
                    </div>
                    <div className="text-right flex flex-col items-end gap-2">
                      <div>
                        <div className={`text-sm font-medium ${isDark ? 'text-orange-200' : 'text-orange-700'}`}>{formatDate(event.start_time)}</div>
                        <div className={`text-xs ${isDark ? 'text-orange-400' : 'text-gray-600'}`}>{formatTime(event.start_time)}</div>
                      </div>
                      <span className={`inline-block px-2 py-0.5 rounded text-xs ${
                        event.modality === 'online' ? (isDark ? 'bg-blue-500/30 text-blue-200' : 'bg-blue-100 text-blue-800') :
                        event.modality === 'presencial' ? (isDark ? 'bg-green-500/30 text-green-200' : 'bg-green-100 text-green-800') :
                        (isDark ? 'bg-purple-500/30 text-purple-200' : 'bg-purple-100 text-purple-800')
                      }`}>
                        {event.modality || 'presencial'}
                      </span>
                      {isLive && hasLink && (
                        <a
                          href={event.online_link!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors"
                        >
                          <PlayIcon className="w-4 h-4" />
                          Entrar na Aula
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Outros cursos/turmas (quando matriculado em mais de um) */}
      {enrollmentsList.length > 1 && (
        <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-[#FEE7B6] shadow'}`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`rounded-xl p-2.5 ${isDark ? 'bg-orange-500/30' : 'bg-orange-100'}`}>
              <svg className={`w-6 h-6 ${isDark ? 'text-orange-300' : 'text-orange-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Seus outros cursos e turmas</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enrollmentsList.slice(1).map((item: { course: { name: string }; turma: { name: string }; enrollment?: { disciplina_ids?: string[] } }, idx: number) => (
              <div
                key={idx}
                className={`rounded-xl p-4 transition-colors duration-200 ${isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-orange-50 hover:bg-orange-100'}`}
              >
                <p className={`font-semibold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>{formatEnrollmentCourseLabel(item)}</p>
                <p className={`text-sm mt-1 font-medium ${isDark ? 'text-orange-300' : 'text-orange-600'}`}>{item.turma.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lista de Disciplinas */}
      {disciplinas.length > 0 && (
        <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-[#FEE7B6] shadow'}`}>
          <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Suas Disciplinas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {disciplinas.map((disciplina: any) => (
              <div key={disciplina.id} className={`rounded-xl p-4 border transition-all ${isDark ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-orange-50 border-orange-200 hover:bg-orange-100'}`}>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{disciplina.name}</h3>
                <p className={`text-sm mt-1 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>{disciplina.description}</p>
                <div className={`mt-2 flex items-center text-sm ${isDark ? 'text-blue-400' : 'text-orange-600'}`}>
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {(disciplina.workload ?? disciplina.hours ?? 0)}h
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ações rápidas */}
      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Acesso Rápido</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link to="/aluno/materiais" className="group">
            <div className={`rounded-xl p-4 transition-all group-hover:scale-105 transform border ${isDark ? 'bg-blue-500/20 border-blue-400/30 hover:bg-blue-500/30' : 'bg-blue-50 border-blue-200 hover:bg-blue-100'}`}>
              <div className="text-center">
                <span className="text-3xl mb-2 block">📚</span>
                <span className={`font-medium ${isDark ? 'text-white' : 'text-blue-800'}`}>Materiais</span>
              </div>
            </div>
          </Link>
          
          <Link to="/aluno/agenda" className="group">
            <div className={`rounded-xl p-4 transition-all group-hover:scale-105 transform border ${isDark ? 'bg-green-500/20 border-green-400/30 hover:bg-green-500/30' : 'bg-green-50 border-green-200 hover:bg-green-100'}`}>
              <div className="text-center">
                <span className="text-3xl mb-2 block">📅</span>
                <span className={`font-medium ${isDark ? 'text-white' : 'text-green-800'}`}>Agenda</span>
              </div>
            </div>
          </Link>
          
          <Link to="/aluno/provas" className="group">
            <div className={`rounded-xl p-4 transition-all group-hover:scale-105 transform border ${isDark ? 'bg-purple-500/20 border-purple-400/30 hover:bg-purple-500/30' : 'bg-purple-50 border-purple-200 hover:bg-purple-100'}`}>
              <div className="text-center">
                <span className="text-3xl mb-2 block">📝</span>
                <span className={`font-medium ${isDark ? 'text-white' : 'text-purple-800'}`}>Provas</span>
              </div>
            </div>
          </Link>
          
          <Link to="/aluno/frequencia" className="group">
            <div className={`rounded-xl p-4 transition-all group-hover:scale-105 transform border ${isDark ? 'bg-orange-500/20 border-orange-400/30 hover:bg-orange-500/30' : 'bg-orange-50 border-orange-200 hover:bg-orange-100'}`}>
              <div className="text-center">
                <span className="text-3xl mb-2 block">✅</span>
                <span className={`font-medium ${isDark ? 'text-white' : 'text-orange-800'}`}>Frequência</span>
              </div>
            </div>
          </Link>

          {isVercelPortal() && (
            <Link to="/aluno/parcelas" className="group">
              <div className={`rounded-xl p-4 transition-all group-hover:scale-105 transform border ${isDark ? 'bg-amber-500/20 border-amber-400/30 hover:bg-amber-500/30' : 'bg-amber-50 border-amber-200 hover:bg-amber-100'}`}>
                <div className="text-center">
                  <span className="text-3xl mb-2 block">💰</span>
                  <span className={`font-medium ${isDark ? 'text-white' : 'text-amber-800'}`}>Minhas Parcelas</span>
                </div>
              </div>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
