import { useNavigate } from 'react-router-dom';
import { useEffect, useState, useMemo } from 'react';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../contexts/ThemeContext';
import { useMenuPrimaryColor } from '../hooks/useMenuPrimaryColor';
import { hexToRgba } from '../lib/menuColor';
import { getLoginPath } from '../lib/basePath';
import { useStudentPreview } from '../contexts/StudentPreviewContext';
import { getCurrentUser } from '../lib/storage';
import { toCanonicalUserRole } from '../lib/roleNormalization';
import { isVercelPortal } from '../lib/vercelFinance';
import { currentUserCanAccessModule } from '../lib/modulePermissions';
import {
  getCourses,
  getTurmas,
  getEvents,
  getMaterials,
  getPortalStudentEnrollments,
  getDisciplinas,
  getAttendanceByStudent,
  getEnrollmentsFromTable,
  getFinancePaymentsForStudent,
  eventMatchesStudentEnrollments,
  type StudentEnrollment,
} from '../lib/supabaseService';
import { getRecadosUnreadCount } from '../features/recados/recadosService';
import { getParcelaOverridesBatch, getParcelaExclusionsBatch, buildEnrollmentParcelasList } from '../features/financeiro-alunos/financeService';

// Início da semana (segunda-feira 00:00) em ms
function startOfWeekMs(d: Date): number {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}
// Fim da semana (domingo 23:59:59) em ms
function endOfWeekMs(d: Date): number {
  const start = startOfWeekMs(d);
  return start + 7 * 24 * 60 * 60 * 1000 - 1;
}

// Ícones SVG modernos para os módulos
const CardIconPayment = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
  </svg>
);
const CardIconGestao = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
  </svg>
);
const CardIconSecretaria = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m-3.75 0h.75m-.75 0h.75m-.75 0h-.75m0 3h.75m-3.75 0h-.75m0 3h.75m-3.75 0H6.75m12 0v-3.375c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125V21M18 10.5h.008v.008H18V10.5z" />
  </svg>
);

const adminCards = [
  {
    label: 'Portal Pagamentos',
    path: '/financeiro',
    accent: 'blue',
    icon: CardIconPayment,
    description: 'Gerenciar pagamentos e financeiro'
  },
  {
    label: 'Gestão Escolar',
    path: '/gestao',
    accent: 'orange',
    icon: CardIconGestao,
    description: 'Administrar cursos, turmas e alunos'
  },
  {
    label: 'Secretaria',
    path: '/secretaria',
    accent: 'emerald',
    icon: CardIconSecretaria,
    description: 'Atendimento e produtos'
  },
];

/** Acesso à área de documentos em /gestao (contratos, alunos, etc.) — perfil secretaria. */
const documentosGestaoCard = {
  label: 'Documentos (gestão)',
  path: '/gestao/documentos',
  accent: 'sky',
  icon: CardIconGestao,
  description: 'Contratos, modelos e cadastros vinculados à escola',
};

const alunoCards = [
  {
    label: 'Meu Portal',
    path: '/aluno',
    color: 'from-blue-500 to-indigo-600',
    bgLight: 'from-blue-50 to-indigo-100',
    icon: '🏠',
    description: 'Página inicial do aluno',
  },
  {
    label: 'Manual do Aluno',
    path: '/aluno/manual',
    color: 'from-amber-500 to-orange-600',
    bgLight: 'from-amber-50 to-orange-100',
    icon: '📖',
    description: 'Acesso, menus e dicas do portal',
  },
  {
    label: 'Inscrições',
    path: '/aluno/inscricoes',
    color: 'from-teal-500 to-emerald-600',
    bgLight: 'from-teal-50 to-emerald-100',
    icon: '📝',
    description: 'Solicitar matrícula em turmas liberadas',
  },
  {
    label: 'Materiais',
    path: '/aluno/materiais',
    color: 'from-violet-500 to-purple-600',
    bgLight: 'from-violet-50 to-purple-100',
    icon: '📚',
    description: 'Vídeos, PDFs e arquivos',
  },
  {
    label: 'Vitrine de Cursos',
    path: '/aluno/explorar-cursos',
    color: 'from-fuchsia-500 to-pink-600',
    bgLight: 'from-fuchsia-50 to-pink-100',
    icon: '🎬',
    description: 'Cursos e conteúdos da instituição',
  },
  {
    label: 'Agenda',
    path: '/aluno/agenda',
    color: 'from-emerald-500 to-teal-600',
    bgLight: 'from-emerald-50 to-teal-100',
    icon: '📅',
    description: 'Calendário de aulas',
  },
  {
    label: 'Frequência',
    path: '/aluno/frequencia',
    color: 'from-amber-500 to-orange-600',
    bgLight: 'from-amber-50 to-orange-100',
    icon: '✅',
    description: 'Controle de presença',
  },
  {
    label: 'Minhas Parcelas',
    path: '/aluno/parcelas',
    color: 'from-yellow-500 to-amber-600',
    bgLight: 'from-yellow-50 to-amber-100',
    icon: '💰',
    description: 'Parcelas e pagamentos',
    badgeKey: 'parcelasAtraso',
  },
  {
    label: 'Provas',
    path: '/aluno/provas',
    color: 'from-rose-500 to-red-600',
    bgLight: 'from-rose-50 to-red-100',
    icon: '📋',
    description: 'Avaliações online',
  },
  {
    label: 'Exercícios',
    path: '/aluno/exercicios',
    color: 'from-lime-500 to-green-600',
    bgLight: 'from-lime-50 to-green-100',
    icon: '🎯',
    description: 'Listas e atividades',
  },
  {
    label: 'Notas',
    path: '/aluno/notas',
    color: 'from-cyan-500 to-blue-600',
    bgLight: 'from-cyan-50 to-blue-100',
    icon: '🏆',
    description: 'Boletim e resultados',
  },
  {
    label: 'Recados',
    path: '/aluno/recados',
    color: 'from-pink-500 to-rose-600',
    bgLight: 'from-pink-50 to-rose-100',
    icon: '📢',
    description: 'Avisos e comunicados',
    badgeKey: 'recados',
  },
  {
    label: 'Documentos',
    path: '/aluno/documentos',
    color: 'from-sky-500 to-blue-600',
    bgLight: 'from-sky-50 to-blue-100',
    icon: '📄',
    description: 'Declarações e PDFs',
  },
  {
    label: 'Fale Conosco',
    path: '/aluno/contato',
    color: 'from-orange-500 to-red-500',
    bgLight: 'from-orange-50 to-red-100',
    icon: '☎️',
    description: 'Falar com a escola',
  },
  {
    label: 'Meu Perfil',
    path: '/aluno/perfil',
    color: 'from-slate-500 to-gray-700',
    bgLight: 'from-slate-50 to-gray-100',
    icon: '👤',
    description: 'Dados e foto',
  },
];

export default function Dashboard({ role }: { role?: string | null }) {
  const navigate = useNavigate();
  const { isPreviewMode, currentStudent, previewCourse, previewTurma } = useStudentPreview();
  const [userName, setUserName] = useState('');
  const [courseName, setCourseName] = useState('');
  const [turmaName, setTurmaName] = useState('');
  /** Quantidade de matrículas além da primeira (texto “+ N outro(s)…”). */
  const [moreEnrollmentsCount, setMoreEnrollmentsCount] = useState(0);
  const [schoolName, setSchoolName] = useState('');
  const [portalAlunoColor, setPortalAlunoColor] = useState<string | null>(() => {
    try {
      const c = localStorage.getItem('school_portal_aluno_primary_color');
      return c && /^#[0-9A-Fa-f]{6}$/.test(c) ? c : null;
    } catch {
      return null;
    }
  });
  const [, setUserRefresh] = useState(0);

  /** Mesma regra do StudentLayout: whitelist em portal_aluno_menu_enabled; null ou [] = todos. */
  const [menuEnabledPaths, setMenuEnabledPaths] = useState<string[] | null>(null);

  const studentPortalCards = useMemo(() => {
    let base = isVercelPortal()
      ? [...alunoCards]
      : alunoCards.filter((c) => c.path !== '/aluno/parcelas');
    if (menuEnabledPaths === null || menuEnabledPaths.length === 0) return base;
    return base.filter((c) => menuEnabledPaths.includes(c.path));
  }, [menuEnabledPaths]);

  // Quick Stats do dashboard do aluno (aulas esta semana, frequência, materiais novos)
  const [statsAulasSemana, setStatsAulasSemana] = useState<number | null>(null);
  const [statsFrequencia, setStatsFrequencia] = useState<{ presentes: number; total: number } | null>(null);
  const [statsMateriaisNovos, setStatsMateriaisNovos] = useState<{ estaSemana: number; esteMes: number } | null>(null);
  const [statsParcelasAtraso, setStatsParcelasAtraso] = useState<number>(0);
  const [statsRecados, setStatsRecados] = useState<number>(0);

  // Atualizar quando o usuário atual for atualizado (ex.: foto removida)
  useEffect(() => {
    const handler = () => setUserRefresh((n) => n + 1);
    window.addEventListener('currentUserUpdated', handler);
    return () => window.removeEventListener('currentUserUpdated', handler);
  }, []);

  // Carregar nome da instituição, cor do portal e menu do aluno (Configurações da Escola)
  useEffect(() => {
    import('../features/documentos/services/documentService').then(({ getSchoolSettings }) => {
      getSchoolSettings().then((settings) => {
        if (settings?.name?.trim()) setSchoolName(settings.name.trim());
        const hex = settings?.portal_aluno_primary_color?.trim();
        const color = (hex && /^#[0-9A-Fa-f]{6}$/.test(hex)) ? hex : '#1e3a8a';
        try {
          if (hex && /^#[0-9A-Fa-f]{6}$/.test(hex)) {
            localStorage.setItem('school_portal_aluno_primary_color', hex);
          } else {
            localStorage.removeItem('school_portal_aluno_primary_color');
          }
        } catch { /* ignore */ }
        setPortalAlunoColor(color);
        const enabled = settings?.portal_aluno_menu_enabled;
        setMenuEnabledPaths(Array.isArray(enabled) && enabled.length > 0 ? enabled : []);
      }).catch(() => {
        const fallback = '#1e3a8a';
        setPortalAlunoColor(fallback);
        setMenuEnabledPaths([]);
      });
    }).catch(() => {
      setPortalAlunoColor('#1e3a8a');
      setMenuEnabledPaths([]);
    });
  }, []);

  useEffect(() => {
    const onSaved = () => {
      import('../features/documentos/services/documentService').then(({ getSchoolSettings }) => {
        getSchoolSettings()
          .then((s) => {
            const enabled = s?.portal_aluno_menu_enabled;
            setMenuEnabledPaths(Array.isArray(enabled) && enabled.length > 0 ? enabled : []);
          })
          .catch(() => setMenuEnabledPaths([]));
      });
    };
    window.addEventListener('schoolSettingsSaved', onSaved);
    return () => window.removeEventListener('schoolSettingsSaved', onSaved);
  }, []);

  // Normaliza o role e aplica modo preview (evita crash se role for undefined)
  const normalizedRole = toCanonicalUserRole(role ?? '');
  const effectiveRole = isPreviewMode ? 'aluno' : normalizedRole;
  const isStudent = effectiveRole === 'aluno' || effectiveRole === 'student';

  useEffect(() => {
    if (isPreviewMode && currentStudent) {
      setUserName(currentStudent.name || '');
      setCourseName(previewCourse?.name ?? '');
      setTurmaName(previewTurma?.name ?? '');
      setMoreEnrollmentsCount(0);
      return;
    }
    const user = getCurrentUser();
    if (user) {
      setUserName(user.name || '');
      if (effectiveRole === 'aluno' || effectiveRole === 'student') {
        loadStudentData(user);
      } else {
        setCourseName('');
        setTurmaName('');
        setMoreEnrollmentsCount(0);
      }
    }
  }, [effectiveRole, isPreviewMode, currentStudent, previewCourse, previewTurma]);

  const loadStudentData = async (user: any) => {
    try {
      const [courses, turmas, enrollments] = await Promise.all([
        getCourses(),
        getTurmas(),
        getPortalStudentEnrollments(user.id),
      ]);
      if (enrollments.length > 0) {
        const t0 = turmas.find((t: { id: string }) => t.id === enrollments[0].turma_id);
        setTurmaName(t0?.name ?? '');
        setCourseName(courses.find((c: { id: string }) => c.id === enrollments[0].course_id)?.name ?? '');
        setMoreEnrollmentsCount(Math.max(0, enrollments.length - 1));
        return;
      }
      const course = courses.find((c: { id: string }) => c.id === user.courseId);
      const turma = turmas.find((t: { id: string }) => t.id === user.turmaId);
      if (course) setCourseName(course.name);
      if (turma) setTurmaName(turma.name);
      setMoreEnrollmentsCount(0);
    } catch (e) {
      console.error('Erro ao carregar dados do aluno:', e);
    }
  };

  // Carrega os números dos cards de resumo (aulas esta semana, frequência, materiais novos)
  useEffect(() => {
    const effectiveUserId = isPreviewMode && currentStudent ? currentStudent.id : getCurrentUser()?.id;
    if (!isStudent || !effectiveUserId) return;

    let cancelled = false;
    (async () => {
      try {
        const user = getCurrentUser();
        const [events, materials, enrollments, disciplinas, courses, attendance] = await Promise.all([
          getEvents(),
          getMaterials(),
          getPortalStudentEnrollments(effectiveUserId),
          getDisciplinas(),
          getCourses(),
          getAttendanceByStudent(effectiveUserId).catch(() => []),
        ]);

        if (cancelled) return;

        const now = new Date();
        const weekStart = startOfWeekMs(now);
        const weekEnd = endOfWeekMs(now);
        const enrolledTurmaIds = new Set(
          enrollments.map((e: { turma_id: string }) => e.turma_id).filter(Boolean)
        );
        const enrolledCourseIds = new Set(enrollments.map((e: { course_id: string }) => e.course_id));
        if (currentStudent?.turmaId) enrolledTurmaIds.add(currentStudent.turmaId);
        if (currentStudent?.courseId) enrolledCourseIds.add(currentStudent.courseId);
        if (user?.turmaId) enrolledTurmaIds.add(user.turmaId);
        if (user?.courseId) enrolledCourseIds.add(user.courseId);

        const legacyTurma = user?.turmaId || currentStudent?.turmaId;
        const legacyCourse = user?.courseId || currentStudent?.courseId;

        // Aulas esta semana: só turmas (e disciplinas) da matrícula — não todo o curso
        const aulasSemana = events.filter((ev: { status?: string; start_time: string; turma_id?: string; course_id?: string; disciplina_id?: string }) => {
          if (ev.status === 'cancelado') return false;
          const t = new Date(ev.start_time).getTime();
          if (t < weekStart || t > weekEnd) return false;
          if (enrollments.length > 0) return eventMatchesStudentEnrollments(ev, enrollments as StudentEnrollment[]);
          if (legacyTurma) {
            const synthetic: StudentEnrollment[] = [
              {
                id: 'legacy',
                user_id: effectiveUserId || '',
                student_id: '',
                course_id: legacyCourse || '',
                turma_id: legacyTurma,
                disciplina_ids: [],
              },
            ];
            return eventMatchesStudentEnrollments(ev, synthetic);
          }
          return Boolean(legacyCourse && ev.course_id === legacyCourse);
        });
        setStatsAulasSemana(aulasSemana.length);

        // Frequência: registros do aluno (presente vs total)
        const total = attendance.length;
        const presentes = attendance.filter((a: { status?: string }) => a.status === 'presente').length;
        setStatsFrequencia(total > 0 ? { presentes, total } : null);

        // Materiais novos: mesma regra do portal (disciplinas/cursos do aluno), criados nos últimos 7 e 30 dias
        const allowedCourseIds = new Set(enrolledCourseIds);
        const allowedDisciplinaIds = new Set(
          disciplinas.filter((d: { course_id?: string }) => d.course_id && allowedCourseIds.has(d.course_id)).map((d: { id: string }) => d.id)
        );
        const materialsForStudent = materials.filter(
          (m: { is_active?: boolean; disciplina_id?: string; course_id?: string }) =>
            m.is_active !== false &&
            (m.disciplina_id ? allowedDisciplinaIds.has(m.disciplina_id) : m.course_id != null && allowedCourseIds.has(m.course_id))
        );
        const nowMs = now.getTime();
        const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
        const thirtyDaysAgo = nowMs - 30 * 24 * 60 * 60 * 1000;
        let estaSemana = 0;
        let esteMes = 0;
        for (const m of materialsForStudent) {
          const created = m.created_at ? new Date(m.created_at).getTime() : 0;
          if (created >= sevenDaysAgo) estaSemana++;
          if (created >= thirtyDaysAgo) esteMes++;
        }
        setStatsMateriaisNovos({ estaSemana, esteMes });
      } catch (e) {
        if (!cancelled) console.error('Erro ao carregar resumo do dashboard:', e);
        if (!cancelled) {
          setStatsAulasSemana(0);
          setStatsFrequencia(null);
          setStatsMateriaisNovos({ estaSemana: 0, esteMes: 0 });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [isStudent, isPreviewMode, currentStudent?.id]);

  // Carrega parcelas em atraso e recados não lidos (para marcadores nos cards)
  useEffect(() => {
    const effectiveUserId = isPreviewMode && currentStudent ? currentStudent.id : getCurrentUser()?.id;
    if (!isStudent || !effectiveUserId) return;
    getRecadosUnreadCount('student', effectiveUserId).then(setStatsRecados).catch(() => {});
    if (isVercelPortal()) {
      getEnrollmentsFromTable(currentStudent?.id ?? effectiveUserId, effectiveUserId).then(async (enrollments) => {
        const hoje = new Date().toISOString().slice(0, 10);
        const overrides = await getParcelaOverridesBatch(enrollments.map((e) => e.id));
        const exclusions = await getParcelaExclusionsBatch(enrollments.map((e) => e.id));
        let count = 0;
        for (const e of enrollments) {
          const parcelas = buildEnrollmentParcelasList(
            e,
            overrides.get(e.id) ?? new Map(),
            exclusions.get(e.id) ?? new Set()
          );
          const payments = await getFinancePaymentsForStudent(e.student_id, e.id);
          const payMap = new Map(payments.map((p) => [p.parcela_numero, true]));
          for (const p of parcelas) {
            if (!payMap.has(p.numero) && p.data_vencimento < hoje) count++;
          }
        }
        setStatsParcelasAtraso(count);
      }).catch(() => {});
    }
  }, [isStudent, isPreviewMode, currentStudent?.id]);

  useEffect(() => {
    const effectiveUserId = isPreviewMode && currentStudent ? currentStudent.id : getCurrentUser()?.id;
    const onRead = () => {
      if (effectiveUserId && isStudent) {
        getRecadosUnreadCount('student', effectiveUserId).then(setStatsRecados).catch(() => {});
      }
    };
    window.addEventListener('recados-read', onRead);
    return () => window.removeEventListener('recados-read', onRead);
  }, [isStudent, isPreviewMode, currentStudent?.id]);

  // Se for professor, redireciona direto para o painel
  useEffect(() => {
    if (effectiveRole === 'professor') {
      navigate('/prof', { replace: true });
    }
  }, [effectiveRole, navigate, isPreviewMode]);

  // Se for professor, não renderiza nada pois já redirecionou
  if (['professor'].includes(effectiveRole)) {
    return null;
  }

  // Define os cards baseado no papel efetivo
  let visibleCards: typeof adminCards = [];
  const isStaffRole =
    effectiveRole === 'admin' ||
    effectiveRole === 'funcionario' ||
    effectiveRole === 'coordenador' ||
    effectiveRole === 'secretaria';

  if (isStaffRole) {
    // Para todo staff, começamos com os 3 módulos principais.
    // Para o perfil 'secretaria' incluímos também o atalho "Documentos (gestão)".
    visibleCards = effectiveRole === 'secretaria'
      ? [...adminCards, documentosGestaoCard]
      : [...adminCards];
  } else {
    visibleCards = studentPortalCards as unknown as typeof adminCards;
  }

  // Filtra cards staff por module_access (admin sempre passa).
  if (isStaffRole) {
    visibleCards = visibleCards.filter((card) => {
      if (card.path === '/financeiro') return currentUserCanAccessModule('financeiro');
      if (card.path === '/gestao') return currentUserCanAccessModule('gestao');
      if (card.path === '/secretaria') return currentUserCanAccessModule('secretaria');
      // /gestao/documentos (card extra da secretaria) depende do módulo gestão
      if (card.path === '/gestao/documentos') return currentUserCanAccessModule('gestao');
      return true;
    });
  }

  const handleLogout = async () => {
    const { clearSession } = await import('../lib/authToken');
    clearSession();
    window.location.href = getLoginPath();
  };

  const currentUser = getCurrentUser();
  const userPhoto = (currentUser as { photoUrl?: string; photo_url?: string })?.photoUrl ?? (currentUser as { photo_url?: string })?.photo_url;
  const showUserPhoto = userPhoto && String(userPhoto).trim();

  // Dashboard do Aluno - Design Moderno (cor configurável em Configurações da Escola)
  if (isStudent) {
    // Aguarda a cor do banco para evitar flash azul; mostra loading neutro até carregar
    if (portalAlunoColor === null) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-900">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span className="text-white/70 text-sm">Carregando...</span>
          </div>
        </div>
      );
    }
    const gradientStyle = { background: `linear-gradient(to bottom right, #0f172a 0%, ${portalAlunoColor} 50%, #312e81 100%)` };
    return (
      <div className="min-h-screen" style={gradientStyle}>
        {/* Header */}
        <header className="bg-white/10 backdrop-blur-lg border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xl font-bold shadow-lg">
                  {showUserPhoto ? (
                    <img src={userPhoto} alt="" className="w-full h-full object-cover" />
                  ) : (
                    userName.charAt(0).toUpperCase() || '👤'
                  )}
                </div>
                <div>
                  <h2 className="text-white font-semibold text-lg">{userName || 'Aluno'}</h2>
                  {turmaName ? (
                    <div className="text-left max-w-full sm:max-w-xl">
                      <p className="text-blue-200 text-sm break-words leading-snug">{turmaName}</p>
                      {moreEnrollmentsCount > 0 && (
                        <p className="text-blue-300/90 text-xs mt-0.5">
                          + {moreEnrollmentsCount} outro(s) curso(s)/turma(s)
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all duration-200 border border-white/20"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Welcome Section */}
          <div className="text-center mb-10">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              Olá, {userName.split(' ')[0] || 'Aluno'}! 👋
            </h1>
            <p className="text-blue-200 text-lg">
              Bem-vindo ao seu portal acadêmico
            </p>
          </div>

          {/* Menu Grid - alunoCards têm color (string) e icon (emoji) */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {(visibleCards as typeof alunoCards).map((card, index) => {
              const badgeCount = 'badgeKey' in card
                ? (card.badgeKey === 'parcelasAtraso' ? statsParcelasAtraso : card.badgeKey === 'recados' ? statsRecados : 0)
                : 0;
              return (
                <button
                  key={card.label}
                  onClick={() => navigate(card.path)}
                  className="group relative overflow-hidden rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 p-4 md:p-5 hover:bg-white/20 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl text-left"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {badgeCount > 0 && (
                    <span className="absolute top-2.5 right-9 z-10 min-w-[24px] h-6 px-2 flex items-center justify-center rounded-full bg-red-500 text-white text-xs font-bold shadow-lg">
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  )}
                  <div className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-0 group-hover:opacity-20 transition-opacity duration-300`} />
                  <div className={`relative flex gap-3 items-center ${badgeCount > 0 ? 'pr-14' : 'pr-7'}`}>
                    <div
                      className={`w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-xl shadow-lg group-hover:scale-105 transition-transform duration-300`}
                    >
                      {card.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-white font-semibold text-sm md:text-base leading-tight mb-0.5">{card.label}</h3>
                      <p className="text-blue-200/90 text-xs leading-snug line-clamp-2">{card.description}</p>
                    </div>
                  </div>
                  <div className="absolute top-1/2 -translate-y-1/2 right-3 text-white/40 group-hover:text-white/80 group-hover:translate-x-0.5 transition-all duration-300">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Stats */}
          <div className="mt-10 grid grid-cols-3 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 text-center">
              <div className="text-2xl font-bold text-white">
                {statsAulasSemana !== null ? statsAulasSemana : '-'}
              </div>
              <div className="text-blue-200 text-sm">Aulas esta semana</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 text-center">
              <div className="text-2xl font-bold text-emerald-400">
                {statsFrequencia != null
                  ? `${statsFrequencia.presentes}/${statsFrequencia.total}`
                  : '-'}
              </div>
              <div className="text-blue-200 text-sm">Frequência (presenças)</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 text-center">
              <div className="text-2xl font-bold text-amber-400">
                {statsMateriaisNovos != null
                  ? statsMateriaisNovos.estaSemana
                  : '-'}
              </div>
              <div className="text-blue-200 text-sm">Materiais esta semana</div>
              {statsMateriaisNovos != null && (
                <div className="text-blue-300/80 text-xs mt-0.5">
                  {statsMateriaisNovos.esteMes} este mês
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-auto py-6 text-center text-blue-300/60 text-sm">
          {schoolName ? `${schoolName} • Portal do Aluno` : 'Portal do Aluno'}
        </footer>
      </div>
    );
  }

  // Cor única dos cards (Configurações da Escola - login_primary_color)

  const roleLabel: Record<string, string> = {
    admin: 'Administrador',
    secretaria: 'Secretaria',
    funcionario: 'Funcionário',
    coordenador: 'Coordenador',
  };

  const { isDark, toggleTheme } = useTheme();
  const menuColor = useMenuPrimaryColor();

  // Dashboard Admin/Staff - Redesign moderno (cor de Configurações da Escola)
  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-gray-900' : 'bg-[#f8fafc]'}`}>
      {/* Header minimalista */}
      <header className={`sticky top-0 z-10 backdrop-blur-md border-b ${isDark ? 'bg-gray-800/90 border-gray-700' : 'bg-white/80 border-slate-200/80'}`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center text-white font-semibold text-lg shadow-sm ring-2 ring-white" style={{ backgroundColor: menuColor }}>
                {showUserPhoto ? (
                  <img src={userPhoto} alt="" className="w-full h-full object-cover" />
                ) : (
                  userName.charAt(0).toUpperCase() || 'U'
                )}
              </div>
              <div>
                <h2 className={`font-semibold text-base tracking-tight ${isDark ? 'text-gray-100' : 'text-slate-800'}`}>{userName || 'Usuário'}</h2>
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium"
                  style={{ backgroundColor: isDark ? hexToRgba(menuColor, 0.3) : hexToRgba(menuColor, 0.15), color: menuColor }}
                >
                  {roleLabel[effectiveRole] || effectiveRole}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className={`p-2 rounded-lg border transition-colors ${isDark ? 'border-gray-600 hover:bg-gray-700 text-yellow-400' : 'border-slate-200 hover:bg-slate-100 text-slate-600'}`}
                title={isDark ? 'Modo claro' : 'Modo escuro'}
              >
                {isDark ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
              </button>
              {effectiveRole === 'admin' && (
                <button
                  type="button"
                  onClick={() => navigate('/gestao/documentos/config-escola')}
                  className={`p-2 rounded-lg transition-colors ${isDark ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
                  aria-label="Configurações"
                  title="Configurações da Escola"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </button>
              )}
              <button
                onClick={handleLogout}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-200 text-sm font-medium ${isDark ? 'text-gray-300 hover:text-white hover:bg-gray-700' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="text-center mb-14">
          <h1 className={`text-3xl md:text-4xl font-bold tracking-tight ${isDark ? 'text-gray-100' : 'text-slate-800'}`}>
            Selecione o módulo
          </h1>
          <p className={`mt-2 text-base ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>Escolha a área que deseja acessar</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {visibleCards.map((card) => {
            const IconComponent = 'icon' in card && typeof card.icon === 'function' ? card.icon : CardIconGestao;
            return (
              <button
                key={card.label}
                onClick={() => navigate(card.path)}
                type="button"
                className={`group relative flex flex-col items-start text-left rounded-2xl p-6 md:p-8 border shadow-sm transition-all duration-300 hover:-translate-y-0.5 ${
                  isDark
                    ? 'bg-gray-800 border-gray-600 hover:border-gray-500 hover:shadow-lg hover:shadow-gray-900/50'
                    : 'bg-white border-slate-200/90 hover:shadow-lg'
                }`}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 shadow-sm group-hover:scale-105 transition-transform duration-300 text-white"
                  style={{ backgroundColor: menuColor }}
                >
                  <IconComponent />
                </div>
                <h3 className={`font-semibold text-lg mb-1.5 tracking-tight ${isDark ? 'text-gray-100' : 'text-slate-800'}`}>
                  {card.label}
                </h3>
                <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                  {card.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium" style={{ color: menuColor }}>
                  Acessar
                  <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </button>
            );
          })}
        </div>

        <p className={`text-center text-sm mt-12 ${isDark ? 'text-gray-500' : 'text-slate-400'}`}>
          {schoolName ? `${schoolName} · Portal de Módulos` : 'Portal de Módulos'}
        </p>
      </main>
    </div>
  );
}
