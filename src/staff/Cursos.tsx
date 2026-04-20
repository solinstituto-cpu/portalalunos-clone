import { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import html2pdf from 'html2pdf.js';
import { 
  getCourses, getDisciplinas, upsertCourse, deleteCourse, upsertDisciplina, updateDisciplinaCourseId,
  type CourseItem, type DisciplinaItem 
} from '../lib/supabaseService';
import { currentUserHasPermission, logGestaoAuditoria } from '../lib/storage';
import { buildGradeCursoData } from '../features/documentos/services/documentService';
import { GradeCursoTemplate } from '../features/documentos/templates';

export default function Cursos() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'active' | 'inactive'>('todos');
  const [loading, setLoading] = useState(true);

  // Form state
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    duration: string;
    workloadHours: string;
    status: 'active' | 'inactive';
    color: string;
    selectedDisciplinas: string[];
  }>({
    name: '',
    description: '',
    duration: '',
    workloadHours: '',
    status: 'active',
    color: '#6366f1',
    selectedDisciplinas: []
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [coursesData, disciplinasData] = await Promise.all([
      getCourses(),
      getDisciplinas()
    ]);
    setCourses(coursesData);
    setDisciplinas(disciplinasData);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('Nome do curso é obrigatório!');
      return;
    }

    const course: Partial<CourseItem> = {
      id: editingCourse?.id,
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      duration_months: formData.duration ? parseInt(formData.duration) : undefined,
      workload_hours: formData.workloadHours ? parseInt(formData.workloadHours) : undefined,
      status: formData.status,
      color: formData.color && /^#[0-9A-Fa-f]{6}$/.test(formData.color) ? formData.color : undefined
    };

    const result = await upsertCourse(course);
    
    if (result) {
      logGestaoAuditoria(
        editingCourse ? 'Edição' : 'Criação',
        'Cursos',
        `${editingCourse ? 'Alterou' : 'Criou'} curso "${formData.name.trim()}" (${formData.status === 'active' ? 'ativo' : 'inativo'})`
      );
      // Vincular ao curso as disciplinas selecionadas
      for (const discId of formData.selectedDisciplinas) {
        const disciplina = disciplinas.find(d => d.id === discId);
        if (disciplina) {
          await upsertDisciplina({ ...disciplina, course_id: result.id });
        }
      }
      // Desvincular do curso as disciplinas que estavam ligadas mas foram desmarcadas
      const previouslyLinked = disciplinas.filter(d => d.course_id === result.id);
      for (const d of previouslyLinked) {
        if (!formData.selectedDisciplinas.includes(d.id)) {
          // Enviar objeto com course_id explícito null (alguns backends/RLS falham se só update parcial)
          const ok = await updateDisciplinaCourseId(d.id, null);
          if (!ok) {
            const fallback = await upsertDisciplina({ ...d, course_id: null });
            if (!fallback) console.warn('Falha ao desvincular disciplina do curso:', d.id);
          }
        }
      }
    }

    await loadData();
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      duration: '',
      workloadHours: '',
      status: 'active',
      color: '#6366f1',
      selectedDisciplinas: []
    });
    setEditingCourse(null);
    setShowForm(false);
  };

  const handleEdit = (course: CourseItem) => {
    const courseDisciplinas = disciplinas.filter(d => d.course_id === course.id);
    setFormData({
      name: course.name,
      description: course.description || '',
      duration: course.duration_months?.toString() || '',
      workloadHours: course.workload_hours?.toString() || '',
      status: course.status,
      color: course.color && /^#[0-9A-Fa-f]{6}$/.test(course.color) ? course.color : '#6366f1',
      selectedDisciplinas: courseDisciplinas.map(d => d.id)
    });
    setEditingCourse(course);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const courseDisciplinas = disciplinas.filter(d => d.course_id === id);
    if (courseDisciplinas.length > 0) {
      if (!confirm('Este curso possui disciplinas vinculadas. Tem certeza que deseja excluir? As disciplinas ficarão sem curso.')) {
        return;
      }
    }
    
    if (confirm('Tem certeza que deseja excluir este curso?')) {
      const name = courses.find((c) => c.id === id)?.name || id;
      await deleteCourse(id);
      logGestaoAuditoria('Exclusão', 'Cursos', `Excluiu curso "${name}"`);
      await loadData();
    }
  };

  const canDeleteCourses = currentUserHasPermission('delete_courses');

  // Estado para gerar PDF
  const [generatingPdfId, setGeneratingPdfId] = useState<string | null>(null);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);

  // Gerar PDF da Grade do Curso
  const handleGenerateGradePdf = async (courseId: string, courseName: string) => {
    setGeneratingPdfId(courseId);
    try {
      const data = await buildGradeCursoData(courseId);
      if (!data) {
        alert('Erro ao carregar dados do curso');
        return;
      }

      // Criar container temporário
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      document.body.appendChild(container);
      pdfContainerRef.current = container;

      // Renderizar o template
      const root = createRoot(container);
      root.render(<GradeCursoTemplate data={data} />);

      // Aguardar renderização
      await new Promise(resolve => setTimeout(resolve, 300));

      // Gerar PDF
      const element = container.querySelector('[id="grade-curso-template"]');
      if (element) {
        await html2pdf()
          .from(element)
          .set({
            margin: 0,
            filename: `grade_${courseName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
          })
          .save();
      }

      // Limpar
      root.unmount();
      document.body.removeChild(container);
      pdfContainerRef.current = null;
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      alert('Erro ao gerar PDF da grade');
    } finally {
      setGeneratingPdfId(null);
    }
  };

  const filteredCourses = courses.filter((course) => {
    if (filterStatus !== 'todos' && course.status !== filterStatus) return false;
    if (searchTerm.trim()) {
      const k = searchTerm.toLowerCase().trim();
      const name = (course.name || '').toLowerCase();
      const desc = (course.description || '').toLowerCase();
      const duration = (course.duration_months != null ? `${course.duration_months}` : '');
      const workload = (course.workload_hours != null ? `${course.workload_hours}` : '');
      if (!name.includes(k) && !desc.includes(k) && !duration.includes(k) && !workload.includes(k)) return false;
    }
    return true;
  });

  const exportCursosCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Descrição', 'Duração (meses)', 'Carga Horária (h)', 'Status', 'Disciplinas'];
    const rows = filteredCourses.map((c) => {
      const courseDiscs = disciplinas.filter((d) => d.course_id === c.id);
      const discNames = courseDiscs.map((d) => d.name).join('; ');
      return [
        c.name || '',
        c.description || '',
        c.duration_months != null ? String(c.duration_months) : '-',
        c.workload_hours != null ? String(c.workload_hours) : '-',
        c.status === 'active' ? 'Ativo' : 'Inativo',
        discNames || '-'
      ];
    });
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `cursos_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const getStatusColor = (status: string) => {
    return status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
  };

  const getStatusLabel = (status: string) => {
    return status === 'active' ? 'Ativo' : 'Inativo';
  };

  // Disciplinas que não estão vinculadas a nenhum curso
  const availableDisciplinas = disciplinas.filter(d => !d.course_id || (editingCourse && d.course_id === editingCourse.id));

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
        <h1 className="text-2xl font-bold text-gray-800">Gestão de Cursos</h1>
        <div className="flex items-center gap-3">
          {filteredCourses.length > 0 && (
            <button
              type="button"
              onClick={exportCursosCSV}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all flex items-center gap-2"
            >
              📥 Exportar CSV
            </button>
          )}
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600 transition-all"
          >
            + Novo Curso
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-green-600">{courses.filter(c => c.status === 'active').length}</div>
          <div className="text-sm text-gray-500">Ativos</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-red-600">{courses.filter(c => c.status === 'inactive').length}</div>
          <div className="text-sm text-gray-500">Inativos</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-blue-600">{disciplinas.filter(d => d.course_id).length}</div>
          <div className="text-sm text-gray-500">Disciplinas Vinculadas</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-orange-600">{courses.length}</div>
          <div className="text-sm text-gray-500">Total</div>
        </div>
      </div>

      {/* Filtros */}
      {courses.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Filtros</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'todos' | 'active' | 'inactive')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
              >
                <option value="todos">Todos</option>
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Busca (nome, descrição, duração ou carga horária)</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Digite para buscar..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => { setFilterStatus('todos'); setSearchTerm(''); }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
              >
                Limpar filtros
              </button>
            </div>
          </div>
          {(searchTerm.trim() || filterStatus !== 'todos') && (
            <p className="text-xs text-gray-500 mt-2">{filteredCourses.length} de {courses.length} resultado(s)</p>
          )}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-gray-800">
              {editingCourse ? 'Editar Curso' : 'Novo Curso'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome do Curso *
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
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duração (meses)
                  </label>
                  <input
                    type="number"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    min="1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Carga Horária do Curso (h)
                  </label>
                  <input
                    type="number"
                    value={formData.workloadHours}
                    onChange={(e) => setFormData({ ...formData, workloadHours: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    min="1"
                    placeholder="Ex: 1260"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  >
                    <option value="active">Ativo</option>
                    <option value="inactive">Inativo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cor na agenda
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="h-10 w-14 cursor-pointer rounded border border-gray-300"
                  />
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 font-mono text-sm"
                    placeholder="#6366f1"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">Cor dos cards deste curso na agenda (hex)</p>
              </div>

              {/* Disciplinas disponíveis */}
              {availableDisciplinas.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Disciplinas do Curso
                  </label>
                  <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-3">
                    {availableDisciplinas.map(disciplina => (
                      <label key={disciplina.id} className="flex items-center space-x-2 py-1">
                        <input
                          type="checkbox"
                          checked={formData.selectedDisciplinas.includes(disciplina.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                selectedDisciplinas: [...formData.selectedDisciplinas, disciplina.id]
                              });
                            } else {
                              setFormData({
                                ...formData,
                                selectedDisciplinas: formData.selectedDisciplinas.filter(id => id !== disciplina.id)
                              });
                            }
                          }}
                          className="text-orange-500"
                        />
                        <span className="text-sm">
                          {disciplina.name}
                          {disciplina.hours && ` (${disciplina.hours}h)`}
                        </span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Selecione as disciplinas que fazem parte deste curso
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600 transition-all"
                >
                  {editingCourse ? 'Atualizar' : 'Criar'}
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

      {/* List */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {filteredCourses.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <div className="text-4xl mb-4">🎓</div>
            <p>{searchTerm || filterStatus !== 'todos' ? 'Nenhum curso encontrado com os filtros aplicados.' : 'Nenhum curso cadastrado ainda.'}</p>
            <p className="text-sm mt-1">
              {(searchTerm || filterStatus !== 'todos') ? 'Tente ajustar os filtros.' : 'Clique em "Novo Curso" para começar.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-orange-500 to-amber-500 text-white">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium">Nome</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Duração</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Carga horária</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Disciplinas</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredCourses.map((course) => {
                  const courseDisciplinas = disciplinas.filter(d => d.course_id === course.id);
                  return (
                    <tr key={course.id} className="hover:bg-orange-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium text-gray-900">{course.name}</div>
                          {course.description && (
                            <div className="text-sm text-gray-500">{course.description}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {course.duration_months ? `${course.duration_months} meses` : '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {course.workload_hours ? `${course.workload_hours}h` : '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {courseDisciplinas.length > 0 ? (
                          <div className="space-y-1">
                            {courseDisciplinas.slice(0, 2).map(disc => (
                              <div key={disc.id} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                {disc.name}
                              </div>
                            ))}
                            {courseDisciplinas.length > 2 && (
                              <div className="text-xs text-gray-500">
                                +{courseDisciplinas.length - 2} mais
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">Nenhuma disciplina</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(course.status)}`}>
                          {getStatusLabel(course.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(course)}
                            className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-all"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => handleGenerateGradePdf(course.id, course.name)}
                            disabled={generatingPdfId === course.id}
                            className="px-3 py-1 text-sm bg-amber-100 text-amber-700 rounded hover:bg-amber-200 transition-all disabled:opacity-50"
                            title="Gerar PDF da Grade do Curso"
                          >
                            {generatingPdfId === course.id ? '⏳' : '📘'} Grade PDF
                          </button>
                          {canDeleteCourses && (
                            <button
                              onClick={() => handleDelete(course.id)}
                              className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-all"
                            >
                              Excluir
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
