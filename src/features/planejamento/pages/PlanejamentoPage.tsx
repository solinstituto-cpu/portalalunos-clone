import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { planningService } from '../services/planningService';
import {
  getCourses,
  getDisciplinas,
  getTurmas,
  getRooms,
  getTeachers,
  getHolidays,
  type CourseItem,
  type DisciplinaItem,
  type TurmaItem,
  type RoomItem,
  type TeacherItem,
  type HolidayItem
} from '../../../lib/supabaseService';
import { getSchoolSettings } from '../../documentos/services/documentService';
import type { EventTypeConfig } from '../../documentos/types';
import type { PlanningLesson, PlanningFilters, PlanningStats } from '../types';
import WeekCalendar, { type CalendarEvent } from '../../../components/WeekCalendar';
import DatePickerPtBr from '../../../components/DatePickerPtBr';
import { computeRecurrenceEndDateMs, msToLocalYmd, parseLocalDate } from '../utils/computeRecurrenceEndDate';

/** IDs de disciplinas vinculadas à turma (legado: só `disciplina_id`). */
function turmaDisciplinaIdSet(t: TurmaItem): Set<string> {
  const s = new Set<string>();
  if (t.disciplina_id) s.add(t.disciplina_id);
  if (Array.isArray(t.disciplina_ids)) {
    for (const id of t.disciplina_ids) {
      if (id) s.add(id);
    }
  }
  return s;
}

/** Calcula duração em minutos a partir de Hora Início e Hora Fim (HH:MM). */
function durationFromTimes(startTime: string, endTime: string): number {
  const [sh, sm] = (startTime || '00:00').split(':').map(Number);
  const [eh, em] = (endTime || '00:00').split(':').map(Number);
  return Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
}

function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

interface CreateLessonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (lesson: PlanningLesson) => void;
}

// Componente do Modal de Criação com vínculos corretos
const CreateLessonModal: React.FC<CreateLessonModalProps> = ({ isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    courseId: '',
    courseName: '',
    teacherId: '',
    teacherName: '',
    disciplinaId: '',
    disciplinaName: '',
    turmaId: '',
    turmaName: '',
    roomId: '',
    roomName: '',
    modality: 'presencial',
    date: msToLocalYmd(Date.now()),
    startTime: '08:00',
    endTime: '09:00',
    duration: 90,
    requirements: '',
    hasRecurrence: false,
    repetitions: 1,
    weekDays: [] as number[],
    recurrenceType: 'weekly' as 'weekly' | 'weekend',
    totalVagas: '' as '' | number,
    vagasDisponiveis: '' as '' | number
  });

  // Carregar dados do storage
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [allDisciplinas, setAllDisciplinas] = useState<DisciplinaItem[]>([]);
  const [allTurmas, setAllTurmas] = useState<TurmaItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [allTeachers, setAllTeachers] = useState<TeacherItem[]>([]);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [eventTypes, setEventTypes] = useState<EventTypeConfig[]>([
    { value: 'presencial', label: 'Presencial', hasLink: false, hasRoom: true },
    { value: 'online', label: 'Online', hasLink: true, hasRoom: false },
    { value: 'hibrido', label: 'Híbrido', hasLink: true, hasRoom: true },
  ]);

  useEffect(() => {
    const loadData = async () => {
      if (isOpen) {
        const [coursesData, disciplinasData, turmasData, roomsData, teachersData, schoolSettings, holidaysData] = await Promise.all([
          getCourses(),
          getDisciplinas(),
          getTurmas(),
          getRooms(),
          getTeachers(),
          getSchoolSettings(),
          getHolidays(),
        ]);
        setCourses(coursesData.filter(c => c.status === 'active'));
        setAllDisciplinas(disciplinasData.filter(d => d.status === 'ativa'));
        setAllTurmas(turmasData.filter(t => t.status === 'ativa'));
        setRooms(roomsData.filter(r => r.status === 'ativo'));
        setAllTeachers(teachersData.filter(t => t.status === 'ativo'));
        if (schoolSettings?.event_types?.length) setEventTypes(schoolSettings.event_types);
        setHolidays(holidaysData || []);
      }
    };
    loadData();
  }, [isOpen]);

  // Disciplinas: apenas por curso (Curso → Disciplina → Turma; professor é definido depois na aula)
  const filteredDisciplinas = useMemo(() => {
    if (!formData.courseId) return [];
    return allDisciplinas.filter((d) => d.course_id === formData.courseId);
  }, [formData.courseId, allDisciplinas]);

  // Turmas: por curso; se disciplina selecionada, só turmas que têm essa disciplina
  const filteredTurmas = useMemo(() => {
    if (!formData.courseId) return [];
    const byCourse = allTurmas.filter((t) => t.course_id === formData.courseId);
    if (formData.disciplinaId) {
      return byCourse.filter((t) => {
        const ids = t.disciplina_ids ?? (t.disciplina_id ? [t.disciplina_id] : []);
        return ids.includes(formData.disciplinaId);
      });
    }
    return byCourse;
  }, [formData.courseId, formData.disciplinaId, allTurmas]);

  // Professores elegíveis para a disciplina selecionada
  const eligibleTeachers = useMemo(() => {
    if (!formData.disciplinaId) return [];
    return allTeachers.filter(t => 
      t.specialties && t.specialties.includes(formData.disciplinaId)
    );
  }, [formData.disciplinaId, allTeachers]);

  const planningEndDateMs = useMemo(
    () =>
      computeRecurrenceEndDateMs({
        startDateIso: formData.date,
        hasRecurrence: formData.hasRecurrence,
        repetitions: formData.repetitions,
        weekDays: formData.weekDays,
        recurrenceType: formData.recurrenceType,
        holidays,
      }),
    [
      formData.hasRecurrence,
      formData.repetitions,
      formData.weekDays,
      formData.date,
      formData.recurrenceType,
      holidays,
    ]
  );

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      courseId: '',
      courseName: '',
      teacherId: '',
      teacherName: '',
      disciplinaId: '',
      disciplinaName: '',
      turmaId: '',
      turmaName: '',
      roomId: '',
      roomName: '',
      modality: 'presencial',
      date: msToLocalYmd(Date.now()),
      startTime: '08:00',
      endTime: '09:00',
      duration: 90,
      requirements: '',
      hasRecurrence: false,
      repetitions: 1,
      weekDays: [],
      recurrenceType: 'weekly',
      totalVagas: '',
      vagasDisponiveis: ''
    });
  };

  const handleCourseChange = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    setFormData({
      ...formData,
      courseId,
      courseName: course?.name || '',
      teacherId: '',
      teacherName: '',
      disciplinaId: '',
      disciplinaName: '',
      turmaId: '',
      turmaName: ''
    });
  };

  const handleDisciplinaChange = (disciplinaId: string) => {
    const disciplina = allDisciplinas.find((d) => d.id === disciplinaId);
    setFormData({
      ...formData,
      disciplinaId,
      disciplinaName: disciplina?.name || '',
      turmaId: '',
      turmaName: ''
    });
  };

  const handleTurmaChange = (turmaId: string) => {
    const turma = allTurmas.find((t) => t.id === turmaId);
    const ids = turma?.disciplina_ids ?? (turma?.disciplina_id ? [turma.disciplina_id] : []);
    const keepDisciplina = !formData.disciplinaId || ids.includes(formData.disciplinaId);
    setFormData({
      ...formData,
      turmaId,
      turmaName: turma?.name || '',
      ...(keepDisciplina ? {} : { disciplinaId: '', disciplinaName: '' })
    });
  };

  const handleRoomChange = (roomId: string) => {
    const room = rooms.find(r => r.id === roomId);
    setFormData({
      ...formData,
      roomId,
      roomName: room?.name || ''
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validações
    if (!formData.courseId) {
      alert('Selecione um curso');
      return;
    }
    if (!formData.disciplinaId) {
      alert('Selecione uma disciplina');
      return;
    }
    if (eligibleTeachers.length === 0) {
      alert('Não há professores elegíveis para esta disciplina. Cadastre professores com esta especialidade primeiro.');
      return;
    }
    
    const lessonData: PlanningLesson = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `lesson_${Date.now()}`,
      title: formData.title,
      description: formData.description,
      courseId: formData.courseId,
      courseName: formData.courseName,
      disciplinaId: formData.disciplinaId,
      disciplinaName: formData.disciplinaName,
      turmaId: formData.turmaId || 'todas',
      turmaName: formData.turmaName || 'Todas as Turmas',
      roomId: formData.roomId,
      roomName: formData.roomName,
      modality: formData.modality,
      location: formData.roomName || 'A definir',
      date: parseLocalDate(formData.date).getTime(),
      endDate: planningEndDateMs,
      duration: durationFromTimes(formData.startTime, formData.endTime),
      startTime: formData.startTime,
      endTime: formData.endTime,
      requirements: formData.requirements,
      hasRecurrence: formData.hasRecurrence,
      repetitions: formData.repetitions,
      weekDays: formData.weekDays,
      recurrenceType: formData.recurrenceType,
      status: 'em_selecao' as const,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      eligibleProfessors: eligibleTeachers.map(t => t.id),
      interests: [],
      votes: {},
      totalVagas: formData.totalVagas === '' ? undefined : Number(formData.totalVagas),
      vagasDisponiveis: formData.vagasDisponiveis === '' ? undefined : Number(formData.vagasDisponiveis)
    };

    onSave(lessonData);
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">Criar Novo Planejamento de Aula</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Seção: Vínculos Acadêmicos */}
          <div className="bg-gray-50 p-4 rounded-lg space-y-4">
            <h3 className="font-semibold text-gray-700 border-b pb-2">Vínculos Acadêmicos</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Curso (obrigatório) → Disciplina → Turma (opcional). Professor é definido depois na aula. */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Curso *
                </label>
                <select
                  required
                  value={formData.courseId}
                  onChange={(e) => handleCourseChange(e.target.value)}
                  className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Selecione um curso</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-0.5">Filtra disciplinas e turmas.</p>
              </div>

              {/* Disciplina */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disciplina *
                </label>
                <select
                  required
                  value={formData.disciplinaId}
                  onChange={(e) => handleDisciplinaChange(e.target.value)}
                  disabled={!formData.courseId}
                  className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                >
                  <option value="">
                    {formData.courseId ? 'Selecione uma disciplina' : 'Selecione um curso primeiro'}
                  </option>
                  {filteredDisciplinas.map((disciplina) => (
                    <option key={disciplina.id} value={disciplina.id}>
                      {disciplina.name}
                    </option>
                  ))}
                </select>
                {formData.courseId && filteredDisciplinas.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">
                    Nenhuma disciplina cadastrada para este curso.
                  </p>
                )}
              </div>

              {/* Turma (opcional) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Turma (opcional)
                </label>
                <select
                  value={formData.turmaId}
                  onChange={(e) => handleTurmaChange(e.target.value)}
                  disabled={!formData.courseId}
                  className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                >
                  <option value="">Todas as turmas</option>
                  {filteredTurmas.map((turma) => (
                    <option key={turma.id} value={turma.id}>
                      {turma.name}
                    </option>
                  ))}
                </select>
                {formData.courseId && !formData.disciplinaId && (
                  <p className="text-xs text-gray-500 mt-0.5">Selecione uma disciplina para filtrar turmas.</p>
                )}
              </div>

              {/* Total de vagas / Vagas disponíveis (controle interno, não aparece para o professor) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total de vagas (opcional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={formData.totalVagas === '' ? '' : formData.totalVagas}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormData({ ...formData, totalVagas: v === '' ? '' : parseInt(v, 10) || 0 });
                  }}
                  placeholder="Ex: 30"
                  className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Vagas disponíveis (opcional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={formData.vagasDisponiveis === '' ? '' : formData.vagasDisponiveis}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormData({ ...formData, vagasDisponiveis: v === '' ? '' : parseInt(v, 10) || 0 });
                  }}
                  placeholder="Ex: 5"
                  className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Sala (Presencial e Híbrido: professor na escola) */}
              {eventTypes.some(t => t.value === formData.modality && (t.hasRoom !== false)) && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sala (opcional)
                  </label>
                  <select
                    value={formData.roomId}
                    onChange={(e) => handleRoomChange(e.target.value)}
                    className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">A definir</option>
                    {rooms.map(room => (
                      <option key={room.id} value={room.id}>
                        {room.name} ({room.type} - {room.capacity} lugares)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Tipo (fonte: Configurações da Escola) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo
                </label>
                <select
                  value={formData.modality}
                  onChange={(e) => setFormData({ ...formData, modality: e.target.value })}
                  className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {eventTypes.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Professores Elegíveis */}
            {formData.disciplinaId && (
              <div className="mt-3 p-3 rounded-lg border">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Professores Elegíveis ({eligibleTeachers.length})
                </label>
                {eligibleTeachers.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {eligibleTeachers.map(teacher => (
                      <span 
                        key={teacher.id} 
                        className="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full"
                      >
                        {teacher.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-amber-600 text-sm">
                    ⚠️ Nenhum professor cadastrado para esta disciplina. 
                    Cadastre professores com esta especialidade antes de criar o planejamento.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Título da Aula */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Título da Aula *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Ex: Introdução à Programação - Aula 1"
            />
          </div>

          {/* Data e Horários */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Data *
              </label>
              <DatePickerPtBr
                value={formData.date}
                onChange={(iso) => setFormData({ ...formData, date: iso })}
                placeholder="dd/mm/aaaa"
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hora Início *
              </label>
              <input
                type="time"
                required
                value={formData.startTime}
                onChange={(e) => setFormData((prev) => ({
                  ...prev,
                  startTime: e.target.value,
                  duration: durationFromTimes(e.target.value, prev.endTime)
                }))}
                className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hora Fim *
              </label>
              <input
                type="time"
                required
                value={formData.endTime}
                onChange={(e) => setFormData((prev) => ({
                  ...prev,
                  endTime: e.target.value,
                  duration: durationFromTimes(prev.startTime, e.target.value)
                }))}
                className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duração (min)
              </label>
              <div className="w-full p-2.5 border-2 border-gray-200 rounded-lg bg-gray-50 text-gray-600 text-sm">
                {durationFromTimes(formData.startTime, formData.endTime)} min (calculado automaticamente)
              </div>
            </div>
          </div>

          {/* Seção de Recorrência */}
          <div className="border-t pt-4">
            <div className="flex items-center mb-3">
              <input
                type="checkbox"
                id="hasRecurrence"
                checked={formData.hasRecurrence}
                onChange={(e) => setFormData({ ...formData, hasRecurrence: e.target.checked })}
                className="mr-2 h-4 w-4"
              />
              <label htmlFor="hasRecurrence" className="text-sm font-medium text-gray-700">
                Aula recorrente (criar múltiplas aulas automaticamente)
              </label>
            </div>

            {formData.hasRecurrence && (
              <div className="space-y-4 bg-blue-50 p-4 rounded-lg">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número de aulas (total) *
                    </label>
                    <input
                      type="number"
                      min="2"
                      max="52"
                      value={formData.repetitions}
                      onChange={(e) => setFormData({ ...formData, repetitions: parseInt(e.target.value) || 2 })}
                      className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Recorrência
                    </label>
                    <select
                      value={formData.recurrenceType}
                      onChange={(e) => setFormData({ ...formData, recurrenceType: e.target.value as 'weekly' | 'weekend' })}
                      className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="weekly">Semanal</option>
                      <option value="weekend">Fins de semana</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dias da Semana *
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day, index) => (
                      <label key={index} className="flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.weekDays.includes(index)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({ ...formData, weekDays: [...formData.weekDays, index].sort() });
                            } else {
                              setFormData({ ...formData, weekDays: formData.weekDays.filter(d => d !== index) });
                            }
                          }}
                          className="mr-1 h-4 w-4"
                        />
                        <span className="text-sm">{day}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border">
                  <p className="text-sm text-gray-700">
                    <strong>Resumo:</strong> {formData.repetitions} aula{formData.repetitions !== 1 ? 's' : ''} no total
                    {formData.weekDays.length > 0 
                      ? `, nos dias marcados (até ${formData.weekDays.length} por semana)`
                      : ' — selecione os dias da semana'
                    }
                  </p>
                  {formData.hasRecurrence && formData.repetitions > 1 && (
                    <p className="text-sm text-gray-600 mt-1">
                      <strong>Data final estimada:</strong> {new Date(planningEndDateMs).toLocaleDateString('pt-BR')}
                      <span className="block text-xs text-gray-500 mt-1 font-normal">
                        Considera feriados e férias cadastrados: essas datas são puladas e a última aula pode ficar depois do que seria sem bloqueios.
                      </span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Descrição */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Descrição
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={3}
              placeholder="Descreva o conteúdo da aula..."
            />
          </div>

          {/* Requisitos */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Requisitos Especiais
            </label>
            <textarea
              value={formData.requirements}
              onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
              className="w-full p-2.5 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={2}
              placeholder="Ex: Projetor, laboratório, material específico..."
            />
          </div>

          {/* Botões */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => { resetForm(); onClose(); }}
              className="px-4 py-2 text-gray-600 border rounded-lg hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={eligibleTeachers.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              Criar Planejamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const DEFAULT_EVENT_TYPES: EventTypeConfig[] = [
  { value: 'presencial', label: 'Presencial', hasLink: false, hasRoom: true },
  { value: 'online', label: 'Online', hasLink: true, hasRoom: false },
  { value: 'hibrido', label: 'Híbrido', hasLink: true, hasRoom: true },
];

// Componente principal
const PlanejamentoPage: React.FC = () => {
  const navigate = useNavigate();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [calendarWeekStart, setCalendarWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [lessons, setLessons] = useState<PlanningLesson[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [eventTypes, setEventTypes] = useState<EventTypeConfig[]>(DEFAULT_EVENT_TYPES);
  const [filterDateStart, setFilterDateStart] = useState('');
  const [filterDateEnd, setFilterDateEnd] = useState('');
  const [filterCourseId, setFilterCourseId] = useState('');
  const [filterTurmaId, setFilterTurmaId] = useState('');
  const [filterDisciplinaId, setFilterDisciplinaId] = useState('');
  const [filterProfessorId, setFilterProfessorId] = useState('');
  const [listFilterText, setListFilterText] = useState('');
  const [filterCourses, setFilterCourses] = useState<CourseItem[]>([]);
  const [filterTurmas, setFilterTurmas] = useState<TurmaItem[]>([]);
  const [filterDisciplinas, setFilterDisciplinas] = useState<DisciplinaItem[]>([]);
  const [filterTeachers, setFilterTeachers] = useState<TeacherItem[]>([]);
  const [filters] = useState<PlanningFilters>({
    disciplinaId: '',
    turmaId: '',
    professorId: '',
    status: undefined
  });

  const [stats, setStats] = useState<PlanningStats>({
    total: 0,
    emSelecao: 0,
    professorSelecionado: 0,
    concluido: 0,
    cancelado: 0
  });

  useEffect(() => {
    loadLessons();
  }, []);

  useEffect(() => {
    const loadFilterData = async () => {
      const [coursesData, disciplinasData, turmasData, teachersData] = await Promise.all([
        getCourses(),
        getDisciplinas(),
        getTurmas(),
        getTeachers(),
      ]);
      setFilterCourses((coursesData || []).filter(c => c.status === 'active'));
      setFilterDisciplinas((disciplinasData || []).filter(d => d.status === 'ativa'));
      setFilterTurmas((turmasData || []).filter(t => t.status === 'ativa'));
      setFilterTeachers((teachersData || []).filter(t => t.status === 'ativo'));
    };
    loadFilterData();
  }, []);

  useEffect(() => {
    getSchoolSettings().then(s => {
      if (s?.event_types?.length) setEventTypes(s.event_types);
    });
  }, []);

  const loadLessons = async () => {
    try {
      const data = await planningService.listLessons();
      setLessons(data);
      updateStats(data);
    } catch (error) {
      console.error('Erro ao carregar planejamentos:', error);
    }
  };

  const updateStats = (lessonsData: PlanningLesson[]) => {
    const newStats: PlanningStats = {
      total: lessonsData.length,
      emSelecao: lessonsData.filter(l => l.status === 'em_selecao').length,
      professorSelecionado: lessonsData.filter(l => l.status === 'professor_selecionado').length,
      concluido: lessonsData.filter(l => l.status === 'concluido').length,
      cancelado: lessonsData.filter(l => l.status === 'cancelado').length
    };
    setStats(newStats);
  };

  const handleSaveLesson = async (lessonData: PlanningLesson) => {
    try {
      await planningService.createLesson(lessonData);
      loadLessons();
      alert('Planejamento salvo com sucesso!');
    } catch (error: any) {
      console.error('Erro ao salvar planejamento:', error);
      alert(error?.message || 'Erro ao salvar planejamento. Veja o console (F12) para detalhes.');
    }
  };

  const handleLessonClick = (lessonId: string) => {
    navigate(`/gestao/planejamento/${lessonId}`);
  };

  const handleDeleteLesson = async (e: React.MouseEvent, lessonId: string) => {
    e.stopPropagation();
    if (!confirm('Excluir este planejamento de aula? Esta ação não pode ser desfeita.')) return;
    try {
      const ok = await planningService.deleteLesson(lessonId);
      if (ok) {
        await loadLessons();
        alert('Planejamento excluído.');
      } else {
        alert('Não foi possível excluir.');
      }
    } catch (err) {
      alert('Erro ao excluir.');
    }
  };

  const getStatusBadge = (status: string, professorName?: string) => {
    const statusConfig = {
      em_selecao: { label: 'Em Seleção', color: 'bg-yellow-100 text-yellow-800' },
      professor_selecionado: { label: 'Professor Selecionado', color: 'bg-green-100 text-green-800' },
      concluido: { label: 'Concluído', color: 'bg-gray-100 text-gray-800' },
      cancelado: { label: 'Cancelado', color: 'bg-red-100 text-red-800' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.em_selecao;
    
    if (status === 'professor_selecionado' && professorName) {
      return (
        <div className={`px-2 py-1.5 rounded-lg text-xs font-medium ${config.color} inline-block`}>
          <div>{config.label}</div>
          <div className="text-[11px] font-normal opacity-90 mt-0.5">{professorName}</div>
        </div>
      );
    }
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  /** Turmas do curso escolhido (ou todas se nenhum curso). */
  const planningFilterTurmaOptions = useMemo(
    () =>
      filterTurmas.filter((t) => !filterCourseId || t.course_id === filterCourseId),
    [filterTurmas, filterCourseId]
  );

  /** Disciplinas da turma escolhida; senão turma, as do curso; senão curso, todas. */
  const planningFilterDisciplinaOptions = useMemo(() => {
    if (filterTurmaId) {
      const turma = filterTurmas.find((x) => x.id === filterTurmaId);
      if (turma) {
        const ids = turmaDisciplinaIdSet(turma);
        if (ids.size > 0) {
          return filterDisciplinas.filter((d) => ids.has(d.id));
        }
      }
    }
    if (filterCourseId) {
      return filterDisciplinas.filter((d) => !d.course_id || d.course_id === filterCourseId);
    }
    return filterDisciplinas;
  }, [filterDisciplinas, filterTurmas, filterTurmaId, filterCourseId]);

  const filteredLessons = lessons.filter(lesson => {
    if (filterDateStart) {
      const startMs = new Date(filterDateStart + 'T00:00:00').getTime();
      if (lesson.date < startMs) return false;
    }
    if (filterDateEnd) {
      const endMs = new Date(filterDateEnd + 'T23:59:59.999').getTime();
      if (lesson.date > endMs) return false;
    }
    if (filterCourseId && lesson.courseId !== filterCourseId) return false;
    if (filterTurmaId && lesson.turmaId !== filterTurmaId) return false;
    if (filterDisciplinaId && lesson.disciplinaId !== filterDisciplinaId) return false;
    if (filterProfessorId && lesson.professorSelecionadoId !== filterProfessorId) return false;
    if (filters.disciplinaId && lesson.disciplinaId !== filters.disciplinaId) return false;
    if (filters.status && lesson.status !== filters.status) return false;
    return true;
  });

  const displayLessons = listFilterText.trim()
    ? filteredLessons.filter(lesson => {
        const q = listFilterText.toLowerCase();
        const title = (lesson.title || '').toLowerCase();
        const disciplina = (lesson.disciplinaName || '').toLowerCase();
        const turma = (lesson.turmaName || '').toLowerCase();
        const course = (lesson.courseName || '').toLowerCase();
        const dateStr = new Date(lesson.date).toLocaleDateString('pt-BR').toLowerCase();
        const timeStr = `${lesson.startTime || ''} ${lesson.endTime || ''}`.toLowerCase();
        const status = (lesson.status || '').toLowerCase();
        const location = (lesson.location || '').toLowerCase();
        const rec = lesson.hasRecurrence ? 'recorrente' : '';
        return title.includes(q) || disciplina.includes(q) || turma.includes(q) || course.includes(q)
          || dateStr.includes(q) || timeStr.includes(q) || status.includes(q) || location.includes(q) || rec.includes(q);
      })
    : filteredLessons;

  const exportPlanningCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Título', 'Data', 'Hora', 'Disciplina', 'Turma', 'Curso', 'Tipo', 'Status', 'Recorrência', 'Professor', 'Votos (quem e comentários)'];
    const rows = displayLessons.map((l) => {
      const votosEntries = l.votes
        ? Object.entries(l.votes).map(
            ([, e]) => `${e.voterName || '?'}: ${e.comment || '(sem comentário)'}`
          )
        : [];
      const votos = votosEntries.length > 0 ? votosEntries.join(' | ') : '-';
      return [
        l.title,
        new Date(l.date).toLocaleDateString('pt-BR'),
        [l.startTime, l.endTime].filter(Boolean).join(' - ') || '-',
        l.disciplinaName,
        l.turmaName || '-',
        l.courseName || '-',
        l.modality === 'online' ? 'Online' : l.modality === 'hibrido' ? 'Híbrido' : 'Presencial',
        l.status === 'em_selecao' ? 'Em Seleção' : l.status === 'professor_selecionado' ? 'Com Professor' : l.status === 'concluido' ? 'Concluído' : l.status === 'cancelado' ? 'Cancelado' : l.status,
        l.hasRecurrence ? 'Recorrente' : 'Única',
        l.professorSelecionadoName ?? '-',
        votos
      ];
    });
    const csv = BOM + [headers.join(';'), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `planejamento_aulas_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const planningCalendarEvents: CalendarEvent[] = useMemo(() => {
    return filteredLessons
      .filter(l => l.status !== 'cancelado')
      .map(lesson => {
        const d = new Date(lesson.date);
        const [sh, sm] = (lesson.startTime || '08:00').split(':').map(Number);
        const [eh, em] = (lesson.endTime || '09:00').split(':').map(Number);
        const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), sh, sm || 0, 0).getTime();
        const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), eh, em || 0, 0).getTime();
        return {
          id: lesson.id,
          title: lesson.title,
          start,
          end,
          type: (lesson.modality as 'presencial' | 'online' | 'hibrido') || 'presencial',
          teacherId: lesson.professorSelecionadoId || '',
          turmaId: lesson.turmaId,
          disciplinaId: lesson.disciplinaId,
          courseId: lesson.courseId,
          teacherName: lesson.professorSelecionadoName,
          disciplinaName: lesson.disciplinaName,
          courseName: lesson.courseName,
          turmaName: lesson.turmaName,
          status: 'agendado',
        } as CalendarEvent;
      });
  }, [filteredLessons]);

  return (
    <div className="h-full max-h-[calc(100vh-120px)] flex flex-col">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6 flex-shrink-0">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">Planejamento de Aulas</h1>
          <p className="text-gray-600 text-sm">Gerencie o planejamento e solicitação de aulas com recorrência automática</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setView('list')}
              className={`px-3 py-1 rounded text-sm font-medium ${
                view === 'list' 
                  ? 'bg-white text-gray-900 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Lista
            </button>
            <button
              onClick={() => setView('calendar')}
              className={`px-3 py-1 rounded text-sm font-medium ${
                view === 'calendar' 
                  ? 'bg-white text-gray-900 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Calendário
            </button>
          </div>
          
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
          >
            + Nova Aula
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-6 pr-2">
        {/* Estatísticas */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg border">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-600">Total de Planejamentos</div>
          </div>
          <div className="bg-white p-4 rounded-lg border">
            <div className="text-2xl font-bold text-yellow-600">{stats.emSelecao}</div>
            <div className="text-sm text-gray-600">Em Seleção</div>
          </div>
          <div className="bg-white p-4 rounded-lg border">
            <div className="text-2xl font-bold text-green-600">{stats.professorSelecionado}</div>
            <div className="text-sm text-gray-600">Com Professor</div>
          </div>
          <div className="bg-white p-4 rounded-lg border">
            <div className="text-2xl font-bold text-gray-600">{stats.concluido}</div>
            <div className="text-sm text-gray-600">Concluídos</div>
          </div>
        </div>

        {view === 'calendar' && (
          <div className="bg-white rounded-lg border overflow-hidden">
            <WeekCalendar
              events={planningCalendarEvents}
              weekStart={calendarWeekStart}
              onPrev={() => setCalendarWeekStart(prev => addDays(prev, -7))}
              onNext={() => setCalendarWeekStart(prev => addDays(prev, 7))}
              onJumpToDate={(date) => setCalendarWeekStart(startOfWeek(date))}
              onAdd={() => setShowCreateModal(true)}
              onEdit={(ev) => handleLessonClick(ev.id)}
              startHour={7}
              endHour={22}
            />
          </div>
        )}

        {view === 'list' && (
        <div className="bg-white rounded-lg border">
          <div className="p-4 border-b">
            <h2 className="text-lg font-medium">Planejamentos de Aula</h2>
            <p className="text-sm text-gray-500 mt-0.5">Filtros opcionais por período, curso, turma, disciplina e professor. O CSV exporta conforme os filtros. Com curso e/ou turma, as listas em cascata mostram só turmas e disciplinas compatíveis.</p>
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">Início:</label>
                <input
                  type="date"
                  value={filterDateStart}
                  onChange={(e) => setFilterDateStart(e.target.value)}
                  className="px-3 py-2 border-2 border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">Término:</label>
                <input
                  type="date"
                  value={filterDateEnd}
                  onChange={(e) => setFilterDateEnd(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm"
                />
              </div>
              <select
                value={filterCourseId}
                onChange={(e) => {
                  const v = e.target.value;
                  setFilterCourseId(v);
                  setFilterTurmaId((prev) => {
                    if (!v) return prev;
                    const t = filterTurmas.find((x) => x.id === prev);
                    return t?.course_id === v ? prev : '';
                  });
                  setFilterDisciplinaId((prev) => {
                    if (!v) return prev;
                    const d = filterDisciplinas.find((x) => x.id === prev);
                    return d && (!d.course_id || d.course_id === v) ? prev : '';
                  });
                }}
                className="px-3 py-2 border-2 border-gray-300 rounded-lg bg-white text-sm min-w-[120px] focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                title="Curso"
              >
                <option value="">Curso: Todos</option>
                {filterCourses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={filterTurmaId}
                onChange={(e) => {
                  const v = e.target.value;
                  setFilterTurmaId(v);
                  setFilterDisciplinaId((prev) => {
                    if (!v) return prev;
                    const turma = filterTurmas.find((x) => x.id === v);
                    if (!turma) return '';
                    const ids = turmaDisciplinaIdSet(turma);
                    if (ids.size === 0) return prev;
                    return ids.has(prev) ? prev : '';
                  });
                }}
                className="px-3 py-2 border-2 border-gray-300 rounded-lg bg-white text-sm min-w-[120px] focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                title="Turma"
              >
                <option value="">Turma: Todas</option>
                {planningFilterTurmaOptions.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <select
                value={filterDisciplinaId}
                onChange={(e) => setFilterDisciplinaId(e.target.value)}
                className="px-3 py-2 border-2 border-gray-300 rounded-lg bg-white text-sm min-w-[120px] focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                title="Disciplina"
              >
                <option value="">Disciplina: Todas</option>
                {planningFilterDisciplinaOptions.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select
                value={filterProfessorId}
                onChange={(e) => setFilterProfessorId(e.target.value)}
                className="px-3 py-2 border-2 border-gray-300 rounded-lg bg-white text-sm min-w-[120px] focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                title="Professor"
              >
                <option value="">Professor: Todos</option>
                {filterTeachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              {displayLessons.length > 0 && (
                <button
                  type="button"
                  onClick={exportPlanningCSV}
                  className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
                >
                  📥 Exportar CSV
                </button>
              )}
            </div>
            {lessons.length > 0 && (
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Filtrar por qualquer coluna</label>
                <input
                  type="text"
                  value={listFilterText}
                  onChange={(e) => setListFilterText(e.target.value)}
                  placeholder="Título, curso, disciplina, turma, data, status..."
                  className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {listFilterText.trim() && (
                  <p className="text-xs text-gray-500 mt-1">{displayLessons.length} de {filteredLessons.length} resultado(s)</p>
                )}
              </div>
            )}
          </div>
          
          <div className="max-h-[60vh] overflow-y-auto overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Título
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data inicial
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data final
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Curso
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Disciplina
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Turma
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total de vagas
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vagas disponíveis
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {displayLessons.map((lesson) => (
                  <tr 
                    key={lesson.id} 
                    className="hover:bg-blue-50 cursor-pointer transition-colors"
                    onClick={() => handleLessonClick(lesson.id)}
                  >
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{lesson.title}</div>
                      <div className="text-sm text-gray-500">{lesson.location}</div>
                      <div className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg border-2 border-dashed border-blue-400 bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 hover:border-blue-500 transition-colors">
                        <span>Clique para ver detalhes e votar em professores</span>
                        <span aria-hidden>→</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(lesson.date).toLocaleDateString('pt-BR')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {lesson.startTime && lesson.endTime
                          ? `${lesson.startTime} – ${lesson.endTime}`
                          : lesson.startTime || lesson.endTime || '–'}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {lesson.hasRecurrence ? (
                        <div className="text-sm">
                          {lesson.endDate && lesson.endDate !== lesson.date ? (
                            <div className="text-gray-900 font-medium">{new Date(lesson.endDate).toLocaleDateString('pt-BR')}</div>
                          ) : null}
                          <div className="text-gray-700 mt-0.5">{lesson.repetitions}x</div>
                          <div className="text-gray-500">
                            {lesson.weekDays && lesson.weekDays.length} dias/semana
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Única</span>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{lesson.courseName || '–'}</div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{lesson.disciplinaName}</div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{lesson.turmaName || '–'}</div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700">
                        {eventTypes.find(t => t.value === lesson.modality)?.label ?? lesson.modality}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700">
                        {lesson.totalVagas != null ? lesson.totalVagas : '–'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700">
                        {lesson.vagasDisponiveis != null ? lesson.vagasDisponiveis : '–'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {getStatusBadge(lesson.status, lesson.professorSelecionadoName)}
                        {lesson.status === 'em_selecao' && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                            📊 Votação Aberta
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm font-medium" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLessonClick(lesson.id)}
                          className="px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        >
                          ✏️ Editar / Ver
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteLesson(e, lesson.id)}
                          className="px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                        >
                          🗑️ Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {lessons.length > 0 && displayLessons.length === 0 && (
            <p className="text-center text-gray-500 py-4 px-4">Nenhum resultado para &quot;{listFilterText}&quot;</p>
          )}
        </div>
        )}
      </div>

      <CreateLessonModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSave={handleSaveLesson}
      />
    </div>
  );
};

export default PlanejamentoPage;
