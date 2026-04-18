import { useState, useEffect } from 'react';
import {
  getCashCategories,
  getPaymentMethods,
  createCashCategory,
  updateCashCategory,
  deleteCashCategory,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod,
  getScheduleConfig,
  upsertScheduleConfig,
  getDocumentSettings,
  upsertDocumentSettings,
} from '../services/secretariaService';
import { getSecretariaRooms, upsertSecretariaRoom, deleteSecretariaRoom, type SecretariaRoomItem } from '../services/secretariaService';
import { currentUserHasPermission } from '../../../lib/storage';

interface CashCategory {
  id: string;
  name: string;
  type: 'entrada' | 'saida' | 'ambos';
  isDefault: boolean;
}

interface PaymentMethodRow {
  id: string;
  name: string;
  label: string;
  isDefault?: boolean;
}

export default function ConfigurationsPage() {
  const [categories, setCategories] = useState<CashCategory[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRow[]>([]);
  const [rooms, setRooms] = useState<SecretariaRoomItem[]>([]);
  const [activeTab, setActiveTab] = useState<'categories' | 'payments' | 'rooms' | 'schedule' | 'documents'>('categories');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CashCategory | null>(null);
  const [editingPayment, setEditingPayment] = useState<PaymentMethodRow | null>(null);
  const [editingRoom, setEditingRoom] = useState<SecretariaRoomItem | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    type: 'ambos' as 'entrada' | 'saida' | 'ambos',
  });
  const [paymentForm, setPaymentForm] = useState({
    name: '',
    label: '',
  });
  const [roomForm, setRoomForm] = useState({ name: '', status: 'ativo' as 'ativo' | 'inativo', capacity: 1 });
  const [scheduleForm, setScheduleForm] = useState({ 
    start_time: '08:00', 
    end_time: '18:00', 
    interval_minutes: 30,
    available_durations: [15, 30, 45, 60, 90, 120] as number[],
  });
  const [documentForm, setDocumentForm] = useState({ company_name: 'Instituto Sol', logo_base64: null as string | null, primary_color: '#f97316' });
  const canDeleteCategories = currentUserHasPermission('delete_categories');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [cats, pays, roomsData, config] = await Promise.all([
      getCashCategories(),
      getPaymentMethods(),
      getSecretariaRooms(),
      getScheduleConfig(),
    ]);
    setCategories(cats.map((c: { id: string; name: string; type: string; is_default: boolean }) => ({ id: c.id, name: c.name, type: c.type as 'entrada' | 'saida' | 'ambos', isDefault: c.is_default })));
    setPaymentMethods(pays.map((p: { id: string; name: string; label?: string; is_default?: boolean }) => ({ id: p.id, name: p.name, label: p.label || p.name, isDefault: p.is_default ?? false })));
    setRooms(roomsData);
    if (config) setScheduleForm({ 
      start_time: config.start_time, 
      end_time: config.end_time, 
      interval_minutes: config.interval_minutes,
      available_durations: config.available_durations ?? [15, 30, 45, 60, 90, 120],
    });
    const docSettings = await getDocumentSettings();
    if (docSettings) setDocumentForm({ company_name: docSettings.company_name, logo_base64: docSettings.logo_base64, primary_color: docSettings.primary_color });
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.name.trim()) {
      alert('Nome da categoria é obrigatório!');
      return;
    }
    if (editingCategory) {
      const ok = await updateCashCategory(editingCategory.id, { name: categoryForm.name.trim(), type: categoryForm.type });
      if (!ok) { alert('Erro ao atualizar categoria.'); return; }
    } else {
      const created = await createCashCategory({ name: categoryForm.name.trim(), type: categoryForm.type, is_default: false });
      if (!created) { alert('Erro ao criar categoria.'); return; }
    }
    await loadData();
    resetCategoryForm();
    alert(editingCategory ? 'Categoria atualizada!' : 'Categoria criada!');
  };

  const handleDeleteCategory = async (id: string) => {
    if (!canDeleteCategories) {
      alert('Você não tem permissão para excluir categorias.');
      return;
    }
    const category = categories.find(c => c.id === id);
    if (category?.isDefault) {
      alert('Não é possível excluir categorias padrão do sistema!');
      return;
    }
    if (!confirm('Tem certeza que deseja excluir esta categoria?')) return;
    const ok = await deleteCashCategory(id);
    if (!ok) { alert('Erro ao excluir categoria.'); return; }
    await loadData();
  };

  const resetCategoryForm = () => {
    setCategoryForm({ name: '', type: 'ambos' });
    setEditingCategory(null);
    setShowCategoryModal(false);
  };

  const handleSavePayment = async () => {
    const label = paymentForm.label.trim();
    const name = editingPayment
      ? (paymentForm.name.trim() || paymentForm.label.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''))
      : label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') || 'outro';
    if (!label) {
      alert('Nome da forma de pagamento é obrigatório!');
      return;
    }
    if (editingPayment) {
      const ok = await updatePaymentMethod(editingPayment.id, { name, label });
      if (!ok) { alert('Erro ao atualizar forma de pagamento.'); return; }
    } else {
      const created = await createPaymentMethod({ name, label, is_default: false });
      if (!created) { alert('Erro ao criar forma de pagamento.'); return; }
    }
    await loadData();
    resetPaymentForm();
    alert(editingPayment ? 'Forma de pagamento atualizada!' : 'Forma de pagamento criada!');
  };

  const handleDeletePayment = async (id: string) => {
    const payment = paymentMethods.find(p => p.id === id);
    if (payment?.isDefault) {
      alert('Não é possível excluir formas de pagamento padrão do sistema!');
      return;
    }
    if (!confirm('Tem certeza que deseja excluir esta forma de pagamento?')) return;
    const ok = await deletePaymentMethod(id);
    if (!ok) { alert('Erro ao excluir forma de pagamento.'); return; }
    await loadData();
  };

  const resetPaymentForm = () => {
    setPaymentForm({ name: '', label: '' });
    setEditingPayment(null);
    setShowPaymentModal(false);
  };

  const handleSaveRoom = async () => {
    if (!roomForm.name.trim()) {
      alert('Nome da sala é obrigatório!');
      return;
    }
    const payload = {
      name: roomForm.name.trim(),
      status: roomForm.status,
      capacity: roomForm.capacity,
      ...(editingRoom && { id: editingRoom.id }),
    };
    const saved = await upsertSecretariaRoom(payload);
    if (saved) {
      await loadData();
      resetRoomForm();
      alert(editingRoom ? 'Sala atualizada!' : 'Sala criada!');
    } else alert('Erro ao salvar sala.');
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta sala?')) return;
    const ok = await deleteSecretariaRoom(id);
    if (ok) await loadData();
    else alert('Erro ao excluir sala.');
  };

  const resetRoomForm = () => {
    setRoomForm({ name: '', status: 'ativo', capacity: 1 });
    setEditingRoom(null);
    setShowRoomModal(false);
  };

  const handleSaveSchedule = async () => {
    const start = scheduleForm.start_time.trim();
    const end = scheduleForm.end_time.trim();
    const interval = scheduleForm.interval_minutes;
    const durations = scheduleForm.available_durations.length > 0 ? scheduleForm.available_durations : [15, 30, 45, 60, 90, 120];
    if (!start || !end || interval < 5 || interval > 120) {
      alert('Preencha início, fim e intervalo (entre 5 e 120 minutos).');
      return;
    }
    const ok = await upsertScheduleConfig({ start_time: start, end_time: end, interval_minutes: interval, available_durations: durations });
    if (ok) {
      await loadData();
      alert('Horários salvos! Os slots serão usados no agendamento de consultas.');
    } else alert('Erro ao salvar horários.');
  };

  const handleSaveDocuments = async () => {
    const ok = await upsertDocumentSettings({
      company_name: documentForm.company_name.trim() || 'Instituto Sol',
      logo_base64: documentForm.logo_base64,
      primary_color: documentForm.primary_color,
    });
    if (ok) {
      await loadData();
      alert('Configurações dos comprovantes salvas! Os próximos PDFs usarão o logo e a cor.');
    } else alert('Erro ao salvar.');
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      alert('Selecione uma imagem (PNG, JPG ou similar).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setDocumentForm(f => ({ ...f, logo_base64: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              ⚙️ Configurações
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Categorias, pagamento, salas de atendimento e horários
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('categories')}
              className={`flex-1 sm:flex-none py-3 px-4 sm:px-6 border-b-2 font-medium text-xs sm:text-sm ${
                activeTab === 'categories'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="hidden sm:inline">📂 Categorias de Caixa</span>
              <span className="sm:hidden">📂 Categorias</span>
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`flex-1 sm:flex-none py-3 sm:py-4 px-4 sm:px-6 border-b-2 font-medium text-xs sm:text-sm ${
                activeTab === 'payments'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="hidden sm:inline">💳 Formas de Pagamento</span>
              <span className="sm:hidden">💳 Pagamento</span>
            </button>
            <button
              onClick={() => setActiveTab('rooms')}
              className={`flex-1 sm:flex-none py-3 px-4 sm:px-6 border-b-2 font-medium text-xs sm:text-sm ${
                activeTab === 'rooms'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="hidden sm:inline">🚪 Salas de Atendimento</span>
              <span className="sm:hidden">🚪 Salas</span>
            </button>
            <button
              onClick={() => setActiveTab('schedule')}
              className={`flex-1 sm:flex-none py-3 px-4 sm:px-6 border-b-2 font-medium text-xs sm:text-sm ${
                activeTab === 'schedule'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="hidden sm:inline">🕐 Horários</span>
              <span className="sm:hidden">🕐 Horários</span>
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`flex-1 sm:flex-none py-3 px-4 sm:px-6 border-b-2 font-medium text-xs sm:text-sm ${
                activeTab === 'documents'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="hidden sm:inline">📄 Comprovantes</span>
              <span className="sm:hidden">📄 Logo</span>
            </button>
          </nav>
        </div>

        <div className="p-4">
          {activeTab === 'categories' ? (
            <div>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">
                  Categorias de Movimentação
                </h2>
                <button
                  onClick={() => setShowCategoryModal(true)}
                  className="w-full sm:w-auto px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
                >
                  <span className="hidden sm:inline">➕ Nova Categoria</span>
                  <span className="sm:hidden">➕ Nova</span>
                </button>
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
                        Tipo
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
                    {categories.map((category) => (
                      <tr key={category.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {category.name}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            category.type === 'entrada' ? 'bg-green-100 text-green-800' :
                            category.type === 'saida' ? 'bg-red-100 text-red-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {category.type === 'entrada' ? '⬆️ Entrada' :
                             category.type === 'saida' ? '⬇️ Saída' :
                             '↕️ Ambos'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {category.isDefault ? (
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                              🔒 Padrão
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                              ✏️ Personalizada
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setEditingCategory(category);
                                setCategoryForm({ name: category.name, type: category.type });
                                setShowCategoryModal(true);
                              }}
                              className="text-orange-600 hover:text-orange-900"
                            >
                              ✏️ Editar
                            </button>
                            {!category.isDefault && canDeleteCategories && (
                              <button
                                onClick={() => handleDeleteCategory(category.id)}
                                className="text-red-600 hover:text-red-900 ml-2"
                              >
                                🗑️ Excluir
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {categories.map((category) => (
                  <div key={category.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-gray-900 text-sm">{category.name}</h3>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditingCategory(category);
                            setCategoryForm({ name: category.name, type: category.type });
                            setShowCategoryModal(true);
                          }}
                          className="text-orange-600 hover:text-orange-900 text-xs"
                        >
                          ✏️
                        </button>
                        {!category.isDefault && canDeleteCategories && (
                          <button
                            onClick={() => handleDeleteCategory(category.id)}
                            className="text-red-600 hover:text-red-900 text-xs ml-1"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        category.type === 'entrada' ? 'bg-green-100 text-green-800' :
                        category.type === 'saida' ? 'bg-red-100 text-red-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {category.type === 'entrada' ? '⬆️ Entrada' :
                         category.type === 'saida' ? '⬇️ Saída' :
                         '↕️ Ambos'}
                      </span>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        category.isDefault ? 'bg-gray-100 text-gray-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {category.isDefault ? '🔒 Padrão' : '✏️ Personalizada'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === 'payments' ? (
            <div>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">
                  Formas de Pagamento
                </h2>
                <button
                  onClick={() => {
                    setEditingPayment(null);
                    setPaymentForm({ name: '', label: '' });
                    setShowPaymentModal(true);
                  }}
                  className="w-full sm:w-auto px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
                >
                  <span className="hidden sm:inline">➕ Nova Forma</span>
                  <span className="sm:hidden">➕ Nova</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {paymentMethods.map((payment) => (
                  <div key={payment.id} className="bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-medium text-gray-900 text-sm truncate">{payment.label}</h3>
                          <p className="text-xs text-gray-500">
                            {payment.isDefault ? '🔒 Padrão' : '✏️ Personalizada'}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1 ml-2">
                        <button
                          onClick={() => {
                            setEditingPayment(payment);
                            setPaymentForm({ name: payment.name, label: payment.label });
                            setShowPaymentModal(true);
                          }}
                          className="text-orange-600 hover:text-orange-900 text-sm"
                        >
                          ✏️
                        </button>
                        {!payment.isDefault && (
                          <button
                            onClick={() => handleDeletePayment(payment.id)}
                            className="text-red-600 hover:text-red-900 text-sm"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === 'rooms' ? (
            <div>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">
                  Salas de Atendimento
                </h2>
                <button
                  onClick={() => {
                    setEditingRoom(null);
                    setRoomForm({ name: '', status: 'ativo', capacity: 1 });
                    setShowRoomModal(true);
                  }}
                  className="w-full sm:w-auto px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
                >
                  ➕ Nova Sala
                </button>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Salas disponíveis para agendamento de consultas. Use &quot;ativo&quot; para exibir no agendamento.
              </p>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Capacidade</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {rooms.map((room) => (
                      <tr key={room.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{room.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{room.capacity ?? 1}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            (room as { status?: string }).status === 'ativo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {(room as { status?: string }).status === 'ativo' ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setEditingRoom(room);
                              setRoomForm({ name: room.name, status: room.status, capacity: room.capacity ?? 1 });
                              setShowRoomModal(true);
                            }}
                            className="text-orange-600 hover:text-orange-900 text-sm mr-2"
                          >
                            ✏️ Editar
                          </button>
                          <button
                            onClick={() => handleDeleteRoom(room.id)}
                            className="text-red-600 hover:text-red-900 text-sm"
                          >
                            🗑️ Excluir
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rooms.length === 0 && (
                <p className="text-gray-500 text-sm mt-4">Nenhuma sala cadastrada. Clique em &quot;Nova Sala&quot; para adicionar.</p>
              )}
            </div>
          ) : activeTab === 'schedule' ? (
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                Horários disponíveis para consultas
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                Defina o intervalo de horários que aparecerão no agendamento (ex.: 08:00 às 18:00, a cada 30 min).
              </p>
              <div className="max-w-md space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Início (ex.: 08:00)</label>
                  <input
                    type="text"
                    value={scheduleForm.start_time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, start_time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                    placeholder="08:00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fim (ex.: 18:00)</label>
                  <input
                    type="text"
                    value={scheduleForm.end_time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, end_time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                    placeholder="18:00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Intervalo (minutos)</label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={scheduleForm.interval_minutes}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, interval_minutes: parseInt(e.target.value, 10) || 30 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Durações disponíveis para atendimento (minutos)</label>
                  <p className="text-xs text-gray-500 mb-2">
                    Selecione quais durações estarão disponíveis no agendamento de consultas. O padrão é 30 minutos.
                  </p>
                  <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-12 gap-1 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
                    {Array.from({ length: 48 }, (_, i) => (i + 1) * 5).map((dur) => (
                      <label key={dur} className="flex items-center gap-1 cursor-pointer hover:bg-orange-50 rounded px-1">
                        <input
                          type="checkbox"
                          checked={scheduleForm.available_durations.includes(dur)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setScheduleForm({ ...scheduleForm, available_durations: [...scheduleForm.available_durations, dur].sort((a, b) => a - b) });
                            } else {
                              setScheduleForm({ ...scheduleForm, available_durations: scheduleForm.available_durations.filter(d => d !== dur) });
                            }
                          }}
                          className="rounded border-gray-300 text-orange-600 focus:ring-orange-500 h-3 w-3"
                        />
                        <span className="text-xs text-gray-700">{dur}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => setScheduleForm({ ...scheduleForm, available_durations: Array.from({ length: 48 }, (_, i) => (i + 1) * 5) })}
                      className="text-xs text-orange-600 hover:text-orange-700 underline"
                    >
                      Selecionar todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleForm({ ...scheduleForm, available_durations: [] })}
                      className="text-xs text-gray-500 hover:text-gray-700 underline"
                    >
                      Limpar
                    </button>
                  </div>
                </div>
                <button
                  onClick={handleSaveSchedule}
                  className="w-full sm:w-auto px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
                >
                  Salvar horários
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                Aparência dos comprovantes
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                Logo, nome da empresa e cor principal que aparecem nos PDFs de venda e de agendamento.
              </p>
              <div className="max-w-lg space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nome da empresa</label>
                  <input
                    type="text"
                    value={documentForm.company_name}
                    onChange={(e) => setDocumentForm({ ...documentForm, company_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                    placeholder="Instituto Sol"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Logo (comprovantes)</label>
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50 overflow-hidden">
                      {documentForm.logo_base64 ? (
                        <img src={documentForm.logo_base64} alt="Logo" className="max-w-full max-h-full object-contain" />
                      ) : (
                        <span className="text-xs text-gray-400 text-center px-2">Sem logo</span>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="px-3 py-2 btn-primary-dynamic rounded-lg cursor-pointer text-sm font-medium text-center">
                        Escolher imagem
                        <input type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                      </label>
                      {documentForm.logo_base64 && (
                        <button
                          type="button"
                          onClick={() => setDocumentForm(f => ({ ...f, logo_base64: null }))}
                          className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                        >
                          Remover logo
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">PNG ou JPG recomendado. Tamanho sugerido: 200x80 px.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Cor principal (cabeçalho dos comprovantes)</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={documentForm.primary_color}
                      onChange={(e) => setDocumentForm({ ...documentForm, primary_color: e.target.value })}
                      className="w-12 h-10 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={documentForm.primary_color}
                      onChange={(e) => setDocumentForm({ ...documentForm, primary_color: e.target.value })}
                      className="w-24 px-2 py-1 border border-gray-300 rounded text-sm font-mono"
                    />
                  </div>
                </div>
                <button
                  onClick={handleSaveDocuments}
                  className="w-full sm:w-auto px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
                >
                  Salvar configurações
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Categoria */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome *
                </label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Nome da categoria"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo
                </label>
                <select
                  value={categoryForm.type}
                  onChange={(e) => setCategoryForm({ ...categoryForm, type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                >
                  <option value="entrada">⬆️ Apenas Entrada</option>
                  <option value="saida">⬇️ Apenas Saída</option>
                  <option value="ambos">↕️ Entrada e Saída</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={resetCategoryForm}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveCategory}
                disabled={!categoryForm.name.trim()}
                className="flex-1 px-4 py-2 btn-primary-dynamic rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {editingCategory ? 'Atualizar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Forma de Pagamento */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingPayment ? 'Editar Forma de Pagamento' : 'Nova Forma de Pagamento'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome (exibição) *
                </label>
                <input
                  type="text"
                  value={paymentForm.label}
                  onChange={(e) => setPaymentForm({ ...paymentForm, label: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Ex: Dinheiro, PIX, Cartão"
                />
              </div>
              {editingPayment && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Chave (uso interno)
                  </label>
                  <input
                    type="text"
                    value={paymentForm.name}
                    onChange={(e) => setPaymentForm({ ...paymentForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                    placeholder="Ex: dinheiro, pix"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={resetPaymentForm}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSavePayment}
                disabled={!paymentForm.label.trim()}
                className="flex-1 px-4 py-2 btn-primary-dynamic rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {editingPayment ? 'Atualizar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Sala */}
      {showRoomModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingRoom ? 'Editar Sala' : 'Nova Sala'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome da sala *</label>
                <input
                  type="text"
                  value={roomForm.name}
                  onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Ex: Sala 1, Consultório A"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Capacidade (atendimentos simultâneos)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={roomForm.capacity}
                  onChange={(e) => setRoomForm({ ...roomForm, capacity: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                />
                <p className="text-xs text-gray-500 mt-1">Quantos agendamentos podem ocorrer ao mesmo tempo nesta sala.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={roomForm.status}
                  onChange={(e) => setRoomForm({ ...roomForm, status: e.target.value as 'ativo' | 'inativo' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                >
                  <option value="ativo">Ativo (disponível no agendamento)</option>
                  <option value="inativo">Inativo</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={resetRoomForm} className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                Cancelar
              </button>
              <button
                onClick={handleSaveRoom}
                disabled={!roomForm.name.trim()}
                className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingRoom ? 'Atualizar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
