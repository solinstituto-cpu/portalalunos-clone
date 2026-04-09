import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudentPreview, useCurrentStudent } from '../contexts/StudentPreviewContext';
import { isVercelPortal } from '../lib/vercelFinance';
import { normalizeAppRole } from '../lib/roleNormalization';
import MinhasParcelasPage from '../features/financeiro-alunos/MinhasParcelasPage';

const CLIPESCOLA_URL = 'https://www.clipescola.com.br/acesso/login.xhtml';

// Mock de dados financeiros
const mockFinanceData = {
  student: {
    id: '2024001',
    name: 'Maria Silva Santos',
    course: 'Análise e Desenvolvimento de Sistemas',
    semester: '2024.1',
    status: 'Ativo'
  },
  tuition: {
    monthlyValue: 890.00,
    dueDay: 10,
    discount: 0.15, // 15% de desconto
    finalValue: 756.50
  },
  payments: [
    { month: 'Dezembro/2024', dueDate: '2024-12-10', status: 'pendente', value: 756.50, paidDate: null, method: null, barcode: '34191790010104351004791020150008291070026000' },
    { month: 'Novembro/2024', dueDate: '2024-11-10', status: 'pago', value: 756.50, paidDate: '2024-11-08', method: 'PIX', barcode: null },
    { month: 'Outubro/2024', dueDate: '2024-10-10', status: 'pago', value: 756.50, paidDate: '2024-10-09', method: 'Boleto', barcode: null },
    { month: 'Setembro/2024', dueDate: '2024-09-10', status: 'pago', value: 756.50, paidDate: '2024-09-10', method: 'PIX', barcode: null },
    { month: 'Agosto/2024', dueDate: '2024-08-10', status: 'pago', value: 756.50, paidDate: '2024-08-07', method: 'Cartão', barcode: null },
    { month: 'Julho/2024', dueDate: '2024-07-10', status: 'pago', value: 756.50, paidDate: '2024-07-10', method: 'PIX', barcode: null },
  ],
  summary: {
    totalPaid: 3782.50,
    pendingAmount: 756.50,
    nextDueDate: '2024-12-10'
  }
};

type PaymentStatus = 'pago' | 'pendente' | 'vencido';

const statusConfig: Record<PaymentStatus, { label: string; color: string; icon: string }> = {
  pago: { label: 'Pago', color: 'bg-green-100 text-green-800 border-green-200', icon: '✅' },
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: '⏳' },
  vencido: { label: 'Vencido', color: 'bg-red-100 text-red-800 border-red-200', icon: '❌' }
};

export default function Financeiro() {
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [showBarcode, setShowBarcode] = useState(false);
  const navigate = useNavigate();
  
  // Verificar se está em modo de impersonação
  const { isPreviewMode } = useStudentPreview();
  const currentStudent = useCurrentStudent();

  const isPreviewHeader = isPreviewMode && currentStudent;

  // Vercel: gestor financeiro próprio. Aluno vê Minhas Parcelas; staff redireciona para /gestao/financeiro-alunos
  const isVercel = isVercelPortal();
  const role = typeof window !== 'undefined'
    ? normalizeAppRole(localStorage.getItem('role') || localStorage.getItem('userRole') || '')
    : '';
  const isAluno = role === 'aluno';
  useEffect(() => {
    if (isVercel && !isAluno && !isPreviewMode) {
      navigate('/financeiro/alunos', { replace: true });
      return;
    }
    if (!isVercel && !isPreviewMode) {
      window.location.href = CLIPESCOLA_URL;
      return;
    }
  }, [isVercel, isAluno, isPreviewMode, navigate]);

  // Vercel + aluno (ou preview como aluno): mostra Minhas Parcelas
  if (isVercel && (isAluno || isPreviewMode)) {
    return <MinhasParcelasPage />;
  }
  // Enquanto redireciona (admin fora do Vercel), mostrar mensagem
  if (!isPreviewMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <p className="text-gray-600">Redirecionando para o Portal Financeiro (ClipEscola)...</p>
          <p className="text-sm text-gray-500 mt-2">Se não redirecionar, <a href={CLIPESCOLA_URL} className="text-orange-600 underline">clique aqui</a>.</p>
        </div>
      </div>
    );
  }

  // Se está em preview mode, usar dados do aluno atual, senão usar mock
  type FinanceStudentData = { id: string; name: string; course: string; semester: string; status: string };
  const studentData: FinanceStudentData = isPreviewMode && currentStudent
    ? {
        id: currentStudent.id,
        name: currentStudent.name,
        course: 'Curso', // Buscar do curso se necessário
        semester: '2024.1', // Buscar da turma se necessário
        status: currentStudent.status
      }
    : mockFinanceData.student;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-500 to-blue-600 text-white shadow-xl">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                {isPreviewHeader ? '👁️ Portal do Aluno' : '💰 Portal Financeiro'}
              </h1>
              {isPreviewHeader && (
                <div className="text-green-200 text-sm">
                  Visualizando como: <span className="font-semibold text-white">{currentStudent.name}</span> • 
                  Curso: <span className="font-semibold text-white">ADS 2024.1</span>
                </div>
              )}
            </div>
            <button
              onClick={() => navigate(-1)}
              className="bg-white/20 hover:bg-white/30 backdrop-blur-sm px-4 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center gap-2"
            >
              ← Voltar
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Informações do Aluno */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Informações do Aluno</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <span className="text-sm text-gray-500">Nome:</span>
              <p className="font-semibold text-gray-800">{studentData.name}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Matrícula:</span>
              <p className="font-semibold text-gray-800">{studentData.id}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Curso:</span>
              <p className="font-semibold text-gray-800">{studentData.course}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Período:</span>
              <p className="font-semibold text-gray-800">{studentData.semester}</p>
            </div>
          </div>
        </div>

        {/* Resumo Financeiro */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-lg border-2 border-green-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Pago</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(mockFinanceData.summary.totalPaid)}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <span className="text-2xl">💚</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg border-2 border-yellow-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Valor Pendente</p>
                <p className="text-2xl font-bold text-yellow-600">{formatCurrency(mockFinanceData.summary.pendingAmount)}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <span className="text-2xl">⏳</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg border-2 border-blue-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Próximo Vencimento</p>
                <p className="text-xl font-bold text-blue-600">{formatDate(mockFinanceData.summary.nextDueDate)}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <span className="text-2xl">📅</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mensalidade Atual */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Mensalidade</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <span className="text-sm text-gray-500">Valor Base:</span>
              <p className="text-lg font-semibold text-gray-800">{formatCurrency(mockFinanceData.tuition.monthlyValue)}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Desconto:</span>
              <p className="text-lg font-semibold text-green-600">-{(mockFinanceData.tuition.discount * 100).toFixed(0)}%</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Valor Final:</span>
              <p className="text-xl font-bold text-blue-600">{formatCurrency(mockFinanceData.tuition.finalValue)}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Vencimento:</span>
              <p className="text-lg font-semibold text-gray-800">Todo dia {mockFinanceData.tuition.dueDay}</p>
            </div>
          </div>
        </div>

        {/* Histórico de Pagamentos */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Histórico de Pagamentos</h2>
          <div className="space-y-4">
            {mockFinanceData.payments.map((payment, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all duration-200"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-bold text-lg text-gray-800">{payment.month}</h3>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${statusConfig[payment.status as PaymentStatus].color}`}>
                        {statusConfig[payment.status as PaymentStatus].icon} {statusConfig[payment.status as PaymentStatus].label}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Vencimento:</span> {formatDate(payment.dueDate)}
                      </div>
                      <div>
                        <span className="font-medium">Valor:</span> <span className="font-bold text-gray-800">{formatCurrency(payment.value)}</span>
                      </div>
                      {payment.paidDate && (
                        <div>
                          <span className="font-medium">Pago em:</span> {formatDate(payment.paidDate)} ({payment.method})
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    {payment.status === 'pendente' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => setSelectedPayment(payment)}
                          className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105"
                        >
                          💳 Pagar
                        </button>
                        <button
                          onClick={() => {
                            setSelectedPayment(payment);
                            setShowBarcode(true);
                          }}
                          className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-200"
                        >
                          📄 Boleto
                        </button>
                      </div>
                    )}
                    {payment.status === 'pago' && (
                      <button className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-semibold cursor-default">
                        ✅ Pago
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal de Pagamento */}
      {selectedPayment && !showBarcode && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Pagar {selectedPayment.month}</h3>
            <p className="text-gray-600 mb-6">Valor: <span className="font-bold text-green-600">{formatCurrency(selectedPayment.value)}</span></p>
            
            <div className="space-y-3 mb-6">
              <button
                onClick={() => {
                  alert('Redirecionando para PIX...\nCódigo gerado com sucesso!');
                  setSelectedPayment(null);
                }}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white py-3 rounded-lg font-semibold transition-all duration-200"
              >
                🔲 Pagar com PIX
              </button>
              <button
                onClick={() => {
                  alert('Redirecionando para pagamento com cartão...');
                  setSelectedPayment(null);
                }}
                className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white py-3 rounded-lg font-semibold transition-all duration-200"
              >
                💳 Pagar com Cartão
              </button>
              <button
                onClick={() => setShowBarcode(true)}
                className="w-full bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg font-semibold transition-all duration-200"
              >
                📄 Gerar Boleto
              </button>
            </div>

            <button
              onClick={() => setSelectedPayment(null)}
              className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 rounded-lg font-semibold transition-all duration-200"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Modal de Código de Barras */}
      {showBarcode && selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Código de Barras - {selectedPayment.month}</h3>
            
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <p className="text-sm text-gray-600 mb-2">Código de barras:</p>
              <p className="font-mono text-sm bg-white p-2 border rounded break-all">{selectedPayment.barcode}</p>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg mb-6">
              <h4 className="font-semibold text-blue-800 mb-2">Instruções:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Copie o código de barras</li>
                <li>• Acesse seu banco ou aplicativo</li>
                <li>• Cole o código na opção "Pagar Conta"</li>
                <li>• Confirme o pagamento</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(selectedPayment.barcode);
                  alert('Código copiado para a área de transferência!');
                }}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg font-semibold transition-all duration-200"
              >
                📋 Copiar Código
              </button>
              <button
                onClick={() => {
                  setShowBarcode(false);
                  setSelectedPayment(null);
                }}
                className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-2 rounded-lg font-semibold transition-all duration-200"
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
