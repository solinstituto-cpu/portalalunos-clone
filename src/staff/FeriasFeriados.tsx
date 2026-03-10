import { useState, useEffect } from 'react';
import { currentUserHasPermission } from '../lib/storage';
import { getHolidays, upsertHoliday, deleteHoliday, type HolidayItem } from '../lib/supabaseService';

export default function FeriasFeriados() {
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterDateStart, setFilterDateStart] = useState('');
  const [filterDateEnd, setFilterDateEnd] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<HolidayItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'feriado' as 'feriado' | 'ferias',
    startDate: '',
    endDate: '',
    description: ''
  });

  const canManage = currentUserHasPermission('holidays_manage');
  const canDelete = currentUserHasPermission('delete_holidays');

  const loadHolidays = async () => {
    setLoading(true);
    const data = await getHolidays();
    setHolidays(data);
    setLoading(false);
  };

  useEffect(() => {
    loadHolidays();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.startDate || !formData.endDate) {
      alert('Nome, data de início e fim são obrigatórios!');
      return;
    }
    if (formData.startDate > formData.endDate) {
      alert('Data de início deve ser anterior à data de fim!');
      return;
    }
    const payload: Partial<HolidayItem> = {
      name: formData.name.trim(),
      start_date: formData.startDate,
      end_date: formData.endDate,
      type: formData.type,
      description: formData.description.trim() || undefined
    };
    if (editingHoliday) payload.id = editingHoliday.id;
    const result = await upsertHoliday(payload);
    if (result) {
      await loadHolidays();
      resetForm();
      alert(editingHoliday ? 'Período atualizado com sucesso!' : 'Período cadastrado com sucesso!');
    } else {
      alert('Erro ao salvar período. Verifique se a tabela holidays existe no Supabase.');
    }
  };

  const handleEdit = (holiday: HolidayItem) => {
    setEditingHoliday(holiday);
    setFormData({
      name: holiday.name,
      type: (holiday.type === 'recesso' ? 'ferias' : holiday.type) as 'feriado' | 'ferias',
      startDate: holiday.start_date,
      endDate: holiday.end_date,
      description: holiday.description || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (holiday: HolidayItem) => {
    if (!confirm(`Tem certeza que deseja excluir "${holiday.name}"?`)) return;
    const ok = await deleteHoliday(holiday.id);
    if (ok) {
      await loadHolidays();
      alert('Período excluído com sucesso!');
    } else {
      alert('Erro ao excluir período.');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'feriado',
      startDate: '',
      endDate: '',
      description: ''
    });
    setEditingHoliday(null);
    setShowForm(false);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('pt-BR');
  };

  const getTypeLabel = (type: string) => {
    return type === 'feriado' ? 'Feriado' : type === 'recesso' ? 'Recesso' : 'Período de Férias';
  };

  const getTypeColor = (type: string) => {
    return type === 'feriado' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800';
  };

  const filteredHolidays = holidays.filter((h) => {
    if (filterType) {
      const t = h.type === 'recesso' ? 'ferias' : h.type;
      if (t !== filterType) return false;
    }
    if (filterDateStart && h.end_date < filterDateStart) return false;
    if (filterDateEnd && h.start_date > filterDateEnd) return false;
    if (filterText.trim()) {
      const q = filterText.toLowerCase();
      const name = (h.name || '').toLowerCase();
      const type = getTypeLabel(h.type).toLowerCase();
      const period = `${formatDate(h.start_date)} ${formatDate(h.end_date)}`.toLowerCase();
      const desc = (h.description || '').toLowerCase();
      if (!name.includes(q) && !type.includes(q) && !period.includes(q) && !desc.includes(q)) return false;
    }
    return true;
  });

  const exportFériasFeriadosCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Tipo', 'Data Início', 'Data Fim', 'Descrição'];
    const rows = filteredHolidays.map((h) => [
      h.name || '',
      getTypeLabel(h.type),
      formatDate(h.start_date),
      formatDate(h.end_date),
      h.description || ''
    ]);
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ferias_feriados_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (!canManage) {
    return (
      <div className="p-8 text-center">
        <div className="text-red-600 text-lg">❌ Você não tem permissão para acessar esta página</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Férias e Feriados</h1>
          <p className="text-gray-600 mt-2">Gerencie períodos em que não haverá aulas (dados no Supabase)</p>
        </div>
        <div className="flex items-center gap-3">
          {filteredHolidays.length > 0 && (
            <button
              type="button"
              onClick={exportFériasFeriadosCSV}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2"
            >
              📥 Exportar CSV
            </button>
          )}
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
          >
            + Novo Período
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Períodos Cadastrados</h2>
          {!loading && holidays.length > 0 && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Tipo</label>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
                  >
                    <option value="">Todos</option>
                    <option value="feriado">Feriado</option>
                    <option value="ferias">Período de Férias</option>
                    <option value="recesso">Recesso</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Data início (período)</label>
                  <input
                    type="date"
                    value={filterDateStart}
                    onChange={(e) => setFilterDateStart(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Data fim (período)</label>
                  <input
                    type="date"
                    value={filterDateEnd}
                    onChange={(e) => setFilterDateEnd(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Busca (nome, descrição…)</label>
                  <input
                    type="text"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Digite para buscar..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => { setFilterType(''); setFilterDateStart(''); setFilterDateEnd(''); setFilterText(''); }}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
                  >
                    Limpar filtros
                  </button>
                </div>
              </div>
              {(filterText.trim() || filterType || filterDateStart || filterDateEnd) && (
                <p className="text-xs text-gray-500">{filteredHolidays.length} de {holidays.length} resultado(s)</p>
              )}
            </div>
          )}
        </div>
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500 mx-auto" />
          </div>
        ) : holidays.length === 0 ? (
          <div className="p-8 text-center text-gray-500">Nenhum período cadastrado</div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nome</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Período</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredHolidays.map((holiday) => (
                  <tr key={holiday.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{holiday.name}</div>
                        {holiday.description && (
                          <div className="text-sm text-gray-500">{holiday.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(holiday.type)}`}>
                        {getTypeLabel(holiday.type)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(holiday.start_date)} até {formatDate(holiday.end_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button onClick={() => handleEdit(holiday)} className="text-blue-600 hover:text-blue-900">Editar</button>
                      {canDelete && (
                        <button onClick={() => handleDelete(holiday)} className="text-red-600 hover:text-red-900">Excluir</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {!loading && holidays.length > 0 && filteredHolidays.length === 0 && (
        <p className="text-center text-gray-500 py-4">Nenhum período encontrado com os filtros aplicados. Tente ajustar.</p>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{editingHoliday ? 'Editar Período' : 'Novo Período'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="Ex: Natal, Férias de Julho"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'feriado' | 'ferias' })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="feriado">Feriado</option>
                  <option value="ferias">Período de Férias</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data de Início *</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data de Fim *</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  rows={3}
                  placeholder="Descrição opcional"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button type="button" onClick={resetForm} className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700">{editingHoliday ? 'Atualizar' : 'Salvar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
