import { useEffect, useMemo, useState } from 'react';
import { getCourses, type CourseItem } from '../lib/supabaseService';
import { getCurrentUser, uid } from '../lib/storage';
import Modal from '../components/Modal';
import {
  getVitrineVideos,
  getVitrineVideosStats,
  upsertVitrineVideo,
  deleteVitrineVideo,
  type VitrineVideoStatsItem,
  type VitrineVideoItem,
} from '../features/vitrine-videos/services/vitrineVideosService';

type FormState = {
  id?: string;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url: string;
  origin_course_id: string;
  tags_text: string;
  sort_order: number;
  is_featured: boolean;
  cta_text: string;
  cta_url: string;
  is_published: boolean;
};

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  video_url: '',
  thumbnail_url: '',
  origin_course_id: '',
  tags_text: '',
  sort_order: 0,
  is_featured: false,
  cta_text: '',
  cta_url: '',
  is_published: true,
};

function toEmbedVideoUrl(url: string): string {
  const u = (url || '').trim();
  if (!u) return '';
  if (u.includes('/embed/')) return u;
  const yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return u;
}

export default function VitrineVideos() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<VitrineVideoItem[]>([]);
  const [stats, setStats] = useState<VitrineVideoStatsItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [filterText, setFilterText] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const loadData = async () => {
    setLoading(true);
    const [videosData, coursesData, statsData] = await Promise.all([
      getVitrineVideos(),
      getCourses(),
      getVitrineVideosStats(),
    ]);
    setItems(videosData);
    setCourses(coursesData);
    setStats(statsData);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return items;
    return items.filter((x) => {
      const courseName = courses.find((c) => c.id === x.origin_course_id)?.name || '';
      const tags = Array.isArray(x.tags) ? x.tags.join(' ') : '';
      return (
        x.title.toLowerCase().includes(q) ||
        (x.description || '').toLowerCase().includes(q) ||
        courseName.toLowerCase().includes(q) ||
        tags.toLowerCase().includes(q)
      );
    });
  }, [items, courses, filterText]);

  const openCreate = () => {
    setEditing(false);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (item: VitrineVideoItem) => {
    setEditing(true);
    setForm({
      id: item.id,
      title: item.title || '',
      description: item.description || '',
      video_url: item.video_url || '',
      thumbnail_url: item.thumbnail_url || '',
      origin_course_id: item.origin_course_id || '',
      tags_text: Array.isArray(item.tags) ? item.tags.join(', ') : '',
      sort_order: item.sort_order || 0,
      is_featured: item.is_featured === true,
      cta_text: item.cta_text || '',
      cta_url: item.cta_url || '',
      is_published: item.is_published !== false,
    });
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) return alert('Informe o título.');
    if (!form.video_url.trim()) return alert('Informe a URL do vídeo.');
    const currentUser = getCurrentUser();
    const saved = await upsertVitrineVideo({
      id: form.id,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      video_url: form.video_url.trim(),
      thumbnail_url: form.thumbnail_url.trim() || undefined,
      origin_course_id: form.origin_course_id || undefined,
      tags: form.tags_text
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      sort_order: form.sort_order,
      is_featured: form.is_featured,
      cta_text: form.cta_text.trim() || undefined,
      cta_url: form.cta_url.trim() || undefined,
      is_published: form.is_published,
      is_active: true,
      created_by: currentUser?.id || uid(),
    });
    if (!saved) return alert('Não foi possível salvar o vídeo.');
    await loadData();
    setOpen(false);
    setForm(EMPTY_FORM);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este vídeo da vitrine?')) return;
    const ok = await deleteVitrineVideo(id);
    if (!ok) return alert('Erro ao excluir vídeo.');
    await loadData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
      </div>
    );
  }

  const statsMap = new Map(stats.map((s) => [s.video_id, s]));
  const totalViews = stats.reduce((acc, s) => acc + s.total_views, 0);
  const totalUnique = stats.reduce((acc, s) => acc + s.unique_students, 0);
  const featuredCount = items.filter((x) => x.is_featured).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Vitrine de Vídeos</h1>
          <p className="text-sm text-gray-600">
            Gerencie vídeos de outros cursos para descoberta no portal do aluno.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 rounded-lg text-white btn-primary-dynamic"
        >
          Novo vídeo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500">Vídeos cadastrados</div>
          <div className="text-2xl font-bold text-gray-800">{items.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500">Em destaque</div>
          <div className="text-2xl font-bold text-orange-700">{featuredCount}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500">Visualizações totais</div>
          <div className="text-2xl font-bold text-blue-700">{totalViews}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500">Alunos únicos (soma)</div>
          <div className="text-2xl font-bold text-green-700">{totalUnique}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Buscar por título, curso ou tag..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map((item) => {
          const courseName = courses.find((c) => c.id === item.origin_course_id)?.name || 'Curso não informado';
          const embed = toEmbedVideoUrl(item.video_url);
          return (
            <div key={item.id} className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-sm text-gray-800 line-clamp-2">{item.title}</h3>
                <div className="flex gap-1">
                  {item.is_featured && (
                    <span className="text-xs px-2 py-1 rounded bg-orange-100 text-orange-700">Destaque</span>
                  )}
                  <span className={`text-xs px-2 py-1 rounded ${item.is_published ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {item.is_published ? 'Publicado' : 'Rascunho'}
                  </span>
                </div>
              </div>
              {item.description && <p className="text-xs text-gray-600 mt-1 line-clamp-2">{item.description}</p>}
              <p className="text-xs text-gray-500 mt-2">Curso de origem: {courseName}</p>
              {!!item.cta_url && (
                <p className="text-xs text-blue-700 mt-1">
                  CTA: {item.cta_text || 'Conheça o curso completo'}
                </p>
              )}
              <div className="text-xs text-gray-500 mt-1">
                Views: {statsMap.get(item.id)?.total_views ?? 0} • Alunos únicos: {statsMap.get(item.id)?.unique_students ?? 0}
              </div>
              {Array.isArray(item.tags) && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {item.tags.map((tag) => (
                    <span key={tag} className="text-xs px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-100">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-2 h-36 rounded-lg overflow-hidden border border-gray-200">
                {item.thumbnail_url ? (
                  <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <iframe
                    src={embed}
                    title={item.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
              </div>
              <div className="flex gap-2 mt-2">
                <button type="button" onClick={() => openEdit(item)} className="px-2.5 py-1 rounded text-sm border border-gray-300 text-gray-700 hover:bg-gray-50">
                  Editar
                </button>
                <button type="button" onClick={() => handleDelete(item.id)} className="px-2.5 py-1 rounded text-sm border border-red-200 text-red-700 hover:bg-red-50">
                  Excluir
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500">
          Nenhum vídeo encontrado.
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar vídeo da vitrine' : 'Novo vídeo da vitrine'} maxWidth="2xl">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">URL do vídeo *</label>
              <input value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Thumbnail (opcional)</label>
              <input value={form.thumbnail_url} onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Curso de origem</label>
              <select value={form.origin_course_id} onChange={(e) => setForm({ ...form, origin_course_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                <option value="">Não informado</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ordem</label>
              <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value, 10) || 0 })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div className="flex items-end">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />
                  Publicado
                </label>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
                  Em destaque
                </label>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags (separadas por vírgula)</label>
            <input value={form.tags_text} onChange={(e) => setForm({ ...form, tags_text: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="acupuntura, bem-estar, aula aberta" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Texto do botão (CTA)</label>
              <input value={form.cta_text} onChange={(e) => setForm({ ...form, cta_text: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="Conheça o curso completo" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">URL do CTA</label>
              <input value={form.cta_url} onChange={(e) => setForm({ ...form, cta_url: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="https://..." />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 border rounded-lg text-gray-700">Cancelar</button>
            <button type="button" onClick={handleSubmit} className="px-4 py-2 rounded-lg text-white btn-primary-dynamic">Salvar</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

