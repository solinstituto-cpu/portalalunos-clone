import { useState, useEffect } from 'react';
import {
  getTutorialCategories,
  getTutoriais,
  getTutorialById,
  createTutorialCategory,
  updateTutorialCategory,
  deleteTutorialCategory,
  createTutorial,
  updateTutorial,
  deleteTutorial,
  type TutorialCategory,
  type Tutorial,
} from '../lib/ajudaService';
import { getCurrentUser } from '../lib/storage';

const defaultCategory: TutorialCategory = {
  id: '',
  name: '',
  slug: '',
  order_index: 0,
};

const defaultTutorial: Tutorial = {
  id: '',
  category_id: '',
  title: '',
  short_description: '',
  content: '',
  order_index: 0,
};

export default function Ajuda() {
  const [categories, setCategories] = useState<TutorialCategory[]>([]);
  const [tutoriais, setTutoriais] = useState<Tutorial[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const isAdmin = (getCurrentUser()?.role ?? '') === 'admin';

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TutorialCategory | null>(null);
  const [editingTutorial, setEditingTutorial] = useState<Tutorial | null>(null);
  const [categoryForm, setCategoryForm] = useState(defaultCategory);
  const [tutorialForm, setTutorialForm] = useState(defaultTutorial);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'category' | 'tutorial'; id: string; name: string } | null>(null);

  const loadCategories = async () => {
    const data = await getTutorialCategories();
    setCategories(data);
  };

  const loadTutoriais = async () => {
    const data = await getTutoriais(undefined);
    setTutoriais(data);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadCategories();
      await loadTutoriais();
      setLoading(false);
    })();
  }, []);

  const filteredTutoriais = (() => {
    const term = search.trim().toLowerCase();
    const bySearch = term
      ? tutoriais.filter(
          (t) =>
            t.title.toLowerCase().includes(term) ||
            (t.short_description ?? '').toLowerCase().includes(term)
        )
      : tutoriais;
    if (term) return bySearch;
    if (selectedCategoryId) return bySearch.filter((t) => t.category_id === selectedCategoryId);
    return bySearch;
  })();

  const openNewCategory = () => {
    setEditingCategory(null);
    setCategoryForm({ ...defaultCategory, order_index: categories.length * 10 });
    setShowCategoryModal(true);
  };

  const openEditCategory = (cat: TutorialCategory) => {
    setEditingCategory(cat);
    setCategoryForm({ ...cat });
    setShowCategoryModal(true);
  };

  const saveCategory = async () => {
    if (!categoryForm.name.trim()) {
      alert('Nome da categoria é obrigatório.');
      return;
    }
    const slug = categoryForm.slug.trim() || categoryForm.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (editingCategory) {
      const updated = await updateTutorialCategory(editingCategory.id, { name: categoryForm.name, slug, order_index: categoryForm.order_index });
      if (updated) {
        await loadCategories();
        setShowCategoryModal(false);
      } else alert('Erro ao atualizar categoria.');
    } else {
      const created = await createTutorialCategory({ name: categoryForm.name, slug, order_index: categoryForm.order_index });
      if (created) {
        await loadCategories();
        setShowCategoryModal(false);
      } else alert('Erro ao criar categoria.');
    }
  };

  const openNewTutorial = () => {
    setEditingTutorial(null);
    setTutorialForm({
      ...defaultTutorial,
      category_id: selectedCategoryId || '',
      order_index: tutoriais.length * 10,
    });
    setShowTutorialModal(true);
  };

  const openEditTutorial = (t: Tutorial) => {
    setEditingTutorial(t);
    setTutorialForm({ ...t });
    setShowTutorialModal(true);
  };

  const saveTutorial = async () => {
    if (!tutorialForm.title.trim()) {
      alert('Título do tutorial é obrigatório.');
      return;
    }
    if (!tutorialForm.category_id) {
      alert('Selecione uma categoria.');
      return;
    }
    if (editingTutorial) {
      const updated = await updateTutorial(editingTutorial.id, {
        category_id: tutorialForm.category_id,
        title: tutorialForm.title,
        short_description: tutorialForm.short_description?.trim() || undefined,
        content: tutorialForm.content,
        order_index: tutorialForm.order_index,
      });
      if (updated) {
        await loadTutoriais();
        setShowTutorialModal(false);
        if (selectedTutorial?.id === editingTutorial.id) setSelectedTutorial(updated);
      } else alert('Erro ao atualizar tutorial.');
    } else {
      const created = await createTutorial({
        category_id: tutorialForm.category_id,
        title: tutorialForm.title,
        short_description: tutorialForm.short_description?.trim() || undefined,
        content: tutorialForm.content,
        order_index: tutorialForm.order_index,
      });
      if (created) {
        await loadTutoriais();
        setShowTutorialModal(false);
      } else alert('Erro ao criar tutorial.');
    }
  };

  const doDelete = async () => {
    if (!deleteConfirm) return;
    if (deleteConfirm.type === 'category') {
      const ok = await deleteTutorialCategory(deleteConfirm.id);
      if (ok) {
        await loadCategories();
        if (selectedCategoryId === deleteConfirm.id) {
          setSelectedCategoryId(null);
          setSelectedTutorial(null);
        }
      } else alert('Erro ao excluir categoria.');
    } else {
      const ok = await deleteTutorial(deleteConfirm.id);
      if (ok) {
        await loadTutoriais();
        if (selectedTutorial?.id === deleteConfirm.id) setSelectedTutorial(null);
      } else alert('Erro ao excluir tutorial.');
    }
    setDeleteConfirm(null);
  };

  const openTutorial = async (id: string) => {
    const t = await getTutorialById(id);
    if (t) setSelectedTutorial(t);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-200">
            <span className="text-2xl">📚</span>
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
              Central de Ajuda
            </h1>
            <p className="text-gray-600 mt-0.5 text-sm sm:text-base">Tutoriais e guias do sistema. Use as categorias ao lado para navegar.</p>
          </div>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openNewCategory}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium"
            >
              + Nova categoria
            </button>
            <button
              type="button"
              onClick={openNewTutorial}
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium"
            >
              + Novo tutorial
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-orange-500 border-t-transparent" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar: categorias */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="bg-white rounded-xl shadow border border-orange-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-orange-100 bg-gradient-to-r from-orange-50 to-amber-50">
                <h2 className="font-semibold text-orange-900">Categorias</h2>
              </div>
              <div className="max-h-[400px] overflow-y-auto">
                {categories.length === 0 ? (
                  <div className="p-4 text-center text-gray-500 text-sm">
                    Nenhuma categoria. Execute o SQL em <code className="bg-gray-100 px-1 rounded">supabase-tutorials-ajuda.sql</code> no Supabase para criar as tabelas e tutoriais iniciais.
                    {isAdmin && (
                      <button type="button" onClick={openNewCategory} className="block mt-2 text-orange-600 hover:underline font-medium">
                        Ou crie uma categoria
                      </button>
                    )}
                  </div>
                ) : (
                categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id));
                      setSelectedTutorial(null);
                    }}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 border-b border-gray-100 last:border-0 transition-colors ${
                      selectedCategoryId === cat.id
                        ? 'bg-orange-50 text-orange-800 font-medium border-l-4 border-l-orange-500'
                        : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    {isAdmin && (
                      <span className="flex gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditCategory(cat);
                          }}
                          className="p-1 rounded text-gray-500 hover:bg-orange-100 hover:text-orange-600"
                          title="Editar categoria"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirm({ type: 'category', id: cat.id, name: cat.name });
                          }}
                          className="p-1 rounded text-gray-500 hover:bg-red-100 hover:text-red-600"
                          title="Excluir categoria"
                        >
                          🗑️
                        </button>
                      </span>
                    )}
                  </button>
                )))
                }
              </div>
            </div>
          </aside>

          {/* Conteúdo: lista de tutoriais ou leitura */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            {selectedTutorial ? (
              <div className="bg-white rounded-xl shadow border border-orange-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-orange-100 bg-gradient-to-r from-orange-50 to-amber-50 flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{selectedTutorial.title}</h2>
                    {selectedTutorial.short_description && (
                      <p className="text-sm text-gray-600 mt-0.5">{selectedTutorial.short_description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTutorial(null)}
                    className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                  >
                    ← Voltar à lista
                  </button>
                </div>
                <div
                  className="ajuda-tutorial-content p-6 prose prose-orange max-w-none prose-headings:text-orange-800 prose-a:text-orange-600 prose-img:rounded-lg [&_iframe]:w-full [&_iframe]:max-w-full [&_iframe]:aspect-video [&_iframe]:rounded-lg [&_iframe]:my-4"
                  dangerouslySetInnerHTML={{ __html: selectedTutorial.content }}
                />
                {isAdmin && (
                  <div className="px-6 py-3 border-t border-gray-100 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditTutorial(selectedTutorial)}
                      className="px-3 py-1.5 rounded-lg bg-orange-100 text-orange-700 text-sm font-medium hover:bg-orange-200"
                    >
                      Editar tutorial
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm({ type: 'tutorial', id: selectedTutorial.id, name: selectedTutorial.title })}
                      className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100"
                    >
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="Buscar nos tutoriais..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
                <div className="grid gap-3">
                  {filteredTutoriais.length === 0 ? (
                    <div className="bg-white rounded-xl border border-orange-100 p-8 text-center text-gray-500">
                      {search.trim()
                        ? 'Nenhum tutorial encontrado para a busca.'
                        : selectedCategoryId
                          ? 'Nenhum tutorial nesta categoria.'
                          : 'Nenhum tutorial cadastrado.'}
                      {isAdmin && (
                        <button type="button" onClick={openNewTutorial} className="block mt-2 text-orange-600 hover:underline">
                          Criar o primeiro tutorial
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredTutoriais.map((t) => (
                      <div
                        key={t.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openTutorial(t.id)}
                        onKeyDown={(e) => e.key === 'Enter' && openTutorial(t.id)}
                        className="bg-white rounded-xl shadow border border-orange-100 p-4 hover:border-orange-200 hover:shadow-md transition-all cursor-pointer group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-gray-900 group-hover:text-orange-700">{t.title}</h3>
                            {t.short_description && (
                              <p className="text-sm text-gray-600 mt-0.5 line-clamp-2">{t.short_description}</p>
                            )}
                          </div>
                          <span className="text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                          {isAdmin && (
                            <span className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => openEditTutorial(t)}
                                className="p-1.5 rounded text-gray-500 hover:bg-orange-100 hover:text-orange-600"
                                title="Editar"
                              >
                                ✏️
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirm({ type: 'tutorial', id: t.id, name: t.title })}
                                className="p-1.5 rounded text-gray-500 hover:bg-red-100 hover:text-red-600"
                                title="Excluir"
                              >
                                🗑️
                              </button>
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal: categoria */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">{editingCategory ? 'Editar categoria' : 'Nova categoria'}</h3>
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">Nome *</label>
              <input
                type="text"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                placeholder="Ex: Notificações"
              />
              <label className="block text-sm font-medium text-gray-700">Slug (opcional)</label>
              <input
                type="text"
                value={categoryForm.slug}
                onChange={(e) => setCategoryForm((f) => ({ ...f, slug: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                placeholder="Ex: notificacoes"
              />
              <label className="block text-sm font-medium text-gray-700">Ordem</label>
              <input
                type="number"
                value={categoryForm.order_index}
                onChange={(e) => setCategoryForm((f) => ({ ...f, order_index: parseInt(e.target.value, 10) || 0 }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="flex gap-2 mt-6">
              <button type="button" onClick={saveCategory} className="flex-1 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium">
                Salvar
              </button>
              <button type="button" onClick={() => setShowCategoryModal(false)} className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: tutorial */}
      {showTutorialModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl my-4">
            <div className="p-6 sticky top-0 bg-white border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">{editingTutorial ? 'Editar tutorial' : 'Novo tutorial'}</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categoria *</label>
                <select
                  value={tutorialForm.category_id}
                  onChange={(e) => setTutorialForm((f) => ({ ...f, category_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Selecione</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
                <input
                  type="text"
                  value={tutorialForm.title}
                  onChange={(e) => setTutorialForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Ex: Como configurar notificações"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição curta</label>
                <input
                  type="text"
                  value={tutorialForm.short_description ?? ''}
                  onChange={(e) => setTutorialForm((f) => ({ ...f, short_description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Uma linha para a listagem"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Conteúdo (HTML)</label>
                <textarea
                  value={tutorialForm.content}
                  onChange={(e) => setTutorialForm((f) => ({ ...f, content: e.target.value }))}
                  rows={12}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 font-mono text-sm"
                  placeholder="<p>Texto aqui...</p>&#10;<p>Imagem: <img src=&quot;URL&quot; alt=&quot;...&quot; /></p>&#10;<p>Vídeo YouTube: cole o iframe de incorporar</p>"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Use HTML: &lt;p&gt;, &lt;strong&gt;, &lt;ul&gt;, &lt;img src="URL"&gt;, &lt;iframe&gt; (YouTube/Vimeo). Imagens e vídeos: use a URL ou o código de incorporar.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ordem</label>
                <input
                  type="number"
                  value={tutorialForm.order_index}
                  onChange={(e) => setTutorialForm((f) => ({ ...f, order_index: parseInt(e.target.value, 10) || 0 }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-2">
              <button type="button" onClick={saveTutorial} className="flex-1 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium">
                Salvar
              </button>
              <button type="button" onClick={() => setShowTutorialModal(false)} className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: confirmar exclusão */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl">
            <p className="text-gray-800 font-medium">
              Excluir {deleteConfirm.type === 'category' ? 'categoria' : 'tutorial'} &quot;{deleteConfirm.name}&quot;? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-2 mt-4">
              <button type="button" onClick={doDelete} className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium">
                Excluir
              </button>
              <button type="button" onClick={() => setDeleteConfirm(null)} className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
