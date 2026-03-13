// =============================================
// PORTAL DO ALUNO: Documentos (Contrato, Declaração)
// =============================================

import { useState, useEffect, useRef } from 'react';
import { 
  DocumentTextIcon, 
  ArrowDownTrayIcon, 
  DocumentDuplicateIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import html2pdf from 'html2pdf.js';
import { useTheme } from '../contexts/ThemeContext';
import { getCurrentUser } from '../lib/storage';
import { getStudents } from '../lib/supabaseService';
import { useStudentPreview } from '../contexts/StudentPreviewContext';
import { 
  getStudentLatestContract, 
  getDocumentDownloadUrl,
  type StudentDocument 
} from '../features/documentos/services/studentDocumentService';
import { 
  buildDeclaracaoData 
} from '../features/documentos/services/documentService';
import { DeclaracaoTemplate } from '../features/documentos/templates';
import type { DeclaracaoData } from '../features/documentos/types';

export default function StudentDocumentos() {
  const { theme } = useTheme();
  const { isPreviewMode, currentStudent } = useStudentPreview();
  const isDark = theme === 'dark';
  
  const [loading, setLoading] = useState(true);
  const [contract, setContract] = useState<StudentDocument | null>(null);
  const [downloadingContract, setDownloadingContract] = useState(false);
  const [generatingDeclaracao, setGeneratingDeclaracao] = useState(false);
  const [declaracaoData, setDeclaracaoData] = useState<DeclaracaoData | null>(null);
  const [showDeclaracaoPreview, setShowDeclaracaoPreview] = useState(false);
  const [resolvedStudentId, setResolvedStudentId] = useState<string | null>(null);
  const [resolvedUserId, setResolvedUserId] = useState<string | null>(null);
  
  const declaracaoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
  }, [isPreviewMode, currentStudent?.id]);

  async function loadData() {
    const user = getCurrentUser();
    const isPreviewWithStudent = isPreviewMode && currentStudent;
    if (!isPreviewWithStudent && !user?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const effectiveId = isPreviewWithStudent ? currentStudent!.id : user!.id;
      const studentsData = await getStudents();
      const student = studentsData.find(
        (s: { id?: string; user_id?: string }) => s.id === effectiveId || s.user_id === effectiveId
      );

      if (!student) {
        setContract(null);
        setResolvedStudentId(null);
        setResolvedUserId(null);
        return;
      }

      const studentId = student.id;
      const userId = (student as { user_id?: string }).user_id ?? studentId;
      setResolvedStudentId(studentId);
      setResolvedUserId(userId);

      const latestContract = await getStudentLatestContract(studentId);
      setContract(latestContract);
    } catch (error) {
      console.error('Erro ao carregar documentos:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadContract() {
    if (!contract?.file_path) return;
    
    setDownloadingContract(true);
    try {
      const url = await getDocumentDownloadUrl(contract.file_path);
      if (url) {
        // Abrir o PDF em nova aba ou baixar
        window.open(url, '_blank');
      } else {
        alert('Não foi possível obter o link de download');
      }
    } catch (error) {
      console.error('Erro ao baixar contrato:', error);
      alert('Erro ao baixar contrato');
    } finally {
      setDownloadingContract(false);
    }
  }

  async function handleGenerateDeclaracao() {
    const userId = resolvedUserId ?? getCurrentUser()?.id;
    if (!userId) return;

    setGeneratingDeclaracao(true);
    try {
      const context = (isPreviewMode && currentStudent?.courseId && currentStudent?.turmaId)
        ? { course_id: currentStudent.courseId, turma_id: currentStudent.turmaId }
        : undefined;
      const data = await buildDeclaracaoData(userId, context);
      setDeclaracaoData(data);
      setShowDeclaracaoPreview(true);
    } catch (error) {
      console.error('Erro ao gerar declaração:', error);
      alert('Erro ao gerar declaração de matrícula');
    } finally {
      setGeneratingDeclaracao(false);
    }
  }

  async function handleDownloadDeclaracao() {
    if (!declaracaoRef.current || !declaracaoData) return;

    setGeneratingDeclaracao(true);
    const name = (isPreviewMode && currentStudent) ? currentStudent.name : getCurrentUser()?.name;
    
    const opt = {
      margin: 10,
      filename: `Declaracao_Matricula_${(name || 'aluno').replace(/\s/g, '_')}_${Date.now()}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { 
        scale: 2,
        useCORS: true,
        logging: false
      },
      jsPDF: { 
        unit: 'mm', 
        format: 'a4',
        orientation: 'portrait' as const
      }
    };

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await html2pdf().set(opt as any).from(declaracaoRef.current).save();
      setShowDeclaracaoPreview(false);
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      alert('Erro ao gerar PDF da declaração');
    } finally {
      setGeneratingDeclaracao(false);
    }
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className={`animate-spin rounded-full h-12 w-12 border-2 ${isDark ? 'border-orange-400' : 'border-orange-500'} border-t-transparent`} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className={`rounded-2xl p-6 border mb-6 ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <div className="flex items-center gap-3">
          <DocumentTextIcon className={`w-8 h-8 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
          <div>
            <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Meus Documentos</h1>
            <p className={`${isDark ? 'text-orange-200' : 'text-gray-600'}`}>
              Acesse seu contrato e gere declarações
            </p>
          </div>
        </div>
      </div>

      {/* Grid de Documentos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card do Contrato */}
        <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`rounded-xl p-3 ${isDark ? 'bg-purple-500/30' : 'bg-purple-100'}`}>
              <DocumentDuplicateIcon className={`w-6 h-6 ${isDark ? 'text-purple-300' : 'text-purple-600'}`} />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Contrato</h2>
              <p className={`text-sm ${isDark ? 'text-purple-300' : 'text-gray-600'}`}>Contrato de Matrícula</p>
            </div>
          </div>
          
          {contract ? (
            <div className="space-y-4">
              <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5 border border-white/10' : 'bg-purple-50 border border-purple-100'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircleIcon className="w-5 h-5 text-green-500" />
                  <span className={`text-sm font-medium ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                    Contrato disponível
                  </span>
                </div>
                {contract.contract_course_name && (
                  <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>
                    <span className="font-medium">Curso:</span> {contract.contract_course_name}
                  </p>
                )}
                {contract.contract_turma_name && (
                  <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>
                    <span className="font-medium">Turma:</span> {contract.contract_turma_name}
                  </p>
                )}
                {contract.contract_modality && (
                  <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>
                    <span className="font-medium">Modalidade:</span> {contract.contract_modality}
                  </p>
                )}
                <p className={`text-xs mt-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Disponibilizado em: {formatDate(contract.created_at)}
                </p>
              </div>
              
              <button
                onClick={handleDownloadContract}
                disabled={downloadingContract}
                className={`w-full px-4 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${
                  isDark 
                    ? 'bg-purple-500 hover:bg-purple-600 text-white disabled:opacity-50' 
                    : 'bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50'
                }`}
              >
                {downloadingContract ? (
                  <>
                    <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                    Baixando...
                  </>
                ) : (
                  <>
                    <ArrowDownTrayIcon className="w-5 h-5" />
                    Baixar Contrato (PDF)
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className={`p-4 rounded-xl text-center ${isDark ? 'bg-white/5 border border-white/10' : 'bg-gray-50 border border-gray-200'}`}>
              <XCircleIcon className={`w-10 h-10 mx-auto mb-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Nenhum contrato disponibilizado ainda.
              </p>
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                Quando a escola disponibilizar seu contrato, ele aparecerá aqui.
              </p>
            </div>
          )}
        </div>

        {/* Card da Declaração */}
        <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`rounded-xl p-3 ${isDark ? 'bg-blue-500/30' : 'bg-blue-100'}`}>
              <DocumentTextIcon className={`w-6 h-6 ${isDark ? 'text-blue-300' : 'text-blue-600'}`} />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Declaração de Matrícula</h2>
              <p className={`text-sm ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>Gere sua declaração</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5 border border-white/10' : 'bg-blue-50 border border-blue-100'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                Gere uma declaração de matrícula oficial com seus dados atualizados. 
                O documento será gerado em PDF pronto para impressão ou envio.
              </p>
            </div>
            
            <button
              onClick={handleGenerateDeclaracao}
              disabled={generatingDeclaracao}
              className={`w-full px-4 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${
                isDark 
                  ? 'bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50' 
                  : 'bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50'
              }`}
            >
              {generatingDeclaracao ? (
                <>
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                  Gerando...
                </>
              ) : (
                <>
                  <DocumentTextIcon className="w-5 h-5" />
                  Gerar Declaração de Matrícula
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Preview da Declaração */}
      {showDeclaracaoPreview && declaracaoData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[95vh] overflow-hidden flex flex-col">
            {/* Header do Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800">
                Pré-visualização: Declaração de Matrícula
              </h3>
              <button
                onClick={() => setShowDeclaracaoPreview(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
              >
                ✕
              </button>
            </div>

            {/* Conteúdo do Preview */}
            <div className="flex-1 overflow-auto p-6 bg-gray-100">
              <div className="flex justify-center" ref={declaracaoRef}>
                <DeclaracaoTemplate data={declaracaoData} />
              </div>
            </div>

            {/* Footer do Modal */}
            <div className="flex items-center justify-end gap-4 px-6 py-4 border-t border-gray-200">
              <button
                onClick={() => setShowDeclaracaoPreview(false)}
                className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Fechar
              </button>
              <button
                onClick={handleDownloadDeclaracao}
                disabled={generatingDeclaracao}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {generatingDeclaracao ? (
                  <>
                    <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                    Gerando PDF...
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
  );
}
