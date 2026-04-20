// =============================================
// TEMPLATE: DIÁRIO DE CLASSE
// =============================================

import type { DiarioClasseData } from '../types';

interface Props {
  data: DiarioClasseData;
  includeStudentList?: boolean;
}

const MODALITY_LABELS: Record<string, string> = {
  presencial: '🏫 Presencial',
  online: '💻 Online',
  hibrido: '🔗 Híbrido',
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  agendado: { label: 'Agendado', color: 'bg-blue-100 text-blue-700' },
  concluido: { label: 'Concluído', color: 'bg-green-100 text-green-700' },
  cancelado: { label: 'Cancelado', color: 'bg-red-100 text-red-700' },
};

export default function DiarioClasseTemplate({ data, includeStudentList = true }: Props) {
  // Formatar data para exibição
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatTime = (timeStr: string) => {
    return timeStr.slice(0, 5);
  };

  return (
    <div id="diario-classe-template">
      {/* ========== PÁGINA 1: CAPA DO DIÁRIO ========== */}
      <div className="w-[210mm] min-h-[297mm] bg-white p-10 font-sans text-gray-800 relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-indigo-600 pb-6 mb-8">
          <div className="flex items-center gap-4">
            {data.school_logo ? (
              <img src={data.school_logo} alt="Logo" className="w-20 h-20 object-contain" />
            ) : (
              <div className="w-20 h-20 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-3xl">
                📓
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-indigo-800">{data.school_name}</h1>
              {data.school_address && (
                <p className="text-sm text-gray-500">{data.school_address}</p>
              )}
            </div>
          </div>
          <div className="text-right text-sm text-gray-500">
            <p>Emitido em:</p>
            <p className="font-semibold">{data.issue_date}</p>
          </div>
        </div>

        {/* Título Central */}
        <div className="text-center my-16">
          <h2 className="text-4xl font-bold text-indigo-700 tracking-wide mb-4">
            📓 DIÁRIO DE CLASSE
          </h2>
          <div className="w-32 h-1 bg-indigo-600 mx-auto rounded-full" />
        </div>

        {/* Informações da Turma */}
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-8 mb-12 border border-indigo-100">
          <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2">
              <span className="text-xs text-indigo-500 uppercase tracking-wider font-medium">Turma</span>
              <p className="font-bold text-3xl text-indigo-800 mt-1">{data.turma_name}</p>
            </div>
            <div>
              <span className="text-xs text-indigo-500 uppercase tracking-wider font-medium">Curso</span>
              <p className="font-bold text-xl text-gray-800 mt-1">{data.course_name}</p>
            </div>
            <div>
              <span className="text-xs text-indigo-500 uppercase tracking-wider font-medium">Turno</span>
              <p className="font-bold text-xl text-gray-800 mt-1">{data.shift}</p>
            </div>
            <div>
              <span className="text-xs text-indigo-500 uppercase tracking-wider font-medium">Ano Letivo</span>
              <p className="font-bold text-xl text-gray-800 mt-1">{data.year}</p>
            </div>
            <div>
              <span className="text-xs text-indigo-500 uppercase tracking-wider font-medium">Período</span>
              <p className="font-bold text-xl text-gray-800 mt-1">{data.semester}</p>
            </div>
            {data.start_date && data.end_date && (
              <div className="col-span-2">
                <span className="text-xs text-indigo-500 uppercase tracking-wider font-medium">Vigência</span>
                <p className="font-bold text-xl text-gray-800 mt-1">
                  {data.start_date} a {data.end_date}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Resumo */}
        <div className="flex justify-center gap-6 mb-12">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center min-w-[140px] flex flex-col items-center justify-center">
            <span className="text-4xl font-bold text-blue-600">{data.disciplinas.length}</span>
            <p className="text-sm text-blue-600 uppercase mt-2">Disciplinas</p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center min-w-[140px] flex flex-col items-center justify-center">
            <span className="text-4xl font-bold text-green-600">{data.total_aulas}</span>
            <p className="text-sm text-green-600 uppercase mt-2">Aulas Programadas</p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 text-center min-w-[140px] flex flex-col items-center justify-center">
            <span className="text-4xl font-bold text-purple-600">{data.total_students}</span>
            <p className="text-sm text-purple-600 uppercase mt-2">Alunos Matriculados</p>
          </div>
        </div>

        {/* Índice de Disciplinas */}
        <div className="mb-8">
          <h3 className="text-lg font-bold text-indigo-800 mb-4 flex items-center gap-2">
            <span>📚</span> Disciplinas do Diário
          </h3>
          {data.disciplinas.length === 0 ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center">
              <p className="text-amber-700 font-medium">Nenhuma disciplina cadastrada para esta turma</p>
              <p className="text-sm text-amber-600 mt-1">Adicione disciplinas à turma para gerar o diário de classe.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {data.disciplinas.map((disc, idx) => (
                <div key={disc.id} className="flex items-center gap-3 bg-gray-50 rounded-lg px-4 py-3">
                  <span className="w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{disc.name}</p>
                    {disc.teacher_name && (
                      <p className="text-xs text-gray-500">Prof. {disc.teacher_name}</p>
                    )}
                  </div>
                  <span className={`ml-auto text-sm font-medium ${disc.aulas.length > 0 ? 'text-indigo-600' : 'text-gray-400'}`}>
                    {disc.aulas.length} {disc.aulas.length === 1 ? 'aula' : 'aulas'}
                  </span>
                </div>
              ))}
            </div>
          )}
          {data.total_aulas === 0 && data.disciplinas.length > 0 && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
              <p className="text-sm text-blue-700">
                💡 <strong>Dica:</strong> Cadastre aulas na Agenda Escolar associando a esta turma para preencher o diário.
              </p>
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="absolute bottom-8 left-10 right-10 text-xs text-gray-400 flex justify-between border-t border-gray-200 pt-3">
          <span>Diário de Classe - {data.turma_name}</span>
          <span>Página 1</span>
        </div>
      </div>

      {/* ========== PÁGINAS: DETALHAMENTO POR DISCIPLINA ========== */}
      {data.disciplinas.map((disciplina, discIndex) => (
        <div key={disciplina.id} className="w-[210mm] min-h-[297mm] bg-white p-10 font-sans text-gray-800 relative page-break">
          {/* Header da disciplina */}
          <div className="flex items-center justify-between border-b-2 border-indigo-500 pb-4 mb-6">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 bg-indigo-600 text-white rounded-lg flex items-center justify-center text-lg font-bold">
                {discIndex + 1}
              </span>
              <div>
                <h3 className="text-xl font-bold text-indigo-800">{disciplina.name}</h3>
                {disciplina.teacher_name && (
                  <p className="text-sm text-gray-500">Professor(a): {disciplina.teacher_name}</p>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">{data.turma_name}</p>
              <p className="text-xs text-gray-400">{data.course_name}</p>
            </div>
          </div>

          {/* Resumo da disciplina */}
          <div className="flex gap-4 mb-6">
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-6 py-3 text-center">
              <span className="text-2xl font-bold text-indigo-600">{disciplina.aulas.length}</span>
              <p className="text-xs text-indigo-600">Aulas</p>
            </div>
            {disciplina.workload && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg px-6 py-3 text-center">
                <span className="text-2xl font-bold text-purple-600">{disciplina.workload}h</span>
                <p className="text-xs text-purple-600">Carga Horária</p>
              </div>
            )}
          </div>

          {/* Tabela de Aulas */}
          {disciplina.aulas.length > 0 ? (
            <table className="w-full border-collapse text-sm mb-6">
              <thead>
                <tr className="bg-indigo-600 text-white">
                  <th className="border border-indigo-700 p-2 w-8 text-center">#</th>
                  <th className="border border-indigo-700 p-2 text-left">Data</th>
                  <th className="border border-indigo-700 p-2 text-center w-24">Horário</th>
                  <th className="border border-indigo-700 p-2 text-left">Conteúdo / Tema</th>
                  <th className="border border-indigo-700 p-2 text-center w-28">Modalidade</th>
                  <th className="border border-indigo-700 p-2 text-center w-20">Status</th>
                </tr>
              </thead>
              <tbody>
                {disciplina.aulas.map((aula, aulaIdx) => (
                  <tr key={aula.id} className={aulaIdx % 2 === 0 ? 'bg-white' : 'bg-indigo-50'}>
                    <td className="border border-gray-300 p-2 text-center align-middle font-mono text-indigo-600 font-semibold">
                      {aulaIdx + 1}
                    </td>
                    <td className="border border-gray-300 p-2 align-middle">
                      <div className="font-medium">{formatDate(aula.date)}</div>
                    </td>
                    <td className="border border-gray-300 p-2 text-center align-middle font-mono whitespace-nowrap">
                      {formatTime(aula.time_start)} - {formatTime(aula.time_end)}
                    </td>
                    <td className="border border-gray-300 p-2 align-middle">
                      <div className="font-medium">{aula.title || '-'}</div>
                      {aula.description && (
                        <div className="text-xs text-gray-500 mt-1">{aula.description}</div>
                      )}
                      {aula.location && (
                        <div className="text-xs text-gray-400 mt-1">📍 {aula.location}</div>
                      )}
                    </td>
                    <td className="border border-gray-300 p-2 text-center align-middle whitespace-nowrap">
                      <span className="text-xs">
                        {MODALITY_LABELS[aula.modality] || aula.modality}
                      </span>
                    </td>
                    <td className="border border-gray-300 p-2 text-center align-middle">
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_LABELS[aula.status]?.color || 'bg-gray-100 text-gray-600'}`}>
                        {STATUS_LABELS[aula.status]?.label || aula.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-8 text-center mb-6">
              <p className="text-2xl mb-2">📝</p>
              <p className="text-lg font-medium text-amber-700">Nenhuma aula agendada</p>
              <p className="text-sm text-amber-600 mt-2">
                Esta disciplina ainda não possui aulas registradas na Agenda Escolar.
              </p>
              <p className="text-xs text-gray-500 mt-3">
                Para adicionar aulas, acesse: Agenda Escolar → + Novo → Selecione esta turma e disciplina
              </p>
            </div>
          )}

          {/* Espaço para observações */}
          <div className="mb-6">
            <p className="text-xs text-gray-500 uppercase mb-2">Observações:</p>
            <div className="border border-gray-300 rounded p-4 min-h-[60px] bg-gray-50">
              {/* Espaço para anotações manuscritas */}
            </div>
          </div>

          {/* Rodapé */}
          <div className="absolute bottom-8 left-10 right-10 text-xs text-gray-400 flex justify-between border-t border-gray-200 pt-3">
            <span>{disciplina.name} - {data.turma_name}</span>
            <span>Página {discIndex + 2}</span>
          </div>
        </div>
      ))}

      {/* ========== PÁGINA FINAL: LISTA DE ALUNOS (SEPARADA) ========== */}
      {includeStudentList && data.students.length > 0 && (
        <div className="w-[210mm] min-h-[297mm] bg-white p-10 font-sans text-gray-800 relative page-break">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-green-500 pb-4 mb-6">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 bg-green-600 text-white rounded-lg flex items-center justify-center text-lg font-bold">
                👥
              </span>
              <div>
                <h3 className="text-xl font-bold text-green-800">Lista de Alunos Matriculados</h3>
                <p className="text-sm text-gray-500">{data.turma_name} - {data.course_name}</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-3xl font-bold text-green-600">{data.total_students}</span>
              <p className="text-xs text-green-600 uppercase">Alunos</p>
            </div>
          </div>

          {/* Tabela de Alunos */}
          <table className="w-full border-collapse text-sm mb-6">
            <thead>
              <tr className="bg-green-600 text-white">
                <th className="border border-green-700 p-2 w-10 text-center">Nº</th>
                <th className="border border-green-700 p-2 text-left">Nome do Aluno</th>
                <th className="border border-green-700 p-2 text-center w-28">Matrícula</th>
                <th className="border border-green-700 p-2 text-left">E-mail</th>
                <th className="border border-green-700 p-2 text-center w-32">Telefone</th>
                <th className="border border-green-700 p-2 text-center w-20">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.students.map((student, idx) => (
                <tr key={student.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-green-50'}>
                  <td className="border border-gray-300 p-2 text-center font-mono">{idx + 1}</td>
                  <td className="border border-gray-300 p-2 font-medium">{student.name}</td>
                  <td className="border border-gray-300 p-2 text-center font-mono text-xs">{student.matricula || '-'}</td>
                  <td className="border border-gray-300 p-2 text-xs">{student.email || '-'}</td>
                  <td className="border border-gray-300 p-2 text-center font-mono text-xs">{student.phone || '-'}</td>
                  <td className="border border-gray-300 p-2 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      student.status === 'Ativo' || student.status === 'active' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {student.status === 'active' ? 'Ativo' : student.status || '-'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Legenda */}
          <div className="flex gap-4 text-xs text-gray-500 mb-8">
            <span>📋 Total: {data.total_students} alunos</span>
            <span>•</span>
            <span>Turma: {data.turma_name}</span>
            <span>•</span>
            <span>Período: {data.year} - {data.semester}</span>
          </div>

          {/* Assinaturas */}
          <div className="grid grid-cols-2 gap-12 mt-12">
            <div className="text-center">
              <div className="border-t-2 border-gray-400 pt-2 mt-16">
                <p className="font-semibold">Professor(a) Responsável</p>
                <p className="text-sm text-gray-500">Assinatura</p>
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
              <div className="border-t-2 border-gray-400 pt-2 mt-16">
                <p className="font-semibold">{data.coordinator_name || 'Coordenação Pedagógica'}</p>
                <p className="text-sm text-gray-500">{data.school_name}</p>
              </div>
            </div>
          </div>

          {/* Rodapé */}
          <div className="absolute bottom-8 left-10 right-10 text-xs text-gray-400 flex justify-between border-t border-gray-200 pt-3">
            <span>Lista de Alunos - {data.turma_name}</span>
            <span>Página {data.disciplinas.length + 2}</span>
          </div>
        </div>
      )}
    </div>
  );
}
