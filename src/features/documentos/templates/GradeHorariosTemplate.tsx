// =============================================
// TEMPLATE: ESCALA DE AULAS / GRADE DE HORÁRIOS
// =============================================

import type { GradeHorariosData } from '../types';

interface Props {
  data: GradeHorariosData;
}

const DAYS_ORDER = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

export default function GradeHorariosTemplate({ data }: Props) {
  // Agrupa horários por dia da semana
  const scheduleByDay = DAYS_ORDER.reduce((acc, day) => {
    acc[day] = data.schedule.filter(s => s.day_of_week === day).sort((a, b) => a.time_start.localeCompare(b.time_start));
    return acc;
  }, {} as Record<string, typeof data.schedule>);

  // Verifica quais dias têm aulas
  const activeDays = DAYS_ORDER.filter(day => scheduleByDay[day].length > 0);

  // Encontra todos os horários únicos para criar a grade
  const allTimeSlots = [...new Set(data.schedule.map(s => `${s.time_start}-${s.time_end}`))].sort();

  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-8 font-sans text-gray-800" id="grade-horarios-template">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-indigo-500 pb-4 mb-6">
        <div className="flex items-center gap-4">
          {data.school_logo ? (
            <img src={data.school_logo} alt="Logo" className="w-16 h-16 object-contain" />
          ) : (
            <div className="w-16 h-16 bg-indigo-600 rounded flex items-center justify-center text-white font-bold text-2xl">
              📅
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{data.school_name}</h1>
            <p className="text-sm text-gray-600">Grade de Horários / Escala de Aulas</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">Período:</p>
          <p className="font-semibold">{data.period_start} a {data.period_end}</p>
        </div>
      </div>

      {/* Informações da Turma */}
      <div className="bg-indigo-50 rounded-lg p-4 mb-6">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <span className="text-xs text-indigo-600 uppercase">Curso:</span>
            <p className="font-bold text-lg text-indigo-800">{data.course_name}</p>
          </div>
          <div>
            <span className="text-xs text-indigo-600 uppercase">Turma:</span>
            <p className="font-bold text-lg text-indigo-800">{data.turma_name}</p>
          </div>
          <div>
            <span className="text-xs text-indigo-600 uppercase">Turno:</span>
            <p className="font-bold text-lg text-indigo-800">{data.turno}</p>
          </div>
        </div>
      </div>

      {/* Grade de Horários - Formato Tabela */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-3 text-indigo-800 border-b border-indigo-200 pb-2">
          📅 Grade Semanal
        </h3>
        
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-indigo-600 text-white">
              <th className="border border-indigo-700 p-2 w-20 text-center">Horário</th>
              {activeDays.map(day => (
                <th key={day} className="border border-indigo-700 p-2 text-center">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allTimeSlots.map((slot, index) => {
              const [timeStart, timeEnd] = slot.split('-');
              return (
                <tr key={slot} className={index % 2 === 0 ? 'bg-white' : 'bg-indigo-50'}>
                  <td className="border border-gray-300 p-2 text-center font-mono font-semibold bg-gray-100">
                    <div>{timeStart}</div>
                    <div className="text-gray-400">às</div>
                    <div>{timeEnd}</div>
                  </td>
                  {activeDays.map(day => {
                    const lesson = scheduleByDay[day].find(s => 
                      s.time_start === timeStart && s.time_end === timeEnd
                    );
                    if (lesson) {
                      return (
                        <td key={day} className="border border-gray-300 p-2 text-center" 
                            style={{ backgroundColor: lesson.color ? `${lesson.color}20` : undefined }}>
                          <div className="font-semibold text-sm" style={{ color: lesson.color }}>{lesson.disciplina_name}</div>
                          <div className="text-gray-600 text-xs mt-1">Prof. {lesson.professor_name}</div>
                          {lesson.room_name && (
                            <div className="text-gray-500 text-xs">Sala: {lesson.room_name}</div>
                          )}
                        </td>
                      );
                    }
                    return (
                      <td key={day} className="border border-gray-300 p-2 text-center text-gray-300">
                        -
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Lista Detalhada por Dia */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-3 text-indigo-800 border-b border-indigo-200 pb-2">
          📋 Detalhamento por Dia
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          {activeDays.map(day => (
            <div key={day} className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-indigo-600 text-white font-semibold p-2 text-center">
                {day}-feira
              </div>
              <div className="p-2">
                {scheduleByDay[day].length > 0 ? (
                  <ul className="space-y-2">
                    {scheduleByDay[day].map((lesson, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs">
                        <span className="font-mono bg-gray-100 px-1 py-0.5 rounded text-nowrap">
                          {lesson.time_start}
                        </span>
                        <div>
                          <div className="font-medium">{lesson.disciplina_name}</div>
                          <div className="text-gray-500">
                            {lesson.professor_name} {lesson.room_name && `• ${lesson.room_name}`}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-400 text-center text-sm py-2">Sem aulas</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Legenda de Cores (se houver) */}
      {data.schedule.some(s => s.color) && (
        <div className="mb-6">
          <h3 className="text-sm font-bold mb-2 text-indigo-800">Legenda:</h3>
          <div className="flex flex-wrap gap-3">
            {[...new Set(data.schedule.map(s => s.disciplina_name))].map(disciplina => {
              const lesson = data.schedule.find(s => s.disciplina_name === disciplina);
              return (
                <div key={disciplina} className="flex items-center gap-1 text-xs">
                  <div 
                    className="w-3 h-3 rounded" 
                    style={{ backgroundColor: lesson?.color || '#6366f1' }}
                  />
                  <span>{disciplina}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Observações */}
      {data.observations && (
        <div className="mb-6">
          <h3 className="text-sm font-bold mb-2 text-indigo-800">Observações:</h3>
          <div className="bg-gray-50 border border-gray-200 rounded p-3 text-sm">
            {data.observations}
          </div>
        </div>
      )}

      {/* Rodapé */}
      <div className="absolute bottom-6 left-8 right-8 text-xs text-gray-400 flex justify-between border-t border-gray-200 pt-2">
        <span>Grade de Horários - {data.turma_name}</span>
        <span>Válido de {data.period_start} a {data.period_end}</span>
      </div>
    </div>
  );
}
