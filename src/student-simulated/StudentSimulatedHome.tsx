import { useStudentPreview } from '../contexts/StudentPreviewContext';

export default function StudentSimulatedHome() {
  const { currentStudent, previewCourse, previewTurma, previewDisciplinas } = useStudentPreview();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Bem-vindo ao Portal do Aluno
        </h1>
        <p className="text-gray-600">
          Visualização simulada da experiência do aluno
        </p>
      </div>

      {/* Cards de informações */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Info do Aluno */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Suas Informações
          </h3>
          <div className="space-y-2">
            <div>
              <span className="text-sm text-gray-500">Nome:</span>
              <div className="font-medium">{currentStudent?.name}</div>
            </div>
            <div>
              <span className="text-sm text-gray-500">Email:</span>
              <div className="font-medium">{currentStudent?.email}</div>
            </div>
            <div>
              <span className="text-sm text-gray-500">Status:</span>
              <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                {currentStudent?.status}
              </span>
            </div>
          </div>
        </div>

        {/* Info do Curso */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Seu Curso
          </h3>
          <div className="space-y-2">
            <div>
              <span className="text-sm text-gray-500">Curso:</span>
              <div className="font-medium">{previewCourse?.name}</div>
            </div>
            {previewCourse?.description && (
              <div>
                <span className="text-sm text-gray-500">Descrição:</span>
                <div className="text-sm">{previewCourse.description}</div>
              </div>
            )}
            <div>
              <span className="text-sm text-gray-500">Carga Horária:</span>
              <div className="font-medium">{previewCourse?.duration || 'N/A'}h</div>
            </div>
          </div>
        </div>

        {/* Info da Turma */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Sua Turma
          </h3>
          <div className="space-y-2">
            <div>
              <span className="text-sm text-gray-500">Turma:</span>
              <div className="font-medium">{previewTurma?.name}</div>
            </div>
            {previewTurma?.schedule && (
              <div>
                <span className="text-sm text-gray-500">Horário:</span>
                <div className="text-sm">{previewTurma.schedule}</div>
              </div>
            )}
            <div>
              <span className="text-sm text-gray-500">Colegas:</span>
              <div className="font-medium">{previewTurma?.studentIds.length || 0} aluno(s)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Disciplinas */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Suas Disciplinas
          </h3>
        </div>
        <div className="p-6">
          {previewDisciplinas.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Nenhuma disciplina encontrada para este curso
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {previewDisciplinas.map((disciplina) => (
                <div key={disciplina.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="font-medium text-gray-900">{disciplina.name}</div>
                  {disciplina.description && (
                    <div className="text-sm text-gray-600 mt-1">{disciplina.description}</div>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-blue-600">
                      {disciplina.hours || 'N/A'}h
                    </span>
                    <span className="text-xs text-gray-500">
                      {disciplina.semester}º semestre
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Aviso de simulação */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">
              Modo de Visualização Ativa
            </h3>
            <div className="mt-2 text-sm text-yellow-700">
              <p>
                Você está visualizando o sistema como um aluno. Esta é uma simulação - nenhuma ação real é executada. 
                Os dados mostrados são baseados no curso e turma selecionados.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
