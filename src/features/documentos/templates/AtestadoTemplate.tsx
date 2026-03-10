// =============================================
// TEMPLATE: ATESTADO DE FREQUÊNCIA
// =============================================

import type { AtestadoFrequenciaData } from '../types';

interface Props {
  data: AtestadoFrequenciaData;
}

export default function AtestadoTemplate({ data }: Props) {
  const getFrequencyStatus = () => {
    if (data.frequency_percentage >= 90) return { label: 'Excelente', color: 'text-green-600' };
    if (data.frequency_percentage >= 75) return { label: 'Regular', color: 'text-blue-600' };
    if (data.frequency_percentage >= 50) return { label: 'Irregular', color: 'text-yellow-600' };
    return { label: 'Crítica', color: 'text-red-600' };
  };

  const frequencyStatus = getFrequencyStatus();

  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-12 font-serif text-gray-800" id="atestado-template">
      {/* Header */}
      <div className="text-center mb-10">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="w-20 h-20 object-contain mx-auto mb-4" />
        ) : (
          <div className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center text-white font-bold text-3xl mx-auto mb-4">
            IS
          </div>
        )}
        <h1 className="text-2xl font-bold uppercase tracking-wider">{data.school_name}</h1>
        {data.school_cnpj && (
          <p className="text-sm text-gray-600 mt-1">CNPJ: {data.school_cnpj}</p>
        )}
      </div>

      {/* Título */}
      <div className="text-center mb-10">
        <h2 className="text-2xl font-bold uppercase tracking-widest border-b-2 border-green-600 pb-3 inline-block px-6">
          Atestado de Frequência
        </h2>
      </div>

      {/* Corpo */}
      <div className="text-justify leading-loose text-lg mb-10 px-4">
        <p className="indent-8 mb-6">
          Atestamos, para os devidos fins, que o(a) aluno(a) <strong>{data.student_name}</strong>
          {data.student_cpf && <>, CPF nº <strong>{data.student_cpf}</strong></>}
          , matrícula nº <strong className="font-mono">{data.matricula}</strong>, está 
          regularmente matriculado(a) nesta instituição e apresenta o seguinte registro 
          de frequência:
        </p>
      </div>

      {/* Card de Frequência */}
      <div className="bg-gradient-to-br from-green-50 to-blue-50 border border-gray-200 rounded-xl p-8 mb-10 mx-4">
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <span className="text-sm text-gray-500 uppercase">Curso:</span>
            <p className="font-semibold text-lg">{data.course_name}</p>
          </div>
          <div>
            <span className="text-sm text-gray-500 uppercase">Turma:</span>
            <p className="font-semibold text-lg">{data.turma_name}</p>
          </div>
          <div>
            <span className="text-sm text-gray-500 uppercase">Período:</span>
            <p className="font-semibold text-lg">{data.period}</p>
          </div>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-3 gap-4 mt-8">
          <div className="bg-white rounded-lg p-4 text-center shadow">
            <div className="text-3xl font-bold text-blue-600">{data.total_classes}</div>
            <div className="text-sm text-gray-500">Aulas Previstas</div>
          </div>
          <div className="bg-white rounded-lg p-4 text-center shadow">
            <div className="text-3xl font-bold text-green-600">{data.attended_classes}</div>
            <div className="text-sm text-gray-500">Aulas Presentes</div>
          </div>
          <div className="bg-white rounded-lg p-4 text-center shadow">
            <div className="text-3xl font-bold text-red-600">{data.total_classes - data.attended_classes}</div>
            <div className="text-sm text-gray-500">Faltas</div>
          </div>
        </div>

        {/* Percentual */}
        <div className="mt-8 text-center">
          <div className="inline-block bg-white rounded-xl p-6 shadow-lg">
            <div className="text-sm text-gray-500 uppercase mb-2">Frequência</div>
            <div className={`text-5xl font-bold ${frequencyStatus.color}`}>
              {data.frequency_percentage}%
            </div>
            <div className={`text-sm font-medium mt-1 ${frequencyStatus.color}`}>
              {frequencyStatus.label}
            </div>
          </div>
        </div>

        {/* Barra de progresso */}
        <div className="mt-6 px-4">
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all ${
                data.frequency_percentage >= 75 ? 'bg-green-500' : 
                data.frequency_percentage >= 50 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${data.frequency_percentage}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0%</span>
            <span className="text-green-600 font-semibold">75% (mínimo)</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      {/* Observação */}
      <div className="px-4 mb-10">
        <p className="text-sm text-gray-600 italic">
          * A frequência mínima exigida para aprovação é de 75% (setenta e cinco por cento) 
          das aulas ministradas, conforme legislação vigente.
        </p>
      </div>

      {/* Local e Data */}
      <div className="text-center mb-16 text-lg">
        <p>{data.issue_location ? `${data.issue_location}, ` : ''}{data.issue_date}</p>
      </div>

      {/* Assinatura */}
      <div className="flex justify-center mt-12">
        <div className="text-center">
          {data.coordinator_signature_url ? (
            <div className="w-72">
              <img src={data.coordinator_signature_url} alt="Assinatura" className="h-14 w-auto mx-auto object-contain" />
              <p className="font-semibold text-lg mt-2">{data.coordinator_name || 'Coordenação Pedagógica'}</p>
              <p className="text-sm text-gray-600">Coordenador(a)</p>
            </div>
          ) : (
            <div className="w-72 border-t-2 border-gray-800 pt-3">
              <p className="font-semibold text-lg">{data.coordinator_name || 'Coordenação Pedagógica'}</p>
              <p className="text-sm text-gray-600">Coordenador(a)</p>
            </div>
          )}
        </div>
      </div>

      {/* Rodapé */}
      <div className="mt-16 pt-4 border-t border-gray-300 text-center text-xs text-gray-500">
        <p>Documento gerado eletronicamente{data.issue_location ? ` em ${data.issue_location}` : ''}, {data.issue_date}</p>
        <p>Este atestado é válido mediante carimbo e assinatura da instituição.</p>
      </div>
    </div>
  );
}
