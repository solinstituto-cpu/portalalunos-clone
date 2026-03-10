// =============================================
// TEMPLATE: HISTÓRICO ESCOLAR
// =============================================

import type { HistoricoData } from '../types';

interface Props {
  data: HistoricoData;
}

export default function HistoricoTemplate({ data }: Props) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'aprovado': return 'text-green-700';
      case 'reprovado': return 'text-red-700';
      default: return 'text-blue-700';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'aprovado': return 'AP';
      case 'reprovado': return 'RP';
      default: return 'CR';
    }
  };

  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-8 font-serif text-gray-800" id="historico-template">
      {/* Header Formal */}
      <div className="text-center mb-8 pb-4 border-b-2 border-gray-800">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="w-20 h-20 object-contain mx-auto mb-2" />
        ) : (
          <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center text-white font-bold text-3xl mx-auto mb-2">
            IS
          </div>
        )}
        <h1 className="text-2xl font-bold uppercase tracking-wider">{data.school_name}</h1>
        {data.school_cnpj && (
          <p className="text-sm text-gray-600">CNPJ: {data.school_cnpj}</p>
        )}
        {data.school_address && (
          <p className="text-sm text-gray-600">{data.school_address}</p>
        )}
        <h2 className="text-xl font-bold mt-4 uppercase tracking-widest text-gray-700">
          Histórico Escolar
        </h2>
      </div>

      {/* Dados do Aluno */}
      <div className="mb-6">
        <h3 className="text-sm font-bold uppercase text-gray-500 mb-3 border-b border-gray-300 pb-1">
          Identificação do Aluno
        </h3>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <div className="flex">
            <span className="font-semibold w-32">Nome:</span>
            <span>{data.student_name}</span>
          </div>
          <div className="flex">
            <span className="font-semibold w-32">Matrícula:</span>
            <span className="font-mono">{data.matricula}</span>
          </div>
          {data.student_cpf && (
            <div className="flex">
              <span className="font-semibold w-32">CPF:</span>
              <span>{data.student_cpf}</span>
            </div>
          )}
          {data.student_rg && (
            <div className="flex">
              <span className="font-semibold w-32">RG:</span>
              <span>{data.student_rg}</span>
            </div>
          )}
          {data.student_birth_date && (
            <div className="flex">
              <span className="font-semibold w-32">Data de Nasc.:</span>
              <span>{new Date(data.student_birth_date).toLocaleDateString('pt-BR')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Dados do Curso */}
      <div className="mb-6">
        <h3 className="text-sm font-bold uppercase text-gray-500 mb-3 border-b border-gray-300 pb-1">
          Curso
        </h3>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <div className="flex">
            <span className="font-semibold w-32">Curso:</span>
            <span>{data.course_name}</span>
          </div>
          {data.course_duration && (
            <div className="flex">
              <span className="font-semibold w-32">Duração:</span>
              <span>{data.course_duration}</span>
            </div>
          )}
        </div>
      </div>

      {/* Histórico de Disciplinas */}
      <div className="mb-6">
        <h3 className="text-sm font-bold uppercase text-gray-500 mb-3 border-b border-gray-300 pb-1">
          Componentes Curriculares
        </h3>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-400 px-3 py-2 text-left">Disciplina</th>
              <th className="border border-gray-400 px-2 py-2 text-center w-20">C.H.</th>
              <th className="border border-gray-400 px-2 py-2 text-center w-16">Nota</th>
              <th className="border border-gray-400 px-2 py-2 text-center w-16">Freq.</th>
              <th className="border border-gray-400 px-2 py-2 text-center w-16">Sit.</th>
              <th className="border border-gray-400 px-2 py-2 text-center w-20">Período</th>
            </tr>
          </thead>
          <tbody>
            {data.disciplinas.map((disc, index) => (
              <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="border border-gray-400 px-3 py-2">{disc.name}</td>
                <td className="border border-gray-400 px-2 py-2 text-center">{disc.workload}h</td>
                <td className="border border-gray-400 px-2 py-2 text-center font-semibold">
                  {disc.grade.toFixed(1)}
                </td>
                <td className="border border-gray-400 px-2 py-2 text-center">{disc.frequency}%</td>
                <td className={`border border-gray-400 px-2 py-2 text-center font-bold ${getStatusColor(disc.status)}`}>
                  {getStatusLabel(disc.status)}
                </td>
                <td className="border border-gray-400 px-2 py-2 text-center">{disc.period}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-200 font-semibold">
              <td className="border border-gray-400 px-3 py-2">TOTAL</td>
              <td className="border border-gray-400 px-2 py-2 text-center">{data.total_workload}h</td>
              <td className="border border-gray-400 px-2 py-2 text-center">{data.average_grade.toFixed(1)}</td>
              <td className="border border-gray-400 px-2 py-2 text-center" colSpan={3}></td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Legenda */}
      <div className="mb-8 text-xs text-gray-600">
        <span className="font-semibold">Legenda:</span>
        {' '}C.H. = Carga Horária | Freq. = Frequência | Sit. = Situação |{' '}
        <span className="text-green-700 font-semibold">AP</span> = Aprovado |{' '}
        <span className="text-red-700 font-semibold">RP</span> = Reprovado |{' '}
        <span className="text-blue-700 font-semibold">CR</span> = Cursando
      </div>

      {/* Observações */}
      <div className="mb-8 p-4 bg-gray-50 border border-gray-300 rounded text-sm">
        <h4 className="font-semibold mb-2">Observações:</h4>
        <p className="text-gray-600">
          Este documento tem validade quando acompanhado de carimbo e assinatura da instituição.
          Nota mínima para aprovação: {data.min_average_approval ?? 7.0}. Frequência mínima: {data.min_frequency_approval ?? 75}%.
        </p>
      </div>

      {/* Assinaturas */}
      <div className="mt-12 pt-8">
        <div className="text-center mb-4">
          <p className="text-sm text-gray-600">
            {data.issue_location || data.school_address?.split(',')[1]?.trim() || 'Local'}, {data.issue_date}
          </p>
        </div>
        <div className="flex justify-around mt-12">
          <div className="text-center">
            {data.director_signature_url ? (
              <div className="w-56">
                <img src={data.director_signature_url} alt="Assinatura Direção" className="h-12 w-auto mx-auto object-contain" />
                <p className="text-sm font-semibold mt-1">{data.director_name || 'Diretor(a)'}</p>
                <p className="text-xs text-gray-500">Direção</p>
              </div>
            ) : (
              <div className="w-56 border-t-2 border-gray-800 pt-2">
                <p className="text-sm font-semibold">{data.director_name || 'Diretor(a)'}</p>
                <p className="text-xs text-gray-500">Direção</p>
              </div>
            )}
          </div>
          <div className="text-center">
            <div className="w-56 border-t-2 border-gray-800 pt-2">
              <p className="text-sm font-semibold">Secretaria Acadêmica</p>
              <p className="text-xs text-gray-500">Carimbo e Assinatura</p>
            </div>
          </div>
        </div>
      </div>

      {/* Rodapé */}
      <div className="mt-8 pt-4 border-t border-gray-300 text-center text-xs text-gray-500">
        <p>Documento gerado eletronicamente pelo sistema acadêmico{data.issue_location ? ` em ${data.issue_location}` : ''}, {data.issue_date}</p>
      </div>
    </div>
  );
}
