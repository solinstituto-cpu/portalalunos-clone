import { useEffect, useState, useMemo } from 'react';
import { getEvents, getDisciplinas, getStudents, getPortalStudentEnrollments, getAttendanceByStudent, eventMatchesStudentEnrollments, type EventItem, type DisciplinaItem, type AttendanceItem, type StudentEnrollment } from '../lib/supabaseService';
import { isLessonCancelled } from '../lib/lessonCancelled';
import { getCurrentUser } from '../lib/storage';
import { useTheme } from '../contexts/ThemeContext';
import { useStudentPreview } from '../contexts/StudentPreviewContext';

// Verifica se é role de aluno (aceita variações)
function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

type AttendanceRecord = {
  event: EventItem;
  present: boolean | undefined;
  lessonCancelled?: boolean;
};

type DisciplineStats = {
  disciplinaId: string;
  disciplinaName: string;
  totalClasses: number;
  present: number;
  absent: number;
  notMarked: number;
  cancelled: number;
  percentage: number;
};

export default function StudentFrequencia() {
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [viewMode, setViewMode] = useState<'summary' | 'history'>('summary');
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const { isPreviewMode, currentStudent } = useStudentPreview();

  useEffect(() => {
    loadData();
  }, [isPreviewMode, currentStudent?.id]);

  const loadData = async () => {
    const user = getCurrentUser();
    const isPreviewWithStudent = isPreviewMode && currentStudent;
    if (!isPreviewWithStudent && (!user || !isStudentRole(user.role))) {
      setLoading(false);
      return;
    }

    const effectiveId = isPreviewWithStudent ? currentStudent!.id : user!.id;
    try {
      const [disciplinasData, studentsData, allEvents, enrollments] = await Promise.all([
        getDisciplinas(),
        getStudents(),
        getEvents(),
        getPortalStudentEnrollments(effectiveId),
      ]);
      setDisciplinas(disciplinasData);

      const student = studentsData.find((s: { user_id?: string; id?: string }) => s.user_id === effectiveId || s.id === effectiveId);
      if (!student) {
        setLoading(false);
        return;
      }

      // Buscar frequências da tabela attendance
      const studentAttendanceRecords = await getAttendanceByStudent(student.id);
      
      // Criar mapa de frequências por event_id
      const attendanceByEventId = new Map<string, AttendanceItem>();
      studentAttendanceRecords.forEach(att => {
        if (att.event_id) {
          attendanceByEventId.set(att.event_id, att);
        }
      });

      const turmaIdLegacy = isPreviewWithStudent ? currentStudent!.turmaId : user!.turmaId;
      const courseIdLegacy = isPreviewWithStudent ? currentStudent!.courseId : user!.courseId;

      /** Com matrícula: só aulas da(s) turma(s) do aluno (+ filtro por disciplina_ids se preenchido). Sem matrícula na API: turma do perfil (nunca só curso, que somaria todas as turmas). */
      let studentEvents: EventItem[];
      if (enrollments.length > 0) {
        studentEvents = allEvents.filter((event) => eventMatchesStudentEnrollments(event, enrollments));
      } else if (turmaIdLegacy) {
        const synthetic: StudentEnrollment[] = [
          {
            id: 'legacy',
            user_id: effectiveId,
            student_id: student.id,
            course_id: courseIdLegacy || '',
            turma_id: turmaIdLegacy,
            disciplina_ids: [],
          },
        ];
        studentEvents = allEvents.filter((event) => eventMatchesStudentEnrollments(event, synthetic));
      } else if (courseIdLegacy) {
        studentEvents = allEvents.filter((event) => event.course_id === courseIdLegacy);
      } else {
        studentEvents = [];
      }

      // Montar registros de presença usando a tabela attendance
      const attendanceRecords: AttendanceRecord[] = studentEvents.map(event => {
        if (isLessonCancelled(event)) {
          return { event, present: undefined, lessonCancelled: true };
        }
        const attendanceEntry = attendanceByEventId.get(event.id);
        let present: boolean | undefined = undefined;
        
        if (attendanceEntry) {
          // Converter status da tabela para boolean
          if (attendanceEntry.status === 'presente') {
            present = true;
          } else if (attendanceEntry.status === 'ausente' || attendanceEntry.status === 'falta') {
            present = false;
          } else if (attendanceEntry.status === 'justificado') {
            present = true; // Justificado conta como presença para frequência
          }
        } else {
          // Fallback para o formato antigo (attendance_list no evento)
          const legacyEntry = event.attendance_list?.find(a => a.studentId === student.id);
          if (legacyEntry) {
            present = legacyEntry.present;
          }
        }
        
        return {
          event,
          present
        };
      }).sort((a, b) => new Date(b.event.start_time).getTime() - new Date(a.event.start_time).getTime());

      setRecords(attendanceRecords);
    } catch (error) {
      console.error('Erro ao carregar frequência:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calcular estatísticas por disciplina
  const disciplineStats = useMemo(() => {
    const statsMap: Map<string, DisciplineStats> = new Map();

    records.forEach(record => {
      const discId = record.event.disciplina_id;
      if (!discId) return;

      if (!statsMap.has(discId)) {
        const disciplina = disciplinas.find(d => d.id === discId);
        statsMap.set(discId, {
          disciplinaId: discId,
          disciplinaName: disciplina?.name || 'Sem disciplina',
          totalClasses: 0,
          present: 0,
          absent: 0,
          notMarked: 0,
          cancelled: 0,
          percentage: 0
        });
      }

      const stats = statsMap.get(discId)!;
      stats.totalClasses++;
      if (record.lessonCancelled) {
        stats.cancelled++;
        return;
      }
      if (record.present === true) {
        stats.present++;
      } else if (record.present === false) {
        stats.absent++;
      } else {
        stats.notMarked++;
      }
    });

    // Calcular porcentagens
    statsMap.forEach(stats => {
      const markedClasses = stats.present + stats.absent;
      stats.percentage = markedClasses > 0 ? Math.round((stats.present / markedClasses) * 100) : 100;
    });

    return Array.from(statsMap.values()).sort((a, b) => a.disciplinaName.localeCompare(b.disciplinaName));
  }, [records, disciplinas]);

  // Estatísticas gerais
  const overallStats = useMemo(() => {
    const active = records.filter(r => !r.lessonCancelled);
    const cancelled = records.filter(r => r.lessonCancelled).length;
    const total = active.length;
    const present = active.filter(r => r.present === true).length;
    const absent = active.filter(r => r.present === false).length;
    const notMarked = active.filter(r => r.present === undefined).length;
    const markedClasses = present + absent;
    const percentage = markedClasses > 0 ? Math.round((present / markedClasses) * 100) : 100;

    return { total, present, absent, notMarked, percentage, cancelled };
  }, [records]);

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPercentageColor = (percentage: number) => {
    if (percentage >= 75) return 'text-green-600';
    if (percentage >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getPercentageBg = (percentage: number) => {
    if (percentage >= 75) return 'bg-green-500';
    if (percentage >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`rounded-lg shadow-md p-6 border ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
        <div className="flex justify-between items-start">
          <div>
            <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Minha Frequência</h1>
            <p className={`mt-1 ${isDark ? 'text-blue-200' : 'text-gray-600'}`}>
              Acompanhe sua presença nas aulas
            </p>
          </div>
          <div className={`flex rounded-lg p-1 ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}>
            <button
              onClick={() => setViewMode('summary')}
              className={`px-3 py-1.5 text-sm rounded ${viewMode === 'summary' ? (isDark ? 'bg-white/20 text-white shadow' : 'bg-white shadow text-blue-700') : (isDark ? 'text-blue-200' : 'text-gray-600')}`}
            >
              Resumo
            </button>
            <button
              onClick={() => setViewMode('history')}
              className={`px-3 py-1.5 text-sm rounded ${viewMode === 'history' ? (isDark ? 'bg-white/20 text-white shadow' : 'bg-white shadow text-blue-700') : (isDark ? 'text-blue-200' : 'text-gray-600')}`}
            >
              Histórico
            </button>
          </div>
        </div>
      </div>

      {/* Estatísticas Gerais */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className={`rounded-lg shadow p-4 border text-center ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          <div className="text-3xl font-bold text-blue-600">{overallStats.total}</div>
          <div className={`text-sm ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Total de Aulas</div>
          {overallStats.cancelled > 0 && (
            <div className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
              {overallStats.cancelled} cancelada{overallStats.cancelled !== 1 ? 's' : ''} (fora da frequência)
            </div>
          )}
        </div>
        <div className={`rounded-lg shadow p-4 border text-center ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          <div className="text-3xl font-bold text-green-600">{overallStats.present}</div>
          <div className={`text-sm ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Presenças</div>
        </div>
        <div className={`rounded-lg shadow p-4 border text-center ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          <div className="text-3xl font-bold text-red-600">{overallStats.absent}</div>
          <div className={`text-sm ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Faltas</div>
        </div>
        <div className={`rounded-lg shadow p-4 border text-center ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          <div className={`text-3xl font-bold ${getPercentageColor(overallStats.percentage)}`}>
            {overallStats.percentage}%
          </div>
          <div className={`text-sm ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>Frequência</div>
        </div>
      </div>

      {/* Alerta de frequência baixa */}
      {overallStats.percentage < 75 && overallStats.present + overallStats.absent > 0 && (
        <div className={`rounded-lg p-4 border ${isDark ? 'bg-amber-500/20 border-amber-400/30' : 'bg-yellow-50 border-yellow-200'}`}>
          <div className="flex items-start gap-3">
            <div className="text-2xl">⚠️</div>
            <div>
              <h3 className={`font-medium ${isDark ? 'text-amber-200' : 'text-yellow-800'}`}>Atenção à sua frequência!</h3>
              <p className={`text-sm mt-1 ${isDark ? 'text-amber-300' : 'text-yellow-700'}`}>
                Sua frequência está abaixo de 75%. Mantenha-se presente nas aulas para não comprometer seu rendimento acadêmico.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* View: Resumo por disciplina */}
      {viewMode === 'summary' && (
        <div className={`rounded-lg shadow border overflow-hidden ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          <div className={`p-4 border-b ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>Frequência por Disciplina</h2>
          </div>
          
          {disciplineStats.length === 0 ? (
            <div className={`p-8 text-center ${isDark ? 'text-blue-300' : 'text-gray-500'}`}>
              <div className="text-4xl mb-3">📊</div>
              <p>Nenhuma aula registrada ainda</p>
            </div>
          ) : (
            <div className={isDark ? 'divide-y divide-white/10' : 'divide-y'}>
              {disciplineStats.map(stats => (
                <div key={stats.disciplinaId} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-800'}`}>{stats.disciplinaName}</h3>
                    <span className={`font-bold ${getPercentageColor(stats.percentage)}`}>
                      {stats.percentage}%
                    </span>
                  </div>
                  
                  {/* Barra de progresso */}
                  <div className={`h-2 rounded-full overflow-hidden mb-2 ${isDark ? 'bg-white/20' : 'bg-gray-200'}`}>
                    <div 
                      className={`h-full ${getPercentageBg(stats.percentage)} transition-all`}
                      style={{ width: `${stats.percentage}%` }}
                    />
                  </div>
                  
                  <div className={`flex items-center gap-4 text-xs ${isDark ? 'text-blue-400' : 'text-gray-500'}`}>
                    <span>{stats.totalClasses} aulas</span>
                    <span className="text-green-600">{stats.present} presenças</span>
                    <span className="text-red-600">{stats.absent} faltas</span>
                    {stats.notMarked > 0 && (
                      <span className={isDark ? 'text-blue-500' : 'text-gray-400'}>{stats.notMarked} não lançada{stats.notMarked !== 1 ? 's' : ''}</span>
                    )}
                    {stats.cancelled > 0 && (
                      <span className={isDark ? 'text-slate-400' : 'text-gray-500'}>{stats.cancelled} cancelada{stats.cancelled !== 1 ? 's' : ''}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* View: Histórico detalhado */}
      {viewMode === 'history' && (
        <div className={`rounded-lg shadow border overflow-hidden ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
          <div className={`p-4 border-b ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>Histórico de Aulas</h2>
          </div>
          
          {records.length === 0 ? (
            <div className={`p-8 text-center ${isDark ? 'text-blue-300' : 'text-gray-500'}`}>
              <div className="text-4xl mb-3">📋</div>
              <p>Nenhuma aula no histórico</p>
            </div>
          ) : (
            <div className={`max-h-[500px] overflow-y-auto ${isDark ? 'divide-y divide-white/10' : 'divide-y'}`}>
              {records.map(record => {
                const disciplina = disciplinas.find(d => d.id === record.event.disciplina_id);
                
                return (
                  <div
                    key={record.event.id}
                    className={`p-4 ${record.lessonCancelled ? (isDark ? 'opacity-70 bg-white/5' : 'bg-gray-50/90') : ''} ${isDark ? 'hover:bg-white/10' : 'hover:bg-gray-50'}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className={`font-medium ${record.lessonCancelled ? (isDark ? 'text-slate-300' : 'text-gray-500') : isDark ? 'text-white' : 'text-gray-800'}`}>{record.event.title}</div>
                        <div className={`text-sm mt-1 ${record.lessonCancelled ? (isDark ? 'text-slate-500' : 'text-gray-400') : isDark ? 'text-blue-300' : 'text-gray-500'}`}>
                          <span>📅 {formatDate(record.event.start_time)}</span>
                          <span className="mx-2">•</span>
                          <span>🕐 {formatTime(record.event.start_time)}</span>
                          {disciplina && (
                            <>
                              <span className="mx-2">•</span>
                              <span>📚 {disciplina.name}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex-shrink-0 ml-4">
                        {record.lessonCancelled ? (
                          <span className={`px-3 py-1 text-sm rounded-full font-medium ${isDark ? 'bg-slate-600/80 text-slate-100' : 'bg-gray-200 text-gray-700'}`}>
                            Cancelada
                          </span>
                        ) : (
                          <>
                        {record.present === true && (
                          <span className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full font-medium">
                            ✓ Presente
                          </span>
                        )}
                        {record.present === false && (
                          <span className="px-3 py-1 bg-red-100 text-red-800 text-sm rounded-full font-medium">
                            ✗ Falta
                          </span>
                        )}
                        {record.present === undefined && (
                          <span className={`px-3 py-1 text-sm rounded-full ${isDark ? 'bg-white/10 text-blue-300' : 'bg-gray-100 text-gray-600'}`}>
                            — Não lançada
                          </span>
                        )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
