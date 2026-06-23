/**
 * Página do aluno: Minhas parcelas (financeiro).
 * Usada apenas quando isVercelPortal() e role aluno. Mesmo padrão visual do portal financeiro.
 * Atualizado para buscar dados financeiros de cada enrollment (matrícula).
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BanknotesIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../../contexts/ThemeContext';
import { isVercelPortal } from '../../lib/vercelFinance';
import { getCurrentUser } from '../../lib/storage';
import { useStudentPreviewStore } from '../../stores/studentPreviewStore';
import { useStudentPreview } from '../../contexts/StudentPreviewContext';
import { getStudents, getCourses, getStudent, getEnrollmentsFromTable, type StudentEnrollment, type CourseItem } from '../../lib/supabaseService';
import { gerarReciboPDF, enviarReciboPorEmail, buildReciboData } from './reciboService';
import { supabase } from '../../lib/supabase';
import {
  getParcelasWithStatusByEnrollment,
  calculateParcelaComAtraso,
  getAtrasoConfigEffective,
  formatParcelaLabel,
  type ParcelasSummary,
  type ParcelaItem,
  type AtrasoConfig,
} from './financeService';
import { gerarCobrancaPix } from './pixService';
import { gerarCobrancaBoleto } from './boletoService';
import type { StudentItem } from '../../lib/supabaseService';

const statusConfig = {
  pago: { label: 'Pago', color: 'bg-green-100 text-green-800 border-green-200', icon: '✅' },
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: '⏳' },
  em_atraso: { label: 'Em atraso', color: 'bg-red-100 text-red-800 border-red-200', icon: '❌' },
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}
function formatDate(s: string): string {
  if (!s) return '—';
  return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');
}

export default function MinhasParcelasPage() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [student, setStudent] = useState<StudentItem | null>(null);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string | null>(null);
  const [summary, setSummary] = useState<ParcelasSummary | null>(null);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pixOpen, setPixOpen] = useState(false);
  const [pixLoading, setPixLoading] = useState(false);
  const [pixError, setPixError] = useState<string | null>(null);
  const [pixData, setPixData] = useState<{ qrCode: string; qrCodeText: string; expiresAt: string | null; valor: number; parcelaNumero: number } | null>(null);
  const [boletoOpen, setBoletoOpen] = useState(false);
  const [boletoLoading, setBoletoLoading] = useState(false);
  const [boletoError, setBoletoError] = useState<string | null>(null);
  const [boletoData, setBoletoData] = useState<{ digitableLine: string; pdfUrl: string | null; valor: number; parcelaNumero: number } | null>(null);
  const [enviandoRecibo, setEnviandoRecibo] = useState<string | null>(null);
  const [cobrancaValorByParcela, setCobrancaValorByParcela] = useState<Record<number, number>>({});
  const [atrasoConfig, setAtrasoConfig] = useState<AtrasoConfig | null>(null);
  const getValorCobranca = (p: ParcelaItem): number =>
    atrasoConfig ? calculateParcelaComAtraso(p, atrasoConfig).valorCorrigido : p.valor_parcela;
  const getDataVencimentoCobranca = (p: ParcelaItem): string => {
    const hoje = new Date().toISOString().slice(0, 10);
    if (p.data_vencimento && p.data_vencimento < hoje) return hoje;
    return p.data_vencimento;
  };
  const isPreviewActive = useStudentPreviewStore((x) => x.isActive);
  const currentStudentPreview = useStudentPreview().currentStudent;

  const isVercel = isVercelPortal();

  // Filtrar apenas enrollments com dados financeiros
  const enrollmentsWithFinance = enrollments.filter(e => 
    (e.num_parcelas != null && e.num_parcelas > 0) &&
    e.data_vencimento &&
    ((e.valor_com_desconto != null && e.valor_com_desconto > 0) || (e.valor_sem_desconto != null && e.valor_sem_desconto > 0))
  );

  const selectedEnrollment = enrollmentsWithFinance.find(e => e.id === selectedEnrollmentId) || enrollmentsWithFinance[0];
  const selectedCourse = selectedEnrollment ? courses.find(c => c.id === selectedEnrollment.course_id) : null;

  useEffect(() => {
    void (async () => {
      const cfg = await getAtrasoConfigEffective();
      setAtrasoConfig(cfg);
    })();
  }, []);

  useEffect(() => {
    if (!isVercel) return;
    (async () => {
      setLoading(true);
      setError(null);
      let s: StudentItem | null = null;
      if (isPreviewActive && currentStudentPreview) {
        const list = await getStudents();
        s = list.find((x) => x.user_id === currentStudentPreview.id || x.id === currentStudentPreview.id) ?? null;
      } else {
        const user = getCurrentUser();
        if (!user) {
          setError('Sessão não encontrada.');
          setLoading(false);
          return;
        }
        const list = await getStudents();
        s = list.find((x) => x.user_id === user.id || x.id === user.id) ?? null;
      }
      if (!s) {
        setError('Dados do aluno não encontrados.');
        setLoading(false);
        return;
      }
      setStudent(s);
      const [courseList, enrollmentList] = await Promise.all([
        getCourses(),
        getEnrollmentsFromTable(s.id)
      ]);
      setCourses(courseList);
      setEnrollments(enrollmentList);
      
      // Selecionar primeiro enrollment com dados financeiros
      const withFinance = enrollmentList.filter(e => 
        (e.num_parcelas != null && e.num_parcelas > 0) &&
        e.data_vencimento &&
        ((e.valor_com_desconto != null && e.valor_com_desconto > 0) || (e.valor_sem_desconto != null && e.valor_sem_desconto > 0))
      );
      if (withFinance.length > 0) {
        setSelectedEnrollmentId(withFinance[0].id);
      }
      setLoading(false);
    })();
  }, [isVercel, isPreviewActive, currentStudentPreview?.id]);

  // Carregar parcelas quando enrollment selecionado mudar
  useEffect(() => {
    if (!selectedEnrollment || !student) {
      setSummary(null);
      return;
    }
    let cancelled = false;
    getParcelasWithStatusByEnrollment(selectedEnrollment.id, student.id).then(({ summary: s }) => {
      if (!cancelled) setSummary(s);
    }).catch(() => {
      if (!cancelled) setError('Erro ao carregar parcelas.');
    });
    return () => { cancelled = true; };
  }, [selectedEnrollment?.id, student?.id]);

  useEffect(() => {
    async function loadCobrancas() {
      if (!selectedEnrollment || !student || !summary?.parcelas.length) {
        setCobrancaValorByParcela({});
        return;
      }
      const numeros = summary.parcelas.map((p) => p.numero);
      try {
        const [pixRes, boletoRes] = await Promise.all([
          supabase
            .from('pix_charges')
            .select('parcela_numero, valor, created_at')
            .eq('student_id', student.id)
            .eq('enrollment_id', selectedEnrollment.id)
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error supabase-js aceita array em in()
            .in('parcela_numero', numeros)
            .order('created_at', { ascending: false }),
          supabase
            .from('boleto_charges')
            .select('parcela_numero, valor, created_at')
            .eq('student_id', student.id)
            .eq('enrollment_id', selectedEnrollment.id)
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error supabase-js aceita array em in()
            .in('parcela_numero', numeros)
            .order('created_at', { ascending: false }),
        ]);
        const map: Record<number, number> = {};
        for (const row of (pixRes.data || []) as { parcela_numero: number; valor?: number }[]) {
          const v = Number(row.valor ?? 0);
          if (!map[row.parcela_numero] && v > 0) map[row.parcela_numero] = v;
        }
        for (const row of (boletoRes.data || []) as { parcela_numero: number; valor?: number }[]) {
          const v = Number(row.valor ?? 0);
          if (!map[row.parcela_numero] && v > 0) map[row.parcela_numero] = v;
        }
        setCobrancaValorByParcela(map);
      } catch {
        setCobrancaValorByParcela({});
      }
    }
    void loadCobrancas();
  }, [selectedEnrollment?.id, student?.id, summary?.parcelas.length]);

  const makeReciboData = (p: ParcelaItem) =>
    buildReciboData({
      parcela: p,
      studentName: student?.name || 'Aluno',
      studentCpf: (student as { cpf?: string })?.cpf,
      courseName: selectedCourse?.name,
      valorParcelaCheio: summary?.valor_parcela_cheio,
      valorCobrancaPixBoleto: cobrancaValorByParcela[p.numero] ?? null,
    });

  const handleChangeEnrollment = (enrollmentId: string) => {
    setSelectedEnrollmentId(enrollmentId);
  };

  const handlePagarPix = async (p: ParcelaItem) => {
    if (!student || !selectedEnrollment) return;
    const uid = (student as { user_id?: string }).user_id ?? getCurrentUser()?.id ?? '';
    if (!uid) {
      setPixError('Sessão inválida. Faça login novamente.');
      return;
    }
    setPixLoading(true);
    setPixError(null);
    setPixData(null);
    setPixOpen(true);
    try {
      const valorCobranca = getValorCobranca(p);
      const result = await gerarCobrancaPix({
        userId: uid,
        enrollmentId: selectedEnrollment.id,
        studentId: student.id,
        parcelaNumero: p.numero,
        valor: valorCobranca,
        studentName: student.name ?? '',
        studentEmail: student.email ?? '',
        dataVencimento: getDataVencimentoCobranca(p),
      });
      setPixData({
        qrCode: result.qrCode,
        qrCodeText: result.qrCodeText,
        expiresAt: result.expiresAt,
        valor: valorCobranca,
        parcelaNumero: p.numero,
      });
    } catch (e) {
      setPixError(e instanceof Error ? e.message : 'Erro ao gerar PIX');
    } finally {
      setPixLoading(false);
    }
  };

  const copyPixCode = () => {
    if (!pixData?.qrCodeText) return;
    navigator.clipboard.writeText(pixData.qrCodeText).then(() => {});
  };

  const handleGerarBoleto = async (p: ParcelaItem) => {
    if (!student || !selectedEnrollment) return;
    const uid = (student as { user_id?: string }).user_id ?? getCurrentUser()?.id ?? '';
    if (!uid) {
      setBoletoError('Sessão inválida. Faça login novamente.');
      return;
    }
    setBoletoLoading(true);
    setBoletoError(null);
    setBoletoData(null);
    setBoletoOpen(true);
    try {
      const valorCobranca = getValorCobranca(p);
      const result = await gerarCobrancaBoleto({
        userId: uid,
        enrollmentId: selectedEnrollment.id,
        studentId: student.id,
        parcelaNumero: p.numero,
        valor: valorCobranca,
        studentName: student.name ?? '',
        studentEmail: student.email ?? '',
        studentCpf: student.cpf ?? undefined,
        dataVencimento: getDataVencimentoCobranca(p),
        zipCode: student.zip_code ?? undefined,
        streetName: student.address ?? undefined,
        city: student.city ?? undefined,
        state: student.state ?? undefined,
      });
      setBoletoData({
        digitableLine: result.digitableLine,
        pdfUrl: result.pdfUrl,
        valor: valorCobranca,
        parcelaNumero: p.numero,
      });
    } catch (e) {
      setBoletoError(e instanceof Error ? e.message : 'Erro ao gerar boleto');
    } finally {
      setBoletoLoading(false);
    }
  };

  const copyBoletoLine = () => {
    if (!boletoData?.digitableLine) return;
    navigator.clipboard.writeText(boletoData.digitableLine).then(() => {});
  };

  if (!isVercel) return null;

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-2">
        <div
          className={`rounded-xl border p-8 max-w-md mx-auto text-center ${
            isDark ? 'bg-white/10 border-white/20' : 'bg-white border-gray-200 shadow-sm'
          }`}
        >
          <p className={`mb-4 ${isDark ? 'text-orange-100' : 'text-gray-700'}`}>{error}</p>
          <button
            type="button"
            onClick={() => navigate('/aluno')}
            className={`font-medium hover:underline ${isDark ? 'text-orange-300' : 'text-orange-600'}`}
          >
            Voltar ao início
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-2">
      <h1 className={`text-2xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
        <BanknotesIcon className="w-8 h-8 text-orange-500 shrink-0" aria-hidden />
        Minhas parcelas
      </h1>
      <p className={`mt-1 mb-6 ${isDark ? 'text-blue-200/90' : 'text-gray-600'}`}>
        Acompanhe seus pagamentos e vencimentos.
      </p>

      <div>
        {loading ? (
          <p className={isDark ? 'text-blue-200/80' : 'text-gray-500'}>Carregando…</p>
        ) : student && summary && selectedEnrollment ? (
          <>
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-8">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Informações do aluno</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <span className="text-sm text-gray-500">Nome</span>
                  <p className="font-semibold text-gray-800">{student.name}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Matrícula</span>
                  <p className="font-semibold text-gray-800">{student.id.slice(0, 8)}…</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Curso</span>
                  <p className="font-semibold text-gray-800">
                    {enrollmentsWithFinance.length > 1 ? (
                      <select
                        value={selectedEnrollmentId ?? ''}
                        onChange={(e) => handleChangeEnrollment(e.target.value)}
                        className="rounded border border-gray-300 px-2 py-1 text-sm text-gray-800"
                      >
                        {enrollmentsWithFinance.map((e) => {
                          const course = courses.find(c => c.id === e.course_id);
                          return (
                            <option key={e.id} value={e.id}>{course?.name ?? 'Curso'}</option>
                          );
                        })}
                      </select>
                    ) : (
                      selectedCourse?.name ?? '—'
                    )}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Total de parcelas</span>
                  <p className="font-semibold text-gray-800">{summary.total_parcelas}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-lg border-2 border-green-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Total pago</p>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.total_pago)}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">💚</span>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-lg border-2 border-yellow-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Valor pendente</p>
                    <p className="text-2xl font-bold text-yellow-600">{formatCurrency(summary.total_pendente)}</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">⏳</span>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-lg border-2 border-blue-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Próximo vencimento</p>
                    <p className="text-xl font-bold text-blue-600">{formatDate(summary.proximo_vencimento ?? '')}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">📅</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-6">Histórico de parcelas</h2>
              <div className="space-y-4">
                {summary.parcelas.map((p: ParcelaItem) => (
                  <div
                    key={p.numero}
                    className="border border-gray-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="font-bold text-lg text-gray-800">{formatParcelaLabel(p.numero)}</h3>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${statusConfig[p.status].color}`}>
                        {statusConfig[p.status].icon} {statusConfig[p.status].label}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Vencimento:</span> {formatDate(p.data_vencimento)}
                      </div>
                      <div>
                        <span className="font-medium">Valor:</span>{' '}
                        {summary.tem_desconto ? (
                          <>
                            <span className="line-through text-gray-400">{formatCurrency(summary.valor_parcela_cheio)}</span>{' '}
                            <span className="font-bold text-green-600">{formatCurrency(p.valor_parcela)}</span>
                          </>
                        ) : (
                          <span className="font-bold text-gray-800">{formatCurrency(p.valor_parcela)}</span>
                        )}
                      </div>
                      {p.data_pagamento && (
                        <div>
                          <span className="font-medium">Pago em:</span> {formatDate(p.data_pagamento)} (
                          {formatCurrency(p.valor_pago ?? 0)})
                        </div>
                      )}
                    </div>
                    {p.status === 'pago' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-semibold text-sm">
                          Pago
                        </span>
                        <button
                          type="button"
                          onClick={() => gerarReciboPDF(makeReciboData(p))}
                          className="bg-blue-100 text-blue-700 hover:bg-blue-200 px-3 py-2 rounded-lg font-medium text-xs transition-colors"
                        >
                          Recibo
                        </button>
                        <button
                          type="button"
                          disabled={enviandoRecibo === `recibo-${p.numero}` || !(getCurrentUser()?.email || student?.email)}
                          onClick={async () => {
                            const key = `recibo-${p.numero}`;
                            setEnviandoRecibo(key);
                            const reciboData = makeReciboData(p);
                            const destEmail = getCurrentUser()?.email || student?.email || '';
                            const r = await enviarReciboPorEmail(reciboData, destEmail);
                            setEnviandoRecibo(null);
                            if (r.ok) alert('Recibo enviado por e-mail com sucesso!');
                            else alert(r.error || 'Erro ao enviar recibo.');
                          }}
                          className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 px-3 py-2 rounded-lg font-medium text-xs transition-colors disabled:opacity-50"
                          title={!(getCurrentUser()?.email || student?.email) ? 'Cadastre seu e-mail para receber o recibo' : 'Enviar recibo para seu e-mail'}
                        >
                          {enviandoRecibo === `recibo-${p.numero}` ? 'Enviando…' : 'Enviar por e-mail'}
                        </button>
                      </div>
                    )}
                    {(p.status === 'pendente' || p.status === 'em_atraso') && (
                      <div className="flex flex-wrap items-center gap-2">
                        {p.status === 'em_atraso' && getValorCobranca(p) > p.valor_parcela && (
                          <span className={`px-2 py-1 rounded-md text-xs font-semibold ${isDark ? 'bg-red-900/40 text-red-300 border border-red-700' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                            Cobrança será de {formatCurrency(getValorCobranca(p))} (com juros/multa)
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePagarPix(p)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-semibold text-sm transition-colors"
                        >
                          Pagar com PIX
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGerarBoleto(p)}
                          className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-semibold text-sm transition-colors"
                          title={p.status === 'em_atraso' ? 'Gera novo boleto se o anterior expirou (2ª via)' : undefined}
                        >
                          {p.status === 'em_atraso' ? 'Gerar boleto / 2ª via' : 'Gerar boleto'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <p className={isDark ? 'text-blue-200/80' : 'text-gray-500'}>
            Nenhum dado de contrato (parcelas) cadastrado. Entre em contato com a secretaria.
          </p>
        )}
      </div>

      {/* Modal PIX */}
      {pixOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => !pixLoading && setPixOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-gray-800 mb-4">Pagar com PIX</h3>
            {pixLoading && (
              <p className="text-gray-600">Gerando cobrança PIX…</p>
            )}
            {pixError && (
              <p className="text-red-600 mb-4">{pixError}</p>
            )}
            {pixData && !pixLoading && (
              <>
                <p className="text-gray-700 mb-2">
                  <strong>{formatParcelaLabel(pixData.parcelaNumero)}</strong> — {formatCurrency(pixData.valor)}
                </p>
                {pixData.qrCode && (
                  <div className="flex justify-center mb-4">
                    <img src={`data:image/png;base64,${pixData.qrCode}`} alt="QR Code PIX" className="w-48 h-48 rounded-lg border border-gray-200" />
                  </div>
                )}
                {pixData.qrCodeText && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-600 mb-1">Código PIX (copia e cola)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={pixData.qrCodeText}
                        className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 bg-gray-50"
                      />
                      <button
                        type="button"
                        onClick={copyPixCode}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                      >
                        Copiar
                      </button>
                    </div>
                  </div>
                )}
                {pixData.expiresAt && (
                  <p className="text-sm text-gray-500">Válido até: {new Date(pixData.expiresAt).toLocaleString('pt-BR')}</p>
                )}
              </>
            )}
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setPixOpen(false)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Boleto */}
      {boletoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => !boletoLoading && setBoletoOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-gray-800 mb-4">Boleto bancário</h3>
            {boletoLoading && (
              <p className="text-gray-600">Gerando boleto…</p>
            )}
            {boletoError && (
              <p className="text-red-600 mb-4">{boletoError}</p>
            )}
            {boletoData && !boletoLoading && (
              <>
                <p className="text-gray-700 mb-2">
                  <strong>{formatParcelaLabel(boletoData.parcelaNumero)}</strong> — {formatCurrency(boletoData.valor)}
                </p>
                {boletoData.digitableLine && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-600 mb-1">Linha digitável</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={boletoData.digitableLine}
                        className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 bg-gray-50 font-mono"
                      />
                      <button
                        type="button"
                        onClick={copyBoletoLine}
                        className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                      >
                        Copiar
                      </button>
                    </div>
                  </div>
                )}
                {boletoData.pdfUrl && (
                  <a
                    href={boletoData.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                  >
                    Abrir PDF do boleto
                  </a>
                )}
              </>
            )}
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setBoletoOpen(false)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium"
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
