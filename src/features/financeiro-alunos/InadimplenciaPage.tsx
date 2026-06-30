import { useState, useEffect, useMemo, Fragment } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { getStudents, getCourses, getAllEnrollments, getEnrollmentStatuses, getFinancePaymentsForStudents, triggerSendNotifications, type CourseItem } from '../../lib/supabaseService';
import {
  getParcelaOverridesBatch,
  getParcelaExclusionsBatch,
  calculateParcelaComAtraso,
  getAtrasoConfigEffective,
  buildEnrollmentParcelasList,
  computeEnrollmentFinanceSnapshot,
  enrollmentHasFinanceiroData,
  mergePaymentsIntoParcelas,
} from './financeService';
import { buildEnrollmentStatusNameMap, isEnrollmentStatusCanceled } from '../../lib/enrollmentLaunchFilter';
import { getSchoolSettings } from '../documentos/services/documentService';
import { getTemplateMessage } from '../../lib/whatsappUtils';
import { WhatsAppButton } from '../../components/WhatsAppButton';

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

interface ParcelaAtraso {
  numero: number;
  dataVencimento: string;
  valor: number;
  diasAtraso: number;
}

interface Inadimplente {
  studentId: string;
  enrollmentId: string;
  name: string;
  email: string;
  phone: string;
  courseName: string;
  totalDevido: number;
  parcelasAtraso: number;
  diasAtraso: number;
  primeiraVencida: string;
  parcelas: ParcelaAtraso[];
}

export default function InadimplenciaPage() {
  const { isDark } = useTheme();
  const [atrasoConfigLabelEnabled, setAtrasoConfigLabelEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Inadimplente[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [filterCourse, setFilterCourse] = useState('');
  const [filterFaixa, setFilterFaixa] = useState('');
  const [search, setSearch] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultadoLembrete, setResultadoLembrete] = useState<{ enviados: number; erros: number } | null>(null);
  const [expandidoId, setExpandidoId] = useState<string | null>(null);
  const [whatsappTemplates, setWhatsappTemplates] = useState<{ key: string; label: string; message: string }[] | undefined>(undefined);

  useEffect(() => { loadData(); }, []);
  useEffect(() => {
    getSchoolSettings().then((s) => setWhatsappTemplates(s?.whatsapp_templates));
  }, []);
  useEffect(() => {
    void (async () => {
      const cfg = await getAtrasoConfigEffective();
      setAtrasoConfigLabelEnabled(cfg.habilitado);
    })();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [students, enrollments, coursesData, statusList] = await Promise.all([
        getStudents(),
        getAllEnrollments(),
        getCourses(),
        getEnrollmentStatuses(),
      ]);
      setCourses(coursesData);

      const hoje = new Date().toISOString().slice(0, 10);
      const atrasoConfig = await getAtrasoConfigEffective();
      const statusNameMap = buildEnrollmentStatusNameMap(statusList);
      const studentMap = new Map(students.map(s => [s.id, s]));
      const courseMap = new Map(coursesData.map(c => [c.id, c.name]));
      const inadMap = new Map<string, Inadimplente>();

      const enrollmentIds = enrollments.map((e) => e.id);
      const studentIds = [...new Set(enrollments.map((e) => e.student_id).filter(Boolean))] as string[];
      const [overridesAll, exclusionsAll, allPayments] = await Promise.all([
        getParcelaOverridesBatch(enrollmentIds),
        getParcelaExclusionsBatch(enrollmentIds),
        getFinancePaymentsForStudents(studentIds),
      ]);

      for (const enrollment of enrollments) {
        if (!enrollment.student_id) continue;
        if (isEnrollmentStatusCanceled(enrollment.status_id, statusNameMap)) continue;

        const overrides = overridesAll.get(enrollment.id) ?? new Map();
        const exclusions = exclusionsAll.get(enrollment.id) ?? new Set();
        if (!enrollmentHasFinanceiroData(enrollment, overrides.size)) continue;

        const snapshot = computeEnrollmentFinanceSnapshot(
          enrollment,
          enrollment.id,
          enrollment.student_id,
          overrides,
          exclusions,
          allPayments
        );
        if (snapshot.parcelasEmAtraso === 0) continue;

        const parcelas = mergePaymentsIntoParcelas(
          buildEnrollmentParcelasList(enrollment, overrides, exclusions),
          allPayments,
          enrollment.id,
          enrollment.student_id
        );
        const student = studentMap.get(enrollment.student_id);

        const parcelasAtrasoList: ParcelaAtraso[] = [];
        for (const p of parcelas) {
          if (p.status !== 'em_atraso') continue;

          const dias = Math.floor((new Date(hoje).getTime() - new Date(p.data_vencimento).getTime()) / 86400000);
          const calc = calculateParcelaComAtraso(p, atrasoConfig, hoje);
          parcelasAtrasoList.push({
            numero: p.numero,
            dataVencimento: p.data_vencimento,
            valor: calc.valorCorrigido,
            diasAtraso: dias,
          });
        }
        if (parcelasAtrasoList.length > 0) {
          parcelasAtrasoList.sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento));
          const totalDevido = parcelasAtrasoList.reduce((s, x) => s + x.valor, 0);
          const maxDias = Math.max(...parcelasAtrasoList.map(x => x.diasAtraso));
          const primeiraVencida = parcelasAtrasoList[0].dataVencimento;
          const key = `${enrollment.student_id}-${enrollment.id}`;
          inadMap.set(key, {
            studentId: enrollment.student_id,
            enrollmentId: enrollment.id,
            name: student?.name || 'Aluno',
            email: student?.email || '',
            phone: (student as any)?.phone || '',
            courseName: courseMap.get(enrollment.course_id || '') || '-',
            totalDevido,
            parcelasAtraso: parcelasAtrasoList.length,
            diasAtraso: maxDias,
            primeiraVencida,
            parcelas: parcelasAtrasoList,
          });
        }
      }

      setData(Array.from(inadMap.values()).sort((a, b) => b.diasAtraso - a.diasAtraso));
    } catch (err) {
      console.error('Erro ao carregar inadimplência:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return data.filter(a => {
      if (filterCourse && a.courseName !== filterCourse) return false;
      if (filterFaixa === '30' && a.diasAtraso < 30) return false;
      if (filterFaixa === '60' && a.diasAtraso < 60) return false;
      if (filterFaixa === '90' && a.diasAtraso < 90) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!a.name.toLowerCase().includes(q) && !a.email.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [data, filterCourse, filterFaixa, search]);

  const totalDevido = filtered.reduce((s, a) => s + a.totalDevido, 0);
  const totalParcelas = filtered.reduce((s, a) => s + a.parcelasAtraso, 0);
  const alunosInadimplentes = useMemo(
    () => new Set(filtered.map((a) => a.studentId)).size,
    [filtered]
  );

  const cronSecret = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_NOTIFICATION_CRON_SECRET != null)
    ? String(import.meta.env.VITE_NOTIFICATION_CRON_SECRET)
    : '';

  const enviarLembretes = async () => {
    if (!cronSecret.trim()) {
      alert('Para enviar lembretes, configure no .env a variável VITE_NOTIFICATION_CRON_SECRET com o mesmo valor do NOTIFICATION_CRON_SECRET da Edge Function (Supabase → Edge Functions → Secrets). O aviso "Lembrete de Parcelas" deve estar ativo em Gestão → Notificadores.');
      return;
    }
    setEnviando(true);
    setResultadoLembrete(null);
    try {
      const result = await triggerSendNotifications(cronSecret.trim());
      if (result.ok) {
        const results = result.results as Array<{ type: string; sent: number; errors: string[] }> | undefined;
        const financeResult = results?.find(r => r.type?.toLowerCase().includes('parcela') || r.type?.toLowerCase().includes('financeiro') || r.type === 'Lembrete de Parcelas');
        if (financeResult) {
          setResultadoLembrete({ enviados: financeResult.sent, erros: financeResult.errors?.length ?? 0 });
        }
        const parts = results?.map(r => `${r.type}: ${r.sent} enviado(s)${r.errors?.length ? `, ${r.errors.length} erro(s)` : ''}`) ?? [];
        alert(parts.length ? `Envio concluído.\n\n${parts.join('\n')}` : (result.message || 'Envio concluído.'));
      } else {
        alert(result.message || 'Erro ao enviar lembretes.');
      }
    } catch (e) {
      alert('Erro ao enviar: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      setEnviando(false);
    }
  };

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Aluno', 'Email', 'Telefone', 'Curso', 'Parcelas em atraso', 'Dias atraso', 'Total devido', 'Primeira vencida'];
    const rows = filtered.map(a => [
      a.name, a.email, a.phone, a.courseName,
      String(a.parcelasAtraso), String(a.diasAtraso),
      a.totalDevido.toFixed(2).replace('.', ','),
      new Date(a.primeiraVencida + 'T12:00:00').toLocaleDateString('pt-BR'),
    ]);
    const csv = BOM + [headers.join(';'), ...rows.map(r => r.map(c => `"${c}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `inadimplencia_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Relatório de Inadimplência</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {alunosInadimplentes} inadimplente(s)
            {filtered.length !== alunosInadimplentes && (
              <> · {filtered.length} matrícula(s) com atraso</>
            )}
            {' · '}{totalParcelas} parcelas · {formatCurrency(totalDevido)} em atraso
          </p>
          <p className={`text-xs mt-1 ${atrasoConfigLabelEnabled ? (isDark ? 'text-amber-300' : 'text-amber-700') : (isDark ? 'text-gray-500' : 'text-gray-500')}`}>
            {atrasoConfigLabelEnabled
              ? 'Valores com correção de juros/multa por atraso (configuração do Financeiro).'
              : 'Valores sem correção de juros/multa por atraso.'}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => loadData()}
              disabled={loading}
              title="Refaz a varredura completa de inadimplência (busca todas as parcelas e pagamentos, sem limite)."
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {loading ? 'Atualizando...' : 'Atualizar'}
            </button>
            <button
              onClick={enviarLembretes}
              disabled={enviando}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              {enviando ? 'Enviando...' : 'Enviar lembretes por e-mail'}
            </button>
            {filtered.length > 0 && (
              <button onClick={exportCSV} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium">
                Exportar CSV
              </button>
            )}
            {resultadoLembrete && (
              <span className={`text-sm ${resultadoLembrete.erros > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                {resultadoLembrete.enviados} enviado(s){resultadoLembrete.erros > 0 ? `, ${resultadoLembrete.erros} erro(s)` : ''}
              </span>
            )}
          </div>
          {!cronSecret.trim() && (
            <p className={`text-xs ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
              Defina VITE_NOTIFICATION_CRON_SECRET no .env (mesma config dos Notificadores).
            </p>
          )}
        </div>
      </div>

      <div className={`rounded-xl p-4 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Buscar por nome ou email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}
          />
          <select
            value={filterCourse}
            onChange={e => setFilterCourse(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}
          >
            <option value="">Todos os cursos</option>
            {courses.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <select
            value={filterFaixa}
            onChange={e => setFilterFaixa(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}
          >
            <option value="">Qualquer atraso</option>
            <option value="30">30+ dias</option>
            <option value="60">60+ dias</option>
            <option value="90">90+ dias</option>
          </select>
        </div>
      </div>

      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhum aluno inadimplente encontrado</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={isDark ? 'bg-gray-700/50' : 'bg-gray-50'}>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`} style={{ width: 32 }}></th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aluno</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Curso</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Contato</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`} style={{ width: 100 }}>WhatsApp</th>
                  <th className={`px-4 py-3 text-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Parcelas</th>
                  <th className={`px-4 py-3 text-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Dias atraso</th>
                  <th className={`px-4 py-3 text-right text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Total devido</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
                {filtered.map((a, i) => {
                  const rowKey = `${a.studentId}-${a.enrollmentId}`;
                  const expandido = expandidoId === rowKey;
                  return (
                    <Fragment key={rowKey}>
                      <tr className={isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}>
                        <td className="px-2 py-3">
                          <button
                            type="button"
                            onClick={() => setExpandidoId(expandido ? null : rowKey)}
                            className={`p-1 rounded ${isDark ? 'hover:bg-gray-600 text-gray-400' : 'hover:bg-gray-200 text-gray-600'}`}
                            title={expandido ? 'Ocultar parcelas' : 'Ver parcelas em atraso'}
                          >
                            {expandido ? '▼' : '▶'}
                          </button>
                        </td>
                        <td className={`px-4 py-3 text-sm font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{a.name}</td>
                        <td className={`px-4 py-3 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{a.courseName}</td>
                        <td className={`px-4 py-3 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {a.email && <div>{a.email}</div>}
                          {a.phone && <div>{a.phone}</div>}
                        </td>
                        <td className="px-4 py-3">
                          <WhatsAppButton
                            phone={a.phone}
                            message={getTemplateMessage(whatsappTemplates, 'inadimplencia', {
                              nome: a.name,
                              valor: formatCurrency(a.totalDevido),
                              curso: a.courseName,
                            })}
                            title="Cobrança inadimplência"
                          />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">{a.parcelasAtraso}</span>
                        </td>
                        <td className={`px-4 py-3 text-center text-sm font-bold ${a.diasAtraso > 60 ? 'text-red-500' : a.diasAtraso > 30 ? 'text-orange-500' : 'text-yellow-500'}`}>
                          {a.diasAtraso}d
                        </td>
                        <td className="px-4 py-3 text-right text-sm font-bold text-red-500">{formatCurrency(a.totalDevido)}</td>
                      </tr>
                      {expandido && (
                        <tr className={isDark ? 'bg-gray-800/80' : 'bg-gray-50'}>
                          <td colSpan={8} className="px-4 py-3">
                            <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                              <div className="font-semibold mb-2">Parcelas em atraso:</div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                {a.parcelas.map((p) => (
                                  <div key={p.numero} className={`flex justify-between px-3 py-2 rounded ${isDark ? 'bg-gray-700' : 'bg-white border'}`}>
                                    <span>Parcela #{p.numero}</span>
                                    <span>{new Date(p.dataVencimento + 'T12:00:00').toLocaleDateString('pt-BR')}</span>
                                    <span className="font-semibold">{formatCurrency(p.valor)}</span>
                                    <span className={p.diasAtraso > 60 ? 'text-red-500' : p.diasAtraso > 30 ? 'text-orange-500' : 'text-yellow-500'}>
                                      {p.diasAtraso}d atraso
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
