import { useMemo, useState, useEffect, useRef } from 'react';
import { 
  getMaterials, upsertMaterial, deleteMaterial, deleteDisciplina, getCourses, getDisciplinas, uploadMaterialFile,
  type MaterialItem, type CourseItem, type DisciplinaItem 
} from '../lib/supabaseService';
import { uid, currentUserHasPermission, logGestaoAuditoria } from '../lib/storage';
import Modal from '../components/Modal';

/** Remove scripts e atributos perigosos do HTML; permite iframe para incorporação (Google Slides, etc.) */
function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/\s on\w+=["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '');
}

function toEmbedVideoUrl(url: string): string {
  if (!url?.trim()) return '';
  const u = url.trim();
  if (u.includes('/embed/')) return u;
  const match = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (match) return `https://www.youtube.com/embed/${match[1]}`;
  const vimeo = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return u;
}

function isEmbedOrDirectVideo(url: string): boolean {
  return /youtube\.com|youtu\.be|vimeo\.com|\.mp4|\.webm|\.ogg/i.test(url);
}

function isPptUrl(url: string): boolean {
  return /\.(pptx?|ppt)(\?|$)/i.test(url || '');
}

const MAX_FILE_SIZE_MB = 30;
const MAX_FILE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

type MaterialType = 'documento' | 'video' | 'link' | 'arquivo' | 'texto';

type MaterialFileItem = {
  id: string;
  name: string;
  type: string;
  url: string;
  size: number;
};

type DeleteConfirmState =
  | null
  | { kind: 'material'; id: string; title: string }
  | { kind: 'disciplina'; id: string; name: string; materialCount: number }
  | { kind: 'curso'; id: string; name: string; totalMaterials: number };

type DuplicateDisciplineState = {
  sourceCourseId: string;
  sourceCourseName: string;
  sourceDisciplinaId: string;
  sourceDisciplinaName: string;
  materialCount: number;
} | null;

type FormState = {
  id?: string;
  title: string;
  description?: string;
  type: MaterialType;
  url?: string;
  videoUrl?: string;
  content?: string;
  courseId?: string;
  disciplinaId?: string;
  files: MaterialFileItem[];
  displayOrder: number;
};

const DEFAULT_FORM: FormState = {
  title: '',
  type: 'link',
  files: [],
  displayOrder: 0,
};

// Interface para agrupar materiais por curso e disciplina
interface CourseWithDisciplinas {
  course: CourseItem;
  disciplinas: {
    disciplina: DisciplinaItem;
    materials: MaterialItem[];
  }[];
  totalMaterials: number;
}

export default function MateriaisGestao() {
  const [items, setItems] = useState<MaterialItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [allDisciplinas, setAllDisciplinas] = useState<DisciplinaItem[]>([]);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [previewMaterial, setPreviewMaterial] = useState<MaterialItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfUploadRef = useRef<HTMLInputElement>(null);

  // Estado de navegação
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [selectedDisciplina, setSelectedDisciplina] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<DeleteConfirmState>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [duplicateSource, setDuplicateSource] = useState<DuplicateDisciplineState>(null);
  const [duplicateTargetCourseId, setDuplicateTargetCourseId] = useState('');
  const [duplicateTargetDisciplinaId, setDuplicateTargetDisciplinaId] = useState('');
  const [duplicateMode, setDuplicateMode] = useState<'append' | 'replace'>('append');
  const [duplicateBusy, setDuplicateBusy] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [materialsData, coursesData, disciplinasData] = await Promise.all([
      getMaterials(),
      getCourses(),
      getDisciplinas()
    ]);
    setItems(materialsData);
    setCourses(coursesData);
    setAllDisciplinas(disciplinasData);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Agrupar materiais por curso e disciplina
  const groupedData = useMemo<CourseWithDisciplinas[]>(() => {
    const result: CourseWithDisciplinas[] = [];

    for (const course of courses) {
      const courseDisciplinas = allDisciplinas.filter(d => d.course_id === course.id);
      const disciplinasWithMaterials: { disciplina: DisciplinaItem; materials: MaterialItem[] }[] = [];
      let totalMaterials = 0;

      for (const disc of courseDisciplinas) {
        const discMaterials = items.filter(m => m.disciplina_id === disc.id);
        if (discMaterials.length > 0) {
          disciplinasWithMaterials.push({
            disciplina: disc,
            materials: discMaterials.sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
          });
          totalMaterials += discMaterials.length;
        }
      }

      // Também pegar materiais do curso sem disciplina específica
      const generalMaterials = items.filter(m => m.course_id === course.id && !m.disciplina_id);
      if (generalMaterials.length > 0) {
        disciplinasWithMaterials.unshift({
          disciplina: { id: 'geral', name: 'Materiais Gerais', status: 'ativa' } as DisciplinaItem,
          materials: generalMaterials
        });
        totalMaterials += generalMaterials.length;
      }

      if (disciplinasWithMaterials.length > 0 || courseDisciplinas.length > 0) {
        result.push({
          course,
          disciplinas: disciplinasWithMaterials,
          totalMaterials
        });
      }
    }

    return result;
  }, [items, courses, allDisciplinas]);

  const filteredGroupedData = useMemo<CourseWithDisciplinas[]>(() => {
    if (!filterText.trim()) return groupedData;
    const q = filterText.toLowerCase();
    return groupedData.filter(({ course, disciplinas }) => {
      const courseMatch = (course.name || '').toLowerCase().includes(q);
      const discMatch = disciplinas.some(
        ({ disciplina, materials }) =>
          (disciplina.name || '').toLowerCase().includes(q) ||
          materials.some(m => (m.title || '').toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q))
      );
      return courseMatch || discMatch;
    });
  }, [groupedData, filterText]);

  // Filtrar disciplinas pelo curso selecionado para o formulário
  const disciplinasForForm = useMemo(() => {
    if (!form.courseId) return [];
    return allDisciplinas.filter(d => d.course_id === form.courseId);
  }, [form.courseId, allDisciplinas]);

  const duplicateTargetDisciplinas = useMemo(() => {
    if (!duplicateTargetCourseId) return [];
    return allDisciplinas.filter((d) => d.course_id === duplicateTargetCourseId);
  }, [duplicateTargetCourseId, allDisciplinas]);

  const canDeleteMaterials = currentUserHasPermission('delete_materials');
  const canDeleteDisciplines = currentUserHasPermission('delete_disciplines');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  function resetForm() {
    setForm(DEFAULT_FORM);
    setEditing(false);
  }

  async function submit() {
    if (!form.title.trim()) return alert('Informe o título');
    if (!form.courseId) return alert('Selecione um curso');
    if (!form.disciplinaId) return alert('Selecione uma disciplina');

    if (form.type === 'video' && !form.videoUrl?.trim()) {
      return alert('Informe a URL do vídeo (YouTube, Vimeo ou link direto .mp4/.webm)');
    }
    if (form.type === 'texto' && !form.content?.trim()) {
      return alert('Informe o conteúdo do material (texto ou HTML).');
    }
    if ((form.type === 'documento' || form.type === 'link') && !form.url?.trim()) {
      return alert('Informe a URL ou faça o upload do arquivo.');
    }
    if (form.type === 'arquivo' && (!form.files || form.files.length === 0)) {
      return alert('Adicione pelo menos um arquivo na aba Arquivos');
    }

    try {
      const m: Partial<MaterialItem> = {
        id: form.id,
        title: form.title.trim(),
        description: form.description?.trim(),
        type: form.type,
        course_id: form.courseId,
        disciplina_id: form.disciplinaId,
        url: form.type === 'texto' ? undefined : (form.url?.trim() || form.videoUrl?.trim() || undefined),
        content:
          form.type === 'texto' || form.type === 'documento'
            ? (form.content?.trim() || undefined)
            : undefined,
        files: form.type === 'arquivo' ? form.files : [],
        display_order: form.displayOrder,
        is_active: true
      };
      
      const result = await upsertMaterial(m);
      if (!result) {
        alert('Erro ao salvar material. Verifique o console para mais detalhes.');
        return;
      }

      logGestaoAuditoria(
        editing ? 'Edição' : 'Criação',
        'Materiais',
        `${editing ? 'Alterou' : 'Publicou'} material "${form.title.trim()}" (tipo: ${form.type})`
      );
      await loadData();
      resetForm();
      setOpen(false);
    } catch (error) {
      console.error('Erro ao salvar material:', error);
      alert('Erro ao salvar material.');
    }
  }

  function edit(m: MaterialItem) {
    let files: MaterialFileItem[] = [];
    try {
      if (m.files && Array.isArray(m.files)) {
        files = m.files;
      }
    } catch (e) {
      console.error('Erro ao parsear arquivos:', e);
    }
    
    setForm({
      id: m.id,
      title: m.title,
      description: m.description,
      type: (m.type === 'pdf' ? 'documento' : m.type) as MaterialType || 'link',
      url: m.type === 'video' ? undefined : m.url,
      videoUrl: m.type === 'video' ? m.url : undefined,
      content: (m as { content?: string }).content,
      courseId: m.course_id,
      disciplinaId: m.disciplina_id,
      files: files,
      displayOrder: m.display_order || 0,
    });
    setEditing(true);
    setOpen(true);
  }

  function openDeleteMaterialConfirm(m: MaterialItem) {
    setDeleteConfirm({ kind: 'material', id: m.id, title: m.title || 'Material sem título' });
  }

  async function executeConfirmedDelete() {
    if (!deleteConfirm) return;
    setDeleteBusy(true);
    try {
      if (deleteConfirm.kind === 'material') {
        const ok = await deleteMaterial(deleteConfirm.id);
        if (!ok) {
          alert('Não foi possível excluir o material. Tente novamente ou verifique as permissões no Supabase.');
          return;
        }
        logGestaoAuditoria('Exclusão', 'Materiais', `Excluiu material "${deleteConfirm.title}"`);
        setDeleteConfirm(null);
        await loadData();
        return;
      }

      if (deleteConfirm.kind === 'disciplina') {
        const mats = items.filter((m) => m.disciplina_id === deleteConfirm.id);
        for (const m of mats) {
          const okMat = await deleteMaterial(m.id);
          if (!okMat) {
            alert('Falha ao excluir um dos materiais da disciplina. Recarregue a página e verifique o que restou.');
            setDeleteConfirm(null);
            await loadData();
            return;
          }
        }
        const disciplinaId = deleteConfirm.id;
        const okDisc = await deleteDisciplina(disciplinaId);
        if (!okDisc) {
          alert('Os materiais foram removidos, mas não foi possível excluir o registro da disciplina (pode haver vínculos em turmas, agenda ou provas). Ajuste no cadastro ou no banco.');
          setDeleteConfirm(null);
          await loadData();
          return;
        }
        logGestaoAuditoria(
          'Exclusão',
          'Materiais',
          `Excluiu disciplina "${deleteConfirm.name}" e ${deleteConfirm.materialCount} material(is)`
        );
        setDeleteConfirm(null);
        if (selectedDisciplina === disciplinaId) setSelectedDisciplina(null);
        await loadData();
        return;
      }

      if (deleteConfirm.kind === 'curso') {
        const courseId = deleteConfirm.id;
        const courseMaterials = items.filter((m) => m.course_id === courseId);
        for (const m of courseMaterials) {
          const okMat = await deleteMaterial(m.id);
          if (!okMat) {
            alert('Falha ao excluir um dos materiais do curso. Recarregue a página e verifique o que restou.');
            setDeleteConfirm(null);
            await loadData();
            return;
          }
        }
        logGestaoAuditoria(
          'Exclusão',
          'Materiais',
          `Excluiu curso "${deleteConfirm.name}" e ${deleteConfirm.totalMaterials} material(is) vinculado(s)`
        );
        setDeleteConfirm(null);
        if (selectedCourse === courseId) setSelectedCourse(null);
        setSelectedDisciplina(null);
        await loadData();
        return;
      }
    } finally {
      setDeleteBusy(false);
    }
  }

  function openDuplicateDisciplina(
    courseId: string,
    courseName: string,
    disciplinaId: string,
    disciplinaName: string,
    materialCount: number
  ) {
    setDuplicateSource({
      sourceCourseId: courseId,
      sourceCourseName: courseName,
      sourceDisciplinaId: disciplinaId,
      sourceDisciplinaName: disciplinaName,
      materialCount,
    });
    setDuplicateTargetCourseId(courseId);
    setDuplicateTargetDisciplinaId('');
    setDuplicateMode('append');
  }

  async function executeDuplicateDisciplina() {
    if (!duplicateSource) return;
    if (!duplicateTargetCourseId) return alert('Selecione o curso de destino.');
    if (!duplicateTargetDisciplinaId) return alert('Selecione a disciplina de destino.');
    if (
      duplicateSource.sourceCourseId === duplicateTargetCourseId &&
      duplicateSource.sourceDisciplinaId === duplicateTargetDisciplinaId
    ) {
      return alert('Selecione um destino diferente da disciplina de origem.');
    }

    const sourceMaterials = items
      .filter((m) => m.disciplina_id === duplicateSource.sourceDisciplinaId)
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    if (sourceMaterials.length === 0) {
      alert('Não há materiais para duplicar nesta disciplina.');
      return;
    }

    setDuplicateBusy(true);
    try {
      const targetMaterials = items.filter((m) => m.disciplina_id === duplicateTargetDisciplinaId);
      const currentMaxOrder = duplicateMode === 'replace'
        ? -1
        : targetMaterials.reduce((max, m) => Math.max(max, m.display_order ?? -1), -1);

      if (duplicateMode === 'replace' && targetMaterials.length > 0) {
        for (const existing of targetMaterials) {
          const ok = await deleteMaterial(existing.id);
          if (!ok) {
            throw new Error(`Falha ao excluir material de destino: ${existing.title || existing.id}`);
          }
        }
      }

      for (let index = 0; index < sourceMaterials.length; index++) {
        const src = sourceMaterials[index];
        await upsertMaterial({
          title: src.title,
          description: src.description,
          type: src.type,
          url: src.url,
          content: src.content,
          files: Array.isArray(src.files) ? src.files : [],
          course_id: duplicateTargetCourseId,
          disciplina_id: duplicateTargetDisciplinaId,
          display_order: currentMaxOrder + index + 1,
          is_active: src.is_active !== false,
        });
      }

      await loadData();
      setDuplicateSource(null);
      setDuplicateTargetCourseId('');
      setDuplicateTargetDisciplinaId('');
      setDuplicateMode('append');
      const targetDiscName =
        allDisciplinas.find((d) => d.id === duplicateTargetDisciplinaId)?.name || duplicateTargetDisciplinaId;
      logGestaoAuditoria(
        'Criação',
        'Materiais',
        `Duplicou ${sourceMaterials.length} material(is) de "${duplicateSource.sourceDisciplinaName}" → "${targetDiscName}" (${duplicateMode === 'replace' ? 'substituiu destino' : 'anexou'})`
      );
      alert(`Materiais duplicados com sucesso: ${sourceMaterials.length}.`);
    } catch (error) {
      console.error('Erro ao duplicar materiais da disciplina:', error);
      alert('Não foi possível duplicar os materiais. Tente novamente.');
    } finally {
      setDuplicateBusy(false);
    }
  }

  function addFileFromInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      alert(`Arquivo muito grande. Máximo ${MAX_FILE_SIZE_MB} MB.`);
      e.target.value = '';
      return;
    }
    
    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const ext = file.name.split('.').pop() || 'bin';
      setForm(f => ({
        ...f,
        files: [...(f.files || []), { id: uid('file'), name: file.name, type: ext, url: dataUrl, size: file.size }],
      }));
      setUploading(false);
    };
    reader.onerror = () => {
      alert('Erro ao ler o arquivo.');
      setUploading(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function removeFile(fileId: string) {
    setForm(f => ({ ...f, files: (f.files || []).filter(x => x.id !== fileId) }));
  }

  function renameFile(fileId: string, newName: string) {
    setForm(f => ({
      ...f,
      files: (f.files || []).map(x => (x.id === fileId ? { ...x, name: newName } : x)),
    }));
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  const typeLabel: Record<MaterialType | 'pdf', string> = { 
    link: '🔗 Link', 
    video: '🎬 Vídeo', 
    documento: '📄 PDF', 
    pdf: '📄 PDF',
    arquivo: '📁 Arquivos',
    texto: '📝 Texto/HTML'
  };

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      alert(`Arquivo muito grande. Máximo ${MAX_FILE_SIZE_MB} MB.`);
      e.target.value = '';
      return;
    }
    setUploadingPdf(true);
    try {
      const publicUrl = await uploadMaterialFile(file);
      setForm(f => ({ ...f, url: publicUrl }));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro no upload. Crie o bucket "materiais" no Supabase (Storage, público).');
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  }

  // Funções para mover materiais na ordem
  async function moveUp(index: number, materials: MaterialItem[]) {
    if (index === 0) return;
    const newOrder = [...materials];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    
    // Atualizar ordem no banco
    for (let i = 0; i < newOrder.length; i++) {
      await upsertMaterial({ id: newOrder[i].id, display_order: i });
    }
    await loadData();
  }

  async function moveDown(index: number, materials: MaterialItem[]) {
    if (index === materials.length - 1) return;
    const newOrder = [...materials];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    
    // Atualizar ordem no banco
    for (let i = 0; i < newOrder.length; i++) {
      await upsertMaterial({ id: newOrder[i].id, display_order: i });
    }
    await loadData();
  }

  // Handler para adicionar material em disciplina específica
  function handleAddInDisciplina(courseId: string, disciplinaId: string) {
    resetForm();
    setForm(f => ({ ...f, courseId, disciplinaId }));
    setOpen(true);
  }

  // Renderizar a lista de cursos
  const renderCoursesList = () => (
    <div className="space-y-4">
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
        <h3 className="font-semibold text-orange-800 mb-2">📚 Materiais por Curso</h3>
        <p className="text-sm text-orange-700">Clique em um curso para ver as disciplinas e materiais cadastrados.</p>
        {groupedData.length > 0 && (
          <div className="mt-3">
            <label className="block text-sm font-medium text-orange-800 mb-1">Filtrar por qualquer coluna</label>
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Curso, disciplina ou material..."
              className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white"
            />
            {filterText.trim() && (
              <p className="text-xs text-orange-700 mt-1">{filteredGroupedData.length} de {groupedData.length} resultado(s)</p>
            )}
          </div>
        )}
      </div>

      {groupedData.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-gray-500">Nenhum material cadastrado ainda.</p>
          <p className="text-sm text-gray-400 mt-2">Clique em "+ Adicionar Material" para começar.</p>
        </div>
      ) : (
        <div className="max-h-[65vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGroupedData.map(({ course, disciplinas, totalMaterials }) => (
            <div 
              key={course.id} 
              onClick={() => setSelectedCourse(course.id)}
              className="bg-white rounded-xl border border-gray-200 p-6 cursor-pointer hover:shadow-lg hover:border-orange-300 transition-all"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white text-xl shrink-0">
                    📖
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-gray-900">{course.name}</h3>
                    <p className="text-sm text-gray-500">{disciplinas.length} disciplinas</p>
                  </div>
                </div>
                {canDeleteMaterials && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const n = items.filter((m) => m.course_id === course.id).length;
                      if (n === 0) return;
                      setDeleteConfirm({
                        kind: 'curso',
                        id: course.id,
                        name: course.name || 'Curso',
                        totalMaterials: n,
                      });
                    }}
                    className="shrink-0 px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-40"
                    disabled={items.filter((m) => m.course_id === course.id).length === 0}
                  >
                    Excluir materiais
                  </button>
                )}
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                <span className="text-sm text-orange-600 font-medium">{totalMaterials} materiais</span>
                <span className="text-gray-400">→</span>
              </div>
            </div>
            ))}
          </div>
          {groupedData.length > 0 && filteredGroupedData.length === 0 && (
            <p className="text-center text-gray-500 py-4">Nenhum resultado para &quot;{filterText}&quot;</p>
          )}
        </div>
      )}
    </div>
  );

  // Renderizar disciplinas de um curso
  const renderDisciplinasList = () => {
    const courseData = groupedData.find(g => g.course.id === selectedCourse);
    if (!courseData) return null;

    return (
      <div className="space-y-4">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm">
          <button onClick={() => setSelectedCourse(null)} className="text-orange-600 hover:underline">
            📚 Cursos
          </button>
          <span className="text-gray-400">/</span>
          <span className="text-gray-700 font-medium">{courseData.course.name}</span>
        </div>

        <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-xl p-4 mb-4">
          <h3 className="font-semibold text-orange-800">📋 Disciplinas de {courseData.course.name}</h3>
          <p className="text-sm text-orange-700 mt-1">Clique em uma disciplina para ver e gerenciar os materiais.</p>
        </div>

        {/* Lista de disciplinas */}
        <div className="space-y-3">
          {courseData.disciplinas.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl border border-gray-200">
              <p className="text-gray-500">Nenhuma disciplina com materiais neste curso.</p>
              <button
                onClick={() => { resetForm(); setForm(f => ({ ...f, courseId: selectedCourse || '' })); setOpen(true); }}
                className="mt-4 text-orange-600 hover:underline"
              >
                + Adicionar primeiro material
              </button>
            </div>
          ) : (
            courseData.disciplinas.map(({ disciplina, materials }) => (
              <div
                key={disciplina.id}
                onClick={() => setSelectedDisciplina(disciplina.id)}
                className="bg-white rounded-xl border border-gray-200 p-4 cursor-pointer hover:shadow-md hover:border-orange-300 transition-all"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                      📝
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-gray-900">{disciplina.name}</h4>
                      <p className="text-sm text-gray-500">{materials.length} material(is)</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {disciplina.id !== 'geral' && materials.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDuplicateDisciplina(
                            courseData.course.id,
                            courseData.course.name || 'Curso',
                            disciplina.id,
                            disciplina.name || 'Disciplina',
                            materials.length
                          );
                        }}
                        className="px-3 py-1.5 text-sm text-orange-700 border border-orange-200 rounded-lg hover:bg-orange-50"
                      >
                        Duplicar materiais
                      </button>
                    )}
                    {canDeleteDisciplines && disciplina.id !== 'geral' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirm({
                            kind: 'disciplina',
                            id: disciplina.id,
                            name: disciplina.name || 'Disciplina',
                            materialCount: materials.length,
                          });
                        }}
                        className="px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        Excluir disciplina
                      </button>
                    )}
                    <span className="text-gray-400">→</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Botão para adicionar em qualquer disciplina do curso */}
        <div className="pt-4 border-t border-gray-200">
          <button
            onClick={() => { resetForm(); setForm(f => ({ ...f, courseId: selectedCourse || '' })); setOpen(true); }}
            className="w-full py-3 bg-orange-50 border-2 border-dashed border-orange-300 rounded-xl text-orange-600 hover:bg-orange-100 transition-all"
          >
            + Adicionar Material neste Curso
          </button>
        </div>
      </div>
    );
  };

  // Renderizar materiais de uma disciplina
  const renderMaterialsList = () => {
    const courseData = groupedData.find(g => g.course.id === selectedCourse);
    if (!courseData) return null;
    
    const discData = courseData.disciplinas.find(d => d.disciplina.id === selectedDisciplina);
    if (!discData) return null;

    return (
      <div className="space-y-4">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm flex-wrap">
          <button onClick={() => { setSelectedCourse(null); setSelectedDisciplina(null); }} className="text-orange-600 hover:underline">
            📚 Cursos
          </button>
          <span className="text-gray-400">/</span>
          <button onClick={() => setSelectedDisciplina(null)} className="text-orange-600 hover:underline">
            {courseData.course.name}
          </button>
          <span className="text-gray-400">/</span>
          <span className="text-gray-700 font-medium">{discData.disciplina.name}</span>
        </div>

        <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-orange-800">📚 Materiais de {discData.disciplina.name}</h3>
              <p className="text-sm text-orange-700 mt-1">Use as setas para ordenar como o aluno verá.</p>
            </div>
            <button
              onClick={() => handleAddInDisciplina(selectedCourse!, selectedDisciplina!)}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:from-orange-600 hover:to-amber-600 transition-all"
            >
              + Adicionar
            </button>
          </div>
        </div>

        {/* Lista de materiais */}
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {discData.materials.map((material, index) => {
            let filesCount = 0;
            if (material.files && Array.isArray(material.files)) {
              filesCount = material.files.length;
            }

            return (
              <div key={material.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-center gap-4">
                  {/* Controles de ordenação */}
                  <div className="flex flex-col gap-1">
                    <button 
                      onClick={(e) => { e.stopPropagation(); moveUp(index, discData.materials); }}
                      disabled={index === 0}
                      className={`w-7 h-7 rounded flex items-center justify-center text-sm ${index === 0 ? 'text-gray-300 cursor-not-allowed' : 'text-orange-600 hover:bg-orange-100'}`}
                    >
                      ▲
                    </button>
                    <span className="text-xs text-gray-400 text-center font-medium">{index + 1}</span>
                    <button 
                      onClick={(e) => { e.stopPropagation(); moveDown(index, discData.materials); }}
                      disabled={index === discData.materials.length - 1}
                      className={`w-7 h-7 rounded flex items-center justify-center text-sm ${index === discData.materials.length - 1 ? 'text-gray-300 cursor-not-allowed' : 'text-orange-600 hover:bg-orange-100'}`}
                    >
                      ▼
                    </button>
                  </div>

                  {/* Info do material */}
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{material.title}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs px-2 py-0.5 rounded bg-orange-100 text-orange-700">
                        {typeLabel[(material.type || 'link') as MaterialType]}
                      </span>
                      {material.type === 'arquivo' && <span className="text-xs text-gray-500">{filesCount} arquivo(s)</span>}
                      {material.type === 'texto' && <span className="text-xs text-gray-500">Conteúdo interno</span>}
                      {(material.type === 'video' || material.type === 'documento' || material.type === 'pdf') && material.url && (
                        <span className="text-xs text-gray-400 truncate max-w-[200px]">{material.url}</span>
                      )}
                    </div>
                    {material.description && (
                      <p className="text-sm text-gray-500 mt-1 line-clamp-1">{material.description}</p>
                    )}
                  </div>

                  {/* Ações */}
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setPreviewMaterial(material)}
                      className="px-3 py-1.5 text-sm border border-orange-300 rounded-lg text-orange-600 hover:bg-orange-50"
                    >
                      Prévia
                    </button>
                    <button 
                      onClick={() => edit(material)}
                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-100"
                    >
                      Editar
                    </button>
                    {canDeleteMaterials && (
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openDeleteMaterialConfirm(material); }}
                        className="px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {discData.materials.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              Nenhum material nesta disciplina.
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
            Materiais (Gestão)
          </h2>
          <p className="text-sm text-gray-500 mt-1">Total: {items.length} materiais cadastrados</p>
        </div>
        <button 
          onClick={() => { resetForm(); setOpen(true); }}
          className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all duration-200"
        >
          + Adicionar Material
        </button>
      </div>

      {/* Conteúdo baseado na navegação */}
      {selectedDisciplina ? (
        renderMaterialsList()
      ) : selectedCourse ? (
        renderDisciplinasList()
      ) : (
        renderCoursesList()
      )}

      {/* Modal de adicionar/editar */}
      <Modal 
        open={open} 
        onClose={() => { setOpen(false); resetForm(); }} 
        title={editing ? 'Editar material' : 'Novo material'}
        footer={
          <div className="flex gap-2 justify-end">
            <button className="border px-4 py-2 rounded" onClick={() => { setOpen(false); resetForm(); }}>Cancelar</button>
            <button className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white px-6 py-2 rounded-lg font-bold shadow-lg transition-all duration-200" onClick={submit}>
              {editing ? 'Salvar' : 'Adicionar'}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500">Título *</label>
              <input className="w-full border rounded p-2" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-gray-500">Tipo *</label>
              <select className="w-full border rounded p-2" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as MaterialType })}>
                <option value="link">🔗 Link</option>
                <option value="video">🎬 Vídeo (roda no sistema)</option>
                <option value="documento">📄 PDF (visualizável)</option>
                <option value="arquivo">📁 Arquivos (upload)</option>
                <option value="texto">📝 Texto/HTML</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500">Curso *</label>
              <select 
                className="w-full border rounded p-2" 
                value={form.courseId || ''} 
                onChange={e => setForm({ ...form, courseId: e.target.value, disciplinaId: '' })}
              >
                <option value="">Selecione um curso</option>
                {courses.filter(c => c.status === 'active').map(course => (
                  <option key={course.id} value={course.id}>{course.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500">Disciplina *</label>
              <select 
                className="w-full border rounded p-2" 
                value={form.disciplinaId || ''} 
                onChange={e => setForm({ ...form, disciplinaId: e.target.value })} 
                disabled={!form.courseId}
              >
                <option value="">Selecione uma disciplina</option>
                {disciplinasForForm.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500">Ordem de exibição para o aluno</label>
            <input 
              type="number" 
              min="0" 
              className="w-full border rounded p-2" 
              value={form.displayOrder} 
              onChange={e => setForm({ ...form, displayOrder: parseInt(e.target.value) || 0 })} 
              placeholder="0 = primeiro"
            />
            <p className="text-xs text-gray-400 mt-1">Quanto menor o número, mais acima o material aparece para o aluno.</p>
          </div>

          <div>
            <label className="text-xs text-gray-500">Descrição</label>
            <textarea className="w-full border rounded p-2" rows={2} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>

          {form.type === 'texto' && (
            <div>
              <label className="text-xs text-gray-500">Conteúdo (texto, HTML ou incorporação) *</label>
              <textarea
                className="w-full border rounded p-2 font-mono text-sm min-h-[200px]"
                placeholder="Texto/HTML ou cole aqui o código de incorporação (iframe) do Google Slides, Genially, etc. Ex.: &lt;iframe src=&quot;https://docs.google.com/presentation/d/e/.../embed&quot; ...&gt;&lt;/iframe&gt;"
                value={form.content || ''}
                onChange={e => setForm({ ...form, content: e.target.value })}
              />
              <p className="text-xs text-gray-400 mt-1">O conteúdo será exibido no portal do aluno. Você pode colar o código de incorporação (iframe) do Google Slides ou de outras ferramentas.</p>
            </div>
          )}

          {(form.type === 'link' || form.type === 'documento') && (
            <div className="space-y-2">
              <label className="text-xs text-gray-500">{form.type === 'documento' ? 'URL do PDF/PowerPoint ou upload' : 'URL'}</label>
              <input className="w-full border rounded p-2" placeholder="https://..." value={form.url || ''} onChange={e => setForm({ ...form, url: e.target.value })} />
              {form.type === 'documento' && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-gray-500">ou</span>
                  <input ref={pdfUploadRef} type="file" accept=".pdf,application/pdf,.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation" className="hidden" onChange={handlePdfUpload} />
                  <button
                    type="button"
                    onClick={() => pdfUploadRef.current?.click()}
                    disabled={uploadingPdf}
                    className="text-sm text-orange-600 hover:underline disabled:opacity-50"
                  >
                    {uploadingPdf ? 'Enviando...' : 'Fazer upload (PDF ou PowerPoint)'}
                  </button>
                </div>
              )}
            </div>
          )}

          {form.type === 'documento' && (
            <div>
              <label className="text-xs text-gray-500">Complemento em HTML (opcional)</label>
              <textarea
                className="w-full border rounded p-2 font-mono text-sm min-h-[160px] mt-1"
                placeholder="Texto ou HTML exibido acima do PDF no portal do aluno (resumos, iframes, links extras, etc.)"
                value={form.content || ''}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
              <p className="text-xs text-gray-400 mt-1">
                O PDF continua sendo o arquivo principal; este bloco aparece primeiro e o anexo em seguida, como no tipo Texto/HTML.
              </p>
            </div>
          )}

          {form.type === 'video' && (
            <div>
              <label className="text-xs text-gray-500">URL do vídeo (YouTube, Vimeo ou link direto .mp4/.webm)</label>
              <input className="w-full border rounded p-2" placeholder="https://www.youtube.com/embed/... ou https://.../video.mp4" value={form.videoUrl || ''} onChange={e => setForm({ ...form, videoUrl: e.target.value })} />
              <p className="text-xs text-gray-400 mt-1">O vídeo será exibido dentro do portal do aluno.</p>
            </div>
          )}

          {form.type === 'arquivo' && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-gray-700">Arquivos</span>
                <button 
                  type="button" 
                  className="text-sm text-orange-600 hover:underline disabled:opacity-50" 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? 'Carregando...' : '+ Adicionar arquivo'}
                </button>
                <input ref={fileInputRef} type="file" className="hidden" onChange={addFileFromInput} />
              </div>
              <p className="text-xs text-gray-500 mb-2">Máximo {MAX_FILE_SIZE_MB} MB por arquivo.</p>
              <ul className="space-y-2 max-h-40 overflow-y-auto">
                {(form.files || []).map(f => (
                  <li key={f.id} className="flex items-center gap-2 text-sm bg-gray-50 p-2 rounded">
                    <input className="flex-1 border rounded px-2 py-1" value={f.name} onChange={e => renameFile(f.id, e.target.value)} />
                    <span className="text-gray-400 text-xs uppercase">{f.type}</span>
                    <span className="text-gray-400 text-xs">{formatFileSize(f.size)}</span>
                    <button type="button" className="text-red-600 hover:underline" onClick={() => removeFile(f.id)}>✕</button>
                  </li>
                ))}
                {(form.files || []).length === 0 && (
                  <li className="text-gray-500 text-sm">Nenhum arquivo. Clique em &quot;+ Adicionar arquivo&quot;.</li>
                )}
              </ul>
            </div>
          )}
        </div>
      </Modal>

      {/* Modal de prévia do material */}
      <Modal
        open={!!deleteConfirm}
        onClose={() => { if (!deleteBusy) setDeleteConfirm(null); }}
        title={
          deleteConfirm?.kind === 'disciplina'
            ? 'Excluir disciplina'
            : deleteConfirm?.kind === 'curso'
              ? 'Excluir materiais do curso'
              : 'Excluir material'
        }
        maxWidth="md"
        footer={
          <div className="flex gap-2 justify-end flex-wrap">
            <button
              type="button"
              className="border px-4 py-2 rounded-lg"
              disabled={deleteBusy}
              onClick={() => setDeleteConfirm(null)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 font-medium"
              disabled={deleteBusy}
              onClick={() => void executeConfirmedDelete()}
            >
              {deleteBusy ? 'Excluindo…' : 'Excluir definitivamente'}
            </button>
          </div>
        }
      >
        {deleteConfirm?.kind === 'material' && (
          <div className="space-y-3 text-gray-700">
            <p className="font-medium text-gray-900">Esta ação não pode ser desfeita.</p>
            <p>
              O material <strong className="text-gray-900">{deleteConfirm.title}</strong> será removido permanentemente do sistema.
            </p>
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Alunos e professores deixarão de ver este item na lista de materiais.
            </p>
          </div>
        )}
        {deleteConfirm?.kind === 'disciplina' && (
          <div className="space-y-3 text-gray-700">
            <p className="font-medium text-gray-900">Esta ação não pode ser desfeita.</p>
            <p>
              A disciplina <strong className="text-gray-900">{deleteConfirm.name}</strong> será excluída e{' '}
              <strong>{deleteConfirm.materialCount}</strong>{' '}
              {deleteConfirm.materialCount === 1 ? 'material vinculado será removido' : 'materiais vinculados serão removidos'} permanentemente.
            </p>
            <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
              Se esta disciplina estiver em uso em turmas, matrículas, agenda ou provas, a exclusão do cadastro pode falhar após remover os materiais. Nesse caso, ajuste esses vínculos antes ou use o cadastro de disciplinas.
            </p>
          </div>
        )}
        {deleteConfirm?.kind === 'curso' && (
          <div className="space-y-3 text-gray-700">
            <p className="font-medium text-gray-900">Esta ação não pode ser desfeita.</p>
            <p>
              Serão removidos <strong>{deleteConfirm.totalMaterials}</strong>{' '}
              {deleteConfirm.totalMaterials === 1 ? 'material' : 'materiais'} vinculados ao curso{' '}
              <strong className="text-gray-900">{deleteConfirm.name}</strong> (em todas as disciplinas e materiais gerais deste curso).
            </p>
            <p className="text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              O <strong>cadastro do curso</strong> no menu <strong>Cursos</strong> e as <strong>disciplinas</strong> no cadastro <strong>não</strong> serão apagados — apenas os arquivos/links desta área de materiais.
            </p>
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Alunos e professores deixarão de ver esses materiais; você pode cadastrar novos materiais depois nas mesmas disciplinas.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={!!previewMaterial}
        onClose={() => setPreviewMaterial(null)}
        title={previewMaterial ? `Prévia: ${previewMaterial.title}` : ''}
        footer={
          <button className="bg-gradient-to-r from-orange-500 to-amber-500 text-white px-6 py-2 rounded-lg font-bold" onClick={() => setPreviewMaterial(null)}>
            Fechar
          </button>
        }
      >
        {previewMaterial && (
          <div className="max-h-[70vh] overflow-y-auto space-y-4">
            {previewMaterial.type === 'texto' && (previewMaterial as { content?: string }).content && (
              <div
                className="prose prose-sm max-w-none whitespace-pre-line rounded-xl p-4 border border-gray-200"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml((previewMaterial as { content?: string }).content || '') }}
              />
            )}
            {previewMaterial.type === 'texto' && !(previewMaterial as { content?: string }).content && (
              <p className="text-gray-500">Nenhum conteúdo.</p>
            )}
            {previewMaterial.type === 'video' && previewMaterial.url && (
              <div className="rounded-xl overflow-hidden bg-black">
                {isEmbedOrDirectVideo(previewMaterial.url) ? (
                  previewMaterial.url.match(/\.(mp4|webm|ogg)(\?|$)/i) ? (
                    <video controls className="w-full max-h-[60vh]" src={previewMaterial.url} title={previewMaterial.title} />
                  ) : (
                    <iframe
                      title={previewMaterial.title}
                      src={toEmbedVideoUrl(previewMaterial.url)}
                      className="w-full aspect-video"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )
                ) : (
                  <p className="p-4 text-white text-sm">URL de vídeo inválida.</p>
                )}
              </div>
            )}
            {(previewMaterial.type === 'documento' || previewMaterial.type === 'pdf') && previewMaterial.url && (
              <>
                {(previewMaterial as { content?: string }).content?.trim() && (
                  <div
                    className="prose prose-sm max-w-none whitespace-pre-line rounded-xl p-4 border border-gray-200 mb-4"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml((previewMaterial as { content?: string }).content || '') }}
                  />
                )}
                <iframe
                  title={previewMaterial.title}
                  src={isPptUrl(previewMaterial.url) ? `https://docs.google.com/viewer?url=${encodeURIComponent(previewMaterial.url)}&embedded=true` : previewMaterial.url}
                  className="w-full h-[60vh] rounded-xl border border-gray-200"
                />
              </>
            )}
            {previewMaterial.type === 'arquivo' && previewMaterial.files && Array.isArray(previewMaterial.files) && previewMaterial.files.length > 0 && (
              <ul className="space-y-2">
                {previewMaterial.files.map((f: { id?: string; name: string; url: string }) => (
                  <li key={f.id || f.name} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                    <span className="font-medium">{f.name}</span>
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:underline text-sm">Abrir</a>
                  </li>
                ))}
              </ul>
            )}
            {previewMaterial.type === 'link' && previewMaterial.url && (
              <p className="text-gray-600">Link externo: <a href={previewMaterial.url} target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:underline">{previewMaterial.url}</a></p>
            )}
            {previewMaterial.type !== 'texto' && previewMaterial.type !== 'video' && previewMaterial.type !== 'documento' && previewMaterial.type !== 'pdf' && previewMaterial.type !== 'arquivo' && previewMaterial.type !== 'link' && (
              <p className="text-gray-500">Prévia não disponível para este tipo.</p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={!!duplicateSource}
        onClose={() => {
          if (duplicateBusy) return;
          setDuplicateSource(null);
          setDuplicateTargetCourseId('');
          setDuplicateTargetDisciplinaId('');
          setDuplicateMode('append');
        }}
        title="Duplicar materiais da disciplina"
        maxWidth="md"
        footer={
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              className="border px-4 py-2 rounded-lg"
              disabled={duplicateBusy}
              onClick={() => {
                setDuplicateSource(null);
                setDuplicateTargetCourseId('');
                setDuplicateTargetDisciplinaId('');
                setDuplicateMode('append');
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-orange-600 text-white hover:bg-orange-700 disabled:opacity-50 font-medium"
              disabled={duplicateBusy}
              onClick={() => void executeDuplicateDisciplina()}
            >
              {duplicateBusy ? 'Duplicando…' : 'Duplicar materiais'}
            </button>
          </div>
        }
      >
        {duplicateSource && (
          <div className="space-y-4">
            <div className="text-sm text-gray-700 bg-orange-50 border border-orange-200 rounded-lg p-3">
              Origem: <strong>{duplicateSource.sourceCourseName}</strong> {'>'} <strong>{duplicateSource.sourceDisciplinaName}</strong>
              <br />
              Total de materiais a copiar: <strong>{duplicateSource.materialCount}</strong>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Curso de destino *</label>
              <select
                className="w-full border rounded p-2"
                value={duplicateTargetCourseId}
                onChange={(e) => {
                  setDuplicateTargetCourseId(e.target.value);
                  setDuplicateTargetDisciplinaId('');
                }}
              >
                <option value="">Selecione um curso</option>
                {courses.filter((c) => c.status === 'active').map((course) => (
                  <option key={course.id} value={course.id}>{course.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina de destino *</label>
              <select
                className="w-full border rounded p-2"
                value={duplicateTargetDisciplinaId}
                onChange={(e) => setDuplicateTargetDisciplinaId(e.target.value)}
                disabled={!duplicateTargetCourseId}
              >
                <option value="">Selecione uma disciplina</option>
                {duplicateTargetDisciplinas.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Comportamento da cópia *</label>
              <div className="space-y-2">
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="duplicate-mode"
                    checked={duplicateMode === 'append'}
                    onChange={() => setDuplicateMode('append')}
                  />
                  <span>
                    <strong>Anexar ao destino</strong> — mantém os materiais já existentes e adiciona os novos ao final.
                  </span>
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="duplicate-mode"
                    checked={duplicateMode === 'replace'}
                    onChange={() => setDuplicateMode('replace')}
                  />
                  <span>
                    <strong>Sobrescrever destino</strong> — apaga os materiais atuais da disciplina de destino e substitui pelos copiados.
                  </span>
                </label>
              </div>
            </div>

            <p className="text-xs text-gray-500">
              {duplicateMode === 'append'
                ? 'Os materiais serão copiados para o destino escolhido e inseridos após os materiais já existentes na disciplina de destino.'
                : 'Atenção: todos os materiais atuais da disciplina de destino serão removidos antes da cópia.'}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
