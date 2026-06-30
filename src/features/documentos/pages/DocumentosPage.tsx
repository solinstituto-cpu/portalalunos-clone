// =============================================
// PÁGINA PRINCIPAL: GESTÃO DE DOCUMENTOS
// =============================================

import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  DocumentTextIcon,
  UserIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  AcademicCapIcon,
  ClipboardDocumentCheckIcon,
  DocumentDuplicateIcon,
  IdentificationIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  BuildingOfficeIcon,
  ShareIcon,
  DocumentPlusIcon,
} from '@heroicons/react/24/outline';
import html2pdf from 'html2pdf.js';
import { uploadStudentContract } from '../services/studentDocumentService';
import { logGestaoAuditoria } from '../../../lib/storage';

import {
  getStudentsForDocuments,
  buildCarteirinhaData,
  buildBoletimData,
  buildHistoricoData,
  buildDeclaracaoData,
  buildDeclaracaoMatriculaPosData,
  getSchoolSettings,
  resolveCertifyingInstitutions,
  buildAtestadoData,
  buildContratoData,
  buildFichaMatriculaData,
  buildTermoQuitacaoData,
  buildRequerimentoCancelamentoData,
  buildRequerimentoCancelamentoTxQuitadaData,
  buildTermoTrancamentoData,
  REQUERIMENTO_CANCELAMENTO_OBS_PADRAO,
  REQUERIMENTO_CANCELAMENTO_TX_TAXA_PADRAO,
  buildAutorizacaoImagemData,
  buildDeclaracaoConclusaoData,
  buildCertificadoConclusaoData,
  buildPlanoEstudosData,
  buildFichaCadastralData,
  getContractTemplates,
  saveGeneratedDocument,
  DEFAULT_MODALIDADES,
  type StudentForDocument,
  type EnrollmentOption,
  type DocumentContext
} from '../services/documentService';

import { 
  DOCUMENT_TYPE_LABELS,
  type DocumentType,
  type CarteirinhaData,
  type BoletimData,
  type HistoricoData,
  type DeclaracaoData,
  type DeclaracaoMatriculaPosData,
  type CertifyingInstitution,
  type AtestadoFrequenciaData,
  type ContratoData,
  type FichaMatriculaData,
  type TermoQuitacaoData,
  type RequerimentoCancelamentoData,
  type TermoTrancamentoData,
  type AutorizacaoImagemData,
  type DeclaracaoConclusaoData,
  type CertificadoConclusaoData,
  type PlanoEstudosData,
  type FichaCadastralData,
  type ContractTemplate
} from '../types';

import {
  CarteirinhaTemplate,
  BoletimTemplate,
  HistoricoTemplate,
  DeclaracaoTemplate,
  DeclaracaoMatriculaPosTemplate,
  AtestadoTemplate,
  ContratoTemplate,
  FichaMatriculaTemplate,
  TermoQuitacaoTemplate,
  RequerimentoCancelamentoTemplate,
  RequerimentoCancelamentoTxQuitadaTemplate,
  TermoTrancamentoTemplate,
  TermoTrancamentoPedFinTemplate,
  AutorizacaoImagemTemplate,
  DeclaracaoConclusaoTemplate,
  CertificadoConclusaoTemplate,
  PlanoEstudosTemplate,
  FichaCadastralTemplate
} from '../templates';
import { currentUserHasPermission } from '../../../lib/storage';
import AdicionarDocumentoModal from '../components/AdicionarDocumentoModal';

// Ícones para cada tipo de documento
const DOCUMENT_ICONS: Record<DocumentType, React.ElementType> = {
  carteirinha: IdentificationIcon,
  contrato: DocumentDuplicateIcon,
  historico: ClipboardDocumentCheckIcon,
  boletim: AcademicCapIcon,
  declaracao: DocumentTextIcon,
  declaracao_matricula_pos: AcademicCapIcon,
  atestado: DocumentDuplicateIcon,
  ficha_matricula: ClipboardDocumentCheckIcon,
  termo_quitacao: DocumentTextIcon,
  requerimento_cancelamento: DocumentTextIcon,
  requerimento_cancelamento_tx_quitada: DocumentTextIcon,
  termo_trancamento: DocumentTextIcon,
  termo_trancamento_ped_fin: DocumentTextIcon,
  autorizacao_imagem: UserIcon,
  declaracao_conclusao: AcademicCapIcon,
  certificado_conclusao: AcademicCapIcon,
  lista_chamada: ClipboardDocumentCheckIcon,
  plano_estudos: DocumentTextIcon,
  grade_horarios: ClipboardDocumentCheckIcon,
  ficha_cadastral: IdentificationIcon,
  grade_curso: AcademicCapIcon,
  diario_classe: ClipboardDocumentCheckIcon
};

// Cores para cada tipo
const DOCUMENT_COLORS: Record<DocumentType, string> = {
  carteirinha: 'from-blue-500 to-indigo-600',
  contrato: 'from-purple-500 to-pink-600',
  historico: 'from-amber-500 to-orange-600',
  boletim: 'from-green-500 to-teal-600',
  declaracao: 'from-cyan-500 to-blue-600',
  declaracao_matricula_pos: 'from-indigo-500 to-violet-600',
  atestado: 'from-emerald-500 to-green-600',
  ficha_matricula: 'from-slate-500 to-gray-700',
  termo_quitacao: 'from-lime-500 to-green-600',
  requerimento_cancelamento: 'from-red-500 to-rose-600',
  requerimento_cancelamento_tx_quitada: 'from-green-600 to-emerald-700',
  termo_trancamento: 'from-amber-500 to-orange-600',
  termo_trancamento_ped_fin: 'from-yellow-600 to-amber-700',
  autorizacao_imagem: 'from-fuchsia-500 to-purple-600',
  declaracao_conclusao: 'from-emerald-500 to-teal-600',
  certificado_conclusao: 'from-amber-500 to-yellow-600',
  lista_chamada: 'from-blue-500 to-blue-700',
  plano_estudos: 'from-purple-500 to-indigo-600',
  grade_horarios: 'from-indigo-500 to-blue-600',
  ficha_cadastral: 'from-teal-500 to-cyan-600',
  grade_curso: 'from-amber-500 to-orange-600',
  diario_classe: 'from-rose-500 to-red-600'
};

export default function DocumentosPage() {
  const [students, setStudents] = useState<StudentForDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<StudentForDocument | null>(null);
  const [selectedDocType, setSelectedDocType] = useState<DocumentType | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [generating, setGenerating] = useState(false);
  const [previewData, setPreviewData] = useState<{
    type: DocumentType;
    data: CarteirinhaData | BoletimData | HistoricoData | DeclaracaoData | DeclaracaoMatriculaPosData | AtestadoFrequenciaData | ContratoData | FichaMatriculaData | TermoQuitacaoData | RequerimentoCancelamentoData | TermoTrancamentoData | AutorizacaoImagemData | DeclaracaoConclusaoData | CertificadoConclusaoData | PlanoEstudosData | FichaCadastralData;
    clauses?: { id: string; title: string; body: string }[];
    sectionInformacoesGerais?: string;
    sectionContratado?: string;
    sectionContratante?: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [contratoModalidade, setContratoModalidade] = useState<string>(DEFAULT_MODALIDADES[0]);
  const [showContratoModal, setShowContratoModal] = useState(false);
  const [showRequerimentoModal, setShowRequerimentoModal] = useState(false);
  const [requerimentoModalType, setRequerimentoModalType] = useState<
    'requerimento_cancelamento' | 'requerimento_cancelamento_tx_quitada'
  >('requerimento_cancelamento');
  const [requerimentoMotivo, setRequerimentoMotivo] = useState('');
  const [requerimentoTaxa, setRequerimentoTaxa] = useState('');
  const [requerimentoObs, setRequerimentoObs] = useState(REQUERIMENTO_CANCELAMENTO_OBS_PADRAO);
  const [showTrancamentoModal, setShowTrancamentoModal] = useState(false);
  const [trancamentoModalType, setTrancamentoModalType] = useState<
    'termo_trancamento' | 'termo_trancamento_ped_fin'
  >('termo_trancamento');
  const [trancamentoPeriodo, setTrancamentoPeriodo] = useState('');
  const [trancamentoMotivo, setTrancamentoMotivo] = useState('');
  const [showDeclaracaoPosModal, setShowDeclaracaoPosModal] = useState(false);
  const [certifyingInstitutions, setCertifyingInstitutions] = useState<CertifyingInstitution[]>([]);
  const [selectedCertifyingInstitutionId, setSelectedCertifyingInstitutionId] = useState('');
  /** Modelos de contrato (Supabase ou localStorage) para dropdown e cláusulas */
  const [contractTemplates, setContractTemplates] = useState<Record<string, ContractTemplate>>({});
  /** Curso/turma escolhido para o documento quando o aluno tem múltiplas matrículas */
  const [selectedEnrollment, setSelectedEnrollment] = useState<EnrollmentOption | null>(null);
  /** Controlador de upload do contrato para o aluno */
  const [uploadingContract, setUploadingContract] = useState(false);
  const [showAdicionarDocumento, setShowAdicionarDocumento] = useState(false);
  
  const previewRef = useRef<HTMLDivElement>(null);

  // Ao trocar de aluno, resetar ou definir matrícula para documento
  useEffect(() => {
    if (!selectedStudent) {
      setSelectedEnrollment(null);
      return;
    }
    const enrollments = selectedStudent.enrollments;
    if (enrollments && enrollments.length > 0) {
      setSelectedEnrollment(enrollments[0]);
    } else {
      setSelectedEnrollment(null);
    }
  }, [selectedStudent?.id]);

  // Carregar alunos
  useEffect(() => {
    loadStudents();
  }, []);

  // Carregar modelos de contrato (Supabase ou localStorage)
  useEffect(() => {
    getContractTemplates().then(setContractTemplates);
  }, []);

  async function loadStudents() {
    setLoading(true);
    try {
      const data = await getStudentsForDocuments();
      setStudents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erro ao carregar alunos em Documentos:', error);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }

  // Filtrar alunos
  const filteredStudents = students.filter((s) => {
    const q = searchQuery.toLowerCase();
    const name = String(s.name || '').toLowerCase();
    const email = String(s.email || '').toLowerCase();
    const matricula = String(s.matricula || '').toLowerCase();
    return name.includes(q) || email.includes(q) || matricula.includes(q);
  });

  const docContext: DocumentContext | undefined = selectedEnrollment
    ? { course_id: selectedEnrollment.course_id, turma_id: selectedEnrollment.turma_id }
    : undefined;

  async function handleGeneratePreview(docType: DocumentType) {
    if (!selectedStudent) return;
    
    if (docType === 'contrato') {
      setShowContratoModal(true);
      return;
    }

    if (
      docType === 'requerimento_cancelamento' ||
      docType === 'requerimento_cancelamento_tx_quitada'
    ) {
      const isTx = docType === 'requerimento_cancelamento_tx_quitada';
      setGenerating(true);
      setSelectedDocType(docType);
      setRequerimentoModalType(docType);
      try {
        const base = isTx
          ? await buildRequerimentoCancelamentoTxQuitadaData(selectedStudent.id, docContext)
          : await buildRequerimentoCancelamentoData(selectedStudent.id, docContext);
        if (!base) {
          alert('Erro ao carregar dados do aluno para o requerimento.');
          return;
        }
        setRequerimentoMotivo('');
        setRequerimentoTaxa(
          base.taxa_cancelamento ||
            (isTx ? REQUERIMENTO_CANCELAMENTO_TX_TAXA_PADRAO : '')
        );
        setRequerimentoObs(base.observacoes || REQUERIMENTO_CANCELAMENTO_OBS_PADRAO);
        setShowRequerimentoModal(true);
      } catch (error) {
        console.error('Erro ao preparar requerimento:', error);
        alert('Erro ao preparar requerimento de cancelamento.');
      } finally {
        setGenerating(false);
      }
      return;
    }

    if (docType === 'declaracao_matricula_pos') {
      setGenerating(true);
      setSelectedDocType(docType);
      try {
        const school = await getSchoolSettings();
        const list = resolveCertifyingInstitutions(school);
        if (list.length === 0) {
          alert(
            'Cadastre ao menos uma instituição certificadora em Configurações → Declaração de Matrícula - Pós.'
          );
          return;
        }
        setCertifyingInstitutions(list);
        setSelectedCertifyingInstitutionId(list[0].id);
        setShowDeclaracaoPosModal(true);
      } catch (error) {
        console.error('Erro ao preparar declaração pós:', error);
        alert('Erro ao preparar declaração de matrícula - Pós.');
      } finally {
        setGenerating(false);
      }
      return;
    }

    if (docType === 'termo_trancamento' || docType === 'termo_trancamento_ped_fin') {
      setGenerating(true);
      setSelectedDocType(docType);
      setTrancamentoModalType(docType);
      try {
        const base = await buildTermoTrancamentoData(selectedStudent.id, docContext);
        if (!base) {
          alert('Erro ao carregar dados do aluno para o termo.');
          return;
        }
        setTrancamentoPeriodo('');
        setTrancamentoMotivo('');
        setShowTrancamentoModal(true);
      } catch (error) {
        console.error('Erro ao preparar termo de trancamento:', error);
        alert('Erro ao preparar termo de trancamento.');
      } finally {
        setGenerating(false);
      }
      return;
    }
    
    setGenerating(true);
    setSelectedDocType(docType);
    
    try {
      let data;
      switch (docType) {
        case 'carteirinha':
          data = await buildCarteirinhaData(selectedStudent.id, docContext);
          break;
        case 'boletim':
          data = await buildBoletimData(selectedStudent.id, undefined, docContext);
          break;
        case 'historico':
          data = await buildHistoricoData(selectedStudent.id, docContext);
          break;
        case 'declaracao':
          data = await buildDeclaracaoData(selectedStudent.id, docContext);
          break;
        case 'atestado':
          data = await buildAtestadoData(selectedStudent.id, docContext);
          break;
        case 'ficha_matricula':
          data = await buildFichaMatriculaData(selectedStudent.id, docContext);
          break;
        case 'termo_quitacao':
          data = await buildTermoQuitacaoData(selectedStudent.id, docContext);
          break;
        case 'autorizacao_imagem':
          data = await buildAutorizacaoImagemData(selectedStudent.id, docContext);
          break;
        case 'declaracao_conclusao':
          data = await buildDeclaracaoConclusaoData(selectedStudent.id, docContext);
          break;
        case 'certificado_conclusao':
          data = await buildCertificadoConclusaoData(selectedStudent.id, docContext);
          break;
        case 'plano_estudos':
          data = await buildPlanoEstudosData(selectedStudent.id, docContext);
          break;
        case 'ficha_cadastral':
          data = await buildFichaCadastralData(selectedStudent.id, docContext);
          break;
        case 'lista_chamada':
        case 'grade_horarios':
        case 'grade_curso':
          // Estes documentos não são por aluno, são por turma/curso
          alert('Este tipo de documento não é gerado por aluno. Acesse a área da Turma ou Curso correspondente.');
          setGenerating(false);
          return;
        default:
          throw new Error('Tipo não suportado');
      }
      
      if (data) {
        setPreviewData({ type: docType, data: data as never });
        setShowPreview(true);
      } else {
        alert('Erro ao gerar dados do documento');
      }
    } catch (error) {
      console.error('Erro ao gerar preview:', error);
      alert('Erro ao gerar documento. Verifique se o aluno tem todos os dados necessários.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleGenerateRequerimentoCancelamento() {
    if (!selectedStudent) return;
    const docType = requerimentoModalType;
    const isTx = docType === 'requerimento_cancelamento_tx_quitada';
    setShowRequerimentoModal(false);
    setGenerating(true);
    setSelectedDocType(docType);
    try {
      const overrides = {
        motivo_cancelamento: requerimentoMotivo,
        taxa_cancelamento: requerimentoTaxa,
        observacoes: requerimentoObs,
      };
      const data = isTx
        ? await buildRequerimentoCancelamentoTxQuitadaData(
            selectedStudent.id,
            docContext,
            overrides
          )
        : await buildRequerimentoCancelamentoData(
            selectedStudent.id,
            docContext,
            overrides
          );
      if (data) {
        setPreviewData({ type: docType, data: data as never });
        setShowPreview(true);
      } else {
        alert('Erro ao gerar dados do requerimento.');
      }
    } catch (error) {
      console.error('Erro ao gerar requerimento:', error);
      alert('Erro ao gerar requerimento de cancelamento.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleGenerateDeclaracaoMatriculaPos() {
    if (!selectedStudent || !selectedCertifyingInstitutionId) return;
    setShowDeclaracaoPosModal(false);
    setGenerating(true);
    setSelectedDocType('declaracao_matricula_pos');
    try {
      const data = await buildDeclaracaoMatriculaPosData(
        selectedStudent.id,
        selectedCertifyingInstitutionId,
        docContext
      );
      if (data) {
        setPreviewData({ type: 'declaracao_matricula_pos', data: data as never });
        setShowPreview(true);
      } else {
        alert('Erro ao gerar declaração. Verifique a instituição selecionada e os dados do aluno.');
      }
    } catch (error) {
      console.error('Erro ao gerar declaração pós:', error);
      alert('Erro ao gerar declaração de matrícula - Pós.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleGenerateTermoTrancamento() {
    if (!selectedStudent) return;
    const docType = trancamentoModalType;
    setShowTrancamentoModal(false);
    setGenerating(true);
    setSelectedDocType(docType);
    try {
      const data = await buildTermoTrancamentoData(selectedStudent.id, docContext, {
        periodo_trancamento: trancamentoPeriodo,
        motivo_trancamento: trancamentoMotivo,
      });
      if (data) {
        setPreviewData({ type: docType, data: data as never });
        setShowPreview(true);
      } else {
        alert('Erro ao gerar dados do termo.');
      }
    } catch (error) {
      console.error('Erro ao gerar termo de trancamento:', error);
      alert('Erro ao gerar termo de trancamento.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleGenerateContratoWithModalidade() {
    if (!selectedStudent) return;
    setShowContratoModal(false);
    setGenerating(true);
    setSelectedDocType('contrato');
    try {
      const data = await buildContratoData(selectedStudent.id, contratoModalidade, docContext);
      const template = contractTemplates[contratoModalidade];
      if (data) {
        setPreviewData({
          type: 'contrato',
          data,
          clauses: template?.clauses || [],
          sectionInformacoesGerais: template?.sectionInformacoesGerais || '',
          sectionContratado: template?.sectionContratado || '',
          sectionContratante: template?.sectionContratante || '',
        });
        setShowPreview(true);
      } else {
        alert('Erro ao gerar dados do contrato.');
      }
    } catch (error) {
      console.error('Erro ao gerar contrato:', error);
      alert('Erro ao gerar contrato.');
    } finally {
      setGenerating(false);
    }
  }

  // Baixar PDF
  async function handleDownloadPDF() {
    if (!previewRef.current || !previewData || !selectedStudent) return;
    
    setGenerating(true);
    
    const element = previewRef.current;
    const isCarteirinha = previewData.type === 'carteirinha';
    const isCertificadoConclusao = previewData.type === 'certificado_conclusao';

    const opt = {
      // Certificado já é renderizado em dimensão A4 exata no template.
      // Com margem adicional do html2pdf ele sofre corte lateral.
      margin: isCarteirinha ? 5 : (isCertificadoConclusao ? 0 : 10),
      filename: `${previewData.type}_${selectedStudent.name.replace(/\s/g, '_')}_${Date.now()}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { 
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (doc: Document) => {
          doc.documentElement.style.colorScheme = 'light';
          doc.documentElement.style.setProperty('filter', 'none', 'important');
          doc.body.style.setProperty('background', '#ffffff', 'important');
          doc.body.style.setProperty('color', '#1f2937', 'important');
          doc.body.style.setProperty('filter', 'none', 'important');
          const contrato = doc.getElementById('contrato-template') as HTMLElement | null;
          if (contrato) {
            contrato.style.setProperty('background', '#ffffff', 'important');
            contrato.style.setProperty('color', '#1f2937', 'important');
            contrato.style.setProperty('forced-color-adjust', 'none', 'important');
            contrato.style.setProperty('-webkit-print-color-adjust', 'exact', 'important');
            contrato.style.setProperty('print-color-adjust', 'exact', 'important');
          }
        },
      },
      jsPDF: { 
        unit: 'mm', 
        format: isCarteirinha ? [100, 126] : 'a4',
        orientation: isCarteirinha ? 'portrait' as const : (isCertificadoConclusao ? 'landscape' as const : 'portrait' as const)
      }
    };

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await html2pdf().set(opt as any).from(element).save();
      
      // Salvar registro do documento gerado
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      await saveGeneratedDocument({
        student_id: selectedStudent.id,
        template_type: previewData.type,
        document_data: previewData.data as unknown as Record<string, unknown>,
        generated_by: currentUser.id
      });
      logGestaoAuditoria(
        'Criação',
        'Documentos',
        `Gerou PDF (${previewData.type}) para ${selectedStudent.name}`
      );
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      alert('Erro ao gerar PDF');
    } finally {
      setGenerating(false);
    }
  }

  // Disponibilizar contrato para o aluno (upload para Storage)
  async function handleUploadContractForStudent() {
    if (!previewRef.current || !previewData || !selectedStudent || previewData.type !== 'contrato') return;
    
    setUploadingContract(true);
    
    const element = previewRef.current;
    const fileName = `Contrato_${selectedStudent.name.replace(/\s/g, '_')}_${Date.now()}.pdf`;
    
    const opt = {
      margin: 10,
      filename: fileName,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { 
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (doc: Document) => {
          doc.documentElement.style.colorScheme = 'light';
          doc.documentElement.style.setProperty('filter', 'none', 'important');
          doc.body.style.setProperty('background', '#ffffff', 'important');
          doc.body.style.setProperty('color', '#1f2937', 'important');
          doc.body.style.setProperty('filter', 'none', 'important');
          const contrato = doc.getElementById('contrato-template') as HTMLElement | null;
          if (contrato) {
            contrato.style.setProperty('background', '#ffffff', 'important');
            contrato.style.setProperty('color', '#1f2937', 'important');
            contrato.style.setProperty('forced-color-adjust', 'none', 'important');
            contrato.style.setProperty('-webkit-print-color-adjust', 'exact', 'important');
            contrato.style.setProperty('print-color-adjust', 'exact', 'important');
          }
        },
      },
      jsPDF: { 
        unit: 'mm', 
        format: 'a4',
        orientation: 'portrait' as const
      }
    };

    try {
      // Gerar o PDF como Blob
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pdfBlob = await html2pdf().set(opt as any).from(element).outputPdf('blob');
      
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      
      // Fazer upload para o Storage e registrar na tabela
      const result = await uploadStudentContract(selectedStudent.id, pdfBlob as Blob, {
        fileName,
        modality: contratoModalidade,
        courseName: selectedEnrollment?.course_name || selectedStudent.course_name,
        turmaName: selectedEnrollment?.turma_name || selectedStudent.turma_name,
        createdBy: currentUser.id
      });

      if (result.success) {
        logGestaoAuditoria(
          'Edição',
          'Documentos',
          `Disponibilizou contrato no portal para ${selectedStudent.name} (${contratoModalidade})`
        );
        alert('Contrato disponibilizado com sucesso para o aluno! Ele poderá acessar pelo portal.');
      } else {
        alert(`Erro ao disponibilizar contrato: ${result.error}`);
      }
      
    } catch (error) {
      console.error('Erro ao disponibilizar contrato:', error);
      alert('Erro ao disponibilizar contrato para o aluno');
    } finally {
      setUploadingContract(false);
    }
  }

  // Renderizar template
  function renderTemplate() {
    if (!previewData) return null;
    
    switch (previewData.type) {
      case 'carteirinha':
        return <CarteirinhaTemplate data={previewData.data as CarteirinhaData} />;
      case 'boletim':
        return <BoletimTemplate data={previewData.data as BoletimData} />;
      case 'historico':
        return <HistoricoTemplate data={previewData.data as HistoricoData} />;
      case 'declaracao':
        return <DeclaracaoTemplate data={previewData.data as DeclaracaoData} />;
      case 'declaracao_matricula_pos':
        return (
          <DeclaracaoMatriculaPosTemplate data={previewData.data as DeclaracaoMatriculaPosData} />
        );
      case 'atestado':
        return <AtestadoTemplate data={previewData.data as AtestadoFrequenciaData} />;
      case 'contrato':
        return (
          <ContratoTemplate
            data={previewData.data as ContratoData}
            clauses={previewData.clauses || []}
            sectionInformacoesGerais={previewData.sectionInformacoesGerais || ''}
            sectionContratado={previewData.sectionContratado || ''}
            sectionContratante={previewData.sectionContratante || ''}
          />
        );
      case 'ficha_matricula':
        return <FichaMatriculaTemplate data={previewData.data as FichaMatriculaData} />;
      case 'termo_quitacao':
        return <TermoQuitacaoTemplate data={previewData.data as TermoQuitacaoData} />;
      case 'requerimento_cancelamento':
        return <RequerimentoCancelamentoTemplate data={previewData.data as RequerimentoCancelamentoData} />;
      case 'requerimento_cancelamento_tx_quitada':
        return (
          <RequerimentoCancelamentoTxQuitadaTemplate
            data={previewData.data as RequerimentoCancelamentoData}
          />
        );
      case 'termo_trancamento':
        return <TermoTrancamentoTemplate data={previewData.data as TermoTrancamentoData} />;
      case 'termo_trancamento_ped_fin':
        return <TermoTrancamentoPedFinTemplate data={previewData.data as TermoTrancamentoData} />;
      case 'autorizacao_imagem':
        return <AutorizacaoImagemTemplate data={previewData.data as AutorizacaoImagemData} />;
      case 'declaracao_conclusao':
        return <DeclaracaoConclusaoTemplate data={previewData.data as DeclaracaoConclusaoData} />;
      case 'certificado_conclusao':
        return <CertificadoConclusaoTemplate data={previewData.data as CertificadoConclusaoData} />;
      case 'plano_estudos':
        return <PlanoEstudosTemplate data={previewData.data as PlanoEstudosData} />;
      case 'ficha_cadastral':
        return <FichaCadastralTemplate data={previewData.data as FichaCadastralData} />;
      default:
        return null;
    }
  }

  // Tipos disponíveis para gerar (por aluno)
  const availableDocTypes: DocumentType[] = [
    'carteirinha', 'contrato', 'boletim', 'historico',
    'declaracao', 'declaracao_matricula_pos', 'atestado', 'ficha_matricula', 'termo_quitacao',
    'requerimento_cancelamento', 'requerimento_cancelamento_tx_quitada',
    'termo_trancamento', 'termo_trancamento_ped_fin',
    'autorizacao_imagem', 'declaracao_conclusao', 'certificado_conclusao', 'plano_estudos', 'ficha_cadastral'
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <DocumentTextIcon className="w-8 h-8 text-orange-500" />
              Gestão de Documentos
            </h1>
            <p className="text-gray-600 mt-2">
              Gere carteirinhas, contratos, boletins, históricos, declarações e outros documentos dos alunos
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAdicionarDocumento(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm flex items-center gap-2"
            >
              <DocumentPlusIcon className="w-5 h-5" />
              Adicionar documento
            </button>
            {currentUserHasPermission('config_escola') && (
              <Link
                to="/gestao/documentos/config-escola"
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm flex items-center gap-2"
              >
                <BuildingOfficeIcon className="w-5 h-5" />
                Configurações da Escola
              </Link>
            )}
            <Link
              to="/gestao/documentos/categorias"
              className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 text-sm flex items-center gap-2"
            >
              <DocumentTextIcon className="w-5 h-5" />
              Categorias e templates
            </Link>
            <Link
              to="/gestao/documentos/contrato-modelos"
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm flex items-center gap-2"
            >
              <DocumentDuplicateIcon className="w-5 h-5" />
              Editar cláusulas do contrato
            </Link>
            {currentUserHasPermission('config_escola') && (
              <Link
                to="/gestao/documentos/declaracao-matricula-pos"
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm flex items-center gap-2"
              >
                <AcademicCapIcon className="w-5 h-5" />
                Declaração Pós (instituições)
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Painel de Seleção de Aluno */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-orange-500" />
                Selecionar Aluno
              </h2>

              {/* Busca */}
              <div className="relative mb-4">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar por nome, email ou matrícula..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
              </div>

              {/* Lista de Alunos */}
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {loading ? (
                  <div className="text-center py-8 text-gray-500">
                    <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-2" />
                    Carregando alunos...
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum aluno encontrado
                  </div>
                ) : (
                  filteredStudents.map((student) => (
                    <button
                      key={student.id}
                      onClick={() => setSelectedStudent(student)}
                      className={`w-full p-3 rounded-lg border text-left transition-all ${
                        selectedStudent?.id === student.id
                          ? 'border-orange-500 bg-orange-50 shadow-md'
                          : 'border-gray-200 hover:border-orange-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                          {student.photo_url ? (
                            <img src={student.photo_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold">
                              {student.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-800 truncate">{student.name}</p>
                          <p className="text-xs text-gray-500 truncate">{student.email}</p>
                          {student.course_name && (
                            <p className="text-xs text-orange-600 truncate">{student.course_name}</p>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Painel de Documentos */}
          <div className="lg:col-span-2">
            {selectedStudent ? (
              <div className="bg-white rounded-xl shadow-lg p-6">
                {/* Info do Aluno Selecionado */}
                <div className="mb-6 pb-6 border-b border-gray-200">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gray-200 overflow-hidden">
                      {selectedStudent.photo_url ? (
                        <img src={selectedStudent.photo_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-2xl">
                          {selectedStudent.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-800">{selectedStudent.name}</h3>
                      <p className="text-sm text-gray-500">{selectedStudent.email}</p>
                      <div className="flex gap-4 mt-1">
                        {selectedStudent.course_name && (
                          <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded">
                            {selectedStudent.course_name}
                          </span>
                        )}
                        {selectedStudent.turma_name && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                            {selectedStudent.turma_name}
                          </span>
                        )}
                        {selectedStudent.matricula && (
                          <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded font-mono">
                            Mat: {selectedStudent.matricula}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Seletor de curso/turma quando o aluno tem múltiplas matrículas */}
                {selectedStudent.enrollments && selectedStudent.enrollments.length > 1 && (
                  <div className="mb-6 pb-6 border-b border-gray-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Curso/Turma para o documento
                    </label>
                    <select
                      value={selectedEnrollment ? `${selectedEnrollment.course_id}|${selectedEnrollment.turma_id}` : ''}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (!v) return;
                        const [course_id, turma_id] = v.split('|');
                        const opt = selectedStudent.enrollments?.find(
                          (e) => e.course_id === course_id && e.turma_id === turma_id
                        );
                        if (opt) setSelectedEnrollment(opt);
                      }}
                      className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    >
                      {selectedStudent.enrollments.map((en) => (
                        <option key={`${en.course_id}-${en.turma_id}`} value={`${en.course_id}|${en.turma_id}`}>
                          {en.course_name} — {en.turma_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Grid de Tipos de Documentos */}
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Gerar Documento</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {availableDocTypes.map((docType) => {
                    const Icon = DOCUMENT_ICONS[docType];
                    return (
                      <button
                        key={docType}
                        onClick={() => handleGeneratePreview(docType)}
                        disabled={generating}
                        className={`relative p-6 rounded-xl bg-gradient-to-br ${DOCUMENT_COLORS[docType]} text-white shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {generating && selectedDocType === docType && (
                          <div className="absolute inset-0 bg-black/30 rounded-xl flex items-center justify-center">
                            <div className="animate-spin w-6 h-6 border-2 border-white border-t-transparent rounded-full" />
                          </div>
                        )}
                        <Icon className="w-10 h-10 mb-3 mx-auto" />
                        <p className="text-sm font-medium text-center leading-tight">
                          {DOCUMENT_TYPE_LABELS[docType]}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Modal: motivo e taxa — Requerimento de Cancelamento */}
                {showRequerimentoModal && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">
                        {DOCUMENT_TYPE_LABELS[requerimentoModalType]}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Informe o motivo e a taxa manualmente. Nome, curso, contrato e demais dados vêm do cadastro do aluno.
                        {requerimentoModalType === 'requerimento_cancelamento_tx_quitada' && (
                          <> A taxa vem sugerida como <strong>Quitada</strong>.</>
                        )}
                      </p>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Motivo do cancelamento <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        value={requerimentoMotivo}
                        onChange={(e) => setRequerimentoMotivo(e.target.value)}
                        rows={3}
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4 text-gray-900"
                        placeholder="Descreva o motivo informado pelo aluno (obrigatório no documento)"
                      />
                      <label className="block text-sm font-medium text-gray-700 mb-1">Taxa de cancelamento</label>
                      <textarea
                        value={requerimentoTaxa}
                        onChange={(e) => setRequerimentoTaxa(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4 text-gray-900"
                        placeholder={
                          requerimentoModalType === 'requerimento_cancelamento_tx_quitada'
                            ? 'Ex.: Quitada — detalhes da negociação, valores e condições'
                            : 'Ex.: R$ 150,00 — detalhes da taxa, valores negociados e condições'
                        }
                      />
                      <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
                      <textarea
                        value={requerimentoObs}
                        onChange={(e) => setRequerimentoObs(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4 text-gray-900"
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setShowRequerimentoModal(false)}
                          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={handleGenerateRequerimentoCancelamento}
                          disabled={!requerimentoMotivo.trim()}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Gerar documento
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Modal: instituição certificadora — Declaração Pós */}
                {showDeclaracaoPosModal && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">
                        Declaração de Matrícula - Pós
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Selecione a instituição certificadora que constará no documento (logo, nome,
                        CNPJ e portaria MEC).
                      </p>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Instituição certificadora
                      </label>
                      <select
                        value={selectedCertifyingInstitutionId}
                        onChange={(e) => setSelectedCertifyingInstitutionId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4 bg-white text-gray-900"
                      >
                        {certifyingInstitutions.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.name}
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-gray-500 mb-4">
                        <Link
                          to="/gestao/documentos/declaracao-matricula-pos"
                          className="text-indigo-600 hover:underline"
                        >
                          Cadastrar ou editar instituições e textos do documento
                        </Link>
                      </p>
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setShowDeclaracaoPosModal(false)}
                          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={handleGenerateDeclaracaoMatriculaPos}
                          disabled={!selectedCertifyingInstitutionId}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                        >
                          Gerar documento
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Modal: período e motivo — Termo de Trancamento */}
                {showTrancamentoModal && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">
                        {DOCUMENT_TYPE_LABELS[trancamentoModalType]}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Informe o período e o motivo do trancamento. Nome, curso, turma e dados da escola
                        vêm do cadastro do aluno.
                      </p>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Período de trancamento <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={trancamentoPeriodo}
                        onChange={(e) => setTrancamentoPeriodo(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4 text-gray-900"
                        placeholder="Ex.: 6 meses, até dezembro/2026..."
                      />
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Motivo <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        value={trancamentoMotivo}
                        onChange={(e) => setTrancamentoMotivo(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4 text-gray-900"
                        placeholder="Descreva o motivo do trancamento"
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setShowTrancamentoModal(false)}
                          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={handleGenerateTermoTrancamento}
                          disabled={!trancamentoPeriodo.trim() || !trancamentoMotivo.trim()}
                          className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Gerar documento
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Modal: escolher modalidade para Contrato */}
                {showContratoModal && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">Contrato de Matrícula</h3>
                      <p className="text-sm text-gray-600 mb-4">Selecione a modalidade do curso para usar as cláusulas corretas.</p>
                      <select
                        value={contratoModalidade}
                        onChange={(e) => setContratoModalidade(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4 bg-white text-gray-900"
                      >
                        {[...new Set([...DEFAULT_MODALIDADES, ...Object.keys(contractTemplates)])].map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setShowContratoModal(false)}
                          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={handleGenerateContratoWithModalidade}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          Gerar contrato
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <UserIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-gray-600 mb-2">Selecione um Aluno</h3>
                <p className="text-gray-500">
                  Escolha um aluno na lista ao lado para gerar documentos
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Modal de Preview */}
        {showPreview && previewData && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-hidden flex flex-col">
              {/* Header do Modal */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800">
                  <EyeIcon className="w-5 h-5 inline mr-2" />
                  Pré-visualização: {DOCUMENT_TYPE_LABELS[previewData.type]}
                </h3>
                <button
                  onClick={() => setShowPreview(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <XMarkIcon className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* Conteúdo do Preview */}
              <div className="flex-1 overflow-auto p-6 bg-gray-100">
                <div className="flex justify-center" ref={previewRef}>
                  {renderTemplate()}
                </div>
              </div>

              {/* Footer do Modal */}
              <div className="flex items-center justify-end gap-4 px-6 py-4 border-t border-gray-200">
                <button
                  onClick={() => setShowPreview(false)}
                  className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Fechar
                </button>
                
                {/* Botão Disponibilizar para o Aluno (apenas para contrato) */}
                {previewData?.type === 'contrato' && (
                  <button
                    onClick={handleUploadContractForStudent}
                    disabled={uploadingContract || generating}
                    className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
                    title="Disponibiliza o contrato para o aluno acessar pelo portal"
                  >
                    {uploadingContract ? (
                      <>
                        <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <ShareIcon className="w-5 h-5" />
                        Disponibilizar para o Aluno
                      </>
                    )}
                  </button>
                )}
                
                <button
                  onClick={handleDownloadPDF}
                  disabled={generating}
                  className="px-6 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {generating ? (
                    <>
                      <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                      Gerando...
                    </>
                  ) : (
                    <>
                      <ArrowDownTrayIcon className="w-5 h-5" />
                      Baixar PDF
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <AdicionarDocumentoModal
        open={showAdicionarDocumento}
        onClose={() => setShowAdicionarDocumento(false)}
        students={students}
        preselectedStudent={selectedStudent}
        preselectedEnrollment={selectedEnrollment}
      />
    </div>
  );
}
