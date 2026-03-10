import React, { useState, useEffect } from 'react';
import { getCurrentUser } from '../../../lib/storage';
import { planningService } from '../../planejamento/services/planningService';
import { getTeacherByCurrentUser } from '../../../lib/supabaseService';
import type { PlanningLesson, PlanningInterest } from '../../planejamento/types';

type TabPlanning = 'em_selecao' | 'designadas';

const TeacherPlanningPage: React.FC = () => {
  const [lessons, setLessons] = useState<PlanningLesson[]>([]);
  const [assignedLessons, setAssignedLessons] = useState<PlanningLesson[]>([]);
  const [activeTab, setActiveTab] = useState<TabPlanning>('em_selecao');
  const [loading, setLoading] = useState(true);

  const currentUser = getCurrentUser();
  const userId = currentUser?.id || localStorage.getItem('userId') || '';
  const currentTeacherName = currentUser?.name || localStorage.getItem('userName') || 'Professor';
  const [currentTeacherId, setCurrentTeacherId] = useState<string>('');

  const loadData = async () => {
    try {
      setLoading(true);
      
      const teacher = await getTeacherByCurrentUser(userId, currentUser?.email);
      const teacherId = teacher?.id || '';
      setCurrentTeacherId(teacherId);
      
      if (!teacherId) {
        setLoading(false);
        return;
      }

      const allLessons = await planningService.listLessons();
      const eligibleLessons = allLessons.filter((lesson: PlanningLesson) => 
        lesson.status === 'em_selecao' && 
        lesson.eligibleProfessors.includes(teacherId)
      );
      const designadas = allLessons.filter((lesson: PlanningLesson) => 
        lesson.professorSelecionadoId === teacherId &&
        (lesson.status === 'professor_selecionado' || lesson.status === 'concluido')
      ).sort((a, b) => a.date - b.date);
      
      setLessons(eligibleLessons);
      setAssignedLessons(designadas);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [userId]);

  const handleManifestInterest = async (lessonId: string, available: boolean, message?: string) => {
    try {
      await planningService.registerInterest(lessonId, currentTeacherId, currentTeacherName, available, message);
      await loadData();
      alert(available ? 'Interesse manifestado!' : 'Indisponibilidade registrada!');
    } catch (error) {
      alert('Erro ao registrar interesse');
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDateShort = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const isRecurrence = (lesson: PlanningLesson) => {
    const start = new Date(lesson.date).toDateString();
    const end = lesson.endDate ? new Date(lesson.endDate).toDateString() : start;
    return end !== start;
  };

  const getInterestStatus = (lesson: PlanningLesson): PlanningInterest | undefined => {
    return lesson.interests?.find((i: PlanningInterest) => i.professorId === currentTeacherId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!currentTeacherId) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-orange-200 shadow p-6 max-w-md mx-auto">
        <h2 className="text-xl font-semibold text-gray-900">Professor não encontrado</h2>
        <p className="text-gray-600 mt-2">Seu perfil de professor não está vinculado ao seu usuário.</p>
        <p className="text-sm text-gray-500 mt-3">Peça a um administrador para vincular em <strong>Gestão Escolar → Professores</strong> (mesmo e-mail ou vínculo por usuário).</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Planejamento de Aulas</h1>
        <p className="text-gray-600">Aulas disponíveis para você lecionar</p>
      </div>

      {/* Abas: Aulas em seleção | Aulas que vou lecionar */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('em_selecao')}
            className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
              activeTab === 'em_selecao'
                ? 'bg-white border border-b-0 border-gray-200 text-orange-600 -mb-px'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            Aulas em seleção
            {lessons.length > 0 && (
              <span className="ml-1.5 bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded text-xs">{lessons.length}</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('designadas')}
            className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
              activeTab === 'designadas'
                ? 'bg-white border border-b-0 border-gray-200 text-orange-600 -mb-px'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            Aulas que vou lecionar
            {assignedLessons.length > 0 && (
              <span className="ml-1.5 bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-xs">{assignedLessons.length}</span>
            )}
          </button>
        </nav>
      </div>

      {activeTab === 'designadas' && (
        <div className="bg-white rounded-lg shadow p-6">
          {assignedLessons.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg font-medium text-gray-700">Nenhuma aula designada ainda</p>
              <p className="text-sm mt-1">Quando a gestão escolher você para uma aula, ela aparecerá aqui.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {assignedLessons.map(lesson => (
                <div key={lesson.id} className="border border-green-200 rounded-lg p-4 bg-green-50/50">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{lesson.title}</h3>
                      <p className="text-gray-600">{lesson.courseName} – {lesson.disciplinaName}</p>
                      <p className="text-sm text-gray-500 mt-1">{lesson.turmaName}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-sm bg-green-100 text-green-800 font-medium">
                      Você foi selecionado(a)
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm text-gray-600">
                    {isRecurrence(lesson) ? (
                      <>
                        <div><span className="text-gray-500">Data inicial:</span> {formatDateShort(lesson.date)}</div>
                        <div><span className="text-gray-500">Data final:</span> {formatDateShort(lesson.endDate ?? lesson.date)}</div>
                      </>
                    ) : (
                      <div><span className="text-gray-500">Data:</span> {formatDate(lesson.date)}</div>
                    )}
                    <div><span className="text-gray-500">Horário:</span> {lesson.startTime || '-'} – {lesson.endTime || '-'}</div>
                    <div><span className="text-gray-500">Sala:</span> {lesson.roomName || '-'}</div>
                    <div><span className="text-gray-500">Modalidade:</span> {lesson.modality || 'presencial'}</div>
                  </div>
                  {isRecurrence(lesson) && lesson.repetitions != null && lesson.repetitions > 1 && (
                    <p className="mt-2 text-sm text-gray-500">Quantidade de aulas: {lesson.repetitions}</p>
                  )}
                  {lesson.description && <p className="mt-3 text-gray-600 text-sm">{lesson.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'em_selecao' && (
        <>
      {lessons.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900">Nenhuma aula disponível</h3>
          <p className="text-gray-600 mt-2">Não há aulas em seleção para suas disciplinas no momento.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {lessons.map(lesson => {
            const interest = getInterestStatus(lesson);
            
            return (
              <div key={lesson.id} className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{lesson.title}</h3>
                    <p className="text-gray-600">{lesson.courseName} - {lesson.disciplinaName}</p>
                    <p className="text-sm text-gray-500 mt-1">{lesson.turmaName}</p>
                  </div>
                  {interest && (
                    <span className={`px-3 py-1 rounded-full text-sm ${
                      interest.available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {interest.available ? 'Disponível' : 'Indisponível'}
                    </span>
                  )}
                </div>
                
                <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                  {isRecurrence(lesson) ? (
                    <>
                      <div>
                        <span className="text-gray-600">Data inicial:</span>
                        <span className="ml-2">{formatDateShort(lesson.date)}</span>
                        <span className="text-gray-500 text-xs block mt-0.5">(1ª aula)</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Data final:</span>
                        <span className="ml-2">{formatDateShort(lesson.endDate ?? lesson.date)}</span>
                        <span className="text-gray-500 text-xs block mt-0.5">(última recorrência)</span>
                      </div>
                      {lesson.repetitions != null && lesson.repetitions > 1 && (
                        <div className="col-span-2">
                          <span className="text-gray-600">Quantidade de aulas:</span>
                          <span className="ml-2 font-medium">{lesson.repetitions}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div>
                      <span className="text-gray-600">Data:</span>
                      <span className="ml-2">{formatDate(lesson.date)}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-gray-600">Horário:</span>
                    <span className="ml-2">{lesson.startTime} - {lesson.endTime}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Sala:</span>
                    <span className="ml-2">{lesson.roomName || '-'}</span>
                  </div>
                </div>

                {lesson.description && (
                  <p className="mt-4 text-gray-600">{lesson.description}</p>
                )}

                <div className="mt-4 flex gap-3">
                  <button
                    onClick={() => handleManifestInterest(lesson.id, true)}
                    className="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200"
                    disabled={interest?.available === true}
                  >
                    Tenho Interesse
                  </button>
                  <button
                    onClick={() => handleManifestInterest(lesson.id, false)}
                    className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                    disabled={interest?.available === false}
                  >
                    Não Disponível
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
};

export default TeacherPlanningPage;
