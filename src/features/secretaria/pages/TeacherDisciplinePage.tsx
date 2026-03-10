import { useState, useEffect } from 'react';
import { getTeachers, upsertTeacher, getDisciplinas, type TeacherItem, type DisciplinaItem } from '../../../lib/storage';

export default function TeacherDisciplinePage() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherItem | null>(null);
  const [selectedDisciplinas, setSelectedDisciplinas] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const teachersData = getTeachers();
    const disciplinasData = getDisciplinas();
    setTeachers(teachersData);
    setDisciplinas(disciplinasData);
  };

  const handleSelectTeacher = (teacher: TeacherItem) => {
    setSelectedTeacher(teacher);
    setSelectedDisciplinas(teacher.specialties || []);
    setIsEditing(false);
  };

  const handleSaveDisciplinas = () => {
    if (!selectedTeacher) return;

    try {
      const updatedTeacher: TeacherItem = {
        ...selectedTeacher,
        specialties: selectedDisciplinas
      };

      upsertTeacher(updatedTeacher);
      setSelectedTeacher(updatedTeacher);
      setIsEditing(false);
      
      // Atualizar lista de professores
      loadData();
      
      alert('Disciplinas atualizadas com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar disciplinas do professor:', error);
      alert('Erro ao atualizar disciplinas do professor');
    }
  };

  const handleDisciplinaToggle = (disciplinaId: string) => {
    setSelectedDisciplinas(prev => {
      if (prev.includes(disciplinaId)) {
        return prev.filter(id => id !== disciplinaId);
      } else {
        return [...prev, disciplinaId];
      }
    });
  };

  const getDisciplinaName = (disciplinaId: string): string => {
    const disciplina = disciplinas.find(d => d.id === disciplinaId);
    return disciplina?.name || 'Disciplina não encontrada';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Gerenciar Disciplinas dos Professores
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lista de Professores */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Professores ({teachers.length})
            </h2>
          </div>
          
          <div className="p-6">
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {teachers.map((teacher) => (
                <div
                  key={teacher.id}
                  onClick={() => handleSelectTeacher(teacher)}
                  className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                    selectedTeacher?.id === teacher.id
                      ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-800'
                      : 'bg-gray-50 border-gray-200 hover:bg-gray-100 dark:bg-gray-700 dark:border-gray-600 dark:hover:bg-gray-600'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white">
                        {teacher.name}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {teacher.email}
                      </p>
                      <div className="mt-2">
                        <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                          teacher.status === 'ativo' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                        }`}>
                          {teacher.status}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {teacher.specialties?.length || 0} disciplinas
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detalhes do Professor e Disciplinas */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {selectedTeacher ? `Disciplinas - ${selectedTeacher.name}` : 'Selecione um Professor'}
              </h2>
              {selectedTeacher && (
                <div className="flex gap-2">
                  {isEditing ? (
                    <>
                      <button
                        onClick={handleSaveDisciplinas}
                        className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors"
                      >
                        Salvar
                      </button>
                      <button
                        onClick={() => {
                          setIsEditing(false);
                          setSelectedDisciplinas(selectedTeacher.specialties || []);
                        }}
                        className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700 transition-colors"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="bg-indigo-600 text-white px-3 py-1 rounded text-sm hover:bg-indigo-700 transition-colors"
                    >
                      Editar
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          
          <div className="p-6">
            {selectedTeacher ? (
              <div className="space-y-4">
                {/* Informações do Professor */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                    Informações do Professor
                  </h3>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Email:</span>
                      <span className="ml-2 text-gray-900 dark:text-white">{selectedTeacher.email}</span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Status:</span>
                      <span className={`ml-2 px-2 py-1 text-xs rounded-full ${
                        selectedTeacher.status === 'ativo' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                        {selectedTeacher.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Lista de Disciplinas */}
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white mb-3">
                    Disciplinas Disponíveis
                  </h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {disciplinas.map((disciplina) => (
                      <label
                        key={disciplina.id}
                        className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${
                          isEditing
                            ? 'hover:bg-gray-50 dark:hover:bg-gray-700'
                            : 'cursor-default'
                        } ${
                          selectedDisciplinas.includes(disciplina.id)
                            ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-800'
                            : 'bg-gray-50 border-gray-200 dark:bg-gray-700 dark:border-gray-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedDisciplinas.includes(disciplina.id)}
                          onChange={() => isEditing && handleDisciplinaToggle(disciplina.id)}
                          disabled={!isEditing}
                          className="mr-3 h-4 w-4 text-indigo-600 rounded focus:ring-indigo-500"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 dark:text-white">
                            {disciplina.name}
                          </div>
                          {disciplina.description && (
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {disciplina.description}
                            </div>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Disciplinas Selecionadas */}
                {selectedDisciplinas.length > 0 && (
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white mb-3">
                      Disciplinas Vinculadas ({selectedDisciplinas.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedDisciplinas.map((disciplinaId) => (
                        <span
                          key={disciplinaId}
                          className="inline-block bg-indigo-100 text-indigo-800 px-2 py-1 rounded text-sm dark:bg-indigo-900/20 dark:text-indigo-400"
                        >
                          {getDisciplinaName(disciplinaId)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-500 dark:text-gray-400 py-12">
                <div className="text-lg mb-2">👨‍🏫</div>
                <div>Selecione um professor da lista para gerenciar suas disciplinas</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
