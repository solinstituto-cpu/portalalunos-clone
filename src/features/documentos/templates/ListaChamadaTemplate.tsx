// =============================================
// TEMPLATE: REGISTRO DE PRESENÇA / LISTA DE CHAMADA
// =============================================

import type { ListaChamadaData } from '../types';

interface Props {
  data: ListaChamadaData;
}

export default function ListaChamadaTemplate({ data }: Props) {
  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-8 font-sans text-gray-800" id="lista-chamada-template">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-gray-300 pb-4 mb-6">
        <div className="flex items-center gap-4">
          {data.school_logo ? (
            <img src={data.school_logo} alt="Logo" className="w-16 h-16 object-contain" />
          ) : (
            <div className="w-16 h-16 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-2xl">
              📋
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{data.school_name}</h1>
            <p className="text-sm text-gray-600">Lista de Presença / Chamada</p>
          </div>
        </div>
        <div className="text-right text-sm">
          <p><strong>Data:</strong> {data.date}</p>
          <p><strong>Horário:</strong> {data.time_start} - {data.time_end}</p>
        </div>
      </div>

      {/* Informações da Aula */}
      <div className="grid grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded-lg">
        <div>
          <span className="text-xs text-gray-500 uppercase">Curso:</span>
          <p className="font-semibold">{data.course_name}</p>
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase">Turma:</span>
          <p className="font-semibold">{data.turma_name}</p>
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase">Disciplina:</span>
          <p className="font-semibold">{data.disciplina_name}</p>
        </div>
        <div>
          <span className="text-xs text-gray-500 uppercase">Professor(a):</span>
          <p className="font-semibold">{data.professor_name}</p>
        </div>
        {data.room_name && (
          <div>
            <span className="text-xs text-gray-500 uppercase">Sala:</span>
            <p className="font-semibold">{data.room_name}</p>
          </div>
        )}
        {data.lesson_subject && (
          <div className="col-span-2">
            <span className="text-xs text-gray-500 uppercase">Conteúdo/Tema:</span>
            <p className="font-semibold">{data.lesson_subject}</p>
          </div>
        )}
      </div>

      {/* Tabela de Alunos */}
      <div className="mb-6">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-blue-600 text-white">
              <th className="border border-blue-700 p-2 w-10 text-center">Nº</th>
              <th className="border border-blue-700 p-2 text-left">Nome do Aluno</th>
              <th className="border border-blue-700 p-2 w-28 text-center">Matrícula</th>
              <th className="border border-blue-700 p-2 w-20 text-center">Presente</th>
              <th className="border border-blue-700 p-2 w-20 text-center">Falta</th>
              <th className="border border-blue-700 p-2 flex-1 text-center">Assinatura</th>
            </tr>
          </thead>
          <tbody>
            {data.students.map((student, index) => (
              <tr key={student.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="border border-gray-300 p-2 text-center font-mono">{index + 1}</td>
                <td className="border border-gray-300 p-2 font-medium">{student.name}</td>
                <td className="border border-gray-300 p-2 text-center font-mono text-xs">{student.matricula || '-'}</td>
                <td className="border border-gray-300 p-2 text-center">
                  <div className="w-5 h-5 border-2 border-gray-400 mx-auto rounded" />
                </td>
                <td className="border border-gray-300 p-2 text-center">
                  <div className="w-5 h-5 border-2 border-gray-400 mx-auto rounded" />
                </td>
                <td className="border border-gray-300 p-2 h-10">
                  {/* Espaço para assinatura manuscrita */}
                </td>
              </tr>
            ))}
            {/* Linhas extras vazias para adições manuais */}
            {Array.from({ length: 3 }).map((_, i) => (
              <tr key={`extra-${i}`} className="bg-gray-50">
                <td className="border border-gray-300 p-2 text-center font-mono text-gray-400">{data.students.length + i + 1}</td>
                <td className="border border-gray-300 p-2 h-10"></td>
                <td className="border border-gray-300 p-2"></td>
                <td className="border border-gray-300 p-2 text-center">
                  <div className="w-5 h-5 border-2 border-gray-400 mx-auto rounded" />
                </td>
                <td className="border border-gray-300 p-2 text-center">
                  <div className="w-5 h-5 border-2 border-gray-400 mx-auto rounded" />
                </td>
                <td className="border border-gray-300 p-2 h-10"></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-4 gap-4 mb-8 text-sm">
        <div className="bg-green-50 border border-green-200 p-3 rounded text-center">
          <span className="text-xs text-green-600 uppercase">Total Alunos</span>
          <p className="font-bold text-xl text-green-700">{data.total_students}</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 p-3 rounded text-center">
          <span className="text-xs text-blue-600 uppercase">Presentes</span>
          <p className="font-bold text-xl text-blue-700">___</p>
        </div>
        <div className="bg-red-50 border border-red-200 p-3 rounded text-center">
          <span className="text-xs text-red-600 uppercase">Faltas</span>
          <p className="font-bold text-xl text-red-700">___</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 p-3 rounded text-center">
          <span className="text-xs text-yellow-600 uppercase">% Presença</span>
          <p className="font-bold text-xl text-yellow-700">___</p>
        </div>
      </div>

      {/* Observações */}
      <div className="mb-8">
        <p className="text-xs text-gray-500 uppercase mb-2">Observações:</p>
        <div className="border border-gray-300 rounded p-4 min-h-[80px] bg-gray-50">
          {/* Espaço para observações manuscritas */}
        </div>
      </div>

      {/* Assinaturas */}
      <div className="grid grid-cols-2 gap-8">
        <div className="text-center">
          <div className="border-t-2 border-gray-400 pt-2 mt-12">
            <p className="font-semibold">{data.professor_name}</p>
            <p className="text-sm text-gray-600">Professor(a) Responsável</p>
          </div>
        </div>
        <div className="text-center">
          {data.coordinator_signature_url ? (
            <div className="h-14 flex items-end justify-center mb-2">
              <img
                src={data.coordinator_signature_url}
                alt="Assinatura da Coordenação"
                className="max-h-12 w-auto object-contain"
              />
            </div>
          ) : null}
          <div className="border-t-2 border-gray-400 pt-2 mt-12">
            <p className="font-semibold">{data.coordinator_name || 'Coordenação Pedagógica'}</p>
            <p className="text-sm text-gray-600">{data.school_name}</p>
          </div>
        </div>
      </div>

      {/* Rodapé */}
      <div className="absolute bottom-6 left-8 right-8 text-xs text-gray-400 flex justify-between">
        <span>Documento gerado em {data.date}</span>
        <span>Página 1/1</span>
      </div>
    </div>
  );
}
