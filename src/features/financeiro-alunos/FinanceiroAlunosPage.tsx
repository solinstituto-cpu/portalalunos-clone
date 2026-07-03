/**
 * Página de gestão: Financeiro dos alunos (parcelas e baixas).
 * Disponível no portal financeiro. Design alinhado ao portal financeiro existente.
 * Atualizado para buscar dados financeiros de cada enrollment (matrícula).
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { useTheme } from '../../hooks/useTheme';
import {
  getStudentsWithContract,
  getParcelasWithStatusByEnrollment,
  darBaixaEnrollmentViaApi,
  extornarBaixaEnrollment,
  excluirParcelasEnrollmentComHistorico,
  buildExportRows,
  exportToCSV,
  parseCSVImport,
  importBaixas,
  computeParcelasFromEnrollment,
  getParcelaOverridesBatch,
  getParcelaExclusionsBatch,
  buildEnrollmentParcelasList,
  computeEnrollmentFinanceSnapshot,
  formatEnrollmentFinanceLabel,
  enrollmentHasFinanceiroData,
  applyEnrollmentParcelaAdjustments,
  saveParcelaOverride,
  removeParcelaOverride,
  calculateParcelaComAtraso,
  DEFAULT_LATE_FEE_CONFIG,
  LATE_FEE_STORAGE_KEY,
  getAtrasoConfigEffective,
  saveAtrasoConfigToDatabase,
  getPaidParcelaNumerosForEnrollment,
  formatParcelaLabel,
  type AtrasoConfig,
  type ParcelaItem,
  type ParcelasSummary,
} from './financeService';
import { logFinanceHistory } from './financeHistoryService';
import { gerarCobrancaPix, enviarPixPorEmail } from './pixService';
import { gerarCobrancaBoleto, enviarBoletoPorEmail } from './boletoService';
import { criarLinkPagamento } from './paymentLinkService';
import { createSantanderWorkspace, getSantanderStatus, listSantanderWorkspaces, type SantanderStatusResponse } from './santanderSetupService';
import { fetchAuthToken } from '../../lib/authApi';
import { getClientFinanceProvider } from '../../lib/financeProvider';
import { getAuthToken } from '../../lib/authToken';
import { getCurrentUser, logGestaoAuditoria } from '../../lib/storage';
import { supabase } from '../../lib/supabase';
import { formatCpfBr, enrichStudentsWithCpf } from '../../lib/studentCpfLookup';
import { getStudents, getCourses, getTurmas, getDisciplinas, getEnrollmentStatuses, getAllEnrollments, getFinancePaymentsForStudents, upsertStudentEnrollment, type StudentItem, type CourseItem, type StudentEnrollment, type TurmaItem, type DisciplinaItem, type EnrollmentStatus } from '../../lib/supabaseService';
import { buildEnrollmentStatusNameMap, isEnrollmentStatusCanceled } from '../../lib/enrollmentLaunchFilter';

const statusConfig = {
  pago: { label: 'Pago', color: 'bg-green-100 text-green-800 border-green-200', icon: '✅' },
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: '⏳' },
  em_atraso: { label: 'Em atraso', color: 'bg-red-100 text-red-800 border-red-200', icon: '❌' },
};

type PixStatus = 'pending' | 'paid' | 'expired' | 'cancelled';

interface PixChargeLite {
  id: string;
  parcela_numero: number;
  status: PixStatus;
  created_at?: string | null;
  valor?: number | null;
}

interface BoletoChargeLite {
  id: string;
  parcela_numero: number;
  status: string;
  valor?: number | null;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}
function formatPaymentMethodLabel(method: string): string {
  const map: Record<string, string> = {
    pix: 'PIX',
    cartao_credito: 'Cartão crédito',
    cartao_debito: 'Cartão débito',
    dinheiro: 'Dinheiro',
    transferencia: 'Transferência',
  };
  return map[method] || method.replace(/_/g, ' ');
}
function formatDate(s: string): string {
  if (!s) return '—';
  return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');
}

function toInputMoney(v: number): string {
  return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
}

function resolveStudentUserIdForCharges(student: StudentItem): string {
  const u = student.user_id?.trim();
  if (u) return u;
  return student.id;
}

interface EnrollmentFinanceStat {
  enrollmentId: string;
  label: string;
  courseName: string;
  totalParcelas: number;
  parcelasEmAtraso: number;
  valorSemDesconto: number;
  valorComDesconto: number;
  temDesconto: boolean;
  inadimplente: boolean;
}

/** Informações calculadas de financeiro por aluno */
interface StudentFinanceInfo {
  student: StudentItem;
  enrollments: (StudentEnrollment & { courseName: string })[];
  enrollmentStats: EnrollmentFinanceStat[];
  totalParcelas: number;
  parcelasEmAtraso: number;
  valorSemDesconto: number;
  valorComDesconto: number;
  temDesconto: boolean;
  inadimplente: boolean;
}

export default function FinanceiroAlunosPage() {
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [enrollmentStatuses, setEnrollmentStatuses] = useState<EnrollmentStatus[]>([]);
  const [studentsFinanceInfo, setStudentsFinanceInfo] = useState<StudentFinanceInfo[]>([]);
  const [allEnrollmentsByStudent, setAllEnrollmentsByStudent] = useState<Map<string, StudentEnrollment[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [loadingFinanceInfo, setLoadingFinanceInfo] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);
  const [studentEnrollments, setStudentEnrollments] = useState<StudentEnrollment[]>([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string | null>(null);
  const [summary, setSummary] = useState<ParcelasSummary | null>(null);
  const [baixaModal, setBaixaModal] = useState<{ parcela: ParcelaItem } | null>(null);
  const [estornarModal, setEstornarModal] = useState<{ parcela: ParcelaItem } | null>(null);
  const [excluirModal, setExcluirModal] = useState<{ parcela: ParcelaItem } | null>(null);
  const [financeActionLoading, setFinanceActionLoading] = useState(false);
  const [renegociarModal, setRenegociarModal] = useState<{ parcela: ParcelaItem } | null>(null);
  const [renegociarData, setRenegociarData] = useState('');
  const [renegociarValor, setRenegociarValor] = useState('');
  const [renegociarMotivo, setRenegociarMotivo] = useState('');
  const [descontoModal, setDescontoModal] = useState(false);
  const [descontoValorCheio, setDescontoValorCheio] = useState('');
  const [descontoValorComDesconto, setDescontoValorComDesconto] = useState('');
  const [enviandoRecibo, setEnviandoRecibo] = useState<string | null>(null);
  const [valorPago, setValorPago] = useState('');
  const [dataPagamento, setDataPagamento] = useState(new Date().toISOString().slice(0, 10));
  const [formaPagamentoBaixa, setFormaPagamentoBaixa] = useState<'pix' | 'cartao_credito' | 'cartao_debito' | 'dinheiro'>('pix');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<{ ok: number; errors: string[] } | null>(null);
  const [reportAtraso, setReportAtraso] = useState<StudentItem[]>([]);
  const [pixByParcela, setPixByParcela] = useState<Record<number, PixChargeLite | undefined>>({});
  const [boletoByParcela, setBoletoByParcela] = useState<Record<number, BoletoChargeLite | undefined>>({});
  const [pixReloadKey, setPixReloadKey] = useState(0);
  const [pixStaffOpen, setPixStaffOpen] = useState(false);
  const [pixStaffLoading, setPixStaffLoading] = useState(false);
  const [pixStaffError, setPixStaffError] = useState<string | null>(null);
  const [pixStaffData, setPixStaffData] = useState<{
    qrCode: string;
    qrCodeText: string;
    expiresAt: string | null;
    valor: number;
    parcelaNumero: number;
    dataVencimento?: string;
    txid?: string;
  } | null>(null);
  const [pixEmailSending, setPixEmailSending] = useState(false);
  const [boletoStaffOpen, setBoletoStaffOpen] = useState(false);
  const [boletoStaffLoading, setBoletoStaffLoading] = useState(false);
  const [boletoStaffError, setBoletoStaffError] = useState<string | null>(null);
  const [boletoStaffData, setBoletoStaffData] = useState<{
    digitableLine: string;
    pdfUrl: string | null;
    valor: number;
    parcelaNumero: number;
    dataVencimento?: string;
    txid?: string;
  } | null>(null);
  const [boletoEmailSending, setBoletoEmailSending] = useState(false);
  const [linkPagamentoModal, setLinkPagamentoModal] = useState<{ parcelaNumero: number; url: string; expiresAt?: string | null } | null>(null);
  const [linkPagamentoLoadingKey, setLinkPagamentoLoadingKey] = useState<string | null>(null);
  const [santanderCovenantInput, setSantanderCovenantInput] = useState('000600010');
  const [santanderSetupLoading, setSantanderSetupLoading] = useState(false);
  const [santanderSetupMsg, setSantanderSetupMsg] = useState<string | null>(null);
  const [santanderSetupError, setSantanderSetupError] = useState<string | null>(null);
  const [santanderStatus, setSantanderStatus] = useState<SantanderStatusResponse | null>(null);
  const [santanderStatusLoading, setSantanderStatusLoading] = useState(false);
  const financeProvider = getClientFinanceProvider();

  // Filtros
  const [filterName, setFilterName] = useState('');
  const [filterCourse, setFilterCourse] = useState('');
  const [filterInadimplente, setFilterInadimplente] = useState(false);
  const [atrasoConfig, setAtrasoConfig] = useState<AtrasoConfig>(DEFAULT_LATE_FEE_CONFIG);
  const [atrasoConfigLoaded, setAtrasoConfigLoaded] = useState(false);
  const [financeRefreshKey, setFinanceRefreshKey] = useState(0);
  const parcelasSectionRef = useRef<HTMLDivElement>(null);
  const pendingScrollToParcelasRef = useRef(false);

  const scrollToParcelasSection = () => {
    const id = window.requestAnimationFrame(() => {
      parcelasSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(id);
  };

  const enrollmentStatusNameMap = useMemo(
    () => buildEnrollmentStatusNameMap(enrollmentStatuses),
    [enrollmentStatuses]
  );

  const enrollmentFinanceLabel = (e: StudentEnrollment) => {
    const course = courses.find((c) => c.id === e.course_id);
    const turma = turmas.find((t) => t.id === e.turma_id);
    const discNames = (e.disciplina_ids ?? [])
      .map((id) => disciplinas.find((d) => d.id === id)?.name)
      .filter(Boolean) as string[];
    const statusName = e.status_id ? enrollmentStatusNameMap.get(e.status_id) : undefined;
    return formatEnrollmentFinanceLabel(e, {
      courseName: course?.name,
      turmaName: turma?.name,
      disciplinaNames: discNames,
      statusName,
    });
  };

  const isEnrollmentFinanceActive = (e: StudentEnrollment) =>
    !isEnrollmentStatusCanceled(e.status_id, enrollmentStatusNameMap);

  const selectStudentAndScrollToParcelas = (student: StudentItem, enrollmentId?: string) => {
    const isSameStudent = selectedStudent?.id === student.id;
    if (!isSameStudent) {
      pendingScrollToParcelasRef.current = true;
      setSelectedStudent(student);
    }
    if (enrollmentId) {
      setSelectedEnrollmentId(enrollmentId);
    }
    scrollToParcelasSection();
  };

  // Filtrar enrollments com dados financeiros (ativos, não cancelados)
  const enrollmentsWithFinance = studentEnrollments.filter(
    (e) => isEnrollmentFinanceActive(e) && enrollmentHasFinanceiroData(e)
  );
  const selectedEnrollment = enrollmentsWithFinance.find(e => e.id === selectedEnrollmentId) || enrollmentsWithFinance[0];
  const selectedCourse = selectedEnrollment ? courses.find(c => c.id === selectedEnrollment.course_id) : null;
  const getValorParcelaCorrigido = (p: ParcelaItem): number => calculateParcelaComAtraso(p, atrasoConfig).valorCorrigido;

  const { isDark } = useTheme();

  useEffect(() => {
    void (async () => {
      const cfg = await getAtrasoConfigEffective();
      setAtrasoConfig(cfg);
      setAtrasoConfigLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!atrasoConfigLoaded) return;
    localStorage.setItem(LATE_FEE_STORAGE_KEY, JSON.stringify(atrasoConfig));
    void saveAtrasoConfigToDatabase(atrasoConfig);
  }, [atrasoConfig, atrasoConfigLoaded]);
  
  useEffect(() => {
    const refresh = () => setFinanceRefreshKey((k) => k + 1);
    window.addEventListener('enrollment-finance-changed', refresh);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('enrollment-finance-changed', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Filtrar lista de alunos
  const filteredStudentsInfo = useMemo(() => {
    return studentsFinanceInfo.filter(info => {
      // Filtro por nome
      if (filterName && !info.student.name.toLowerCase().includes(filterName.toLowerCase())) {
        return false;
      }
      // Filtro por curso
      if (filterCourse && !info.enrollments.some(e => e.course_id === filterCourse)) {
        return false;
      }
      // Filtro por inadimplência
      if (filterInadimplente && !info.inadimplente) {
        return false;
      }
      return true;
    });
  }, [studentsFinanceInfo, filterName, filterCourse, filterInadimplente]);
  
  // Cursos únicos para o filtro (somente dos que têm dados financeiros)
  const coursesWithFinance = useMemo(() => {
    const courseIds = new Set<string>();
    studentsFinanceInfo.forEach(info => {
      info.enrollments.forEach(e => courseIds.add(e.course_id));
    });
    return courses.filter(c => courseIds.has(c.id));
  }, [studentsFinanceInfo, courses]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [list, courseList, turmaList, disciplinaList, statusList, allEnrollments] = await Promise.all([
        getStudents(),
        getCourses(),
        getTurmas(),
        getDisciplinas(),
        getEnrollmentStatuses(),
        getAllEnrollments(),
      ]);
      const enrichedList = await enrichStudentsWithCpf(list, allEnrollments);
      setStudents(enrichedList);
      setCourses(courseList);
      setTurmas(turmaList);
      setDisciplinas(disciplinaList);
      setEnrollmentStatuses(statusList);
      setLoading(false);

      const statusNameMap = buildEnrollmentStatusNameMap(statusList);
      
      // Carregar informações financeiras de todos os alunos
      setLoadingFinanceInfo(true);
      const infoList: StudentFinanceInfo[] = [];
      const enrollmentsByStudent = new Map<string, StudentEnrollment[]>();
      for (const e of allEnrollments) {
        if (!e.student_id) continue;
        const listForStudent = enrollmentsByStudent.get(e.student_id) ?? [];
        listForStudent.push(e);
        enrollmentsByStudent.set(e.student_id, listForStudent);
      }
      setAllEnrollmentsByStudent(enrollmentsByStudent);

      const allEnrollmentIds = allEnrollments.map((e) => e.id);
      const [overridesAll, exclusionsAll, allPayments] = await Promise.all([
        getParcelaOverridesBatch(allEnrollmentIds),
        getParcelaExclusionsBatch(allEnrollmentIds),
        getFinancePaymentsForStudents(enrichedList.map((s) => s.id)),
      ]);
      
      for (const student of enrichedList) {
        try {
          const enrollments = enrollmentsByStudent.get(student.id) ?? [];
          const enrollmentsWithFinanceData = enrollments.filter(
            (e) =>
              !isEnrollmentStatusCanceled(e.status_id, statusNameMap) &&
              enrollmentHasFinanceiroData(e, overridesAll.get(e.id)?.size ?? 0)
          );
          
          if (enrollmentsWithFinanceData.length === 0) continue;
          
          let totalParcelas = 0;
          let parcelasEmAtraso = 0;
          let valorSemDesconto = 0;
          let valorComDesconto = 0;
          const enrollmentStats: EnrollmentFinanceStat[] = [];
          
          const enrichedEnrollments = enrollmentsWithFinanceData.map((e) => {
            const course = courseList.find((c) => c.id === e.course_id);
            const turma = turmaList.find((t) => t.id === e.turma_id);
            const discNames = (e.disciplina_ids ?? [])
              .map((id) => disciplinaList.find((d) => d.id === id)?.name)
              .filter(Boolean) as string[];
            const statusName = e.status_id ? statusNameMap.get(e.status_id) : undefined;
            const snapshot = computeEnrollmentFinanceSnapshot(
              e,
              e.id,
              student.id,
              overridesAll.get(e.id) ?? new Map(),
              exclusionsAll.get(e.id) ?? new Set(),
              allPayments
            );
            
            totalParcelas += snapshot.totalParcelas;
            valorSemDesconto += snapshot.valorSemDesconto;
            valorComDesconto += snapshot.valorComDesconto;
            parcelasEmAtraso += snapshot.parcelasEmAtraso;

            const label = formatEnrollmentFinanceLabel(e, {
              courseName: course?.name,
              turmaName: turma?.name,
              disciplinaNames: discNames,
              statusName,
            });
            enrollmentStats.push({
              enrollmentId: e.id,
              label,
              courseName: course?.name ?? 'Curso desconhecido',
              totalParcelas: snapshot.totalParcelas,
              parcelasEmAtraso: snapshot.parcelasEmAtraso,
              valorSemDesconto: snapshot.valorSemDesconto,
              valorComDesconto: snapshot.valorComDesconto,
              temDesconto: snapshot.temDesconto,
              inadimplente: snapshot.parcelasEmAtraso > 0,
            });
            
            return {
              ...e,
              courseName: course?.name ?? 'Curso desconhecido',
            };
          });
          
          const temDesconto = valorSemDesconto > valorComDesconto;
          
          infoList.push({
            student,
            enrollments: enrichedEnrollments,
            enrollmentStats,
            totalParcelas,
            parcelasEmAtraso,
            valorSemDesconto,
            valorComDesconto,
            temDesconto,
            inadimplente: parcelasEmAtraso > 0,
          });
        } catch (err) {
          console.error('Erro ao carregar dados financeiros do aluno', student.id, err);
        }
      }
      
      setStudentsFinanceInfo(infoList);
      setReportAtraso(infoList.filter((i) => i.inadimplente).map((i) => i.student));
      setLoadingFinanceInfo(false);
    })();
  }, [financeRefreshKey]);

  // Carregar enrollments quando selecionar um student
  useEffect(() => {
    if (!selectedStudent?.id) {
      setStudentEnrollments([]);
      setSelectedEnrollmentId(null);
      setSummary(null);
      return;
    }
    let cancelled = false;
    const enrollments = allEnrollmentsByStudent.get(selectedStudent.id) ?? [];
    Promise.resolve(enrollments).then((enrollments) => {
      if (cancelled) return;
      setStudentEnrollments(enrollments);
      const withFinance = enrollments.filter(
        (e) => isEnrollmentFinanceActive(e) && enrollmentHasFinanceiroData(e)
      );
      if (withFinance.length > 0) {
        setSelectedEnrollmentId((prev) => {
          if (prev && withFinance.some((e) => e.id === prev)) return prev;
          return withFinance[0].id;
        });
      } else {
        setSelectedEnrollmentId(null);
        setSummary(null);
      }
    });
    return () => { cancelled = true; };
  }, [selectedStudent?.id, allEnrollmentsByStudent]);

  // Carregar parcelas quando enrollment selecionado mudar
  useEffect(() => {
    if (!selectedEnrollment || !selectedStudent) {
      setSummary(null);
      setPixByParcela({});
      return;
    }
    let cancelled = false;
    getParcelasWithStatusByEnrollment(selectedEnrollment.id, selectedStudent.id).then(({ summary: s }) => {
      if (!cancelled) setSummary(s);
    });
    return () => { cancelled = true; };
  }, [selectedEnrollment?.id, selectedStudent?.id]);

  // Alinha badge do card com a lista de parcelas (fonte única: detalhe carregado)
  useEffect(() => {
    if (!selectedStudent?.id || !selectedEnrollment?.id || !summary) return;
    const overdue = summary.parcelas.filter((p) => p.status === 'em_atraso').length;
    setStudentsFinanceInfo((prev) =>
      prev.map((info) => {
        if (info.student.id !== selectedStudent.id) return info;
        const enrollmentStats = info.enrollmentStats.map((stat) =>
          stat.enrollmentId === selectedEnrollment.id
            ? {
                ...stat,
                totalParcelas: summary.total_parcelas,
                parcelasEmAtraso: overdue,
                inadimplente: overdue > 0,
              }
            : stat
        );
        const totalParcelas = enrollmentStats.reduce((n, s) => n + s.totalParcelas, 0);
        const parcelasEmAtraso = enrollmentStats.reduce((n, s) => n + s.parcelasEmAtraso, 0);
        return {
          ...info,
          enrollmentStats,
          totalParcelas,
          parcelasEmAtraso,
          inadimplente: parcelasEmAtraso > 0,
        };
      })
    );
  }, [summary, selectedStudent?.id, selectedEnrollment?.id]);

  // Rola até a seção de parcelas após clicar em "Ver parcelas" (quando os dados carregarem)
  useEffect(() => {
    if (!pendingScrollToParcelasRef.current) return;
    if (!selectedStudent || !summary || !selectedEnrollment) return;
    pendingScrollToParcelasRef.current = false;
    const id = window.requestAnimationFrame(() => {
      parcelasSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(id);
  }, [selectedStudent?.id, summary, selectedEnrollment?.id]);

  const getValorCobrancaGerada = (parcelaNumero: number): number | null => {
    const pixVal = Number(pixByParcela[parcelaNumero]?.valor ?? 0);
    if (pixVal > 0) return pixVal;
    const bolVal = Number(boletoByParcela[parcelaNumero]?.valor ?? 0);
    if (bolVal > 0) return bolVal;
    return null;
  };

  const makeReciboData = (p: ParcelaItem) =>
    buildReciboData({
      parcela: p,
      studentName: selectedStudent?.name || 'Aluno',
      studentCpf: (selectedStudent as { cpf?: string })?.cpf,
      courseName: selectedCourse?.name,
      valorParcelaCheio: summary?.valor_parcela_cheio,
      valorCobrancaPixBoleto: getValorCobrancaGerada(p.numero),
      responsavel: getCurrentUser()?.name,
    });

  // Carregar última cobrança PIX/boleto por parcela (valor de referência no recibo)
  useEffect(() => {
    async function loadCobrancas() {
      if (!selectedEnrollment || !selectedStudent || !summary || summary.parcelas.length === 0) {
        setPixByParcela({});
        setBoletoByParcela({});
        return;
      }
      const numeros = summary.parcelas.map((p) => p.numero);
      try {
        const [pixRes, boletoRes] = await Promise.all([
          supabase
            .from('pix_charges')
            .select('id, parcela_numero, status, created_at, valor')
            .eq('student_id', selectedStudent.id)
            .eq('enrollment_id', selectedEnrollment.id)
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error supabase-js aceita array em in()
            .in('parcela_numero', numeros)
            .order('created_at', { ascending: false }),
          supabase
            .from('boleto_charges')
            .select('id, parcela_numero, status, valor')
            .eq('student_id', selectedStudent.id)
            .eq('enrollment_id', selectedEnrollment.id)
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error supabase-js aceita array em in()
            .in('parcela_numero', numeros)
            .order('created_at', { ascending: false }),
        ]);
        if (pixRes.error) console.error('Erro ao carregar PIX:', pixRes.error);
        if (boletoRes.error) console.error('Erro ao carregar boletos:', boletoRes.error);
        const pixMap: Record<number, PixChargeLite> = {};
        for (const row of (pixRes.data || []) as PixChargeLite[]) {
          if (pixMap[row.parcela_numero]) continue;
          pixMap[row.parcela_numero] = row;
        }
        const bolMap: Record<number, BoletoChargeLite> = {};
        for (const row of (boletoRes.data || []) as BoletoChargeLite[]) {
          if (bolMap[row.parcela_numero]) continue;
          bolMap[row.parcela_numero] = row;
        }
        setPixByParcela(pixMap);
        setBoletoByParcela(bolMap);
      } catch (e) {
        console.error('Erro inesperado ao carregar cobranças:', e);
        setPixByParcela({});
        setBoletoByParcela({});
      }
    }
    void loadCobrancas();
  }, [selectedEnrollment?.id, selectedStudent?.id, summary?.parcelas.length, pixReloadKey]);

  const handleChangeEnrollment = (enrollmentId: string) => {
    setSelectedEnrollmentId(enrollmentId);
  };

  const handleDarBaixa = async () => {
    if (!selectedStudent || !baixaModal || !selectedEnrollment) return;
    const valor = parseFloat(valorPago.replace(',', '.'));
    if (Number.isNaN(valor) || valor <= 0) {
      alert('Informe um valor válido.');
      return;
    }
    let ok = false;
    const apiResult = await darBaixaEnrollmentViaApi(
      selectedEnrollment.id,
      selectedStudent.id,
      baixaModal.parcela.numero,
      valor,
      dataPagamento,
      baixaModal.parcela.valor_parcela,
      baixaModal.parcela.data_vencimento,
      formaPagamentoBaixa
    );
    ok = apiResult.ok;
    if (!ok) {
      const isAuthError = apiResult.status === 401 || apiResult.status === 403;
      if (isAuthError) {
        alert(apiResult.error || `Sessão expirada ou sem permissão (status ${apiResult.status}). Faça login novamente para lançar a baixa.`);
        return;
      }
      alert(apiResult.error || `Erro ao lançar baixa via API (status ${apiResult.status || 0}).`);
      return;
    }
    if (ok) {
      logGestaoAuditoria(
        'Edição',
        'Financeiro alunos',
        `Deu baixa: ${selectedStudent.name} · parcela ${baixaModal.parcela.numero} · ${formatCurrency(valor)} · ${formatPaymentMethodLabel(formaPagamentoBaixa)} · pag. ${dataPagamento}`
      );
      void logFinanceHistory({
        studentId: selectedStudent.id,
        enrollmentId: selectedEnrollment.id,
        eventType: 'baixa_manual',
        parcelaNumero: baixaModal.parcela.numero,
        valor,
        detalhes: `Baixa manual · ${formatParcelaLabel(baixaModal.parcela.numero)} · ${formatCurrency(valor)} · ${formatPaymentMethodLabel(formaPagamentoBaixa)} · pag. ${dataPagamento} · ${enrollmentFinanceLabel(selectedEnrollment)}`,
      });
      setBaixaModal(null);
      setValorPago('');
      const { summary: s } = await getParcelasWithStatusByEnrollment(selectedEnrollment.id, selectedStudent.id);
      setSummary(s);
    } else alert('Erro ao lançar baixa.');
  };

  const openBaixaModal = (p: ParcelaItem) => {
    setBaixaModal({ parcela: p });
    setValorPago(toInputMoney(getValorParcelaCorrigido(p)));
    setFormaPagamentoBaixa('pix');
    setDataPagamento(new Date().toISOString().slice(0, 10));
  };

  const handleExtornar = async () => {
    if (!selectedStudent || !estornarModal || !selectedEnrollment) return;
    setFinanceActionLoading(true);
    try {
      const res = await extornarBaixaEnrollment({
        enrollmentId: selectedEnrollment.id,
        studentId: selectedStudent.id,
        parcelaNumero: estornarModal.parcela.numero,
        paymentId: estornarModal.parcela.payment_id,
        valorPago: estornarModal.parcela.valor_pago ?? undefined,
        dataPagamento: estornarModal.parcela.data_pagamento ?? undefined,
        studentName: selectedStudent.name,
        enrollmentLabel: enrollmentFinanceLabel(selectedEnrollment),
      });
      if (res.ok) {
        logGestaoAuditoria(
          'Edição',
          'Financeiro alunos',
          `Estornou pagamento: ${selectedStudent.name} · ${formatParcelaLabel(estornarModal.parcela.numero)} · ${enrollmentFinanceLabel(selectedEnrollment)}`
        );
        setEstornarModal(null);
        const { summary: s } = await getParcelasWithStatusByEnrollment(selectedEnrollment.id, selectedStudent.id);
        setSummary(s);
        setFinanceRefreshKey((k) => k + 1);
        window.dispatchEvent(new CustomEvent('enrollment-finance-changed'));
      } else {
        const isAuthError = res.status === 401 || res.status === 403;
        if (isAuthError) {
          alert(res.error || `Sessão expirada ou sem permissão (status ${res.status}). Faça login novamente.`);
        } else {
          alert(res.error || 'Erro ao estornar pagamento.');
        }
      }
    } finally {
      setFinanceActionLoading(false);
    }
  };

  const handleExcluirParcela = async () => {
    if (!selectedStudent || !excluirModal || !selectedEnrollment || !summary) return;
    const p = excluirModal.parcela;
    if (p.status === 'pago') {
      alert('Estorne o pagamento antes de excluir a parcela.');
      return;
    }
    setFinanceActionLoading(true);
    try {
      const paidNumeros = summary.parcelas
        .filter((x) => x.status === 'pago')
        .map((x) => x.numero);
      const res = await excluirParcelasEnrollmentComHistorico({
        enrollmentId: selectedEnrollment.id,
        studentId: selectedStudent.id,
        parcelaNumeros: [p.numero],
        planNumParcelas: selectedEnrollment.num_parcelas ?? 0,
        paidNumeros,
        studentName: selectedStudent.name,
        enrollmentLabel: enrollmentFinanceLabel(selectedEnrollment),
        motivo: 'Excluída no Financeiro > Alunos',
      });
      if (!res.ok) {
        alert(res.error || 'Erro ao excluir parcela.');
        return;
      }
      if (res.blocked.length > 0) {
        alert('Parcela paga não pode ser excluída. Estorne o pagamento primeiro.');
        return;
      }
      logGestaoAuditoria(
        'Exclusão',
        'Financeiro alunos',
        `Excluiu ${formatParcelaLabel(p.numero)} de ${selectedStudent.name} · ${enrollmentFinanceLabel(selectedEnrollment)}`
      );
      setExcluirModal(null);
      const { summary: s } = await getParcelasWithStatusByEnrollment(selectedEnrollment.id, selectedStudent.id);
      setSummary(s);
      setFinanceRefreshKey((k) => k + 1);
      window.dispatchEvent(new CustomEvent('enrollment-finance-changed'));
    } finally {
      setFinanceActionLoading(false);
    }
  };

  const handleExport = async () => {
    const rows = await buildExportRows(students);
    exportToCSV(rows);
  };

  const handleExportAtraso = async () => {
    const list = reportAtraso.length > 0 ? reportAtraso : students;
    const rows = await buildExportRows(list);
    const filtered = rows.filter((r) => r.status === 'Em atraso');
    exportToCSV(filtered, 'financeiro-parcelas-em-atraso.csv');
  };

  const handleImport = async () => {
    if (!importFile) {
      alert('Selecione um arquivo CSV.');
      return;
    }
    const text = await importFile.text();
    const rows = parseCSVImport(text);
    if (rows.length === 0) {
      alert('Nenhuma linha válida no CSV.');
      return;
    }
    const result = await importBaixas(rows);
    setImportResult(result);
    if (result.ok > 0) {
      logGestaoAuditoria(
        'Edição',
        'Financeiro alunos',
        `Importou baixas via CSV: ${result.ok} lançamento(s)${result.errors.length ? ` · ${result.errors.length} erro(s)` : ''}`
      );
      const enrollmentHints = Array.from(allEnrollmentsByStudent.values()).flat();
      setStudents(await enrichStudentsWithCpf(await getStudents(), enrollmentHints));
      if (selectedStudent && selectedEnrollment) {
        const { summary: s } = await getParcelasWithStatusByEnrollment(selectedEnrollment.id, selectedStudent.id);
        setSummary(s);
      }
    }
  };

  const handleStaffGerarPix = async (p: ParcelaItem) => {
    if (!getAuthToken()) {
      alert('Faça login novamente pelo portal (com token) para gerar cobrança PIX.');
      return;
    }
    if (!selectedStudent || !selectedEnrollment) return;
    const email = selectedStudent.email?.trim();
    if (!email) {
      alert('Cadastre o e-mail do aluno no cadastro antes de gerar PIX.');
      return;
    }
    const userId = resolveStudentUserIdForCharges(selectedStudent);
    setPixStaffLoading(true);
    setPixStaffError(null);
    setPixStaffData(null);
    setPixStaffOpen(true);
    try {
      const result = await gerarCobrancaPix({
        userId,
        enrollmentId: selectedEnrollment.id,
        studentId: selectedStudent.id,
        parcelaNumero: p.numero,
        valor: p.valor_parcela,
        studentName: selectedStudent.name ?? '',
        studentEmail: email,
        dataVencimento: p.data_vencimento,
      });
      setPixStaffData({
        qrCode: result.qrCode,
        qrCodeText: result.qrCodeText,
        expiresAt: result.expiresAt,
        valor: p.valor_parcela,
        parcelaNumero: p.numero,
        dataVencimento: p.data_vencimento,
        txid: result.txid,
      });
      setPixReloadKey((k) => k + 1);
      logGestaoAuditoria(
        'Criação',
        'Financeiro alunos',
        `Gerou cobrança PIX: ${selectedStudent.name} · parcela ${p.numero} · ${formatCurrency(p.valor_parcela)}`
      );
    } catch (e) {
      setPixStaffError(e instanceof Error ? e.message : 'Erro ao gerar PIX');
    } finally {
      setPixStaffLoading(false);
    }
  };

  const copyPixStaffCode = async () => {
    const text = pixStaffData?.qrCodeText?.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      alert('Código PIX copiado.');
    } catch {
      alert('Não foi possível copiar automaticamente. Selecione o campo e use Ctrl+C.');
    }
  };

  const copyBoletoStaffLine = async () => {
    const text = boletoStaffData?.digitableLine?.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      alert('Linha digitável copiada.');
    } catch {
      alert('Não foi possível copiar automaticamente. Selecione o campo e use Ctrl+C.');
    }
  };

  const handleStaffGerarBoleto = async (p: ParcelaItem) => {
    if (!getAuthToken()) {
      alert('Faça login novamente pelo portal (com token) para gerar boleto.');
      return;
    }
    if (!selectedStudent || !selectedEnrollment) return;
    const email = selectedStudent.email?.trim();
    if (!email) {
      alert('Cadastre o e-mail do aluno no cadastro antes de gerar boleto.');
      return;
    }
    const userId = resolveStudentUserIdForCharges(selectedStudent);
    setBoletoStaffLoading(true);
    setBoletoStaffError(null);
    setBoletoStaffData(null);
    setBoletoStaffOpen(true);
    try {
      const result = await gerarCobrancaBoleto({
        userId,
        enrollmentId: selectedEnrollment.id,
        studentId: selectedStudent.id,
        parcelaNumero: p.numero,
        valor: p.valor_parcela,
        studentName: selectedStudent.name ?? '',
        studentEmail: email,
        studentCpf: selectedStudent.cpf ?? undefined,
        dataVencimento: p.data_vencimento,
        zipCode: selectedStudent.zip_code ?? undefined,
        streetName: selectedStudent.address ?? undefined,
        city: selectedStudent.city ?? undefined,
        state: selectedStudent.state ?? undefined,
      });
      setBoletoStaffData({
        txid: result.txid,
        digitableLine: result.digitableLine,
        pdfUrl: result.pdfUrl,
        valor: p.valor_parcela,
        parcelaNumero: p.numero,
        dataVencimento: p.data_vencimento,
      });
      logGestaoAuditoria(
        'Criação',
        'Financeiro alunos',
        `Gerou boleto: ${selectedStudent.name} · parcela ${p.numero} · ${formatCurrency(p.valor_parcela)}`
      );
    } catch (e) {
      setBoletoStaffError(e instanceof Error ? e.message : 'Erro ao gerar boleto');
    } finally {
      setBoletoStaffLoading(false);
    }
  };

  const handleCriarLinkPagamento = async (p: ParcelaItem) => {
    if (!selectedStudent || !selectedEnrollment) return;
    const email = selectedStudent.email?.trim();
    if (!email) {
      alert('Cadastre o e-mail do aluno antes de gerar link de pagamento.');
      return;
    }
    const key = `${selectedEnrollment.id}-${p.numero}`;
    setLinkPagamentoLoadingKey(key);
    try {
      const valorTotal = getValorParcelaCorrigido(p);
      const valorCheio = Number(summary?.valor_parcela_cheio || valorTotal);
      const desconto = Math.max(0, Math.round((valorCheio - valorTotal) * 100) / 100);
      const r = await criarLinkPagamento({
        enrollmentId: selectedEnrollment.id,
        studentId: selectedStudent.id,
        parcelaNumero: p.numero,
        valor: valorTotal,
        valorCheio,
        desconto,
        dataVencimento: p.data_vencimento,
        studentName: selectedStudent.name || 'Aluno',
        studentEmail: email,
        courseName: selectedCourse?.name || null,
        expiresInDays: 30,
      });
      if (!r.ok || !r.url) {
        alert(r.error || 'Erro ao criar link de pagamento.');
        return;
      }
      setLinkPagamentoModal({ parcelaNumero: p.numero, url: r.url, expiresAt: r.expiresAt || null });
      logGestaoAuditoria(
        'Criação',
        'Financeiro alunos',
        `Gerou link de pagamento: ${selectedStudent.name} · parcela ${p.numero}`
      );
    } finally {
      setLinkPagamentoLoadingKey(null);
    }
  };

  const ensureSantanderJwt = async (silent = false): Promise<{ ok: boolean; error?: string }> => {
    const user = getCurrentUser();
    if (!user?.email) {
      return { ok: false, error: 'Não há usuário logado. Faça logout e login novamente.' };
    }
    const message = silent
      ? `O token de API expirou. Digite a senha do usuário ${user.email} para renovar:`
      : `Para usar a configuração Santander preciso renovar o token de API.\n\nDigite a senha do usuário ${user.email}:`;
    const password = window.prompt(message);
    if (!password) return { ok: false, error: 'Renovação cancelada.' };
    const res = await fetchAuthToken(user.email, password);
    if (!res.ok || !res.token) {
      return { ok: false, error: res.error || 'Falha ao obter token. Confira a senha.' };
    }
    return { ok: true };
  };

  const handleSantanderReauthenticate = async () => {
    setSantanderStatusLoading(true);
    setSantanderSetupError(null);
    setSantanderSetupMsg(null);
    try {
      const r = await ensureSantanderJwt(false);
      if (!r.ok) {
        setSantanderSetupError(r.error || 'Falha ao re-autenticar.');
        return;
      }
      setSantanderSetupMsg('Token de API renovado. Pode usar os botões agora.');
    } catch (e) {
      setSantanderSetupError(e instanceof Error ? e.message : 'Erro ao re-autenticar');
    } finally {
      setSantanderStatusLoading(false);
    }
  };

  const isAuthErrorMessage = (msg?: string): boolean =>
    !!msg && /restrito|equipe|token|HTTP 401|HTTP 403|jwt|unauthor/i.test(msg);

  const handleSantanderCheckStatus = async () => {
    setSantanderStatusLoading(true);
    setSantanderSetupError(null);
    setSantanderSetupMsg(null);
    try {
      if (!getAuthToken()) {
        const auth = await ensureSantanderJwt(true);
        if (!auth.ok) {
          setSantanderSetupError(auth.error || 'Token de API ausente.');
          return;
        }
      }
      let res = await getSantanderStatus();
      if ((res.error || !res.data) && isAuthErrorMessage(res.error)) {
        const auth = await ensureSantanderJwt(true);
        if (auth.ok) res = await getSantanderStatus();
        else {
          setSantanderSetupError(auth.error || res.error || 'Falha ao autenticar');
          return;
        }
      }
      if (res.error || !res.data) {
        setSantanderSetupError(res.error || 'Erro ao verificar status');
        return;
      }
      setSantanderStatus(res.data);
    } catch (e) {
      setSantanderSetupError(e instanceof Error ? e.message : 'Erro ao verificar status');
    } finally {
      setSantanderStatusLoading(false);
    }
  };

  const handleSantanderListWorkspaces = async () => {
    setSantanderSetupLoading(true);
    setSantanderSetupError(null);
    setSantanderSetupMsg(null);
    try {
      if (!getAuthToken()) {
        const auth = await ensureSantanderJwt(true);
        if (!auth.ok) {
          setSantanderSetupError(auth.error || 'Token de API ausente.');
          return;
        }
      }
      let res = await listSantanderWorkspaces();
      if (res.error && isAuthErrorMessage(res.error)) {
        const auth = await ensureSantanderJwt(true);
        if (auth.ok) res = await listSantanderWorkspaces();
        else {
          setSantanderSetupError(auth.error || res.error);
          return;
        }
      }
      if (res.error) {
        setSantanderSetupError(res.error);
        return;
      }
      if (!res.workspaces.length) {
        setSantanderSetupMsg('Nenhum workspace encontrado. Crie um com o botão abaixo.');
        return;
      }
      const lines = res.workspaces.map((w) => {
        const id = w.id || '(sem id)';
        return `ID: ${id} — ${w.description || w.type || ''}`;
      });
      setSantanderSetupMsg(
        (res.hint ? `${res.hint}\n\n` : '') +
          lines.join('\n') +
          '\n\nCopie o ID para SANTANDER_WORKSPACE_ID no Vercel e faça Redeploy.'
      );
    } catch (e) {
      setSantanderSetupError(e instanceof Error ? e.message : 'Erro ao listar workspaces');
    } finally {
      setSantanderSetupLoading(false);
    }
  };

  const handleSantanderCreateWorkspace = async () => {
    const code = santanderCovenantInput.trim();
    if (!code) {
      setSantanderSetupError('Informe o código do convênio.');
      return;
    }
    setSantanderSetupLoading(true);
    setSantanderSetupError(null);
    setSantanderSetupMsg(null);
    try {
      if (!getAuthToken()) {
        const auth = await ensureSantanderJwt(true);
        if (!auth.ok) {
          setSantanderSetupError(auth.error || 'Token de API ausente.');
          return;
        }
      }
      let res = await createSantanderWorkspace(code);
      if (res.error && isAuthErrorMessage(res.error)) {
        const auth = await ensureSantanderJwt(true);
        if (auth.ok) res = await createSantanderWorkspace(code);
        else {
          setSantanderSetupError(auth.error || res.error);
          return;
        }
      }
      if (res.error) {
        setSantanderSetupError(res.error);
        return;
      }
      setSantanderSetupMsg(
        (res.hint || 'Workspace criado.') +
          (res.workspaceId ? `\n\nSANTANDER_WORKSPACE_ID=${res.workspaceId}` : '')
      );
    } catch (e) {
      setSantanderSetupError(e instanceof Error ? e.message : 'Erro ao criar workspace');
    } finally {
      setSantanderSetupLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
        {financeProvider === 'santander' && (
          <div
            className={`rounded-xl shadow-lg p-6 mb-8 border-2 border-dashed ${
              isDark ? 'bg-gray-800 border-amber-600' : 'bg-amber-50 border-amber-400'
            }`}
          >
            <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
              Configuração Santander (workspace)
            </h2>
            <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Use esta página logada no portal da escola (não no site developer.santander.com.br). O convênio{' '}
              <strong>000600010</strong> vai no Vercel como <code>SANTANDER_COVENANT_CODE</code>; o workspace ID é
              obtido aqui e colocado como <code>SANTANDER_WORKSPACE_ID</code>.
            </p>
            <div className="flex flex-wrap items-end gap-3 mb-3">
              <label className="block">
                <span className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Código do convênio
                </span>
                <input
                  type="text"
                  value={santanderCovenantInput}
                  onChange={(e) => setSantanderCovenantInput(e.target.value)}
                  className={`mt-1 block px-3 py-2 border rounded-lg text-sm ${
                    isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'
                  }`}
                />
              </label>
              <button
                type="button"
                onClick={() => void handleSantanderCheckStatus()}
                disabled={santanderStatusLoading || santanderSetupLoading}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {santanderStatusLoading ? 'Verificando…' : 'Verificar configuração'}
              </button>
              <button
                type="button"
                onClick={() => void handleSantanderReauthenticate()}
                disabled={santanderStatusLoading || santanderSetupLoading}
                className={`px-4 py-2 rounded-lg font-medium border ${
                  isDark
                    ? 'border-blue-500 text-blue-300 hover:bg-blue-900/30'
                    : 'border-blue-300 text-blue-700 hover:bg-blue-50'
                } disabled:opacity-50`}
                title="Gera novo JWT para chamadas /api/* quando o login antigo não obteve token"
              >
                Renovar token
              </button>
              <button
                type="button"
                onClick={() => void handleSantanderCreateWorkspace()}
                disabled={santanderSetupLoading}
                className="px-4 py-2 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-700 disabled:opacity-50"
              >
                {santanderSetupLoading ? 'Aguarde…' : 'Criar workspace'}
              </button>
              <button
                type="button"
                onClick={() => void handleSantanderListWorkspaces()}
                disabled={santanderSetupLoading}
                className={`px-4 py-2 rounded-lg font-medium border ${
                  isDark
                    ? 'border-gray-500 text-gray-200 hover:bg-gray-700'
                    : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                } disabled:opacity-50`}
              >
                Listar workspaces
              </button>
            </div>
            {santanderStatus && (
              <div className={`text-sm mb-3 rounded-lg p-3 ${isDark ? 'bg-gray-900' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className="font-semibold mb-1">Status atual:</p>
                {santanderStatus.config.ok ? (
                  <ul className={`list-disc list-inside ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    <li>
                      Ambiente: <strong>{santanderStatus.config.billingEnvironment}</strong>{' '}
                      ({santanderStatus.config.baseUrl.includes('open') ? 'PRODUÇÃO' : 'sandbox'})
                    </li>
                    <li>Workspace configurado: {santanderStatus.config.workspaceId || '— vazio —'}</li>
                    <li>Convênio: {santanderStatus.config.covenantCode || '— vazio —'}</li>
                    <li>Beneficiário: {santanderStatus.config.beneficiaryName || '— vazio —'} {santanderStatus.config.beneficiaryDocumentSet ? '(CNPJ ok)' : '(CNPJ faltando)'}</li>
                    <li>Certificado: {santanderStatus.config.tlsKind}</li>
                    <li>OAuth (token Santander): {santanderStatus.oauth?.ok ? 'OK' : `falhou — ${santanderStatus.oauth?.error || ''}`}</li>
                    {santanderStatus.workspaces && santanderStatus.workspaces.ok && (
                      <li>
                        Workspaces no banco: {santanderStatus.workspaces.total ?? 0}{' '}
                        {santanderStatus.workspaces.currentExists === false && (
                          <strong className="text-red-600">(o ID configurado não existe nesta conta!)</strong>
                        )}
                      </li>
                    )}
                    {santanderStatus.workspaces && !santanderStatus.workspaces.ok && (
                      <li className="text-red-600">Workspaces: {santanderStatus.workspaces.error}</li>
                    )}
                    {santanderStatus.tables && (
                      <li>
                        Tabelas Supabase:{' '}
                        <span className={santanderStatus.tables.pix_charges ? '' : 'text-red-600 font-semibold'}>
                          pix_charges {santanderStatus.tables.pix_charges ? '✓' : '✗'}
                        </span>{' '}·{' '}
                        <span className={santanderStatus.tables.boleto_charges ? '' : 'text-red-600 font-semibold'}>
                          boleto_charges {santanderStatus.tables.boleto_charges ? '✓' : '✗'}
                        </span>{' '}·{' '}
                        <span className={santanderStatus.tables.bank_charges ? '' : 'text-amber-600 font-semibold'}>
                          bank_charges {santanderStatus.tables.bank_charges ? '✓' : '✗ (rode supabase-santander-prep.sql)'}
                        </span>
                      </li>
                    )}
                  </ul>
                ) : (
                  <p className="text-red-600">{santanderStatus.config.error}</p>
                )}
              </div>
            )}
            {santanderSetupError && (
              <p className="text-sm text-red-600 whitespace-pre-wrap">{santanderSetupError}</p>
            )}
            {santanderSetupMsg && (
              <p className={`text-sm whitespace-pre-wrap ${isDark ? 'text-green-400' : 'text-green-800'}`}>
                {santanderSetupMsg}
              </p>
            )}
          </div>
        )}

        {/* Relatórios e ações */}
        <div className={`rounded-xl shadow-lg p-6 mb-8 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
          <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Relatórios e exportação</h2>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700"
            >
              Exportar CSV (todos)
            </button>
            <button
              type="button"
              onClick={handleExportAtraso}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-700"
            >
              Exportar parcelas em atraso
            </button>
            {reportAtraso.length > 0 && (
              <span className={`text-sm self-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {reportAtraso.length} aluno(s) com parcela(s) em atraso
              </span>
            )}
          </div>
        </div>

        {/* Importar baixas */}
        <div className={`rounded-xl shadow-lg p-6 mb-8 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
          <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Importar baixas (CSV)</h2>
          <p className={`text-sm mb-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Colunas esperadas: nome aluno; cpf; total parcelas; parcela paga; valor parcela; valor pago; data pagamento (dd/mm/aaaa)
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".csv,.txt"
              onChange={(e) => {
                setImportFile(e.target.files?.[0] ?? null);
                setImportResult(null);
              }}
              className={`text-sm ${isDark ? 'text-gray-300' : ''}`}
            />
            <button
              type="button"
              onClick={handleImport}
              disabled={!importFile}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              Importar
            </button>
          </div>
          {importResult && (
            <div className="mt-3 text-sm">
              <span className="text-green-500 font-medium">{importResult.ok} baixa(s) lançada(s).</span>
              {importResult.errors.length > 0 && (
                <ul className="mt-1 text-red-500 list-disc list-inside">
                  {importResult.errors.slice(0, 5).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                  {importResult.errors.length > 5 && <li>… e mais {importResult.errors.length - 5} erro(s)</li>}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Lista de alunos */}
        <div className={`rounded-xl shadow-lg p-6 mb-8 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <h2 className={`text-xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Alunos com contrato</h2>
            {/* Resumo de inadimplência + ação de atualizar */}
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {studentsFinanceInfo.length > 0 && (
                <>
                  <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>
                    Total: <span className="font-semibold">{studentsFinanceInfo.length}</span> alunos
                  </span>
                  {studentsFinanceInfo.filter(i => i.inadimplente).length > 0 && (
                    <span className="text-red-600 font-semibold bg-red-50 px-3 py-1 rounded-full border border-red-200">
                      {studentsFinanceInfo.filter(i => i.inadimplente).length} inadimplente(s)
                    </span>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={() => setFinanceRefreshKey((k) => k + 1)}
                disabled={loading || loadingFinanceInfo}
                title="Refaz a varredura financeira de todos os alunos e atualiza os cards (mostra apenas quem está realmente inadimplente)."
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                  isDark
                    ? 'bg-green-700 hover:bg-green-600 text-white'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`w-4 h-4 ${loadingFinanceInfo ? 'animate-spin' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {loadingFinanceInfo ? 'Atualizando…' : 'Atualizar cards'}
              </button>
            </div>
          </div>
          
          {/* Filtros */}
          <div className={`grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 p-4 rounded-lg border ${isDark ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
            <div>
              <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Buscar aluno</label>
              <input
                type="text"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Digite o nome..."
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400' : 'border-gray-300'}`}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Filtrar por curso</label>
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'}`}
              >
                <option value="">Todos os cursos</option>
                {coursesWithFinance.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterInadimplente}
                  onChange={(e) => setFilterInadimplente(e.target.checked)}
                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                />
                <span className="text-sm font-medium text-gray-700">Somente inadimplentes</span>
              </label>
            </div>
            <div className="flex items-end">
              {(filterName || filterCourse || filterInadimplente) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterName('');
                    setFilterCourse('');
                    setFilterInadimplente(false);
                  }}
                  className={`text-sm hover:underline ${isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-600 hover:text-gray-800'}`}
                >
                  Limpar filtros
                </button>
              )}
            </div>
          </div>
          
          {loading || loadingFinanceInfo ? (
            <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>Carregando dados financeiros…</p>
          ) : filteredStudentsInfo.length === 0 ? (
            <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>
              {studentsFinanceInfo.length === 0 
                ? 'Nenhum aluno com dados de contrato (parcelas/vencimento/valor).'
                : 'Nenhum aluno encontrado com os filtros aplicados.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStudentsInfo.map((info) => (
                <div
                  key={info.student.id}
                  className={`rounded-xl border-2 p-4 transition-all hover:shadow-lg cursor-pointer ${
                    info.inadimplente 
                      ? (isDark ? 'border-red-700 bg-red-900/30' : 'border-red-300 bg-red-50/50') 
                      : (isDark ? 'border-gray-600 bg-gray-700 hover:border-green-600' : 'border-gray-200 bg-white hover:border-green-300')
                  }`}
                  onClick={() => setSelectedStudent(info.student)}
                >
                  {/* Header com nome e status */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-bold truncate ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{info.student.name}</h3>
                      <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {formatCpfBr(info.student.cpf) || 'CPF não informado'}
                      </p>
                    </div>
                    {info.inadimplente && (
                      <span className="flex-shrink-0 px-2 py-1 text-xs font-bold text-red-700 bg-red-100 border border-red-200 rounded-full">
                        INADIMPLENTE
                      </span>
                    )}
                  </div>
                  
                  {/* Contratos / matrículas */}
                  <div className="mb-3 space-y-2">
                    {info.enrollmentStats.length > 1 ? (
                      info.enrollmentStats.map((stat) => (
                        <button
                          key={stat.enrollmentId}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectStudentAndScrollToParcelas(info.student, stat.enrollmentId);
                          }}
                          className={`w-full text-left rounded-lg border px-3 py-2 transition-colors ${
                            stat.inadimplente
                              ? (isDark ? 'border-red-700 bg-red-950/40 hover:bg-red-900/50' : 'border-red-200 bg-red-50 hover:bg-red-100')
                              : (isDark ? 'border-gray-600 bg-gray-800 hover:bg-gray-750' : 'border-gray-200 bg-gray-50 hover:bg-gray-100')
                          }`}
                        >
                          <p className={`text-xs font-medium leading-snug ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                            {stat.label}
                          </p>
                          <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                            <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>{stat.totalParcelas} parcela(s)</span>
                            {stat.parcelasEmAtraso > 0 ? (
                              <span className="font-bold text-red-600">⚠ {stat.parcelasEmAtraso} em atraso</span>
                            ) : (
                              <span className="font-medium text-green-600">Em dia</span>
                            )}
                          </div>
                        </button>
                      ))
                    ) : (
                      <div>
                        <p className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Curso:</p>
                        <span className="px-2 py-0.5 text-xs font-medium text-blue-700 bg-blue-100 rounded-full border border-blue-200">
                          {info.enrollmentStats[0]?.label ?? info.enrollments[0]?.courseName ?? '—'}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Valores */}
                  <div className="grid grid-cols-2 gap-2 mb-3 text-sm">
                    {info.temDesconto ? (
                      <>
                        <div>
                          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Sem desconto:</p>
                          <p className={`font-medium line-through ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{formatCurrency(info.valorSemDesconto)}</p>
                        </div>
                        <div>
                          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Com desconto:</p>
                          <p className="font-bold text-green-500">{formatCurrency(info.valorComDesconto)}</p>
                        </div>
                      </>
                    ) : (
                      <div className="col-span-2">
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Valor total:</p>
                        <p className="font-bold text-blue-500">{formatCurrency(info.valorComDesconto)}</p>
                      </div>
                    )}
                  </div>
                  
                  {/* Parcelas (resumo geral quando há mais de um contrato) */}
                  <div className={`flex items-center justify-between pt-3 border-t ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                    <div className="text-sm">
                      <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>
                        {info.totalParcelas} parcela(s)
                        {info.enrollmentStats.length > 1 ? ' no total' : ''}
                      </span>
                    </div>
                    {info.parcelasEmAtraso > 0 ? (
                      <span className="flex items-center gap-1 px-2 py-1 text-xs font-bold text-red-700 bg-red-100 rounded-full border border-red-200">
                        <span className="text-red-500">⚠</span> {info.parcelasEmAtraso} em atraso
                      </span>
                    ) : (
                      <span className="px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full border border-green-200">
                        Em dia
                      </span>
                    )}
                  </div>
                  
                  {/* Botão ver parcelas */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const firstOverdue = info.enrollmentStats.find((s) => s.parcelasEmAtraso > 0);
                      const targetId = firstOverdue?.enrollmentId ?? info.enrollmentStats[0]?.enrollmentId;
                      selectStudentAndScrollToParcelas(info.student, targetId);
                    }}
                    className={`w-full mt-3 py-2 text-sm font-medium rounded-lg transition-colors ${isDark ? 'text-green-400 border border-green-700 hover:bg-green-900/50' : 'text-green-600 border border-green-300 hover:bg-green-50'}`}
                  >
                    Ver parcelas →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detalhe do aluno: parcelas e dar baixa */}
        {selectedStudent && summary && selectedEnrollment && (
          <div
            ref={parcelasSectionRef}
            className={`rounded-xl shadow-lg p-6 scroll-mt-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className={`text-xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Parcelas — {selectedStudent.name}</h2>
                <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Clique em <strong>Ajustar valor</strong> para alterar o valor ou data de uma parcela. Use <strong>Editar desconto</strong> para aplicar desconto em todas as parcelas da matrícula. Em parcelas pendentes ou em atraso, use <strong>Gerar PIX</strong> ou <strong>Gerar boleto</strong> para enviar a cobrança ao aluno (conforme o contrato).
                </p>
                {enrollmentsWithFinance.length > 1 && (
                  <div className="mt-2 flex items-center gap-2">
                    <label className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Contrato / matrícula:</label>
                    <select
                      value={selectedEnrollmentId ?? ''}
                      onChange={(e) => handleChangeEnrollment(e.target.value)}
                      className={`min-w-[min(100%,28rem)] rounded-lg border px-3 py-1.5 text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300'}`}
                    >
                      {enrollmentsWithFinance.map((e) => (
                        <option key={e.id} value={e.id}>
                          {enrollmentFinanceLabel(e)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {enrollmentsWithFinance.length === 1 && selectedEnrollment && (
                  <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Contrato: {enrollmentFinanceLabel(selectedEnrollment)}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDescontoValorCheio(String(selectedEnrollment.valor_sem_desconto ?? selectedEnrollment.valor_com_desconto ?? 0));
                    setDescontoValorComDesconto(String(selectedEnrollment.valor_com_desconto ?? selectedEnrollment.valor_sem_desconto ?? 0));
                    setDescontoModal(true);
                  }}
                  className={`mt-2 text-sm font-medium ${isDark ? 'text-purple-400 hover:text-purple-300' : 'text-purple-600 hover:text-purple-700'}`}
                >
                  ✏️ Editar desconto da matrícula
                </button>
                <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {summary.tem_desconto ? (
                    <>
                      Valor cheio: <span className="line-through text-gray-400">{formatCurrency(summary.total_valor_cheio)}</span>{' '}
                      · Com desconto: <span className="text-green-600 font-medium">{formatCurrency(summary.total_valor_curso)}</span>{' '}
                      · Pago: {formatCurrency(summary.total_pago)}{' '}
                      · Pendente: {formatCurrency(summary.total_pendente)}
                    </>
                  ) : (
                    <>
                      Total do curso: {formatCurrency(summary.total_valor_curso)} · Pago: {formatCurrency(summary.total_pago)} · Pendente: {formatCurrency(summary.total_pendente)}
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="text-gray-600 hover:text-gray-800"
              >
                Fechar
              </button>
            </div>
            <div className={`mb-6 rounded-xl border p-4 ${isDark ? 'border-orange-800 bg-orange-950/30' : 'border-orange-200 bg-orange-50'}`}>
              <p className={`font-semibold mb-3 ${isDark ? 'text-orange-200' : 'text-gray-800'}`}>Configuração de juros/multa por atraso</p>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <label className={`inline-flex items-center gap-2 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  <input
                    type="checkbox"
                    checked={atrasoConfig.habilitado}
                    onChange={(e) => setAtrasoConfig((prev) => ({ ...prev, habilitado: e.target.checked }))}
                  />
                  Aplicar correção automática
                </label>
                <select
                  value={atrasoConfig.jurosTipo}
                  onChange={(e) => setAtrasoConfig((prev) => ({ ...prev, jurosTipo: e.target.value as 'porcentagem' | 'valor' }))}
                  className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-800 border-gray-600 text-gray-100' : 'border-gray-300'}`}
                >
                  <option value="porcentagem">Juros (% ao dia)</option>
                  <option value="valor">Juros (R$ ao dia)</option>
                </select>
                <input
                  type="text"
                  value={String(atrasoConfig.jurosValor).replace('.', ',')}
                  onChange={(e) => setAtrasoConfig((prev) => ({ ...prev, jurosValor: parseFloat(e.target.value.replace(',', '.')) || 0 }))}
                  className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-800 border-gray-600 text-gray-100' : 'border-gray-300'}`}
                  placeholder="Valor juros"
                />
                <select
                  value={atrasoConfig.multaTipo}
                  onChange={(e) => setAtrasoConfig((prev) => ({ ...prev, multaTipo: e.target.value as 'porcentagem' | 'valor' }))}
                  className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-800 border-gray-600 text-gray-100' : 'border-gray-300'}`}
                >
                  <option value="porcentagem">Multa (%)</option>
                  <option value="valor">Multa (R$)</option>
                </select>
                <input
                  type="text"
                  value={String(atrasoConfig.multaValor).replace('.', ',')}
                  onChange={(e) => setAtrasoConfig((prev) => ({ ...prev, multaValor: parseFloat(e.target.value.replace(',', '.')) || 0 }))}
                  className={`px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-gray-800 border-gray-600 text-gray-100' : 'border-gray-300'}`}
                  placeholder="Valor multa"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              {summary.tem_desconto && (
                <div className="rounded-xl border-2 border-purple-200 p-4 bg-purple-50/50">
                  <p className="text-sm text-gray-500 mb-1">Valor cheio (sem desc.)</p>
                  <p className="text-xl font-bold text-purple-600 line-through">{formatCurrency(summary.total_valor_cheio)}</p>
                  <p className="text-xs text-gray-400 mt-1">{summary.total_parcelas}x {formatCurrency(summary.valor_parcela_cheio)}</p>
                </div>
              )}
              <div className="rounded-xl border-2 border-blue-200 p-4 bg-blue-50/50">
                <p className="text-sm text-gray-500 mb-1">{summary.tem_desconto ? 'Valor com desconto' : 'Total do curso'}</p>
                <p className="text-xl font-bold text-blue-600">{formatCurrency(summary.total_valor_curso)}</p>
                <p className="text-xs text-gray-400 mt-1">{summary.total_parcelas}x {formatCurrency(summary.valor_parcela_desconto)}</p>
              </div>
              <div className="rounded-xl border-2 border-green-200 p-4 bg-green-50/50">
                <p className="text-sm text-gray-500 mb-1">Total pago</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.total_pago)}</p>
              </div>
              <div className="rounded-xl border-2 border-yellow-200 p-4 bg-yellow-50/50">
                <p className="text-sm text-gray-500 mb-1">Pendente</p>
                <p className="text-2xl font-bold text-yellow-600">{formatCurrency(summary.total_pendente)}</p>
              </div>
              <div className="rounded-xl border-2 border-gray-200 p-4 bg-gray-50/50">
                <p className="text-sm text-gray-500 mb-1">Próximo vencimento</p>
                <p className="text-xl font-bold text-gray-700">{formatDate(summary.proximo_vencimento ?? '')}</p>
              </div>
            </div>
            <div className="space-y-3">
              {summary.parcelas.map((p) => (
                <div
                  key={p.numero}
                  className="border border-gray-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-gray-800">{formatParcelaLabel(p.numero)}</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${statusConfig[p.status].color}`}>
                      {statusConfig[p.status].icon} {statusConfig[p.status].label}
                    </span>
                    {pixByParcela[p.numero] && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700">
                        PIX: {pixByParcela[p.numero]?.status === 'pending' && 'Pendente'}
                        {pixByParcela[p.numero]?.status === 'paid' && 'Pago'}
                        {pixByParcela[p.numero]?.status === 'expired' && 'Expirado'}
                        {pixByParcela[p.numero]?.status === 'cancelled' && 'Cancelado'}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                    <span>Venc.: {formatDate(p.data_vencimento)}</span>
                    {p.valor_parcela_cheio != null && p.valor_parcela_cheio > p.valor_parcela ? (
                      <span>
                        Valor:{' '}
                        <span className="line-through text-gray-400">
                          {formatCurrency(p.valor_parcela_cheio)}
                        </span>{' '}
                        <span className="text-green-600 font-medium">{formatCurrency(p.valor_parcela)}</span>
                      </span>
                    ) : summary.tem_desconto &&
                      selectedEnrollment &&
                      p.numero >= 1 &&
                      p.numero <= (selectedEnrollment.num_parcelas ?? 0) ? (
                      <span>
                        Valor: <span className="line-through text-gray-400">{formatCurrency(summary.valor_parcela_cheio)}</span>{' '}
                        <span className="text-green-600 font-medium">{formatCurrency(p.valor_parcela)}</span>
                      </span>
                    ) : (
                      <span>Valor: {formatCurrency(p.valor_parcela)}</span>
                    )}
                    {p.status === 'em_atraso' && atrasoConfig.habilitado && (() => {
                      const calc = calculateParcelaComAtraso(p, atrasoConfig);
                      if (calc.valorCorrigido <= p.valor_parcela) return null;
                      return (
                        <span className="text-red-700 font-medium">
                          Corrigido: {formatCurrency(calc.valorCorrigido)} ({calc.diasAtraso} dia(s), juros {formatCurrency(calc.juros)} + multa {formatCurrency(calc.multa)})
                        </span>
                      );
                    })()}
                    {p.data_pagamento && <span>Pago em: {formatDate(p.data_pagamento)} ({formatCurrency(p.valor_pago ?? 0)})</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {p.status === 'pago' && (
                      <>
                        <button
                          type="button"
                          onClick={() => gerarReciboPDF(makeReciboData(p))}
                          className="px-4 py-2 rounded-lg bg-blue-100 text-blue-700 font-medium hover:bg-blue-200 text-sm border border-blue-200"
                        >
                          Recibo
                        </button>
                        <button
                          type="button"
                          disabled={enviandoRecibo === `recibo-${p.numero}` || !selectedStudent?.email}
                          onClick={async () => {
                            const key = `recibo-${p.numero}`;
                            setEnviandoRecibo(key);
                            const reciboData = makeReciboData(p);
                            const r = await enviarReciboPorEmail(reciboData, selectedStudent?.email || '');
                            setEnviandoRecibo(null);
                            if (r.ok) {
                              const lines = [
                                `Recibo enviado por e-mail com sucesso para ${selectedStudent?.email || '(destinatário)'}.`,
                                r.sender ? `Remetente: ${r.sender}` : null,
                                r.emailId ? `ID Resend: ${r.emailId}` : null,
                                r.warning ? `\n${r.warning}` : null,
                                `\nNão chegou? Confira:`,
                                `1) Pasta de SPAM/Promoções da caixa do destinatário.`,
                                `2) Painel do Resend (https://resend.com/emails) — busque pelo ID acima.`,
                                r.senderIsSandbox
                                  ? `3) Cadastre um remetente verificado em Gestão → Notificadores (campo "E-mail do remetente") e verifique o domínio no Resend.`
                                  : `3) Verifique se o domínio do remetente está com status "Verified" no Resend (DNS SPF/DKIM).`,
                              ].filter(Boolean);
                              alert(lines.join('\n'));
                            } else {
                              alert(r.error || 'Erro ao enviar recibo.');
                            }
                          }}
                          className="px-4 py-2 rounded-lg bg-emerald-100 text-emerald-700 font-medium hover:bg-emerald-200 text-sm border border-emerald-200 disabled:opacity-50"
                          title={!selectedStudent?.email ? 'Aluno sem e-mail cadastrado' : 'Enviar recibo por e-mail'}
                        >
                          {enviandoRecibo === `recibo-${p.numero}` ? 'Enviando…' : 'Enviar por e-mail'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEstornarModal({ parcela: p })}
                          className="px-4 py-2 rounded-lg bg-orange-100 text-orange-800 font-medium hover:bg-orange-200 text-sm border border-orange-200"
                        >
                          Estornar
                        </button>
                      </>
                    )}
                    {(p.status === 'pendente' || p.status === 'em_atraso') && (
                      <>
                        <button
                          type="button"
                          onClick={() => setExcluirModal({ parcela: p })}
                          className="px-4 py-2 rounded-lg bg-red-100 text-red-700 font-medium hover:bg-red-200 text-sm border border-red-200"
                          title="Remove a parcela desta matrícula (após estorno ou se nunca foi paga)"
                        >
                          Excluir
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStaffGerarPix({ ...p, valor_parcela: getValorParcelaCorrigido(p) })}
                          className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 text-sm"
                        >
                          Gerar PIX
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStaffGerarBoleto({ ...p, valor_parcela: getValorParcelaCorrigido(p) })}
                          className="px-4 py-2 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-700 text-sm"
                          title={p.status === 'em_atraso' ? 'Nova cobrança se o boleto anterior expirou (2ª via)' : undefined}
                        >
                          {p.status === 'em_atraso' ? 'Gerar boleto / 2ª via' : 'Gerar boleto'}
                        </button>
                        <button
                          type="button"
                          disabled={linkPagamentoLoadingKey === `${selectedEnrollment?.id}-${p.numero}`}
                          onClick={() => void handleCriarLinkPagamento({ ...p, valor_parcela: getValorParcelaCorrigido(p) })}
                          className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 text-sm disabled:opacity-60"
                          title="Cria link público para o aluno pagar PIX ou boleto sem login"
                        >
                          {linkPagamentoLoadingKey === `${selectedEnrollment?.id}-${p.numero}` ? 'Gerando link…' : 'Gerar link pagamento'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openBaixaModal(p)}
                          className="px-4 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 text-sm"
                        >
                          Dar baixa
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenegociarModal({ parcela: p });
                            setRenegociarData(p.data_vencimento);
                            setRenegociarValor(String(p.valor_parcela));
                            setRenegociarMotivo('');
                          }}
                          className="px-4 py-2 rounded-lg bg-amber-100 text-amber-800 font-medium hover:bg-amber-200 text-sm border border-amber-200"
                          title="Alterar valor ou data desta parcela (ex.: desconto, renegociação)"
                        >
                          Ajustar valor
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Modal estornar pagamento */}
        {estornarModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Estornar pagamento — {formatParcelaLabel(estornarModal.parcela.numero)}</h3>
              <p className="text-sm text-gray-600 mb-4">
                Confirma o estorno desta parcela?<br />
                <span className="font-medium">Valor pago: {formatCurrency(estornarModal.parcela.valor_pago ?? 0)}</span><br />
                <span className="font-medium">Data: {formatDate(estornarModal.parcela.data_pagamento ?? '')}</span>
              </p>
              <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                A parcela voltará a pendente/em atraso. Depois você poderá usar <strong>Excluir</strong> para removê-la da matrícula.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={financeActionLoading}
                  onClick={() => setEstornarModal(null)}
                  className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={financeActionLoading}
                  onClick={() => void handleExtornar()}
                  className="flex-1 py-2 rounded-lg bg-orange-600 text-white font-medium hover:bg-orange-700 disabled:opacity-50"
                >
                  {financeActionLoading ? 'Estornando…' : 'Sim, estornar'}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Modal excluir parcela */}
        {excluirModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Excluir parcela — {formatParcelaLabel(excluirModal.parcela.numero)}</h3>
              <p className="text-sm text-gray-600 mb-4">
                A parcela será removida desta matrícula e do financeiro. Pagamentos já registrados bloqueiam a exclusão — estorne antes.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={financeActionLoading}
                  onClick={() => setExcluirModal(null)}
                  className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={financeActionLoading}
                  onClick={() => void handleExcluirParcela()}
                  className="flex-1 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50"
                >
                  {financeActionLoading ? 'Excluindo…' : 'Sim, excluir'}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Modal dar baixa */}
        {baixaModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Dar baixa — {formatParcelaLabel(baixaModal.parcela.numero)}</h3>
              <p className="text-sm text-gray-600 mb-2">
                Vencimento: {formatDate(baixaModal.parcela.data_vencimento)} · Valor: {formatCurrency(baixaModal.parcela.valor_parcela)}
                {baixaModal.parcela.status === 'em_atraso' && atrasoConfig.habilitado && (
                  <> · Corrigido: <span className="font-semibold text-red-700">{formatCurrency(getValorParcelaCorrigido(baixaModal.parcela))}</span></>
                )}
              </p>
              <div className="space-y-3 mb-4">
                <label className="block text-sm font-medium text-gray-700">
                  Forma de pagamento
                  <select
                    value={formaPagamentoBaixa}
                    onChange={(e) => setFormaPagamentoBaixa(e.target.value as typeof formaPagamentoBaixa)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 bg-white"
                  >
                    <option value="pix">PIX</option>
                    <option value="cartao_credito">Cartão crédito</option>
                    <option value="cartao_debito">Cartão débito</option>
                    <option value="dinheiro">Dinheiro</option>
                  </select>
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Valor pago (R$)
                  <input
                    type="text"
                    value={valorPago}
                    onChange={(e) => setValorPago(e.target.value)}
                    placeholder="0,00"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Data do pagamento
                  <input
                    type="date"
                    value={dataPagamento}
                    onChange={(e) => setDataPagamento(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setBaixaModal(null)}
                  className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDarBaixa}
                  className="flex-1 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700"
                >
                  Lançar baixa
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Modal editar desconto da matrícula */}
        {descontoModal && selectedEnrollment && selectedStudent && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Editar desconto da matrícula</h3>
              <p className="text-sm text-gray-600 mb-4">
                Altere o valor cheio e/ou o valor com desconto. O desconto será aplicado a <strong>todas as parcelas</strong> desta matrícula (exceto as que tiverem ajuste individual).
              </p>
              <div className="space-y-3 mb-4">
                <label className="block text-sm font-medium text-gray-700">
                  Valor cheio (R$) — sem desconto
                  <input
                    type="text"
                    value={descontoValorCheio}
                    onChange={(e) => setDescontoValorCheio(e.target.value)}
                    placeholder="0,00"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Valor com desconto (R$) — valor de cada parcela
                  <input
                    type="text"
                    value={descontoValorComDesconto}
                    onChange={(e) => setDescontoValorComDesconto(e.target.value)}
                    placeholder="0,00"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDescontoModal(false)}
                  className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const valorCheio = parseFloat(descontoValorCheio.replace(',', '.')) || 0;
                    const valorComDesc = parseFloat(descontoValorComDesconto.replace(',', '.')) || 0;
                    if (valorComDesc <= 0) {
                      alert('Informe um valor válido para as parcelas.');
                      return;
                    }
                    const updated = await upsertStudentEnrollment({
                      id: selectedEnrollment.id,
                      valor_sem_desconto: valorCheio > 0 ? valorCheio : valorComDesc,
                      valor_com_desconto: valorComDesc,
                    });
                    if (updated) {
                      logGestaoAuditoria(
                        'Edição',
                        'Financeiro alunos',
                        `Alterou valores da matrícula (desconto): ${selectedStudent.name} · curso ${selectedCourse?.name ?? selectedEnrollment.course_id}`
                      );
                      setDescontoModal(false);
                      setStudentEnrollments((prev) =>
                        prev.map((e) =>
                          e.id === selectedEnrollment.id
                            ? { ...e, valor_sem_desconto: updated.valor_sem_desconto, valor_com_desconto: updated.valor_com_desconto }
                            : e
                        )
                      );
                      const { summary: s } = await getParcelasWithStatusByEnrollment(selectedEnrollment.id, selectedStudent.id);
                      setSummary(s);
                    } else {
                      alert('Erro ao salvar. Verifique se a tabela student_enrollments existe.');
                    }
                  }}
                  className="flex-1 py-2 rounded-lg bg-purple-600 text-white font-medium hover:bg-purple-700"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Modal renegociar parcela */}
        {renegociarModal && selectedEnrollment && selectedStudent && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Ajustar valor — {formatParcelaLabel(renegociarModal.parcela.numero)}</h3>
              <p className="text-sm text-gray-600 mb-4">
                Altere a data de vencimento e/ou o valor para <strong>esta parcela</strong>. Use para desconto em uma parcela específica ou renegociação. O ajuste será aplicado em todos os relatórios.
              </p>
              <div className="space-y-3 mb-4">
                <label className="block text-sm font-medium text-gray-700">
                  Nova data de vencimento
                  <input
                    type="date"
                    value={renegociarData}
                    onChange={(e) => setRenegociarData(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Novo valor (R$)
                  <input
                    type="text"
                    value={renegociarValor}
                    onChange={(e) => setRenegociarValor(e.target.value)}
                    placeholder="0,00"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Motivo (opcional)
                  <input
                    type="text"
                    value={renegociarMotivo}
                    onChange={(e) => setRenegociarMotivo(e.target.value)}
                    placeholder="Ex.: renegociação com aluno"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setRenegociarModal(null)}
                  className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const valor = parseFloat(renegociarValor.replace(',', '.')) || 0;
                    if (valor <= 0) {
                      alert('Informe um valor válido.');
                      return;
                    }
                    if (!renegociarData) {
                      alert('Informe a nova data.');
                      return;
                    }
                    const r = await saveParcelaOverride(
                      selectedEnrollment.id,
                      renegociarModal.parcela.numero,
                      renegociarData,
                      valor,
                      renegociarMotivo.trim() || undefined
                    );
                    if (r.ok) {
                      logGestaoAuditoria(
                        'Edição',
                        'Financeiro alunos',
                        `Ajustou parcela ${renegociarModal.parcela.numero}: ${selectedStudent.name} · venc. ${renegociarData} · valor ${renegociarValor}${renegociarMotivo.trim() ? ` · motivo: ${renegociarMotivo.trim()}` : ''}`
                      );
                      setRenegociarModal(null);
                      const { summary: s } = await getParcelasWithStatusByEnrollment(selectedEnrollment.id, selectedStudent.id);
                      setSummary(s);
                    } else {
                      alert(r.error || 'Erro ao salvar renegociação.');
                    }
                  }}
                  className="flex-1 py-2 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-700"
                >
                  Salvar ajuste
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('Remover o ajuste e voltar aos valores originais?')) return;
                    const r = await removeParcelaOverride(selectedEnrollment.id, renegociarModal.parcela.numero);
                    if (r.ok) {
                      logGestaoAuditoria(
                        'Edição',
                        'Financeiro alunos',
                        `Removeu ajuste da parcela ${renegociarModal.parcela.numero}: ${selectedStudent.name}`
                      );
                      setRenegociarModal(null);
                      const { summary: s } = await getParcelasWithStatusByEnrollment(selectedEnrollment.id, selectedStudent.id);
                      setSummary(s);
                    } else {
                      alert(r.error || 'Erro ao remover ajuste.');
                    }
                  }}
                  className="py-2 px-4 rounded-lg border border-gray-300 text-gray-600 font-medium hover:bg-gray-50"
                >
                  Remover ajuste
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Modal PIX (secretaria / financeiro) */}
        {pixStaffOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => !pixStaffLoading && setPixStaffOpen(false)}
          >
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold text-gray-800 mb-4">PIX — enviar ao aluno</h3>
              {pixStaffLoading && <p className="text-gray-600">Gerando cobrança PIX…</p>}
              {pixStaffError && <p className="text-red-600 mb-4">{pixStaffError}</p>}
              {pixStaffData && !pixStaffLoading && (
                <>
                  <p className="text-gray-700 mb-2">
                    <strong>{formatParcelaLabel(pixStaffData.parcelaNumero)}</strong> — {formatCurrency(pixStaffData.valor)}
                  </p>
                  {pixStaffData.qrCode && (
                    <div className="flex justify-center mb-4">
                      <img
                        src={`data:image/png;base64,${pixStaffData.qrCode}`}
                        alt="QR Code PIX"
                        className="w-48 h-48 rounded-lg border border-gray-200"
                      />
                    </div>
                  )}
                  {pixStaffData.qrCodeText && (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-600 mb-1">Código PIX (copia e cola)</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          value={pixStaffData.qrCodeText}
                          className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 bg-gray-50"
                        />
                        <button
                          type="button"
                          onClick={copyPixStaffCode}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                        >
                          Copiar
                        </button>
                      </div>
                    </div>
                  )}
                  {pixStaffData.expiresAt && (
                    <p className="text-sm text-gray-500">
                      Válido até: {new Date(pixStaffData.expiresAt).toLocaleString('pt-BR')}
                    </p>
                  )}
                  {pixStaffData.qrCodeText.startsWith('000201') && (
                    <p className="text-xs text-gray-500 mt-2">
                      Se o banco recusar o QR (ex. QR128H), confira se o ambiente é produção. Códigos sandbox não
                      pagam em apps reais.
                    </p>
                  )}
                  {!pixStaffData.qrCodeText && (
                    <p className="text-amber-700 text-sm mt-2">
                      Nenhum código PIX retornado. Veja o console (F12 → [Portal API]) ou tente novamente após o redeploy no Vercel.
                    </p>
                  )}
                </>
              )}
              <div className="mt-6 flex justify-between items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={
                    pixEmailSending ||
                    !pixStaffData ||
                    !pixStaffData.qrCodeText ||
                    !selectedStudent?.email
                  }
                  onClick={async () => {
                    if (!pixStaffData || !selectedStudent?.email) return;
                    setPixEmailSending(true);
                    try {
                      const r = await enviarPixPorEmail(
                        {
                          studentName: selectedStudent.name ?? 'Aluno',
                          courseName: selectedCourse?.name,
                          parcelaNumero: pixStaffData.parcelaNumero,
                          valor: pixStaffData.valor,
                          dataVencimento: pixStaffData.dataVencimento,
                          expiresAt: pixStaffData.expiresAt,
                          qrCode: pixStaffData.qrCode,
                          qrCodeText: pixStaffData.qrCodeText,
                          txid: pixStaffData.txid,
                        },
                        selectedStudent.email
                      );
                      if (r.ok) {
                        const lines = [
                          `PIX enviado por e-mail com sucesso para ${selectedStudent.email}.`,
                          r.sender ? `Remetente: ${r.sender}` : null,
                          r.emailId ? `ID Resend: ${r.emailId}` : null,
                          r.warning ? `\n${r.warning}` : null,
                          `\nNão chegou? Confira:`,
                          `1) Pasta de SPAM/Promoções da caixa do destinatário.`,
                          `2) Painel do Resend (https://resend.com/emails) — busque pelo ID acima.`,
                          r.senderIsSandbox
                            ? `3) Cadastre um remetente verificado em Gestão → Notificadores (campo "E-mail do remetente") e verifique o domínio no Resend.`
                            : `3) Verifique se o domínio do remetente está com status "Verified" no Resend (DNS SPF/DKIM).`,
                        ].filter(Boolean);
                        alert(lines.join('\n'));
                        logGestaoAuditoria(
                          'Edição',
                          'Financeiro alunos',
                          `Enviou PIX por e-mail: ${selectedStudent.name} · parcela ${pixStaffData.parcelaNumero} · ${selectedStudent.email}`
                        );
                      } else {
                        alert(r.error || 'Erro ao enviar PIX por e-mail.');
                      }
                    } finally {
                      setPixEmailSending(false);
                    }
                  }}
                  title={
                    !selectedStudent?.email
                      ? 'Aluno sem e-mail cadastrado'
                      : 'Enviar QR Code e código PIX por e-mail ao aluno'
                  }
                  className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium text-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  {pixEmailSending ? 'Enviando…' : 'Enviar por e-mail'}
                </button>
                <button
                  type="button"
                  onClick={() => setPixStaffOpen(false)}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Modal boleto (secretaria / financeiro) */}
        {boletoStaffOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => !boletoStaffLoading && setBoletoStaffOpen(false)}
          >
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Boleto — enviar ao aluno</h3>
              {boletoStaffLoading && <p className="text-gray-600">Gerando boleto…</p>}
              {boletoStaffError && <p className="text-red-600 mb-4">{boletoStaffError}</p>}
              {boletoStaffData && !boletoStaffLoading && (
                <>
                  <p className="text-gray-700 mb-2">
                    <strong>{formatParcelaLabel(boletoStaffData.parcelaNumero)}</strong> — {formatCurrency(boletoStaffData.valor)}
                  </p>
                  {boletoStaffData.digitableLine && (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-600 mb-1">Linha digitável</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          value={boletoStaffData.digitableLine}
                          className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 bg-gray-50 font-mono"
                        />
                        <button
                          type="button"
                          onClick={copyBoletoStaffLine}
                          className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                        >
                          Copiar
                        </button>
                      </div>
                    </div>
                  )}
                  {boletoStaffData.pdfUrl && (
                    <a
                      href={boletoStaffData.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                    >
                      Abrir PDF do boleto
                    </a>
                  )}
                </>
              )}
              <div className="mt-6 flex justify-between items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={
                    boletoEmailSending ||
                    !boletoStaffData ||
                    !boletoStaffData.digitableLine ||
                    !selectedStudent?.email
                  }
                  onClick={async () => {
                    if (!boletoStaffData || !selectedStudent?.email) return;
                    setBoletoEmailSending(true);
                    try {
                      const r = await enviarBoletoPorEmail(
                        {
                          studentName: selectedStudent.name ?? 'Aluno',
                          courseName: selectedCourse?.name,
                          parcelaNumero: boletoStaffData.parcelaNumero,
                          valor: boletoStaffData.valor,
                          dataVencimento: boletoStaffData.dataVencimento,
                          digitableLine: boletoStaffData.digitableLine,
                          pdfUrl: boletoStaffData.pdfUrl || null,
                          txid: boletoStaffData.txid,
                        },
                        selectedStudent.email
                      );
                      if (r.ok) {
                        const lines = [
                          `Boleto enviado por e-mail com sucesso para ${selectedStudent.email}.`,
                          r.sender ? `Remetente: ${r.sender}` : null,
                          r.emailId ? `ID Resend: ${r.emailId}` : null,
                          r.warning ? `\n${r.warning}` : null,
                        ].filter(Boolean);
                        alert(lines.join('\n'));
                        logGestaoAuditoria(
                          'Edição',
                          'Financeiro alunos',
                          `Enviou boleto por e-mail: ${selectedStudent.name} · parcela ${boletoStaffData.parcelaNumero} · ${selectedStudent.email}`
                        );
                      } else {
                        alert(r.error || 'Erro ao enviar boleto por e-mail.');
                      }
                    } finally {
                      setBoletoEmailSending(false);
                    }
                  }}
                  title={
                    !selectedStudent?.email
                      ? 'Aluno sem e-mail cadastrado'
                      : 'Enviar linha digitável e PDF por e-mail ao aluno'
                  }
                  className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium text-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  {boletoEmailSending ? 'Enviando…' : 'Enviar por e-mail'}
                </button>
                <button
                  type="button"
                  onClick={() => setBoletoStaffOpen(false)}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}
        {linkPagamentoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setLinkPagamentoModal(null)}>
            <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold text-gray-800 mb-3">
                Link de pagamento gerado — parcela {formatParcelaLabel(linkPagamentoModal.parcelaNumero)}
              </h3>
              <p className="text-sm text-gray-600 mb-3">
                Envie este link ao aluno. Ao abrir, ele poderá escolher PIX (padrão) ou boleto sem precisar fazer login.
              </p>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  readOnly
                  value={linkPagamentoModal.url}
                  className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm bg-gray-50"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(linkPagamentoModal.url);
                      alert('Link copiado.');
                    } catch {
                      alert('Não foi possível copiar automaticamente.');
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-sm font-medium"
                >
                  Copiar
                </button>
              </div>
              {linkPagamentoModal.expiresAt ? (
                <p className="text-xs text-gray-500 mb-4">
                  Validade do link: {new Date(linkPagamentoModal.expiresAt).toLocaleString('pt-BR')}
                </p>
              ) : null}
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setLinkPagamentoModal(null)}
                  className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium"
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
