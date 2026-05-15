import { useState, useEffect, useMemo } from 'react';
import { 
  getDisciplinas, getCourses, upsertDisciplina, deleteDisciplina,
  type DisciplinaItem, type CourseItem 
} from '../lib/supabaseService';
import { currentUserHasPermission } from '../lib/storage';

export default function Disciplinas() {
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingDisciplina, setEditingDisciplina] = useState<DisciplinaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');
  const [filterCourse, setFilterCourse] = useState('');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'ativa' | 'inativa'>('todos');
  const [filterComNotaPratica, setFilterComNotaPratica] = useState(false);

  // Form state
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    courseId: string;
    hours: string;
    semester: string;
    status: 'ativa' | 'inativa';
    has_practical_grade: boolean;
    grade_composition: 'prova_only' | 'pratica_only' | 'mixed';
    prova_weight: number;
    pratica_weight: number;
  }>({
    name: '',
    description: '',
    courseId: '',
    hours: '',
    semester: '',
    status: 'ativa',
    has_practical_grade: false,
    grade_composition: 'prova_only',
    prova_weight: 70,
    pratica_weight: 30
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [disciplinasData, coursesData] = await Promise.all([
      getDisciplinas(),
      getCourses()
    ]);
    setDisciplinas(disciplinasData);
    setCourses(coursesData);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('Nome da disciplina é obrigatório!');
      return;
    }

    const disciplina: Partial<DisciplinaItem> = {
      id: editingDisciplina?.id,
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      course_id: formData.courseId || undefined,
      hours: formData.hours ? parseInt(formData.hours) : undefined,
      semester: formData.semester ? parseInt(formData.semester) : undefined,
      status: formData.status,
      has_practical_grade: formData.has_practical_grade,
      grade_composition: formData.grade_composition,
      prova_weight: formData.prova_weight,
      pratica_weight: formData.pratica_weight
    };

    await upsertDisciplina(disciplina);
    await loadData();
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      courseId: '',
      hours: '',
      semester: '',
      status: 'ativa',
      has_practical_grade: false,
      grade_composition: 'prova_only',
      prova_weight: 70,
      pratica_weight: 30
    });
    setEditingDisciplina(null);
    setShowForm(false);
  };

  const handleEdit = (disciplina: DisciplinaItem) => {
    setFormData({
      name: disciplina.name,
      description: disciplina.description || '',
      courseId: disciplina.course_id || '',
      hours: disciplina.hours?.toString() || '',
      semester: disciplina.semester?.toString() || '',
      status: disciplina.status,
      has_practical_grade: disciplina.has_practical_grade || false,
      grade_composition: disciplina.grade_composition || 'prova_only',
      prova_weight: disciplina.prova_weight || 70,
      pratica_weight: disciplina.pratica_weight || 30
    });
    setEditingDisciplina(disciplina);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta disciplina?')) {
      await deleteDisciplina(id);
      await loadData();
    }
  };

  const canDeleteDisciplines = currentUserHasPermission('delete_disciplines');

  const getCourseNameById = (courseId?: string | null) => {
    if (!courseId) return 'Sem curso vinculado';
    return courses.find(c => c.id === courseId)?.name || 'Curso não encontrado';
  };

  /** Texto exibido na listagem (alinha ao formulário: sem nota prática = apenas prova). */
  const getComposicaoNotaFinalLabel = (d: DisciplinaItem): string => {
    if (!d.has_practical_grade) return 'Apenas prova';
    const comp = d.grade_composition || 'prova_only';
    if (comp === 'pratica_only') return 'Apenas prática';
    if (comp === 'mixed') return 'Mista (prova + prática)';
    return 'Apenas prova';
  };

  const disciplinaStats = useMemo(() => {
    const byCourse = new Map<string, number>();
    for (const c of courses || []) {
      byCourse.set(c.id, disciplinas.filter((d) => d.course_id === c.id).length);
    }
    const ativas = disciplinas.filter((d) => d.status === 'ativa').length;
    const comNotaPratica = disciplinas.filter((d) => d.has_practical_grade).length;
    return {
      total: disciplinas.length,
      byCourse: Array.from(byCourse.entries()).filter(([, n]) => n > 0).map(([id, count]) => ({ courseId: id, courseName: getCourseNameById(id), count })),
      ativas,
      comNotaPratica,
    };
  }, [disciplinas, courses]);

  const filteredDisciplinas = disciplinas.filter((d) => {
    if (filterCourse && d.course_id !== filterCourse) return false;
    if (filterStatus !== 'todos' && d.status !== filterStatus) return false;
    if (filterComNotaPratica && !d.has_practical_grade) return false;
    if (filterText.trim()) {
      const k = filterText.toLowerCase().trim();
      const courseName = getCourseNameById(d.course_id).toLowerCase();
      const name = (d.name || '').toLowerCase();
      const hours = (d.hours != null ? `${d.hours}` : '').toLowerCase();
      const semester = (d.semester != null ? `${d.semester}` : '').toLowerCase();
      const status = (d.status || '').toLowerCase();
      const composicao = getComposicaoNotaFinalLabel(d).toLowerCase();
      if (
        !name.includes(k) &&
        !courseName.includes(k) &&
        !hours.includes(k) &&
        !semester.includes(k) &&
        !status.includes(k) &&
        !composicao.includes(k)
      ) {
        return false;
      }
    }
    return true;
  });

  const exportDisciplinasCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Curso', 'Descrição', 'Carga Horária', 'Semestre', 'Composição da nota final', 'Status'];
    const rows = filteredDisciplinas.map((d) => [
      d.name || '',
      getCourseNameById(d.course_id),
      d.description || '',
      d.hours != null ? `${d.hours}h` : '-',
      d.semester != null ? `${d.semester}º` : '-',
      getComposicaoNotaFinalLabel(d),
      d.status === 'ativa' ? 'Ativa' : 'Inativa'
    ]);
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `disciplinas_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Gestão de Disciplinas</h1>
        <div className="flex items-center gap-3">
          {filteredDisciplinas.length > 0 && (
            <button
              type="button"
              onClick={exportDisciplinasCSV}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all flex items-center gap-2"
            >
              📥 Exportar CSV
            </button>
          )}
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600 transition-all"
          >
            + Nova Disciplina
          </button>
        </div>
      </div>

      {/* Cards interativos */}
      {disciplinas.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => { setFilterCourse(''); setFilterStatus('todos'); setFilterComNotaPratica(false); }}
            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md min-w-[120px] ${!filterCourse && filterStatus === 'todos' && !filterComNotaPratica ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
          >
            <div className="text-2xl font-bold text-gray-900">{disciplinaStats.total}</div>
            <div className="text-xs text-gray-500">Total</div>
          </button>
          <button
            type="button"
            onClick={() => { setFilterCourse(''); setFilterStatus(filterStatus === 'ativa' ? 'todos' : 'ativa'); setFilterComNotaPratica(false); }}
            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md min-w-[120px] ${filterStatus === 'ativa' && !filterCourse && !filterComNotaPratica ? 'ring-2 ring-green-500 border-green-300 bg-green-50' : 'border-green-200 bg-white hover:border-green-100'}`}
          >
            <div className="text-2xl font-bold text-green-600">{disciplinaStats.ativas}</div>
            <div className="text-xs text-gray-500">Ativas</div>
          </button>
          <button
            type="button"
            onClick={() => { setFilterCourse(''); setFilterStatus('todos'); setFilterComNotaPratica(!filterComNotaPratica); }}
            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md min-w-[120px] ${filterComNotaPratica ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-amber-200 bg-white hover:border-amber-100'}`}
          >
            <div className="text-2xl font-bold text-amber-600">{disciplinaStats.comNotaPratica}</div>
            <div className="text-xs text-gray-500">Com nota prática</div>
          </button>
          {disciplinaStats.byCourse.map(({ courseId, courseName, count }) => (
            <button
              key={courseId}
              type="button"
              onClick={() => { setFilterCourse(filterCourse === courseId ? '' : courseId); setFilterStatus('todos'); setFilterComNotaPratica(false); }}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md min-w-[120px] ${filterCourse === courseId ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
            >
              <div className="text-2xl font-bold text-orange-600">{count}</div>
              <div className="text-xs text-gray-500 truncate max-w-[100px]" title={courseName}>{courseName}</div>
            </button>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold mb-4 text-gray-800">
              {editingDisciplina ? 'Editar Disciplina' : 'Nova Disciplina'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome da Disciplina *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Curso
                </label>
                <select
                  value={formData.courseId}
                  onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="">Selecione um curso (opcional)</option>
                  {courses.filter(c => c.status === 'active').map(course => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Carga Horária
                  </label>
                  <input
                    type="number"
                    value={formData.hours}
                    onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    min="1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Semestre
                  </label>
                  <input
                    type="number"
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    min="1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'ativa' | 'inativa' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="ativa">Ativa</option>
                  <option value="inativa">Inativa</option>
                </select>
              </div>

              {/* Configuração de Notas */}
              <div className="border-t border-gray-200 pt-4 mt-2">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Configuração de Notas</h3>
                
                <div className="flex items-center gap-2 mb-3">
                  <input
                    type="checkbox"
                    id="has_practical_grade"
                    checked={formData.has_practical_grade}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      has_practical_grade: e.target.checked,
                      grade_composition: e.target.checked ? 'mixed' : 'prova_only'
                    })}
                    className="w-4 h-4 text-orange-500 rounded"
                  />
                  <label htmlFor="has_practical_grade" className="text-sm text-gray-700">
                    Esta disciplina possui nota prática
                  </label>
                </div>

                {formData.has_practical_grade && (
                  <>
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Composição da Nota Final
                      </label>
                      <select
                        value={formData.grade_composition}
                        onChange={(e) => setFormData({ ...formData, grade_composition: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      >
                        <option value="prova_only">Apenas Prova</option>
                        <option value="pratica_only">Apenas Prática</option>
                        <option value="mixed">Mista (Prova + Prática) ÷ 2</option>
                      </select>
                      {formData.grade_composition === 'mixed' && (
                        <p className="mt-1 text-xs text-gray-500">
                          Média aritmética: (Nota Prova + Nota Prática) ÷ 2
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600 transition-all"
                >
                  {editingDisciplina ? 'Atualizar' : 'Criar'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-all"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filtros */}
      {disciplinas.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Filtros</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Curso</label>
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
              >
                <option value="">Todos os cursos</option>
                {courses.filter(c => c.status === 'active').map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'todos' | 'ativa' | 'inativa')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
              >
                <option value="todos">Todos</option>
                <option value="ativa">Ativa</option>
                <option value="inativa">Inativa</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs text-gray-500 mb-1">Busca (nome, composição da nota, carga horária…)</label>
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Digite para buscar..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => { setFilterCourse(''); setFilterStatus('todos'); setFilterText(''); }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
              >
                Limpar filtros
              </button>
            </div>
          </div>
          {(filterText.trim() || filterCourse || filterStatus !== 'todos') && (
            <p className="text-xs text-gray-500 mt-2">{filteredDisciplinas.length} de {disciplinas.length} resultado(s)</p>
          )}
        </div>
      )}

      {/* List */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {disciplinas.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <div className="text-4xl mb-4">📚</div>
            <p>Nenhuma disciplina cadastrada ainda.</p>
            <p className="text-sm">Clique em "Nova Disciplina" para começar.</p>
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-orange-500 to-amber-500 text-white sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium">Nome</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Curso</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Carga Horária</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Semestre</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Composição da nota</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredDisciplinas.map((disciplina) => (
                  <tr key={disciplina.id} className="hover:bg-orange-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-gray-900">{disciplina.name}</div>
                        {disciplina.description && (
                          <div className="text-sm text-gray-500">{disciplina.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {getCourseNameById(disciplina.course_id)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {disciplina.hours ? `${disciplina.hours}h` : '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {disciplina.semester ? `${disciplina.semester}º` : '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded-lg ${
                          !disciplina.has_practical_grade
                            ? 'bg-slate-100 text-slate-700 border border-slate-200'
                            : disciplina.grade_composition === 'mixed'
                              ? 'bg-violet-50 text-violet-800 border border-violet-200'
                              : disciplina.grade_composition === 'pratica_only'
                                ? 'bg-amber-50 text-amber-900 border border-amber-200'
                                : 'bg-sky-50 text-sky-800 border border-sky-200'
                        }`}
                        title={
                          disciplina.has_practical_grade
                            ? 'Disciplina com nota prática configurada'
                            : 'Sem nota prática — nota final considera apenas prova'
                        }
                      >
                        {getComposicaoNotaFinalLabel(disciplina)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        disciplina.status === 'ativa' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {disciplina.status === 'ativa' ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(disciplina)}
                          className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-all"
                        >
                          Editar
                        </button>
                        {canDeleteDisciplines && (
                          <button
                            onClick={() => handleDelete(disciplina.id)}
                            className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-all"
                          >
                            Excluir
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {disciplinas.length > 0 && filteredDisciplinas.length === 0 && (
        <p className="text-center text-gray-500 py-4">Nenhum resultado para &quot;{filterText}&quot;</p>
      )}
    </div>
  );
}
