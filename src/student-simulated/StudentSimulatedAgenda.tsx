import { useState, useEffect } from 'react';
import { getEvents, type EventItem } from '../lib/storage';
import { useStudentPreview } from '../contexts/StudentPreviewContext';

export default function StudentSimulatedAgenda() {
  const { previewCourse, previewTurma } = useStudentPreview();
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    // Carregar eventos relacionados à turma do aluno
    const allEvents = getEvents();
    const studentEvents = allEvents.filter(event => 
      event.turmaId === previewTurma?.id ||
      event.courseId === previewCourse?.id
    );
    setEvents(studentEvents);
  }, [previewCourse, previewTurma]);

  const sortedEvents = events.sort((a, b) => a.start - b.start);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Minha Agenda</h1>
        <p className="text-gray-600">Visualize suas aulas e eventos programados</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Próximos Eventos ({sortedEvents.length})
          </h3>
        </div>
        
        <div className="divide-y divide-gray-200">
          {sortedEvents.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="text-lg font-medium">Nenhum evento programado</div>
              <p className="mt-2">Não há aulas ou eventos cadastrados para sua turma</p>
            </div>
          ) : (
            sortedEvents.map((event) => (
              <div key={event.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="text-lg font-medium text-gray-900 mb-1">
                      {event.title}
                    </h4>
                    
                    <div className="flex items-center text-sm text-gray-500 space-x-4 mb-2">
                      <span className="flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        {new Date(event.start).toLocaleDateString()}
                      </span>
                      <span className="flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {new Date(event.start).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - 
                        {new Date(event.end).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>

                    <div className="flex items-center space-x-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        event.type === 'online' ? 'bg-blue-100 text-blue-800' :
                        event.type === 'presencial' ? 'bg-green-100 text-green-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {event.type === 'online' ? '💻 Online' : 
                         event.type === 'presencial' ? '🏫 Presencial' : '🔄 Híbrido'}
                      </span>
                      
                      {event.location && (
                        <span className="text-sm text-gray-600">
                          📍 {event.location}
                        </span>
                      )}
                    </div>

                    {event.meetLink && (
                      <div className="mt-2">
                        <button
                          onClick={() => alert('Em modo simulação: O link da reunião seria aberto aqui.')}
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          🔗 Acessar reunião
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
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
              Visualização da Agenda
            </h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>
                Esta é uma simulação da agenda do aluno. Os eventos mostrados são filtrados 
                com base na turma selecionada. Links de reunião e interações são simulados.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
