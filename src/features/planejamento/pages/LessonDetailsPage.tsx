import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { planningService } from '../services/planningService';
import {
  getTeachers,
  getCourses,
  getDisciplinas,
  getTurmas,
  getRooms,
  getHolidays,
  type TeacherItem,
  type CourseItem,
  type DisciplinaItem,
  type TurmaItem,
  type RoomItem,
  type HolidayItem,
} from '../../../lib/supabaseService';
import { getCurrentUser } from '../../../lib/storage';
import type { PlanningLesson, VoteEntry } from '../types';
import DatePickerPtBr from '../../../components/DatePickerPtBr';
import {
  computeRecurrenceEndDateMs,
  msToLocalYmd,
  parseLocalDate,
} from '../utils/computeRecurrenceEndDate';
import type { ProfessorConflictItem } from '../services/planningService';

/** Calcula duração em minutos a partir de Hora Início e Hora Fim (HH:MM). */
function durationFromTimes(startTime: string, endTime: string): number {
  const [sh, sm] = (startTime || '00:00').split(':').map(Number);
  const [eh, em] = (endTime || '00:00').split(':').map(Number);
  return Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
}

const LessonDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [lesson, setLesson] = useState<PlanningLesson | null>(null);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showVoteModal, setShowVoteModal] = useState(false);
  const [voteForProfessorId, setVoteForProfessorId] = useState<string | null>(null);
  const [voteComment, setVoteComment] = useState('');
  const [showEditForm, setShowEditForm] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '', date: '', startTime: '', endTime: '', description: '', requirements: '',
    modality: 'presencial' as string, roomId: '', totalVagas: '' as '' | number, vagasDisponiveis: '' as '' | number,
    courseId: '', turmaId: '', disciplinaId: ''
  });
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [allDisciplinas, setAllDisciplinas] = useState<DisciplinaItem[]>([]);
  const [allTurmas, setAllTurmas] = useState<TurmaItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [conflictProfessorName, setConflictProfessorName] = useState('');
  const [conflictItems, setConflictItems] = useState<ProfessorConflictItem[]>([]);

  const openConflictModal = (professorName: string, conflicts: ProfessorConflictItem[]) => {
    setConflictProfessorName(professorName || 'Professor');
    setConflictItems(conflicts);
    setConflictModalOpen(true);
  };

  const currentUser = getCurrentUser();
  const currentUserId = currentUser?.id || localStorage.getItem('userId') || 'user_1';
  const currentUserName = currentUser?.username || (currentUser as { name?: string })?.name || 'Usuário';

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const [lessonData, teachersData, holidaysData] = await Promise.all([
        planningService.getLesson(id),
        getTeachers(),
        getHolidays(),
      ]);
      
      setLesson(lessonData);
      setTeachers(teachersData);
      setHolidays(holidaysData || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (lesson && showEditForm) {
      setEditForm({
        title: lesson.title || '',
        date: msToLocalYmd(lesson.date),
        startTime: lesson.startTime || '08:00',
        endTime: lesson.endTime || '09:00',
        description: lesson.description || '',
        requirements: lesson.requirements || '',
        modality: lesson.modality || 'presencial',
        roomId: lesson.roomId || '',
        totalVagas: lesson.totalVagas != null ? lesson.totalVagas : '',
        vagasDisponiveis: lesson.vagasDisponiveis != null ? lesson.vagasDisponiveis : '',
        courseId: lesson.courseId || '',
        turmaId: lesson.turmaId || '',
        disciplinaId: lesson.disciplinaId || ''
      });
    }
  }, [lesson, showEditForm]);

  useEffect(() => {
    if (!showEditForm) return;
    const load = async () => {
      const [coursesData, disciplinasData, turmasData, roomsData] = await Promise.all([
        getCourses(),
        getDisciplinas(),
        getTurmas(),
        getRooms(),
      ]);
      setCourses((coursesData || []).filter((c: CourseItem) => c.status === 'active'));
      setAllDisciplinas((disciplinasData || []).filter((d: DisciplinaItem) => d.status === 'ativa'));
      setAllTurmas((turmasData || []).filter((t: TurmaItem) => t.status === 'ativa'));
      setRooms((roomsData || []).filter((r: RoomItem) => r.status === 'ativo'));
    };
    load();
  }, [showEditForm]);

  const filteredDisciplinas = useMemo(() => {
    if (!editForm.courseId) return [];
    return allDisciplinas.filter((d) => d.course_id === editForm.courseId);
  }, [editForm.courseId, allDisciplinas]);

  const filteredTurmas = useMemo(() => {
    if (!editForm.courseId) return [];
    const byCourse = allTurmas.filter((t) => t.course_id === editForm.courseId);
    if (editForm.disciplinaId) {
      return byCourse.filter((t) => {
        const ids = t.disciplina_ids ?? (t.disciplina_id ? [t.disciplina_id] : []);
        return ids.includes(editForm.disciplinaId);
      });
    }
    return byCourse;
  }, [editForm.courseId, editForm.disciplinaId, allTurmas]);

  /** Última aula da série (feriados/férias), para exibir nos detalhes. */
  const resolvedSeriesEndMs = useMemo(() => {
    if (!lesson) return 0;
    return computeRecurrenceEndDateMs({
      startDateIso: msToLocalYmd(lesson.date),
      hasRecurrence: !!lesson.hasRecurrence,
      repetitions: lesson.repetitions ?? 1,
      weekDays: lesson.weekDays ?? [],
      recurrenceType: lesson.recurrenceType ?? 'weekly',
      holidays,
    });
  }, [lesson, holidays]);

  /** Mesmo cálculo no formulário de edição (data inicial pode mudar). */
  const editPlanningEndDateMs = useMemo(() => {
    if (!lesson || !editForm.date) return 0;
    return computeRecurrenceEndDateMs({
      startDateIso: editForm.date,
      hasRecurrence: !!lesson.hasRecurrence,
      repetitions: lesson.repetitions ?? 1,
      weekDays: lesson.weekDays ?? [],
      recurrenceType: lesson.recurrenceType ?? 'weekly',
      holidays,
    });
  }, [lesson, editForm.date, holidays]);

  const showRecurrenceInDetails =
    !!lesson?.hasRecurrence && (lesson.repetitions ?? 0) > 1;

  const weekDayLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const openVoteModal = (professorId: string) => {
    setVoteForProfessorId(professorId);
    setVoteComment('');
    setShowVoteModal(true);
  };

  const handleVote = async () => {
    if (!id || !voteForProfessorId) return;
    try {
      await planningService.voteForProfessor(id, voteForProfessorId, currentUserId, {
        comment: voteComment.trim() || undefined,
        voterName: currentUserName
      });
      await loadData();
      setShowVoteModal(false);
      setVoteForProfessorId(null);
      setVoteComment('');
      alert('Voto registrado com sucesso!');
    } catch (error) {
      alert('Erro ao registrar voto: ' + (error as Error).message);
    }
  };

  const handleSelectProfessor = async (professorId: string) => {
    if (!id || !lesson) return;
    if (!lesson.startTime || !lesson.endTime) {
      alert('Defina o horário da aula (início e fim) antes de selecionar o professor.');
      return;
    }

    const { hasConflicts, conflicts } = await planningService.checkProfessorConflicts(
      professorId,
      lesson.date,
      lesson.startTime,
      lesson.endTime,
      id,
      lesson.agendaEventId ? [lesson.agendaEventId] : undefined
    );
    if (hasConflicts && conflicts.length > 0) {
      const selectedTeacher = teachers.find((t) => t.id === professorId);
      openConflictModal(selectedTeacher?.name || 'Professor', conflicts);
      return;
    }

    const confirmed = confirm('Tem certeza que deseja selecionar este professor?');
    if (!confirmed) return;

    try {
      await planningService.updateLessonStatus(id, 'professor_selecionado', professorId);
      await loadData();
      alert('Professor selecionado com sucesso! Use "Enviar para Agenda" quando quiser lançar a aula na Agenda.');
    } catch (error) {
      alert('Erro ao selecionar professor');
    }
  };

  const handleDeselectProfessor = async () => {
    if (!id) return;
    const confirmed = confirm('Desmarcar o professor? A aula voltará para "Em seleção" e, se já tiver sido enviada para a Agenda, o evento será removido.');
    if (!confirmed) return;
    try {
      await planningService.updateLessonStatus(id, 'em_selecao');
      await loadData();
      alert('Professor desmarcado.');
    } catch (error) {
      alert('Erro ao desmarcar professor');
    }
  };

  const handleSendToAgenda = async () => {
    if (!id) return;
    if (lesson?.professorSelecionadoId) {
      const conflictsCheck = await planningService.checkLessonConflicts(id);
      if (conflictsCheck.hasConflicts) {
        openConflictModal(lesson.professorSelecionadoName || 'Professor', conflictsCheck.conflicts);
        return;
      }
    }
    const confirmed = confirm('Criar evento desta aula na Agenda? O link do professor (aula online/híbrida) será vinculado automaticamente.');
    if (!confirmed) return;
    try {
      const result = await planningService.sendToAgenda(id);
      if (result) {
        await loadData();
        const summary = result.summary;
        if (summary) {
          const blockedPreview = summary.skippedBlockedDates.slice(0, 5).join('\n- ');
          const blockedInfo = summary.skippedBlockedDates.length > 0
            ? `\n\nDatas em feriado/férias remarcadas para os próximos dias úteis:\n- ${blockedPreview}${summary.skippedBlockedDates.length > 5 ? '\n- ...' : ''}`
            : '';
          if (summary.createdCount >= summary.targetCount) {
            alert(`Aula enviada para a Agenda com sucesso!\n\n${summary.createdCount} ocorrência(s) agendadas.${blockedInfo}`);
          } else {
            alert(`Aula enviada parcialmente para a Agenda.\n\n${summary.createdCount} de ${summary.targetCount} ocorrência(s) foram agendadas.${blockedInfo}`);
          }
        } else {
          alert('Aula enviada para a Agenda com sucesso!');
        }
      } else {
        alert('Não foi possível enviar. Verifique se há professor selecionado e horário definido.');
      }
    } catch (error) {
      alert('Erro ao enviar para a Agenda');
    }
  };

  const handleSaveEdit = async () => {
    if (!id || !editForm.title.trim()) {
      alert('Preencha o título.');
      return;
    }
    setEditSaving(true);
    try {
      if (lesson?.professorSelecionadoId) {
        const nextDate = parseLocalDate(editForm.date).getTime();
        const check = await planningService.checkProfessorConflicts(
          lesson.professorSelecionadoId,
          nextDate,
          editForm.startTime,
          editForm.endTime,
          lesson.id,
          lesson.agendaEventId ? [lesson.agendaEventId] : undefined
        );
        if (check.hasConflicts) {
          openConflictModal(lesson.professorSelecionadoName || 'Professor', check.conflicts);
          setEditSaving(false);
          return;
        }
      }

      const updated = await planningService.updateLesson(id, {
        title: editForm.title.trim(),
        date: parseLocalDate(editForm.date).getTime(),
        endDate:
          editPlanningEndDateMs > 0
            ? editPlanningEndDateMs
            : parseLocalDate(editForm.date).getTime(),
        startTime: editForm.startTime,
        endTime: editForm.endTime,
        description: editForm.description || undefined,
        requirements: editForm.requirements || undefined,
        modality: editForm.modality,
        roomId: editForm.roomId || undefined,
        totalVagas: editForm.totalVagas === '' ? undefined : Number(editForm.totalVagas),
        vagasDisponiveis: editForm.vagasDisponiveis === '' ? undefined : Number(editForm.vagasDisponiveis),
        duration: durationFromTimes(editForm.startTime, editForm.endTime),
        courseId: editForm.courseId || undefined,
        turmaId: editForm.turmaId || undefined,
        disciplinaId: editForm.disciplinaId || undefined
      });
      if (updated) {
        setLesson(updated);
        setShowEditForm(false);
        alert('Alterações salvas.');
      } else {
        alert('Não foi possível salvar.');
      }
    } catch (error) {
      alert('Erro ao salvar.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteLesson = async () => {
    if (!id) return;
    if (!confirm('Excluir este planejamento de aula? Esta ação não pode ser desfeita.')) return;
    try {
      const ok = await planningService.deleteLesson(id);
      if (ok) {
        alert('Planejamento excluído.');
        navigate('/gestao/planejamento');
      } else {
        alert('Não foi possível excluir.');
      }
    } catch (error) {
      alert('Erro ao excluir.');
    }
  };

  const getVoteCount = (professorId: string): number => {
    if (!lesson?.votes) return 0;
    return Object.values(lesson.votes).filter((v: VoteEntry) => v.professorId === professorId).length;
  };

  const getVotesForProfessor = (professorId: string): { voterName: string; comment?: string }[] => {
    if (!lesson?.votes) return [];
    return Object.entries(lesson.votes)
      .filter(([, entry]) => entry.professorId === professorId)
      .map(([, entry]) => ({
        voterName: entry.voterName || 'Anônimo',
        comment: entry.comment
      }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900">Planejamento não encontrado</h2>
        <button
          onClick={() => navigate('/gestao/planejamento')}
          className="mt-4 text-orange-600 hover:text-orange-800"
        >
          Voltar para lista
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{lesson.title}</h1>
          <p className="text-gray-600">{lesson.courseName} - {lesson.disciplinaName}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/gestao/planejamento')}
            className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
          >
            ← Voltar
          </button>
          <button
            type="button"
            onClick={() => setShowEditForm(true)}
            className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 text-sm"
          >
            ✏️ Editar
          </button>
          <button
            type="button"
            onClick={handleDeleteLesson}
            className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-sm"
          >
            🗑️ Excluir
          </button>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            lesson.status === 'em_selecao' ? 'bg-yellow-100 text-yellow-800' :
            lesson.status === 'professor_selecionado' ? 'bg-green-100 text-green-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {lesson.status === 'em_selecao' ? 'Em Seleção' :
             lesson.status === 'professor_selecionado' ? 'Professor Selecionado' :
             lesson.status}
          </span>
        </div>
      </div>

      {/* Formulário de edição */}
      {showEditForm && lesson && (
        <div className="bg-white rounded-lg shadow p-6 border-2 border-blue-200">
          <h2 className="text-lg font-semibold mb-4">Editar dados da aula</h2>
          <p className="text-sm text-gray-500 mb-3">Curso, turma e disciplina podem ser ajustados aqui. O professor é escolhido na seção &quot;Professor Selecionado&quot; / &quot;Professores Elegíveis&quot; abaixo.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Curso</label>
              <select
                value={editForm.courseId}
                onChange={(e) => {
                  const courseId = e.target.value;
                  setEditForm(f => ({ ...f, courseId, turmaId: '', disciplinaId: '' }));
                }}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Selecione o curso</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
              <select
                value={editForm.disciplinaId}
                onChange={(e) => setEditForm(f => ({ ...f, disciplinaId: e.target.value }))}
                disabled={!editForm.courseId}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
              >
                <option value="">{editForm.courseId ? 'Selecione a disciplina' : 'Selecione o curso primeiro'}</option>
                {filteredDisciplinas.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Turma</label>
              <select
                value={editForm.turmaId}
                onChange={(e) => setEditForm(f => ({ ...f, turmaId: e.target.value }))}
                disabled={!editForm.courseId}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
              >
                <option value="">{editForm.courseId ? 'Selecione a turma (opcional)' : 'Selecione o curso primeiro'}</option>
                {filteredTurmas.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
              <input
                type="text"
                value={editForm.title}
                onChange={(e) => setEditForm(f => ({ ...f, title: e.target.value }))}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
              <DatePickerPtBr
                value={editForm.date}
                onChange={(iso) => setEditForm(f => ({ ...f, date: iso }))}
                placeholder="dd/mm/aaaa"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Horário</label>
              <div className="flex gap-2">
                <input
                  type="time"
                  value={editForm.startTime}
                  onChange={(e) => setEditForm(f => ({ ...f, startTime: e.target.value }))}
                  className="flex-1 px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <input
                  type="time"
                  value={editForm.endTime}
                  onChange={(e) => setEditForm(f => ({ ...f, endTime: e.target.value }))}
                  className="flex-1 px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duração (min)</label>
              <div className="px-3 py-2 border-2 border-gray-200 rounded-lg bg-gray-50 text-gray-600 text-sm">
                {durationFromTimes(editForm.startTime, editForm.endTime)} min (calculado automaticamente)
              </div>
            </div>
            {lesson.hasRecurrence && (lesson.repetitions ?? 0) > 1 && (
              <div className="sm:col-span-2 rounded-lg border border-blue-100 bg-blue-50/80 px-3 py-2 text-sm text-gray-700">
                <strong>Data final estimada (recorrência):</strong>{' '}
                {new Date(editPlanningEndDateMs).toLocaleDateString('pt-BR')}
                <p className="text-xs text-gray-600 mt-1 font-normal">
                  Série com <strong>{lesson.repetitions}</strong> aula(s) no total
                  {(lesson.weekDays?.length ?? 0) > 0 && (
                    <> — dias: {lesson.weekDays!.map((d) => weekDayLabels[d] ?? d).join(', ')}</>
                  )}
                  . O número de aulas e os dias foram definidos na criação do planejamento.
                </p>
                <p className="text-xs text-gray-500 mt-1 font-normal">
                  Considera feriados e férias cadastrados (mesma regra da Agenda). Ao salvar, a data final do planejamento é atualizada.
                </p>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Modalidade</label>
              <select
                value={editForm.modality}
                onChange={(e) => setEditForm(f => ({ ...f, modality: e.target.value }))}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="presencial">Presencial</option>
                <option value="online">Online</option>
                <option value="hibrido">Híbrido</option>
              </select>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sala (opcional)</label>
                <select
                  value={editForm.roomId}
                  onChange={(e) => setEditForm(f => ({ ...f, roomId: e.target.value }))}
                  className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Nenhuma</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name} ({room.type} - {room.capacity} lugares)
                    </option>
                  ))}
                </select>
              </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
              <textarea
                value={editForm.description}
                onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Requisitos especiais</label>
              <textarea
                value={editForm.requirements}
                onChange={(e) => setEditForm(f => ({ ...f, requirements: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total de vagas (opcional)</label>
              <input
                type="number"
                min={0}
                value={editForm.totalVagas === '' ? '' : editForm.totalVagas}
                onChange={(e) => {
                  const v = e.target.value;
                  setEditForm(f => ({ ...f, totalVagas: v === '' ? '' : parseInt(v, 10) || 0 }));
                }}
                placeholder="Ex: 30"
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vagas disponíveis (opcional)</label>
              <input
                type="number"
                min={0}
                value={editForm.vagasDisponiveis === '' ? '' : editForm.vagasDisponiveis}
                onChange={(e) => {
                  const v = e.target.value;
                  setEditForm(f => ({ ...f, vagasDisponiveis: v === '' ? '' : parseInt(v, 10) || 0 }));
                }}
                placeholder="Ex: 5"
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setShowEditForm(false)}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={editSaving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {editSaving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </div>
      )}

      {/* Detalhes */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Detalhes da Aula</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-gray-600">Curso:</span>
            <span className="ml-2 font-medium">{lesson.courseName || '-'}</span>
          </div>
          <div>
            <span className="text-gray-600">Disciplina:</span>
            <span className="ml-2 font-medium">{lesson.disciplinaName || '-'}</span>
          </div>
          <div>
            <span className="text-gray-600">Turma:</span>
            <span className="ml-2 font-medium">{lesson.turmaName}</span>
          </div>
          <div>
            <span className="text-gray-600">Sala:</span>
            <span className="ml-2 font-medium">{lesson.roomName || '-'}</span>
          </div>
          <div>
            <span className="text-gray-600">Modalidade:</span>
            <span className="ml-2 font-medium">
              {lesson.modality === 'online' ? 'Online' : lesson.modality === 'hibrido' ? 'Híbrido' : 'Presencial'}
            </span>
          </div>
          {(lesson.totalVagas != null || lesson.vagasDisponiveis != null) && (
            <>
              <div>
                <span className="text-gray-600">Total de vagas:</span>
                <span className="ml-2 font-medium">{lesson.totalVagas != null ? lesson.totalVagas : '-'}</span>
              </div>
              <div>
                <span className="text-gray-600">Vagas disponíveis:</span>
                <span className="ml-2 font-medium">{lesson.vagasDisponiveis != null ? lesson.vagasDisponiveis : '-'}</span>
              </div>
            </>
          )}
          {showRecurrenceInDetails ? (
            <>
              <div>
                <span className="text-gray-600">Data inicial:</span>
                <span className="ml-2 font-medium">{new Date(lesson.date).toLocaleDateString('pt-BR')} (1ª aula)</span>
              </div>
              <div>
                <span className="text-gray-600">Data final:</span>
                <span className="ml-2 font-medium">{new Date(resolvedSeriesEndMs).toLocaleDateString('pt-BR')} (última recorrência)</span>
              </div>
              <div className="col-span-2 text-xs text-gray-500">
                A data final considera feriados e férias cadastrados (o total de aulas é fixo; dias bloqueados adiam só a data da última aula).
              </div>
              {(lesson.weekDays?.length ?? 0) > 0 && (
                <div className="col-span-2">
                  <span className="text-gray-600">Dias da semana:</span>
                  <span className="ml-2 font-medium">
                    {lesson.weekDays!.map((d) => weekDayLabels[d] ?? String(d)).join(', ')}
                  </span>
                </div>
              )}
              {lesson.repetitions != null && lesson.repetitions > 1 && (
                <div className="col-span-2">
                  <span className="text-gray-600">Total de aulas na série:</span>
                  <span className="ml-2 font-medium">{lesson.repetitions}</span>
                  <span className="text-gray-500 text-sm ml-1">(contagem única; não multiplica pelos dias)</span>
                </div>
              )}
            </>
          ) : (
            <div>
              <span className="text-gray-600">Data:</span>
              <span className="ml-2 font-medium">{new Date(lesson.date).toLocaleDateString('pt-BR')}</span>
            </div>
          )}
          <div>
            <span className="text-gray-600">Horário:</span>
            <span className="ml-2 font-medium">{lesson.startTime} - {lesson.endTime}</span>
          </div>
        </div>
        {lesson.description && (
          <div className="mt-4">
            <span className="text-gray-600">Descrição:</span>
            <p className="mt-1">{lesson.description}</p>
          </div>
        )}
      </div>

      {/* Professor Selecionado */}
      {lesson.professorSelecionadoId && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-green-800 mb-2">Professor Selecionado</h2>
          <p className="text-green-700 font-medium">{lesson.professorSelecionadoName}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={handleDeselectProfessor}
              className="px-4 py-2 bg-amber-100 text-amber-800 rounded-lg hover:bg-amber-200 font-medium text-sm"
            >
              Desmarcar professor
            </button>
            {!lesson.agendaEventId ? (
              <button
                onClick={handleSendToAgenda}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-medium text-sm"
              >
                Enviar para Agenda
              </button>
            ) : (
              <span className="px-4 py-2 bg-green-200 text-green-800 rounded-lg text-sm font-medium">
                ✓ Já enviado para a Agenda
              </span>
            )}
          </div>
        </div>
      )}

      {/* Professores Elegíveis */}
      {lesson.status === 'em_selecao' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Professores Elegíveis</h2>
          <p className="text-sm text-gray-500 mb-4">Os votos e comentários ficam apenas aqui (comunicação interna); não são enviados para a Agenda.</p>
          <div className="space-y-4">
            {lesson.eligibleProfessors.map(professorId => {
              const teacher = teachers.find(t => t.id === professorId);
              const votesCount = getVoteCount(professorId);
              const votesDetail = getVotesForProfessor(professorId);
              const interest = lesson.interests?.find(i => i.professorId === professorId);
              
              return (
                <div key={professorId} className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{teacher?.name || 'Professor'}</p>
                      {interest && (
                        <p className={`text-sm ${interest.available ? 'text-green-600' : 'text-red-600'}`}>
                          {interest.available ? 'Disponível' : 'Indisponível'}
                          {interest.message && ` - ${interest.message}`}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-gray-600">{votesCount} voto(s)</span>
                      <button
                        onClick={() => openVoteModal(professorId)}
                        className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                      >
                        Votar
                      </button>
                      <button
                        onClick={() => handleSelectProfessor(professorId)}
                        className="px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                      >
                        Selecionar
                      </button>
                    </div>
                  </div>
                  {votesDetail.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200 space-y-1">
                      {votesDetail.map((v, i) => (
                        <div key={i} className="text-sm text-gray-600">
                          <span className="font-medium text-gray-800">{v.voterName}:</span>{' '}
                          {v.comment ? v.comment : '(sem comentário)'}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal: Votar com comentário */}
      {showVoteModal && voteForProfessorId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Votar em {teachers.find(t => t.id === voteForProfessorId)?.name || 'Professor'}
            </h3>
            <p className="text-sm text-gray-500 mb-3">Seu voto será registrado com seu usuário. Comentário opcional (só aparece aqui no planejamento):</p>
            <textarea
              value={voteComment}
              onChange={(e) => setVoteComment(e.target.value)}
              placeholder="Ex.: Preferência por experiência na disciplina..."
              className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm min-h-[80px]"
              rows={3}
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => { setShowVoteModal(false); setVoteForProfessorId(null); setVoteComment(''); }}
                className="flex-1 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
              >
                Cancelar
              </button>
              <button
                onClick={handleVote}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Confirmar voto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de conflitos ao selecionar professor */}
      {conflictModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Conflito de professor detectado
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              <strong>{conflictProfessorName}</strong> ja esta alocado no mesmo horario em outro(s) item(ns).
              Veja abaixo e use os atalhos para ajustar rapidamente.
            </p>

            <div className="space-y-3">
              {conflictItems.map((c) => (
                <div key={`${c.type}-${c.id}`} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                  {c.type === 'agenda' ? (
                    <>
                      <div className="text-sm font-semibold text-gray-800">Agenda</div>
                      <div className="text-sm text-gray-700">{c.title}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(c.start).toLocaleString('pt-BR')} - {new Date(c.end).toLocaleString('pt-BR')}
                      </div>
                      <div className="mt-2">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => navigate('/gestao/agenda')}
                            className="px-3 py-1.5 bg-orange-100 text-orange-700 rounded hover:bg-orange-200 text-xs font-medium"
                          >
                            Ir para Agenda
                          </button>
                          <button
                            type="button"
                            onClick={() => window.open('/gestao/agenda', '_blank', 'noopener,noreferrer')}
                            className="px-3 py-1.5 bg-orange-50 text-orange-700 border border-orange-300 rounded hover:bg-orange-100 text-xs font-medium"
                          >
                            Abrir em nova aba
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-sm font-semibold text-gray-800">Planejamento</div>
                      <div className="text-sm text-gray-700">{c.title}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(c.date).toLocaleDateString('pt-BR')} • {c.startTime} - {c.endTime}
                      </div>
                      <div className="mt-2">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/gestao/planejamento/${c.id}`)}
                            className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-xs font-medium"
                          >
                            Ir para planejamento
                          </button>
                          <button
                            type="button"
                            onClick={() => window.open(`/gestao/planejamento/${c.id}`, '_blank', 'noopener,noreferrer')}
                            className="px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-300 rounded hover:bg-blue-100 text-xs font-medium"
                          >
                            Abrir em nova aba
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => {
                  setConflictModalOpen(false);
                  setConflictItems([]);
                }}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LessonDetailsPage;
