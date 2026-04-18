import React, { useState, useEffect } from 'react';
import { getRooms, upsertRoom, deleteRoom, getEvents, type RoomItem, type EventItem } from '../lib/supabaseService';
import { currentUserHasPermission, logGestaoAuditoria } from '../lib/storage';

const Salas: React.FC = () => {
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [showConflicts, setShowConflicts] = useState<string | null>(null);
  const [roomToDelete, setRoomToDelete] = useState<RoomItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [roomsData, eventsData] = await Promise.all([
      getRooms(),
      getEvents()
    ]);
    setRooms(roomsData);
    setEvents(eventsData);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const resourcesInput = formData.get('resources') as string;
    const resources = resourcesInput 
      ? resourcesInput.split(',').map(item => item.trim()).filter(Boolean)
      : [];

    const capacityStr = formData.get('capacity') as string;
    const capacity = capacityStr ? parseInt(capacityStr, 10) : 0;
    if (isNaN(capacity) || capacity < 0) {
      alert('Informe uma capacidade válida (número maior ou igual a 0).');
      return;
    }

    const room: Partial<RoomItem> = {
      id: editingRoom?.id,
      name: (formData.get('name') as string)?.trim() || '',
      capacity,
      type: formData.get('type') as 'sala' | 'laboratorio' | 'auditorio' | 'online',
      resources,
      status: formData.get('status') as 'ativo' | 'inativo' | 'manutencao'
    };

    if (!room.name) {
      alert('Informe o nome da sala.');
      return;
    }

    try {
      await upsertRoom(room);
      logGestaoAuditoria(
        editingRoom ? 'Edição' : 'Criação',
        'Salas',
        `${editingRoom ? 'Alterou' : 'Cadastrou'} sala "${room.name}" · tipo ${room.type} · capacidade ${room.capacity}`
      );
      await loadData();
      setShowModal(false);
      setEditingRoom(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar sala. Tente novamente.';
      alert('❌ ' + msg);
    }
  };

  const handleEdit = (room: RoomItem) => {
    setEditingRoom(room);
    setShowModal(true);
  };

  const canDeleteRooms = currentUserHasPermission('delete_rooms');

  const handleDelete = async (id: string) => {
    const name = roomToDelete?.name || rooms.find((r) => r.id === id)?.name || id;
    await deleteRoom(id);
    logGestaoAuditoria('Exclusão', 'Salas', `Excluiu sala "${name}"`);
    await loadData();
    setRoomToDelete(null);
  };

  const checkRoomSchedule = (roomId: string) => {
    setShowConflicts(roomId);
  };

  const getRoomEvents = (roomId: string) => {
    const now = Date.now();
    const weekLater = now + 7 * 24 * 60 * 60 * 1000;
    return events.filter(e => 
      e.room_id === roomId && 
      new Date(e.start_time).getTime() >= now && 
      new Date(e.start_time).getTime() <= weekLater
    );
  };

  const getRoomTypeColor = (type?: string) => {
    switch (type) {
      case 'sala': return 'bg-blue-100 text-blue-800';
      case 'laboratorio': return 'bg-green-100 text-green-800';
      case 'auditorio': return 'bg-purple-100 text-purple-800';
      case 'online': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'ativo': return 'bg-green-100 text-green-800';
      case 'inativo': return 'bg-yellow-100 text-yellow-800';
      case 'manutencao': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredRooms = filterText.trim()
    ? rooms.filter((r) => {
        const k = filterText.toLowerCase().trim();
        const name = (r.name || '').toLowerCase();
        const type = (r.type || '').toLowerCase();
        const status = (r.status || '').toLowerCase();
        const cap = (r.capacity != null ? String(r.capacity) : '').toLowerCase();
        const resources = (r.resources || []).join(' ').toLowerCase();
        return name.includes(k) || type.includes(k) || status.includes(k) || cap.includes(k) || resources.includes(k);
      })
    : rooms;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestão de Salas</h1>
          <p className="text-gray-600">Gerencie salas, laboratórios e espaços da instituição</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-2 rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          + Nova Sala
        </button>
      </div>

      {rooms.length > 0 && (
        <div className="mb-4 bg-white rounded-xl shadow-sm border border-gray-200 p-3">
          <label className="block text-sm font-medium text-gray-700 mb-1">Filtrar por qualquer coluna</label>
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Digite nome, tipo, status, capacidade ou recursos..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
          {filterText.trim() && (
            <p className="text-xs text-gray-500 mt-1">{filteredRooms.length} de {rooms.length} resultado(s)</p>
          )}
        </div>
      )}
      {rooms.length === 0 ? (
        <div className="text-center py-12">
          <div className="bg-orange-50 rounded-lg p-8 max-w-md mx-auto">
            <div className="text-orange-400 text-5xl mb-4">🏛️</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhuma sala cadastrada</h3>
            <p className="text-gray-600 mb-4">Comece criando sua primeira sala ou laboratório</p>
            <button
              onClick={() => setShowModal(true)}
              className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-200"
            >
              Criar Primeira Sala
            </button>
          </div>
        </div>
      ) : (
        <div className="max-h-[65vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRooms.map((room) => (
            <div key={room.id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 border border-gray-200">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{room.name}</h3>
                  </div>
                  <div className="flex space-x-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoomTypeColor(room.type)}`}>
                      {room.type}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(room.status)}`}>
                      {room.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <span className="text-orange-500 mr-2">👥</span>
                    <span>Capacidade: {room.capacity} pessoas</span>
                  </div>
                  
                  {room.resources && room.resources.length > 0 && (
                    <div className="flex items-center text-sm text-gray-600">
                      <span className="text-orange-500 mr-2">🔧</span>
                      <span>Recursos: {room.resources.join(', ')}</span>
                    </div>
                  )}
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(room)}
                    className="flex-1 bg-blue-50 text-blue-700 px-3 py-2 rounded-lg hover:bg-blue-100 transition-colors duration-200 text-sm font-medium"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => checkRoomSchedule(room.id)}
                    className="flex-1 bg-orange-50 text-orange-700 px-3 py-2 rounded-lg hover:bg-orange-100 transition-colors duration-200 text-sm font-medium"
                  >
                    Agenda
                  </button>
                  {canDeleteRooms && (
                    <button
                      onClick={() => setRoomToDelete(room)}
                      className="flex-1 bg-red-50 text-red-700 px-3 py-2 rounded-lg hover:bg-red-100 transition-colors duration-200 text-sm font-medium"
                    >
                      Excluir
                    </button>
                  )}
                </div>
              </div>
            </div>
            ))}
          </div>
        </div>
      )}
      {rooms.length > 0 && filteredRooms.length === 0 && (
        <p className="text-center text-gray-500 py-4">Nenhum resultado para &quot;{filterText}&quot;</p>
      )}

      {/* Modal de Criação/Edição de Sala */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => { setShowModal(false); setEditingRoom(null); }} />
          <div className="relative bg-white rounded-xl shadow-lg border border-gray-200 w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2 border-b border-gray-100 flex-shrink-0">
              <h2 className="text-base font-semibold text-gray-900">
                {editingRoom ? 'Editar Sala' : 'Nova Sala'}
              </h2>
              <button
                type="button"
                onClick={() => { setShowModal(false); setEditingRoom(null); }}
                className="text-gray-400 hover:text-gray-600 p-1 -m-1 rounded transition-colors"
                aria-label="Fechar"
              >
                <span className="text-xl leading-none">×</span>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="px-4 py-3 overflow-y-auto flex-1 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-0.5">
                    Nome da Sala *
                  </label>
                  <input
                    type="text"
                    name="name"
                    defaultValue={editingRoom?.name || ''}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
                    placeholder="Ex: Sala 101, Lab de Informática"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-0.5">
                    Tipo *
                  </label>
                  <select
                    name="type"
                    defaultValue={editingRoom?.type || 'sala'}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
                  >
                    <option value="sala">Sala de Aula</option>
                    <option value="laboratorio">Laboratório</option>
                    <option value="auditorio">Auditório</option>
                    <option value="online">Online</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-0.5">
                    Capacidade *
                  </label>
                  <input
                    type="number"
                    name="capacity"
                    defaultValue={editingRoom?.capacity || ''}
                    required
                    min="1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
                    placeholder="Número de pessoas"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-0.5">
                    Status *
                  </label>
                  <select
                    name="status"
                    defaultValue={editingRoom?.status || 'ativo'}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
                  >
                    <option value="ativo">Ativo</option>
                    <option value="inativo">Inativo</option>
                    <option value="manutencao">Em Manutenção</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-0.5">
                    Recursos
                  </label>
                  <input
                    type="text"
                    name="resources"
                    defaultValue={editingRoom?.resources?.join(', ') || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
                    placeholder="Ex: projetor, computadores (separados por vírgula)"
                  />
                </div>
              </div>
              <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50/50 flex gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setEditingRoom(null); }}
                  className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 text-sm font-medium text-white btn-primary-dynamic rounded-lg transition-colors"
                >
                  {editingRoom ? 'Atualizar' : 'Criar'} Sala
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Agenda da Sala */}
      {showConflicts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowConflicts(null)} />
          <div className="relative bg-white rounded-xl shadow-lg border border-gray-200 w-full max-w-md overflow-hidden max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 px-4 pt-3 pb-2 border-b border-gray-100 flex-shrink-0">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Agenda da Sala
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {getRoomEvents(showConflicts).length === 0
                    ? 'Próximos 7 dias'
                    : `${getRoomEvents(showConflicts).length} evento(s) na próxima semana`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConflicts(null)}
                className="text-gray-400 hover:text-gray-600 p-1 -m-1 rounded transition-colors"
                aria-label="Fechar"
              >
                <span className="text-xl leading-none">×</span>
              </button>
            </div>
            <div className="px-4 py-2 max-h-[50vh] overflow-y-auto flex-1 min-h-0">
              {getRoomEvents(showConflicts).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-5 text-center">
                  <span className="text-2xl mb-1.5">📅</span>
                  <p className="text-sm text-gray-600 font-medium">Nenhum evento agendado</p>
                  <p className="text-xs text-gray-400 mt-0.5">Sala disponível na próxima semana</p>
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {getRoomEvents(showConflicts).map((event) => (
                    <li
                      key={event.id}
                      className="flex gap-2.5 p-2.5 rounded-lg bg-orange-50/80 border border-orange-100 hover:bg-orange-50 transition-colors"
                    >
                      <span className="flex-shrink-0 w-1 rounded-full bg-orange-400" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900 text-sm leading-tight">
                          {event.title}
                        </p>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {new Date(event.start_time).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                          {' · '}
                          {new Date(event.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          {' – '}
                          {new Date(event.end_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50/50 flex justify-end flex-shrink-0">
              <button
                onClick={() => setShowConflicts(null)}
                className="px-3 py-1.5 text-sm font-medium text-white btn-primary-dynamic rounded-lg transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      {roomToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setRoomToDelete(null)} />
          <div className="relative bg-white rounded-xl shadow-lg border border-gray-200 w-full max-w-sm overflow-hidden">
            <div className="px-4 pt-4 pb-3">
              <h2 className="text-base font-semibold text-gray-900">
                Confirmar exclusão
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Deseja realmente excluir a sala <strong>{roomToDelete.name}</strong>? Esta ação não pode ser desfeita.
              </p>
            </div>
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/50 flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setRoomToDelete(null)}
                className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => roomToDelete.id && handleDelete(roomToDelete.id)}
                className="px-3 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Salas;
