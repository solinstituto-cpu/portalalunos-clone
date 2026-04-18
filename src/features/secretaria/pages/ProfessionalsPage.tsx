import { useState, useEffect } from 'react';
import type { Professional } from '../types';
import { professionalService } from '../services/secretariaService';
import { currentUserHasPermission } from '../../../lib/storage';

interface ProfessionalPrice {
  id: string;
  value: number;
  description: string;
}

export default function ProfessionalsPage() {
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProfessional, setEditingProfessional] = useState<Professional | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [newProfessional, setNewProfessional] = useState({
    name: '',
    specialty: '',
    crmOrEquivalent: '',
    prices: [] as ProfessionalPrice[]
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const data = await professionalService.list();
    setProfessionals(data);
  };

  const filteredProfessionals = professionals.filter(prof =>
    prof.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prof.specialty.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (prof.crmOrEquivalent && prof.crmOrEquivalent.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAddProfessional = async () => {
    if (!newProfessional.name.trim() || !newProfessional.specialty.trim()) {
      alert('Nome e especialidade são obrigatórios!');
      return;
    }
    await professionalService.create({
      name: newProfessional.name.trim(),
      specialty: newProfessional.specialty.trim(),
      crmOrEquivalent: newProfessional.crmOrEquivalent.trim() || undefined,
      isActive: true,
      prices: newProfessional.prices,
    });
    resetForm();
    await loadData();
  };

  const handleEditProfessional = async () => {
    if (!editingProfessional || !editingProfessional.name.trim() || !editingProfessional.specialty.trim()) {
      alert('Nome e especialidade são obrigatórios!');
      return;
    }
    await professionalService.update(editingProfessional.id, {
      name: editingProfessional.name.trim(),
      specialty: editingProfessional.specialty.trim(),
      crmOrEquivalent: editingProfessional.crmOrEquivalent?.trim() || undefined,
      prices: editingProfessional.prices || [],
    });
    setShowEditModal(false);
    setEditingProfessional(null);
    await loadData();
  };

  const openEditModal = (professional: Professional) => {
    setEditingProfessional({
      ...professional,
      prices: professional.prices || []
    });
    setShowEditModal(true);
  };

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    await professionalService.update(id, { isActive: !currentStatus });
    await loadData();
  };

  const handleDeleteProfessional = async (id: string, name: string) => {
    if (!confirm(`Tem certeza que deseja excluir o profissional "${name}"? Esta ação não pode ser desfeita.`)) return;
    try {
      await professionalService.delete(id);
      await loadData();
      alert('Profissional excluído com sucesso!');
    } catch (error) {
      alert(`Erro ao excluir profissional: ${error}`);
    }
  };

  const addPrice = (isEdit = false) => {
    const newPrice: ProfessionalPrice = {
      id: Date.now().toString(),
      value: 0,
      description: ''
    };

    if (isEdit && editingProfessional) {
      setEditingProfessional({
        ...editingProfessional,
        prices: [...(editingProfessional.prices || []), newPrice]
      });
    } else {
      setNewProfessional({
        ...newProfessional,
        prices: [...newProfessional.prices, newPrice]
      });
    }
  };

  const updatePrice = (priceId: string, field: 'value' | 'description', value: string | number, isEdit = false) => {
    if (isEdit && editingProfessional) {
      setEditingProfessional({
        ...editingProfessional,
        prices: (editingProfessional.prices || []).map(price =>
          price.id === priceId ? { ...price, [field]: value } : price
        )
      });
    } else {
      setNewProfessional({
        ...newProfessional,
        prices: newProfessional.prices.map(price =>
          price.id === priceId ? { ...price, [field]: value } : price
        )
      });
    }
  };

  const removePrice = (priceId: string, isEdit = false) => {
    if (isEdit && editingProfessional) {
      setEditingProfessional({
        ...editingProfessional,
        prices: (editingProfessional.prices || []).filter(price => price.id !== priceId)
      });
    } else {
      setNewProfessional({
        ...newProfessional,
        prices: newProfessional.prices.filter(price => price.id !== priceId)
      });
    }
  };

  const canDeleteProfessionals =
    currentUserHasPermission('delete_professionals') || currentUserHasPermission('professionals_delete');
  const canEditProfessionals = currentUserHasPermission('professionals_edit');

  const resetForm = () => {
    setNewProfessional({
      name: '',
      specialty: '',
      crmOrEquivalent: '',
      prices: []
    });
    setShowAddModal(false);
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive 
      ? 'bg-green-100 text-green-800' 
      : 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              👩‍⚕️ Profissionais
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Gerenciamento de médicos e profissionais da saúde
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
          >
            <span className="hidden sm:inline">➕ Novo Profissional</span>
            <span className="sm:hidden">➕ Novo</span>
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <input
          type="text"
          placeholder="Buscar por nome, especialidade ou CRM..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
        />
      </div>

      {/* Lista de Profissionais */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
          <h2 className="text-base sm:text-lg font-semibold text-gray-900">
            Profissionais Cadastrados ({filteredProfessionals.length})
          </h2>
        </div>
        
        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nome
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Especialidade
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  CRM/Registro
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Preços
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredProfessionals.map((professional) => (
                <tr key={professional.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {professional.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {professional.specialty}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {professional.crmOrEquivalent || '-'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 space-y-1">
                      {professional.prices && professional.prices.length > 0 ? (
                        professional.prices.map((price, index) => (
                          <div key={price.id || index} className="flex items-center gap-2">
                            <span className="font-medium text-green-600">
                              R$ {price.value.toFixed(2)}
                            </span>
                            <span className="text-gray-600">-</span>
                            <span className="text-gray-700">{price.description}</span>
                          </div>
                        ))
                      ) : (
                        <span className="text-gray-400 italic">Sem preços definidos</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(professional.isActive)}`}>
                      {professional.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => toggleStatus(professional.id, professional.isActive)}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        professional.isActive
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                    >
                      {professional.isActive ? 'Desativar' : 'Ativar'}
                    </button>
                    {canEditProfessionals && (
                      <button
                        onClick={() => openEditModal(professional)}
                        className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        title="Editar profissional"
                      >
                        ✏️ Editar
                      </button>
                    )}
                    {canDeleteProfessionals && (
                      <button
                        onClick={() => handleDeleteProfessional(professional.id, professional.name)}
                        className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        title="Excluir profissional"
                      >
                        🗑️ Excluir
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredProfessionals.length === 0 && (
            <div className="text-center py-12">
              <span className="text-4xl mb-4 block">👩‍⚕️</span>
              <p className="text-gray-500">
                {searchTerm ? 'Nenhum profissional encontrado' : 'Nenhum profissional cadastrado'}
              </p>
            </div>
          )}
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden p-4 space-y-3">
          {filteredProfessionals.map((professional) => (
            <div key={professional.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 text-sm truncate">{professional.name}</h3>
                  <p className="text-xs text-gray-600 truncate">{professional.specialty}</p>
                  {professional.crmOrEquivalent && (
                    <p className="text-xs text-gray-500 truncate">{professional.crmOrEquivalent}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(professional.isActive)}`}>
                    {professional.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>
              
              {/* Preços */}
              {professional.prices && professional.prices.length > 0 && (
                <div className="mb-3 p-2 bg-white rounded border">
                  <p className="text-xs font-medium text-gray-700 mb-2">Preços:</p>
                  <div className="space-y-1">
                    {professional.prices.map((price, index) => (
                      <div key={price.id || index} className="flex items-center gap-2 text-xs">
                        <span className="font-medium text-green-600">
                          R$ {price.value.toFixed(2)}
                        </span>
                        <span className="text-gray-600">-</span>
                        <span className="text-gray-700">{price.description}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => toggleStatus(professional.id, professional.isActive)}
                  className={`px-3 py-1 rounded-lg transition-colors text-xs ${
                    professional.isActive
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  {professional.isActive ? 'Desativar' : 'Ativar'}
                </button>
                {canEditProfessionals && (
                  <button
                    onClick={() => openEditModal(professional)}
                    className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs"
                    title="Editar profissional"
                  >
                    ✏️
                  </button>
                )}
                {canDeleteProfessionals && (
                  <button
                    onClick={() => handleDeleteProfessional(professional.id, professional.name)}
                    className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-xs"
                    title="Excluir profissional"
                  >
                    🗑️
                  </button>
                )}
              </div>
            </div>
          ))}
          
          {filteredProfessionals.length === 0 && (
            <div className="text-center py-12">
              <span className="text-4xl mb-4 block">👩‍⚕️</span>
              <p className="text-gray-500 text-sm">
                {searchTerm ? 'Nenhum profissional encontrado' : 'Nenhum profissional cadastrado'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Novo Profissional */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Novo Profissional
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={newProfessional.name}
                  onChange={(e) => setNewProfessional({ ...newProfessional, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Nome do profissional"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Especialidade *
                </label>
                <input
                  type="text"
                  value={newProfessional.specialty}
                  onChange={(e) => setNewProfessional({ ...newProfessional, specialty: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Ex: Cardiologia, Clínico Geral, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  CRM/Registro Profissional
                </label>
                <input
                  type="text"
                  value={newProfessional.crmOrEquivalent}
                  onChange={(e) => setNewProfessional({ ...newProfessional, crmOrEquivalent: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Ex: CRM 12345-SP"
                />
              </div>

              {/* Seção de Preços */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Preços dos Serviços
                  </label>
                  <button
                    type="button"
                    onClick={() => addPrice(false)}
                    className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    ➕ Adicionar Preço
                  </button>
                </div>
                
                <div className="space-y-3 max-h-40 overflow-y-auto">
                  {newProfessional.prices.map((price) => (
                    <div key={price.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Valor (R$)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={price.value}
                          onChange={(e) => updatePrice(price.id, 'value', parseFloat(e.target.value) || 0, false)}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                          placeholder="0,00"
                        />
                      </div>
                      <div className="flex-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Descrição do Serviço</label>
                        <input
                          type="text"
                          value={price.description}
                          onChange={(e) => updatePrice(price.id, 'description', e.target.value, false)}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                          placeholder="Ex: Consulta particular, Retorno, etc."
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removePrice(price.id, false)}
                        className="self-end px-2 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-sm"
                        title="Remover preço"
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                  
                  {newProfessional.prices.length === 0 && (
                    <div className="text-center py-6 text-gray-500 text-sm italic">
                      Nenhum preço adicionado. Clique em "Adicionar Preço" para definir valores.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={resetForm}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddProfessional}
                disabled={!newProfessional.name.trim() || !newProfessional.specialty.trim()}
                className="flex-1 px-4 py-2 btn-primary-dynamic rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Cadastrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Editar Profissional */}
      {showEditModal && editingProfessional && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Editar Profissional
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={editingProfessional.name}
                  onChange={(e) => setEditingProfessional({ ...editingProfessional, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Nome do profissional"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Especialidade *
                </label>
                <input
                  type="text"
                  value={editingProfessional.specialty}
                  onChange={(e) => setEditingProfessional({ ...editingProfessional, specialty: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Ex: Cardiologia, Clínico Geral, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  CRM/Registro Profissional
                </label>
                <input
                  type="text"
                  value={editingProfessional.crmOrEquivalent || ''}
                  onChange={(e) => setEditingProfessional({ ...editingProfessional, crmOrEquivalent: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Ex: CRM 12345-SP"
                />
              </div>

              {/* Seção de Preços */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Preços dos Serviços
                  </label>
                  <button
                    type="button"
                    onClick={() => addPrice(true)}
                    className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    ➕ Adicionar Preço
                  </button>
                </div>
                
                <div className="space-y-3 max-h-40 overflow-y-auto">
                  {(editingProfessional.prices || []).map((price) => (
                    <div key={price.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Valor (R$)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={price.value}
                          onChange={(e) => updatePrice(price.id, 'value', parseFloat(e.target.value) || 0, true)}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                          placeholder="0,00"
                        />
                      </div>
                      <div className="flex-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Descrição do Serviço</label>
                        <input
                          type="text"
                          value={price.description}
                          onChange={(e) => updatePrice(price.id, 'description', e.target.value, true)}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                          placeholder="Ex: Consulta particular, Retorno, etc."
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removePrice(price.id, true)}
                        className="self-end px-2 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-sm"
                        title="Remover preço"
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                  
                  {(!editingProfessional.prices || editingProfessional.prices.length === 0) && (
                    <div className="text-center py-6 text-gray-500 text-sm italic">
                      Nenhum preço adicionado. Clique em "Adicionar Preço" para definir valores.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingProfessional(null);
                }}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleEditProfessional}
                disabled={!editingProfessional.name.trim() || !editingProfessional.specialty.trim()}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
