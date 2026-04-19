import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { getLoginPath } from '../lib/basePath';
import { getCourses, getTurmas, getDisciplinas, getPortalStudentEnrollments, getEnrollmentsFromTable, getFinancePaymentsForStudent, type CourseItem, type TurmaItem, type StudentEnrollment } from '../lib/supabaseService';
import { computeParcelasFromEnrollment } from '../features/financeiro-alunos/financeService';
import { getCurrentUser, logAccess } from '../lib/storage';
import { useTheme } from '../contexts/ThemeContext';
import { useStudentPreviewStore } from '../stores/studentPreviewStore';
import { useStudentPreview } from '../contexts/StudentPreviewContext';
import { getRecadosUnreadCount } from '../features/recados/recadosService';
import NotificationBell from '../components/NotificationBell';
import GlobalSearch from '../components/GlobalSearch';
import { searchGlobalStudent } from '../features/globalSearch/globalSearchService';
import { isVercelPortal } from '../lib/vercelFinance';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import { touchStudentPortalPresence } from '../lib/supabaseService';

/** Menu base do portal do aluno - ordem e itens. A visibilidade é controlada em Configurações da Escola. */
export const STUDENT_MENU_ITEMS = [
  { label: 'INÍCIO', path: '/aluno', icon: '🏠' },
  { label: 'MANUAL DO ALUNO', path: '/aluno/manual', icon: '📖' },
  { label: 'INSCRIÇÕES', path: '/aluno/inscricoes', icon: '📝' },
  { label: 'MATERIAIS', path: '/aluno/materiais', icon: '📚' },
  { label: 'Vitrine de Cursos', path: '/aluno/explorar-cursos', icon: '🎬' },
  { label: 'AGENDA', path: '/aluno/agenda', icon: '📅' },
  { label: 'FREQUÊNCIA', path: '/aluno/frequencia', icon: '✅' },
  { label: 'MINHAS PARCELAS', path: '/aluno/parcelas', icon: '💰' },
  { label: 'PROVAS', path: '/aluno/provas', icon: '📝' },
  { label: 'EXERCÍCIOS', path: '/aluno/exercicios', icon: '🎯' },
  { label: 'NOTAS', path: '/aluno/notas', icon: '🏆' },
  { label: 'RECADOS', path: '/aluno/recados', icon: '📢' },
  { label: 'DOCUMENTOS', path: '/aluno/documentos', icon: '📄' },
  { label: 'FALE CONOSCO', path: '/aluno/contato', icon: '☎️' },
  { label: 'MEU PERFIL', path: '/aluno/perfil', icon: '👤' },
];

// Verifica se é role de aluno (aceita variações)
function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

function normalizeStudentPath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.replace(/\/+$/, '');
  return pathname;
}

/** Rótulo para access_logs (últimos acessos na gestão). */
function studentPortalResourceLabel(pathname: string): string {
  const p = normalizeStudentPath(pathname);
  const map: Record<string, string> = {
    '/aluno': 'Portal aluno — Início',
    '/aluno/manual': 'Portal aluno — Manual',
    '/aluno/inscricoes': 'Portal aluno — Inscrições',
    '/aluno/materiais': 'Portal aluno — Materiais',
    '/aluno/explorar-cursos': 'Portal aluno — Explorar cursos',
    '/aluno/agenda': 'Portal aluno — Agenda',
    '/aluno/frequencia': 'Portal aluno — Frequência',
    '/aluno/parcelas': 'Portal aluno — Parcelas',
    '/aluno/provas': 'Portal aluno — Provas',
    '/aluno/exercicios': 'Portal aluno — Exercícios',
    '/aluno/notas': 'Portal aluno — Notas',
    '/aluno/recados': 'Portal aluno — Recados',
    '/aluno/documentos': 'Portal aluno — Documentos',
    '/aluno/contato': 'Portal aluno — Contato',
    '/aluno/perfil': 'Portal aluno — Perfil',
  };
  return map[p] || `Portal aluno — ${p}`;
}

export default function StudentLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const isPreviewActive = useStudentPreviewStore((s) => s.isActive);
  const { currentStudent, previewCourse, previewTurma } = useStudentPreview();
  const [student, setStudent] = useState<any | null>(null);
  const [course, setCourse] = useState<CourseItem | null>(null);
  const [turma, setTurma] = useState<TurmaItem | null>(null);
  const [enrollmentsList, setEnrollmentsList] = useState<Array<{ course: CourseItem; turma: TurmaItem; enrollment: StudentEnrollment }>>([]);
  const [recadosCount, setRecadosCount] = useState(0);
  const [parcelasAtrasoCount, setParcelasAtrasoCount] = useState(0);
  const [schoolName, setSchoolName] = useState<string | null>(null);

  const isDark = theme === 'dark';

  const [menuEnabledPaths, setMenuEnabledPaths] = useState<string[] | null>(null);

  const formatEnrollmentPrimaryLabel = (entry?: { course: CourseItem; turma: TurmaItem; enrollment: StudentEnrollment } | null): string => {
    if (!entry) return course?.name || 'Curso não informado';
    const discIds = Array.isArray(entry.enrollment.disciplina_ids) ? entry.enrollment.disciplina_ids : [];
    if (discIds.length === 0) return entry.course.name || 'Curso não informado';
    const names = discIds
      .map((id) => getDisciplinaNameById(id))
      .filter(Boolean);
    if (names.length === 0) return 'Disciplina contratada';
    return names.length === 1 ? `Disciplina contratada: ${names[0]}` : `Disciplinas contratadas: ${names.join(', ')}`;
  };

  const getDisciplinaNameById = (id: string): string => {
    return disciplinasById[id] || '';
  };
  const [disciplinasById, setDisciplinasById] = useState<Record<string, string>>({});

  const studentMenu = useMemo(() => {
    let base = isVercelPortal()
      ? [...STUDENT_MENU_ITEMS]
      : STUDENT_MENU_ITEMS.filter((item) => item.path !== '/aluno/parcelas');
    if (menuEnabledPaths === null || (Array.isArray(menuEnabledPaths) && menuEnabledPaths.length === 0)) return base;
    return base.filter((item) => menuEnabledPaths!.includes(item.path));
  }, [menuEnabledPaths]);

  useEffect(() => {
    if (!student?.id) return;
    getRecadosUnreadCount('student', student.id).then(setRecadosCount).catch(() => {});
    if (isVercelPortal()) {
      getEnrollmentsFromTable(student.id, (student as { user_id?: string }).user_id ?? student.id).then(async (enrollments) => {
        const hoje = new Date().toISOString().slice(0, 10);
        let count = 0;
        for (const enrollment of enrollments) {
          const parcelas = computeParcelasFromEnrollment(enrollment);
          const payments = await getFinancePaymentsForStudent(enrollment.student_id, enrollment.id);
          const payMap = new Map(payments.map(p => [p.parcela_numero, true]));
          for (const p of parcelas) {
            if (!payMap.has(p.numero) && p.data_vencimento < hoje) count++;
          }
        }
        setParcelasAtrasoCount(count);
      }).catch(() => {});
    }
  }, [student?.id, isPreviewActive]);

  useEffect(() => {
    const onRead = () => {
      if (student?.id) getRecadosUnreadCount('student', student.id).then(setRecadosCount).catch(() => {});
    };
    window.addEventListener('recados-read', onRead);
    return () => window.removeEventListener('recados-read', onRead);
  }, [student?.id]);

  useEffect(() => {
    loadData();
  }, [isPreviewActive, currentStudent?.id]);

  const lastAccessLogAtRef = useRef(0);
  const lastLoggedPortalPathRef = useRef<string | null>(null);

  /** Presença no portal + log esporádico para a gestão (não roda em “visualizar como aluno”). */
  const presenceTick = useCallback(() => {
    if (!student?.id || isPreviewActive) return;
    const user = getCurrentUser();
    if (!user || !isStudentRole(user.role)) return;
    const uid = (student as { user_id?: string }).user_id ?? user.id;
    void touchStudentPortalPresence(student.id, uid, location.pathname);
    const now = Date.now();
    if (now - lastAccessLogAtRef.current >= 90000) {
      lastAccessLogAtRef.current = now;
      logAccess(user.id, user.name, user.role, 'Visualização', studentPortalResourceLabel(location.pathname));
    }
  }, [student?.id, location.pathname, isPreviewActive]);

  /** access_logs ao mudar de rota — “Tela:” em Últimos acessos / online reflete o menu atual. */
  useEffect(() => {
    if (!student?.id || isPreviewActive) return;
    const user = getCurrentUser();
    if (!user || !isStudentRole(user.role)) return;
    const p = location.pathname;
    if (lastLoggedPortalPathRef.current === p) return;
    lastLoggedPortalPathRef.current = p;
    logAccess(user.id, user.name, user.role, 'Visualização', studentPortalResourceLabel(p));
  }, [location.pathname, student?.id, isPreviewActive]);

  useEffect(() => {
    if (!student?.id || isPreviewActive) return;
    const user = getCurrentUser();
    if (!user || !isStudentRole(user.role)) return;

    presenceTick();
    const id = setInterval(presenceTick, 60000);
    const onVis = () => {
      if (document.visibilityState === 'visible') presenceTick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [student?.id, isPreviewActive, presenceTick]);

  const loadMenuSettings = () => {
    getSchoolSettings()
      .then((s) => {
        if (s?.name?.trim()) setSchoolName(s.name.trim());
        const enabled = s?.portal_aluno_menu_enabled;
        setMenuEnabledPaths(Array.isArray(enabled) && enabled.length > 0 ? enabled : []);
      })
      .catch(() => setMenuEnabledPaths([]));
  };

  useEffect(() => {
    loadMenuSettings();
    const onSaved = () => loadMenuSettings();
    window.addEventListener('schoolSettingsSaved', onSaved);
    return () => window.removeEventListener('schoolSettingsSaved', onSaved);
  }, []);

  // Redirecionar se o aluno tentar acessar uma rota desabilitada
  useEffect(() => {
    if (menuEnabledPaths === null || menuEnabledPaths.length === 0) return;
    const currentPath = location.pathname;
    const isAllowed =
      currentPath === '/aluno' ||
      currentPath === '/aluno/manual' ||
      menuEnabledPaths.includes(currentPath);
    if (!isAllowed) navigate('/aluno', { replace: true });
  }, [menuEnabledPaths, location.pathname, navigate]);

  useEffect(() => {
    const handler = () => {
      const u = getCurrentUser();
      if (!u || !isStudentRole(u.role)) return;
      setStudent((prev: typeof student) => prev ? { ...prev, photoUrl: (u as { photoUrl?: string }).photoUrl || null } : null);
    };
    window.addEventListener('currentUserUpdated', handler);
    return () => window.removeEventListener('currentUserUpdated', handler);
  }, []);

  const loadData = async () => {
    // Modo "Visualizar como Aluno": usar dados do contexto e carregar enrollments
    if (isPreviewActive && currentStudent) {
      setStudent({
        id: currentStudent.id,
        name: currentStudent.name,
        email: currentStudent.email,
        courseId: currentStudent.courseId,
        turmaId: currentStudent.turmaId,
        status: 'ativo',
        photoUrl: (currentStudent as { photoUrl?: string }).photoUrl ?? null,
        user_id: (currentStudent as { user_id?: string }).user_id,
      });
      setCourse(previewCourse ? { id: previewCourse.id, name: previewCourse.name } as CourseItem : null);
      setTurma(previewTurma ? { id: previewTurma.id, name: previewTurma.name } as TurmaItem : null);
      getEnrollmentsFromTable(currentStudent.id, (currentStudent as { user_id?: string }).user_id ?? currentStudent.id)
        .then((enrollments) => {
          if (enrollments.length > 0) {
            getCourses().then((courses) => {
              getTurmas().then((turmas) => {
                const list: Array<{ course: CourseItem; turma: TurmaItem; enrollment: StudentEnrollment }> = [];
                for (const e of enrollments) {
                  const c = courses.find((x) => x.id === e.course_id);
                  const t = turmas.find((x) => x.id === e.turma_id);
                  if (c && t) list.push({ course: c, turma: t, enrollment: e });
                }
                setEnrollmentsList(list);
              });
            });
          } else {
            setEnrollmentsList([]);
          }
        })
        .catch(() => setEnrollmentsList([]));
      return;
    }

    const currentUser = getCurrentUser();
    if (!currentUser || !isStudentRole(currentUser.role)) {
      navigate('/login');
      return;
    }

    try {
      const { supabase } = await import('../lib/supabase');
      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      const courseId = userData?.course_id || currentUser.courseId;
      const turmaId = userData?.turma_id || currentUser.turmaId;
      const studentData = {
        id: currentUser.id,
        name: userData?.name || currentUser.name,
        email: userData?.email || currentUser.email,
        courseId: courseId || undefined,
        turmaId: turmaId || undefined,
        status: 'ativo',
        photoUrl: userData?.photo_url || currentUser.photoUrl || null
      };
      setStudent(studentData);

      const [courses, turmas, disciplinas, enrollments] = await Promise.all([
        getCourses(),
        getTurmas(),
        getDisciplinas(),
        getPortalStudentEnrollments(currentUser.id)
      ]);
      setDisciplinasById(Object.fromEntries(disciplinas.map((d) => [d.id, d.name])));

      if (enrollments.length > 0) {
        const list: Array<{ course: CourseItem; turma: TurmaItem; enrollment: StudentEnrollment }> = [];
        for (const e of enrollments) {
          const c = courses.find((x) => x.id === e.course_id);
          const t = turmas.find((x) => x.id === e.turma_id);
          if (c && t) list.push({ course: c, turma: t, enrollment: e });
        }
        setEnrollmentsList(list);
        setCourse(list[0]?.course ?? null);
        setTurma(list[0]?.turma ?? null);
      } else {
        setEnrollmentsList([]);
        if (courseId) setCourse(courses.find((c) => c.id === courseId) || null);
        else setCourse(null);
        if (turmaId) setTurma(turmas.find((t) => t.id === turmaId) || null);
        else setTurma(null);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      setStudent({
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        courseId: currentUser.courseId,
        turmaId: currentUser.turmaId,
        status: 'ativo',
        photoUrl: currentUser.photoUrl || null
      });
    }
  };

  const exitPreview = useStudentPreviewStore((s) => s.exitStudentMode);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    if (isPreviewActive) {
      const lastRoute = exitPreview();
      navigate(lastRoute || '/dashboard', { replace: true });
      return;
    }
    const { clearSession } = await import('../lib/authToken');
    clearSession();
    window.location.href = getLoginPath();
  };

  if (!student) {
    return (
      <div className={`flex items-center justify-center h-screen ${isDark ? 'bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900' : 'bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50'}`}>
        <div className="text-center">
          <div className={`animate-spin rounded-full h-16 w-16 border-b-2 ${isDark ? 'border-blue-500' : 'border-orange-500'} mx-auto`}></div>
          <p className={`mt-4 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Carregando dados do aluno...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen print:min-h-0 print:bg-white ${isDark ? 'bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900' : 'bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50'}`}
    >
      {/* Sidebar: no mobile fica escondido e abre por overlay */}
      <aside
        className={`student-portal-sidebar fixed z-40 top-0 left-0 h-screen w-64 flex flex-col transition-transform duration-200 ease-in-out print:hidden ${menuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 ${isDark ? 'bg-white/10 backdrop-blur-xl border-r border-white/10' : 'bg-white border-r border-orange-200 shadow-lg'}`}
      >
        {/* Logo */}
        <div className={`h-16 flex items-center px-4 border-b ${isDark ? 'border-white/10' : 'border-orange-200'}`}>
          <div className="flex items-center gap-3">
            <NavLink to="/aluno/perfil" className="block">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-lg overflow-hidden hover:ring-2 transition-all ${isDark ? 'bg-gradient-to-br from-blue-400 to-indigo-500 text-white hover:ring-blue-300' : 'bg-gradient-to-br from-orange-400 to-amber-500 text-white hover:ring-orange-300'}`}>
                {student.photoUrl && student.photoUrl.trim() ? (
                  <img src={student.photoUrl} alt="Foto" className="w-full h-full object-cover" />
                ) : (
                  student.name?.charAt(0).toUpperCase() || 'A'
                )}
              </div>
            </NavLink>
            <div>
              <div className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>Portal do Aluno</div>
              <div className={`text-xs ${isDark ? 'text-blue-300' : 'text-orange-600'}`}>
                {schoolName || 'Instituição de Ensino'}
              </div>
            </div>
          </div>
        </div>
        
        {/* Info do aluno */}
        <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-orange-200 bg-orange-50'}`}>
          <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {student.name}
          </div>
          {enrollmentsList.length > 0 ? (
            <>
              <div className={`text-sm mt-1 ${isDark ? 'text-blue-300' : 'text-orange-600'}`}>
                {formatEnrollmentPrimaryLabel(enrollmentsList[0])}
              </div>
              {turma && (
                <div className={`text-xs mt-0.5 ${isDark ? 'text-blue-400' : 'text-orange-500'}`}>
                  {turma.name}
                </div>
              )}
              {enrollmentsList.length > 1 && (
                <div className={`text-xs mt-1 ${isDark ? 'text-blue-400/80' : 'text-orange-500'}`}>
                  + {enrollmentsList.length - 1} outro(s) curso(s)/turma(s)
                </div>
              )}
            </>
          ) : (
            <>
              <div className={`text-sm mt-1 ${isDark ? 'text-blue-300' : 'text-orange-600'}`}>
                {course?.name || 'Curso não informado'}
              </div>
              {turma && (
                <div className={`text-xs mt-0.5 ${isDark ? 'text-blue-400' : 'text-orange-500'}`}>
                  {turma.name}
                </div>
              )}
            </>
          )}
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          <Link
            to="/dashboard"
            onClick={() => setMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 mb-2 ${
              isDark ? 'bg-white/10 hover:bg-white/20 text-blue-200 hover:text-white border border-white/20' : 'bg-orange-100 hover:bg-orange-200 text-orange-700 border border-orange-200'
            }`}
          >
            <span>🏠</span>
            <span>Voltar ao início</span>
          </Link>
          {studentMenu.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/aluno' || item.path === '/financeiro'}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
                isActive 
                  ? isDark ? 'bg-white/20 text-white shadow-lg' : 'bg-gradient-to-r from-orange-100 to-amber-100 text-orange-800 border border-orange-200'
                  : isDark ? 'text-blue-200 hover:bg-white/10 hover:text-white' : 'text-gray-700 hover:bg-orange-50 hover:text-orange-700'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="flex-1">{item.label}</span>
              {item.path === '/aluno/recados' && recadosCount > 0 && (
                <span className="min-w-[1.25rem] h-5 px-1.5 flex items-center justify-center rounded-full text-xs font-bold bg-red-500 text-white">
                  {recadosCount > 99 ? '99+' : recadosCount}
                </span>
              )}
              {item.path === '/aluno/parcelas' && parcelasAtrasoCount > 0 && (
                <span className="min-w-[1.25rem] h-5 px-1.5 flex items-center justify-center rounded-full text-xs font-bold bg-red-500 text-white">
                  {parcelasAtrasoCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Botão de tema */}
        <div className={`p-3 border-t ${isDark ? 'border-white/10' : 'border-orange-200'}`}>
          <button
            onClick={toggleTheme}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm transition-all ${isDark ? 'text-blue-300 hover:bg-white/10' : 'text-orange-600 hover:bg-orange-100'}`}
          >
            {isDark ? '☀️' : '🌙'}
            <span>{isDark ? 'Tema Claro' : 'Tema Escuro'}</span>
          </button>
        </div>
        
        {/* Botão de logout */}
        <div className={`p-3 border-t ${isDark ? 'border-white/10' : 'border-orange-200'}`}>
          <button
            onClick={handleLogout}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-xl transition-all ${isDark ? 'text-red-300 hover:bg-red-500/20 hover:text-red-200' : 'text-red-600 hover:bg-red-50 border border-red-200'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {isPreviewActive ? 'Sair do Modo Aluno' : 'Sair do Sistema'}
          </button>
        </div>
      </aside>

      {/* Content: max-h-screen para rolagem na tela; em @media print o CSS libera altura para imprimir tudo */}
      <div className="student-portal-scroll-host md:ml-64 min-h-screen max-h-screen flex flex-col print:ml-0 print:min-h-0 print:max-h-none print:h-auto print:overflow-visible">
        <header
          className={`student-portal-header sticky top-0 z-20 h-16 flex items-center px-4 md:px-6 gap-3 print:hidden ${isDark ? 'bg-white/5 backdrop-blur-xl border-b border-white/10' : 'bg-white/90 backdrop-blur border-b border-orange-200 shadow-sm'}`}
        >
          <button
            type="button"
            className={`md:hidden p-2 rounded-lg border shrink-0 ${isDark ? 'border-white/20 hover:bg-white/10 text-blue-300' : 'border-orange-200 hover:bg-orange-50 text-orange-600'}`}
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Abrir menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className={`font-semibold truncate shrink-0 ${isDark ? 'text-white' : 'text-orange-800'}`}>
            Área do Estudante
          </div>
          {!isPreviewActive && (
            <div className="hidden sm:block flex-1 min-w-0 max-w-md mx-2">
              <GlobalSearch
                onSearch={(q) => searchGlobalStudent(q, student?.id ?? '')}
                isDark={isDark}
                placeholder="Buscar materiais, agenda, provas, recados..."
              />
            </div>
          )}
          {!isPreviewActive && (
            <NotificationBell
              totalCount={recadosCount}
              items={[{ label: 'Recados não lidos', count: recadosCount, href: '/aluno/recados' }]}
              isDark={isDark}
            />
          )}
        </header>
        <main className="student-portal-main-scroll p-4 md:p-6 pb-24 flex-1 min-h-0 overflow-y-auto overflow-x-hidden print:overflow-visible print:max-h-none print:min-h-0 print:h-auto print:pb-6">
          <Outlet context={{ theme, isDark }} />
        </main>
      </div>
      {/* Overlay mobile: clicar fora fecha o menu */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden print:hidden"
          aria-hidden
          onClick={() => setMenuOpen(false)}
        />
      )}
    </div>
  );
}
