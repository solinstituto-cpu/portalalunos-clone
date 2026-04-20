// =============================================
// TEMPLATE: PLANO DE ESTUDOS DO ALUNO
// =============================================

import type { PlanoEstudosData } from '../types';

interface Props {
  data: PlanoEstudosData;
}

export default function PlanoEstudosTemplate({ data }: Props) {
  // Calcula o progresso geral
  const completedDisciplinas = data.disciplinas.filter(d => d.status === 'concluida').length;
  const progressPercent = data.disciplinas.length > 0 
    ? Math.round((completedDisciplinas / data.disciplinas.length) * 100) 
    : 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'concluida':
        return <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">✓ Concluída</span>;
      case 'em_andamento':
        return <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">► Em Andamento</span>;
      case 'pendente':
        return <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">○ Pendente</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">{status}</span>;
    }
  };

  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-8 font-sans text-gray-800" id="plano-estudos-template">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-purple-500 pb-4 mb-6">
        <div className="flex items-center gap-4">
          {data.school_logo ? (
            <img src={data.school_logo} alt="Logo" className="w-16 h-16 object-contain" />
          ) : (
            <div className="w-16 h-16 bg-purple-600 rounded flex items-center justify-center text-white font-bold text-2xl">
              📚
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{data.school_name}</h1>
            <p className="text-sm text-gray-600">Plano de Estudos Individual</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">Emitido em:</p>
          <p className="font-semibold">{data.issue_date}</p>
        </div>
      </div>

      {/* Dados do Aluno */}
      <div className="bg-purple-50 rounded-lg p-4 mb-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <span className="text-xs text-purple-600 uppercase">Aluno(a):</span>
            <p className="font-bold text-xl text-purple-800">{data.student_name}</p>
          </div>
          <div>
            <span className="text-xs text-purple-600 uppercase">Curso:</span>
            <p className="font-semibold">{data.course_name}</p>
          </div>
          <div>
            <span className="text-xs text-purple-600 uppercase">Turma:</span>
            <p className="font-semibold">{data.turma_name}</p>
          </div>
          {data.matricula && (
            <div>
              <span className="text-xs text-purple-600 uppercase">Matrícula:</span>
              <p className="font-semibold font-mono">{data.matricula}</p>
            </div>
          )}
          <div>
            <span className="text-xs text-purple-600 uppercase">Carga Horária Total:</span>
            <p className="font-semibold">{data.total_workload}h</p>
          </div>
        </div>
      </div>

      {/* Barra de Progresso */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium">Progresso do Curso</span>
          <span className="text-sm font-bold text-purple-600">{progressPercent}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div 
            className="bg-purple-600 h-4 rounded-full transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>{completedDisciplinas} de {data.disciplinas.length} disciplinas concluídas</span>
          <span>{data.completed_workload}h de {data.total_workload}h</span>
        </div>
      </div>

      {/* Lista de Disciplinas */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-3 text-purple-800 border-b border-purple-200 pb-2">
          📋 Grade Curricular
        </h3>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-purple-600 text-white">
              <th className="border border-purple-700 p-2 w-10 text-center">#</th>
              <th className="border border-purple-700 p-2 text-left">Disciplina</th>
              <th className="border border-purple-700 p-2 w-20 text-center">CH</th>
              <th className="border border-purple-700 p-2 w-20 text-center">Nota</th>
              <th className="border border-purple-700 p-2 w-20 text-center">Freq.</th>
              <th className="border border-purple-700 p-2 w-28 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.disciplinas.map((disciplina, index) => (
              <tr key={disciplina.id} className={index % 2 === 0 ? 'bg-white' : 'bg-purple-50'}>
                <td className="border border-gray-300 p-2 text-center font-mono">{index + 1}</td>
                <td className="border border-gray-300 p-2 font-medium">{disciplina.name}</td>
                <td className="border border-gray-300 p-2 text-center">{disciplina.workload}h</td>
                <td className="border border-gray-300 p-2 text-center font-mono">
                  {disciplina.grade !== undefined ? disciplina.grade.toFixed(1) : '-'}
                </td>
                <td className="border border-gray-300 p-2 text-center font-mono">
                  {disciplina.frequency !== undefined ? `${disciplina.frequency}%` : '-'}
                </td>
                <td className="border border-gray-300 p-2 text-center">
                  {getStatusBadge(disciplina.status)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legenda de Status */}
      <div className="flex gap-6 justify-center mb-6 text-xs">
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full">✓</span>
          <span>Concluída</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full">►</span>
          <span>Em Andamento</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full">○</span>
          <span>Pendente</span>
        </div>
      </div>

      {/* Observações do Plano */}
      {data.observations && (
        <div className="mb-6">
          <h3 className="text-sm font-bold mb-2 text-purple-800">Observações:</h3>
          <div className="bg-gray-50 border border-gray-200 rounded p-3 text-sm">
            {data.observations}
          </div>
        </div>
      )}

      {/* Assinatura */}
      <div className="mt-8 pt-4">
        <div className="text-center w-64 mx-auto">
          {data.coordinator_signature_url ? (
            <div className="h-14 flex items-end justify-center mb-2">
              <img
                src={data.coordinator_signature_url}
                alt="Assinatura da Coordenação"
                className="max-h-12 w-auto object-contain"
              />
            </div>
          ) : null}
          <div className="border-t-2 border-gray-400 pt-2 mt-8">
            <p className="font-semibold">{data.coordinator_name || 'Coordenação Pedagógica'}</p>
            <p className="text-sm text-gray-600">{data.school_name}</p>
          </div>
        </div>
      </div>

      {/* Rodapé */}
      <div className="absolute bottom-6 left-8 right-8 text-xs text-gray-400 flex justify-between border-t border-gray-200 pt-2">
        <span>Plano de Estudos - {data.student_name}</span>
        <span>Documento gerado em {data.issue_date}</span>
      </div>
    </div>
  );
}
