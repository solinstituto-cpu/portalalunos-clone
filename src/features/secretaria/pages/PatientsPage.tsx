import { useState, useEffect } from 'react';
import type { Patient } from '../types';
import { patientService } from '../services/secretariaService';
import { currentUserHasPermission, getCurrentUser, logAccess } from '../../../lib/storage';
import { getSchoolSettings } from '../../../features/documentos/services/documentService';
import { getTemplateMessage } from '../../../lib/whatsappUtils';
import { WhatsAppButton } from '../../../components/WhatsAppButton';

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [showPatientsList, setShowPatientsList] = useState(false);
  const [stats, setStats] = useState<{ total: number; newThisWeek: number; newThisMonth: number }>({ total: 0, newThisWeek: 0, newThisMonth: 0 });
  const [whatsappTemplates, setWhatsappTemplates] = useState<{ key: string; label: string; message: string }[] | undefined>(undefined);
  const [newPatient, setNewPatient] = useState({
    name: '',
    document: '',
    documentType: 'cpf' as 'cpf' | 'rg',
    phone: '',
    email: '',
    birthDate: '',
    address: '',
    observations: '',
  });

  useEffect(() => {
    const user = getCurrentUser();
    logAccess(user?.id ?? 'secretaria', user?.name ?? 'Secretária', user?.role ?? 'secretaria', 'Visualização', 'Gestão de Pacientes');
    (async () => {
      await loadPatients();
      const s = await patientService.getStats();
      setStats(s);
    })();
  }, [searchTerm]);

  useEffect(() => {
    getSchoolSettings().then((s) => setWhatsappTemplates(s?.whatsapp_templates));
  }, []);

  const loadPatients = async () => {
    const data = await patientService.list(searchTerm);
    setPatients(data);
  };

  const handleAddPatient = async () => {
    if (!newPatient.name?.trim()) {
      alert('Informe o nome do paciente.');
      return;
    }
    const birthDate = newPatient.birthDate ? new Date(newPatient.birthDate).getTime() : undefined;
    try {
      if (editingPatient) {
        const ok = await patientService.update(editingPatient.id, { ...newPatient, birthDate });
        if (!ok) {
          alert('Erro ao salvar alterações do paciente.');
          return;
        }
        alert('Paciente atualizado com sucesso!');
      } else {
        const created = await patientService.create({ ...newPatient, birthDate, isActive: true });
        if (!created) {
          alert('Erro ao cadastrar paciente. Tente novamente.');
          return;
        }
        alert('Paciente cadastrado com sucesso!');
      }
      resetForm();
      await loadPatients();
      const s = await patientService.getStats();
      setStats(s);
    } catch (err) {
      alert('Erro ao salvar paciente: ' + (err as Error).message);
    }
  };

  const resetForm = () => {
    setNewPatient({
      name: '',
      document: '',
      documentType: 'cpf',
      phone: '',
      email: '',
      birthDate: '',
      address: '',
      observations: '',
    });
    setEditingPatient(null);
    setShowAddModal(false);
  };

  const handleEditPatient = (patient: Patient) => {
    setEditingPatient(patient);
    setNewPatient({
      name: patient.name ?? '',
      document: patient.document ?? '',
      documentType: (patient.documentType ?? 'cpf') as 'cpf' | 'rg',
      phone: patient.phone,
      email: patient.email || '',
      birthDate: patient.birthDate ? new Date(patient.birthDate).toISOString().split('T')[0] : '',
      address: patient.address || '',
      observations: patient.observations || '',
    });
    setShowAddModal(true);
  };

  const calculateAge = (birthDate: number) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  };

  const handleDeletePatient = async (id: string, name: string) => {
    if (!confirm(`Tem certeza que deseja excluir o paciente "${name}"? Esta ação não pode ser desfeita.`)) return;
    try {
      await patientService.delete(id);
      await loadPatients();
      const s = await patientService.getStats();
      setStats(s);
      alert('Paciente excluído com sucesso!');
    } catch (error) {
      alert(`Erro ao excluir paciente: ${error}`);
    }
  };

  const canDeletePatients = currentUserHasPermission('delete_patients');

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              👥 Gestão de Pacientes
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Cadastro e gerenciamento de pacientes
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
          >
            <span className="hidden sm:inline">➕ Novo Paciente</span>
            <span className="sm:hidden">➕ Novo</span>
          </button>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 sm:p-3 rounded-lg bg-blue-50">
              <span className="text-xl sm:text-2xl">👥</span>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-500">Total de Pacientes</p>
              <p className="text-lg sm:text-2xl font-bold text-blue-600">
                {stats.total}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 sm:p-3 rounded-lg bg-green-50">
              <span className="text-xl sm:text-2xl">📅</span>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-500">Novos esta Semana</p>
              <p className="text-lg sm:text-2xl font-bold text-green-600">
                {stats.newThisWeek}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 sm:p-3 rounded-lg bg-purple-50">
              <span className="text-xl sm:text-2xl">📊</span>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-500">Novos este Mês</p>
              <p className="text-lg sm:text-2xl font-bold text-purple-600">
                {stats.newThisMonth}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Busca */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
          <div className="flex-1 w-full">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Buscar Paciente
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Nome, documento ou telefone..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
            />
          </div>
          <div>
            <button
              onClick={() => setSearchTerm('')}
              className="w-full sm:w-auto px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors text-sm"
            >
              Limpar
            </button>
          </div>
        </div>
      </div>

      {/* Lista de Pacientes */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div 
          className="px-4 sm:px-6 py-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
          onClick={() => setShowPatientsList(!showPatientsList)}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900">
              Pacientes Cadastrados ({patients.length})
            </h2>
            <span className={`text-gray-500 transition-transform duration-200 ${showPatientsList ? 'rotate-180' : ''}`}>
              ▼
            </span>
          </div>
        </div>
        
        {showPatientsList && (
          <>
            {/* Desktop Table - Hidden on mobile */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Paciente
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Documento
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contato
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Idade
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Cadastro
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      WhatsApp
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {patients.map((patient) => (
                    <tr key={patient.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {patient.name}
                          </div>
                          {patient.email && (
                            <div className="text-sm text-gray-500">
                              {patient.email}
                            </div>
                          )}
                          {patient.observations && (
                            <div className="text-xs text-gray-400 mt-1">
                              💬 {patient.observations}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {patient.document}
                        </div>
                        <div className="text-xs text-gray-500 uppercase">
                          {patient.documentType ?? 'CPF'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {patient.phone}
                        </div>
                        {patient.address && (
                          <div className="text-xs text-gray-500 mt-1">
                            📍 {patient.address}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {patient.birthDate ? `${calculateAge(patient.birthDate)} anos` : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {patient.createdAt != null ? new Date(patient.createdAt).toLocaleDateString('pt-BR') : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <WhatsAppButton
                          phone={patient.phone || ''}
                          message={getTemplateMessage(whatsappTemplates, 'paciente_geral', { nome: patient.name || '' })}
                          title="Contato paciente"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button
                          onClick={() => handleEditPatient(patient)}
                          className="text-orange-600 hover:text-orange-900"
                        >
                          ✏️ Editar
                        </button>
                        {canDeletePatients && (
                          <button
                            onClick={() => handleDeletePatient(patient.id, patient.name)}
                            className="text-red-600 hover:text-red-900"
                            title="Excluir paciente"
                          >
                            🗑️ Excluir
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards - Hidden on desktop */}
            <div className="md:hidden divide-y divide-gray-200">
              {patients.map((patient) => (
                <div key={patient.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-900 mb-1">
                        {patient.name}
                      </h3>
                      {patient.email && (
                        <p className="text-xs text-gray-500 mb-1">
                          📧 {patient.email}
                        </p>
                      )}
                      {patient.observations && (
                        <p className="text-xs text-gray-500">
                          💬 {patient.observations}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-1 items-center">
                      <WhatsAppButton
                        phone={patient.phone || ''}
                        message={getTemplateMessage(whatsappTemplates, 'paciente_geral', { nome: patient.name || '' })}
                        title="Contato paciente"
                        className="!py-1 !px-2"
                      />
                      <button
                        onClick={() => handleEditPatient(patient)}
                        className="text-orange-600 hover:text-orange-900 p-1"
                      >
                        ✏️
                      </button>
                      {canDeletePatients && (
                        <button
                          onClick={() => handleDeletePatient(patient.id, patient.name)}
                          className="text-red-600 hover:text-red-900 p-1"
                          title="Excluir paciente"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Documento:</span>
                      <span className="text-sm text-gray-900">
                        {patient.document} ({(patient.documentType ?? 'cpf').toUpperCase()})
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Telefone:</span>
                      <span className="text-sm text-gray-900">{patient.phone}</span>
                    </div>
                    
                    {patient.address && (
                      <div className="flex justify-between items-start">
                        <span className="text-xs text-gray-500">Endereço:</span>
                        <span className="text-sm text-gray-900 text-right flex-1 ml-2">
                          📍 {patient.address}
                        </span>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Idade:</span>
                      <span className="text-sm text-gray-900">
                        {patient.birthDate ? `${calculateAge(patient.birthDate)} anos` : '-'}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Cadastro:</span>
                      <span className="text-sm text-gray-900">
                        {patient.createdAt != null ? new Date(patient.createdAt).toLocaleDateString('pt-BR') : '-'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {patients.length === 0 && (
              <div className="text-center py-12">
                <span className="text-4xl mb-4 block">👥</span>
                <p className="text-gray-500">
                  {searchTerm ? 'Nenhum paciente encontrado' : 'Nenhum paciente cadastrado'}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal Adicionar/Editar Paciente */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
              {editingPatient ? 'Editar Paciente' : 'Novo Paciente'}
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={newPatient.name}
                  onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  placeholder="Nome completo do paciente"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo de Documento
                </label>
                <select
                  value={newPatient.documentType}
                  onChange={(e) => setNewPatient({ ...newPatient, documentType: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                >
                  <option value="cpf">CPF</option>
                  <option value="rg">RG</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Documento *
                </label>
                <input
                  type="text"
                  value={newPatient.document}
                  onChange={(e) => setNewPatient({ ...newPatient, document: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  placeholder={newPatient.documentType === 'cpf' ? '000.000.000-00' : '00.000.000-0'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Telefone *
                </label>
                <input
                  type="tel"
                  value={newPatient.phone}
                  onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  placeholder="(11) 99999-9999"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={newPatient.email}
                  onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  placeholder="email@exemplo.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data de Nascimento
                </label>
                <input
                  type="date"
                  value={newPatient.birthDate}
                  onChange={(e) => setNewPatient({ ...newPatient, birthDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Endereço
                </label>
                <input
                  type="text"
                  value={newPatient.address}
                  onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  placeholder="Endereço completo"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Observações
                </label>
                <textarea
                  value={newPatient.observations}
                  onChange={(e) => setNewPatient({ ...newPatient, observations: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm resize-none"
                  placeholder="Observações médicas, alergias, etc..."
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                onClick={resetForm}
                className="w-full sm:flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddPatient}
                disabled={!newPatient.name || !newPatient.document || !newPatient.phone}
                className="w-full sm:flex-1 px-4 py-2 btn-primary-dynamic rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
              >
                {editingPatient ? 'Atualizar' : 'Cadastrar'} Paciente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
