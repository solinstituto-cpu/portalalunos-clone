import { useState, useEffect } from 'react';
import { getMaterials, getTurmas, getDisciplinas, type MaterialItem } from '../lib/storage';
import { useStudentPreview } from '../contexts/StudentPreviewContext';

export default function StudentSimulatedMaterials() {
  console.log('🎯 COMPONENTE StudentSimulatedMaterials CARREGADO! 🎯');
  console.log('🔥 Se você está vendo esta mensagem, o componente correto foi chamado!');
  
  const { previewCourse, previewTurma, currentStudent } = useStudentPreview();
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [selectedDisciplina, setSelectedDisciplina] = useState<string>('all');
  const [studentDisciplinas, setStudentDisciplinas] = useState<any[]>([]);

  useEffect(() => {
    loadStudentMaterials();
  }, [currentStudent, previewTurma]);

  const loadStudentMaterials = () => {
    console.log('=== DEBUG StudentSimulatedMaterials ===');
    console.log('currentStudent:', currentStudent);
    console.log('previewTurma:', previewTurma);
    console.log('previewCourse:', previewCourse);
    
    if (!currentStudent || !previewTurma) {
      console.log('Dados insuficientes - currentStudent ou previewTurma não encontrados');
      setMaterials([]);
      setStudentDisciplinas([]);
      return;
    }

    // Buscar todas as turmas do aluno para pegar as disciplinas
    const allTurmas = getTurmas();
    const allDisciplinas = getDisciplinas();
    
    console.log('allTurmas:', allTurmas);
    console.log('allDisciplinas:', allDisciplinas);
    
    // Buscar turmas onde o aluno está matriculado
    const studentTurmas = allTurmas.filter(turma => turma.courseId === currentStudent.courseId);
    console.log('studentTurmas:', studentTurmas);
    
    // Buscar disciplinas das turmas do aluno
    const disciplinasIds = studentTurmas.map(turma => turma.disciplinaId);
    const studentDiscList = allDisciplinas.filter(disc => disciplinasIds.includes(disc.id));
    console.log('disciplinasIds:', disciplinasIds);
    console.log('studentDiscList:', studentDiscList);
    
    setStudentDisciplinas(studentDiscList);

    // Buscar materiais relacionados às turmas e disciplinas do aluno
    const allMaterials = getMaterials();
    console.log('allMaterials:', allMaterials);
    
    const studentMaterials = allMaterials.filter(material => {
      // Filtrar por turma do aluno
      const belongsToStudentTurma = material.turmaId === currentStudent.turmaId;
      
      // Filtrar por disciplinas das turmas do aluno
      const belongsToStudentDisciplina = material.disciplinaId && disciplinasIds.includes(material.disciplinaId);
      
      // Filtrar por curso do aluno (fallback)
      const belongsToStudentCourse = material.courseId === currentStudent.courseId;
      
      console.log(`Material ${material.title}:`, {
        belongsToStudentTurma,
        belongsToStudentDisciplina,
        belongsToStudentCourse,
        materialTurmaId: material.turmaId,
        studentTurmaId: currentStudent.turmaId,
        materialDisciplinaId: material.disciplinaId,
        materialCourseId: material.courseId,
        studentCourseId: currentStudent.courseId
      });
      
      // Material deve pertencer à turma OU disciplina OU curso do aluno
      return belongsToStudentTurma || belongsToStudentDisciplina || belongsToStudentCourse;
    });
    
    console.log('studentMaterials filtrados:', studentMaterials);
    setMaterials(studentMaterials);
  };

  const filteredMaterials = selectedDisciplina === 'all' 
    ? materials
    : materials.filter(m => m.disciplinaId === selectedDisciplina || m.disciplina === selectedDisciplina);

  return (
    <div className="space-y-6">
      {/* DEBUG: Banner visível */}
      <div className="bg-green-100 border border-green-400 p-4 rounded-lg">
        <h2 className="text-green-800 font-bold">🎯 PÁGINA DO ALUNO - StudentSimulatedMaterials</h2>
        <p className="text-green-700">Esta é a página específica do aluno! Não a genérica.</p>
      </div>
      
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">📚 Materiais do Curso ADS</h1>
          <p className="text-gray-600">
            Acesse os materiais das disciplinas do seu curso: {previewCourse?.name}
          </p>
          {previewTurma && (
            <p className="text-sm text-blue-600 mt-1">
              Turma: {previewTurma.name}
            </p>
          )}
        </div>
      </div>

      {/* Filtro por disciplina */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Filtrar por disciplina
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedDisciplina('all')}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedDisciplina === 'all'
                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Todas as Disciplinas
          </button>
          {studentDisciplinas.map((disciplina) => (
            <button
              key={disciplina.id}
              onClick={() => setSelectedDisciplina(disciplina.id)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedDisciplina === disciplina.id
                  ? 'bg-blue-100 text-blue-800 border border-blue-200'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {disciplina.name}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de materiais */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Materiais Disponíveis ({filteredMaterials.length})
          </h3>
        </div>
        
        <div className="divide-y divide-gray-200">
          {filteredMaterials.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-lg font-medium">Nenhum material disponível</div>
              <p className="mt-2">
                {selectedDisciplina === 'all'
                  ? 'Não há materiais cadastrados para suas disciplinas'
                  : 'Não há materiais para a disciplina selecionada'
                }
              </p>
            </div>
          ) : (
            filteredMaterials.map((material) => {
              const disciplina = studentDisciplinas.find(d => d.id === material.disciplinaId || d.id === material.disciplina);
              
              return (
                <div key={material.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="text-lg font-medium text-gray-900 truncate">
                          {material.title}
                        </h4>
                        {disciplina && (
                          <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                            {disciplina.name}
                          </span>
                        )}
                        <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                          {previewCourse?.name}
                        </span>
                      </div>
                      
                      {material.description && (
                        <p className="text-gray-600 mb-3">{material.description}</p>
                      )}
                      
                      <div className="flex items-center text-sm text-gray-500 space-x-4">
                        {material.fileType && (
                          <span className="flex items-center">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            {material.fileType.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="ml-4 flex flex-col gap-2">
                      {material.url && (
                        <button
                          onClick={() => {
                            // Em modo simulação, apenas mostrar um alerta
                            alert('Em modo simulação: O download/visualização do material seria iniciado aqui.');
                          }}
                          className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                        >
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          Baixar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Aviso de simulação */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">
              Materiais Vinculados às Suas Turmas
            </h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>
                Os materiais exibidos são filtrados automaticamente com base na sua matrícula. 
                Você vê apenas os materiais das disciplinas do seu curso ({previewCourse?.name}) 
                e turma ({previewTurma?.name}). Downloads são simulados nesta visualização.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
