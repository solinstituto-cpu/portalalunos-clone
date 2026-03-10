// =============================================
// TEMPLATE: GRADE DO CURSO
// =============================================

import type { GradeCursoData } from '../types';

interface Props {
  data: GradeCursoData;
}

export default function GradeCursoTemplate({ data }: Props) {
  const needsSecondPage = data.disciplinas.length > 6;

  return (
    <div id="grade-curso-template">
      {/* ========== PÁGINA 1: GRADE CURRICULAR ========== */}
      <div className="w-[210mm] min-h-[297mm] bg-white p-10 font-sans text-gray-800 relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-amber-500 pb-4 mb-6">
          <div className="flex items-center gap-4">
            {data.school_logo ? (
              <img src={data.school_logo} alt="Logo" className="w-16 h-16 object-contain" />
            ) : (
              <div className="w-16 h-16 bg-amber-600 rounded flex items-center justify-center text-white font-bold text-2xl">
                📘
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold">{data.school_name}</h1>
              <p className="text-sm text-gray-600">Grade Curricular do Curso</p>
            </div>
          </div>
          <div className="text-right text-sm text-gray-500">
            <p>Emitido em: {data.issue_date}</p>
          </div>
        </div>

        {/* Título do Curso */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-amber-700 mb-2">{data.course_name}</h2>
          {data.course_description && (
            <p className="text-gray-600 max-w-2xl mx-auto text-sm leading-relaxed">
              {data.course_description}
            </p>
          )}
        </div>

        {/* Informações Gerais do Curso */}
        <div className="bg-amber-50 rounded-lg p-4 mb-6">
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <span className="text-xs text-amber-600 uppercase block">Carga Horária Total</span>
              <p className="font-bold text-2xl text-amber-800">{data.total_workload}h</p>
            </div>
            <div>
              <span className="text-xs text-amber-600 uppercase block">Disciplinas</span>
              <p className="font-bold text-2xl text-amber-800">{data.total_disciplinas}</p>
            </div>
            {data.duration && (
              <div>
                <span className="text-xs text-amber-600 uppercase block">Duração</span>
                <p className="font-bold text-2xl text-amber-800">{data.duration}</p>
              </div>
            )}
            {data.modality && (
              <div>
                <span className="text-xs text-amber-600 uppercase block">Modalidade</span>
                <p className="font-bold text-lg text-amber-800">{data.modality}</p>
              </div>
            )}
          </div>
        </div>

        {/* Grade de Disciplinas */}
        <div className="mb-6">
          <h3 className="text-lg font-bold mb-3 text-amber-800 border-b border-amber-200 pb-2 flex items-center gap-2">
            <span>📚</span> Grade Curricular
          </h3>
          
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-amber-600 text-white">
                <th className="border border-amber-700 p-2 w-10 text-center">#</th>
                <th className="border border-amber-700 p-2 text-left">Disciplina</th>
                <th className="border border-amber-700 p-2 w-16 text-center">CH</th>
                <th className="border border-amber-700 p-2 text-left">Descrição / Ementa</th>
              </tr>
            </thead>
            <tbody>
              {data.disciplinas.map((disciplina, index) => (
                <tr key={disciplina.id} className={index % 2 === 0 ? 'bg-white' : 'bg-amber-50'}>
                  <td className="border border-gray-300 p-2 text-center font-mono text-amber-600 font-semibold">
                    {String(index + 1).padStart(2, '0')}
                  </td>
                  <td className="border border-gray-300 p-2">
                    <div className="font-semibold text-gray-800">{disciplina.name}</div>
                    {disciplina.professor_name && (
                      <div className="text-xs text-gray-500 mt-1">Prof. {disciplina.professor_name}</div>
                    )}
                  </td>
                  <td className="border border-gray-300 p-2 text-center font-mono font-semibold">
                    {disciplina.workload}h
                  </td>
                  <td className="border border-gray-300 p-2 text-xs text-gray-600">
                    {disciplina.description || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-amber-100 font-semibold">
                <td colSpan={2} className="border border-amber-300 p-2 text-right">
                  Total de Carga Horária:
                </td>
                <td className="border border-amber-300 p-2 text-center font-mono">
                  {data.total_workload}h
                </td>
                <td className="border border-amber-300 p-2 text-xs text-gray-600">
                  {data.total_disciplinas} disciplinas
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Distribuição - só mostra na página 1 se couber */}
        {!needsSecondPage && (
          <>
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-3 text-amber-800">Distribuição de Carga Horária:</h3>
              <div className="space-y-3">
                {data.disciplinas.map((disciplina) => {
                  const percentage = data.total_workload > 0 
                    ? Math.round((disciplina.workload / data.total_workload) * 100) 
                    : 0;
                  return (
                    <div key={disciplina.id} className="text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-gray-700 font-medium">{disciplina.name}</span>
                        <span className="text-gray-500">{disciplina.workload}h ({percentage}%)</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div 
                          className="bg-amber-500 h-3 rounded-full transition-all"
                          style={{ width: `${Math.max(percentage, 5)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Selo de Aprovação */}
            <div className="flex justify-center mt-8">
              <div className="text-center px-8 py-4 border-2 border-amber-500 rounded-lg bg-amber-50">
                <p className="text-xs text-amber-600 uppercase tracking-wider mb-1">Curso Aprovado</p>
                <p className="font-bold text-amber-800">{data.school_name}</p>
              </div>
            </div>
          </>
        )}

        {/* Rodapé Página 1 */}
        <div className="absolute bottom-8 left-10 right-10 text-xs text-gray-400 flex justify-between border-t border-gray-200 pt-2">
          <span>Grade Curricular - {data.course_name}</span>
          <span>Página 1{needsSecondPage ? ' de 2' : ''}</span>
        </div>
      </div>

      {/* ========== PÁGINA 2: DISTRIBUIÇÃO (quando necessário) ========== */}
      {needsSecondPage && (
        <div className="w-[210mm] min-h-[297mm] bg-white p-10 font-sans text-gray-800 relative page-break">
          {/* Mini Header */}
          <div className="flex items-center justify-between border-b-2 border-amber-500 pb-4 mb-8">
            <div className="flex items-center gap-3">
              {data.school_logo ? (
                <img src={data.school_logo} alt="Logo" className="w-12 h-12 object-contain" />
              ) : (
                <div className="w-12 h-12 bg-amber-600 rounded flex items-center justify-center text-white font-bold text-xl">
                  📘
                </div>
              )}
              <div>
                <h1 className="text-lg font-bold">{data.school_name}</h1>
                <p className="text-sm text-gray-600">{data.course_name}</p>
              </div>
            </div>
            <div className="text-right text-sm text-gray-500">
              <p>Distribuição de Carga Horária</p>
            </div>
          </div>

          {/* Distribuição de Carga Horária (Visual) */}
          <div className="mb-8">
            <h3 className="text-lg font-bold mb-4 text-amber-800 flex items-center gap-2">
              <span>📊</span> Distribuição de Carga Horária
            </h3>
            <div className="space-y-4">
              {data.disciplinas.map((disciplina) => {
                const percentage = data.total_workload > 0 
                  ? Math.round((disciplina.workload / data.total_workload) * 100) 
                  : 0;
                return (
                  <div key={disciplina.id} className="text-sm">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-gray-700 font-medium">{disciplina.name}</span>
                      <span className="text-gray-500">{disciplina.workload}h ({percentage}%)</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4">
                      <div 
                        className="bg-amber-500 h-4 rounded-full transition-all"
                        style={{ width: `${Math.max(percentage, 5)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Requisitos / Pré-requisitos (se houver) */}
          {data.requirements && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2 text-amber-800">Requisitos para Matrícula:</h3>
              <div className="bg-gray-50 border border-gray-200 rounded p-3 text-sm">
                {data.requirements}
              </div>
            </div>
          )}

          {/* Observações */}
          {data.observations && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2 text-amber-800">Observações:</h3>
              <div className="bg-gray-50 border border-gray-200 rounded p-3 text-sm">
                {data.observations}
              </div>
            </div>
          )}

          {/* Selo de Aprovação */}
          <div className="flex justify-center mt-12">
            <div className="text-center px-8 py-4 border-2 border-amber-500 rounded-lg bg-amber-50">
              <p className="text-xs text-amber-600 uppercase tracking-wider mb-1">Curso Aprovado</p>
              <p className="font-bold text-amber-800">{data.school_name}</p>
            </div>
          </div>

          {/* Rodapé Página 2 */}
          <div className="absolute bottom-8 left-10 right-10 text-xs text-gray-400 flex justify-between border-t border-gray-200 pt-2">
            <span>Grade Curricular - {data.course_name}</span>
            <span>Página 2 de 2</span>
          </div>
        </div>
      )}
    </div>
  );
}
