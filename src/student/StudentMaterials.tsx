import { useEffect, useState } from 'react';
import { getCurrentUser, type SystemUserItem } from '../lib/storage';
import { useStudentPreview, useCurrentStudent } from '../contexts/StudentPreviewContext';
import {
  getMaterials,
  getDisciplinas,
  getCourses,
  getPortalStudentEnrollments,
  getTurmas,
  getStudentMaterialViews,
  setStudentMaterialViewed,
  syncStudentMaterialViewsFromLocal,
  type MaterialItem,
  type DisciplinaItem,
  type CourseItem,
  type StudentEnrollment,
  type TurmaItem,
} from '../lib/supabaseService';
import { useTheme } from '../contexts/ThemeContext';

type MaterialType = 'video' | 'documento' | 'arquivo' | 'link' | 'texto';

/** Remove scripts e atributos perigosos do HTML para exibição segura */
function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/\s on\w+=["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '');
}

/** Converte URL do YouTube (watch?v=...) em embed para rodar dentro do sistema */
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

// Verifica se é role de aluno (aceita variações)
function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

const VIEWED_MATERIALS_KEY_PREFIX = 'viewedMaterials:v1';
const VIEWED_MATERIALS_META_KEY_PREFIX = 'viewedMaterialsMeta:v1';

function viewedStorageKey(userId: string) {
  return `${VIEWED_MATERIALS_KEY_PREFIX}:${userId}`;
}

function viewedMetaStorageKey(userId: string) {
  return `${VIEWED_MATERIALS_META_KEY_PREFIX}:${userId}`;
}

function readLocalViewedIds(userId: string): string[] {
  try {
    const stored = localStorage.getItem(viewedStorageKey(userId));
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function readLocalViewedMeta(
  userId: string
): Record<string, { viewedAt?: string; unviewedAt?: string }> {
  try {
    const stored = localStorage.getItem(viewedMetaStorageKey(userId));
    if (!stored) return {};
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalViewedCache(
  userId: string,
  ids: string[],
  meta: Record<string, { viewedAt?: string; unviewedAt?: string }>
) {
  localStorage.setItem(viewedStorageKey(userId), JSON.stringify(ids));
  localStorage.setItem(viewedMetaStorageKey(userId), JSON.stringify(meta));
}

/** Mescla progresso do servidor, cache local por usuário e legado global. */
async function resolveViewedMaterialsForUser(userId: string): Promise<{
  ids: string[];
  meta: Record<string, { viewedAt?: string; unviewedAt?: string }>;
}> {
  const serverRows = await getStudentMaterialViews(userId);
  const serverIds = serverRows.map((r) => r.material_id);
  const localIds = readLocalViewedIds(userId);
  let legacyIds: string[] = [];
  try {
    const legacy = localStorage.getItem('viewedMaterials');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) legacyIds = parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    legacyIds = [];
  }

  const onlyLocal = [...new Set([...localIds, ...legacyIds])].filter((id) => !serverIds.includes(id));
  if (onlyLocal.length > 0) {
    await syncStudentMaterialViewsFromLocal(userId, onlyLocal);
  }

  const ids = [...new Set([...serverIds, ...onlyLocal])];
  const meta = readLocalViewedMeta(userId);
  for (const row of serverRows) {
    meta[row.material_id] = {
      ...(meta[row.material_id] || {}),
      viewedAt: row.viewed_at,
      unviewedAt: row.unviewed_at || undefined,
    };
  }
  writeLocalViewedCache(userId, ids, meta);
  return { ids, meta };
}

/**
 * Monta os conjuntos de disciplinas e cursos permitidos para o aluno.
 * Prioridade: disciplinas marcadas na matrícula (enrollment.disciplina_ids);
 * se vazias, usa as disciplinas da turma (turma.disciplina_ids ou turma.disciplina_id).
 * Assim o aluno só vê materiais das disciplinas em que está matriculado naquela turma.
 */
function getAllowedDisciplinaAndCourseIds(
  enrollments: StudentEnrollment[],
  turmas: TurmaItem[]
): { allowedDisciplinaIds: Set<string>; allowedCourseIds: Set<string> } {
  const allowedDisciplinaIds = new Set<string>();
  const allowedCourseIds = new Set<string>();
  for (const e of enrollments) {
    allowedCourseIds.add(e.course_id);
    const turma = turmas.find((t) => t.id === e.turma_id);
    if (e.disciplina_ids?.length) {
      e.disciplina_ids.forEach((id) => allowedDisciplinaIds.add(id));
    } else if (turma) {
      if (turma.disciplina_ids?.length) {
        turma.disciplina_ids.forEach((id) => allowedDisciplinaIds.add(id));
      } else if (turma.disciplina_id) {
        allowedDisciplinaIds.add(turma.disciplina_id);
      }
    }
  }
  return { allowedDisciplinaIds, allowedCourseIds };
}

// Abre arquivo - converte Base64 para Blob se necessário (evita about:blank#blocked)
function openFile(url: string, _name?: string) {
  if (url.startsWith('data:')) {
    // É Base64 - converter para Blob
    try {
      const parts = url.split(',');
      const mimeMatch = parts[0].match(/data:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
      const base64 = parts[1];
      const byteCharacters = atob(base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } catch (error) {
      console.error('Erro ao abrir arquivo Base64:', error);
      alert('Erro ao abrir arquivo. Tente fazer o download.');
    }
  } else {
    // URL normal - abrir diretamente
    window.open(url, '_blank');
  }
}

interface DisciplinaWithProgress {
  disciplina: DisciplinaItem;
  materials: MaterialItem[];
  completed: number;
  total: number;
  percentage: number;
}

interface CourseProgress {
  course: CourseItem;
  disciplinas: DisciplinaWithProgress[];
  totalMaterials: number;
  completedMaterials: number;
  percentage: number;
}

/**
 * Constrói o progresso por curso/disciplina.
 * Respeita apenas disciplinas permitidas: primeiro as marcadas na matrícula (disciplina_ids),
 * se vazias usa as disciplinas da turma. Materiais de outras disciplinas do curso não são exibidos.
 */
function buildProgress(
  allMaterials: MaterialItem[],
  disciplinasData: DisciplinaItem[],
  coursesData: CourseItem[],
  allowedDisciplinaIds: Set<string>,
  allowedCourseIds: Set<string>,
  viewed: string[]
): CourseProgress[] {
  const progress: CourseProgress[] = [];
  const materialsForStudent = allMaterials.filter(
    (m) =>
      m.is_active !== false &&
      (m.disciplina_id
        ? allowedDisciplinaIds.has(m.disciplina_id)
        : (m.course_id != null && allowedCourseIds.has(m.course_id)))
  );
  const orderedCourseIds = Array.from(allowedCourseIds);
  for (const courseId of orderedCourseIds) {
    const course = coursesData.find((c) => c.id === courseId);
    if (!course) continue;
    const courseDisciplinas = disciplinasData.filter(
      (d) => d.course_id === courseId && allowedDisciplinaIds.has(d.id)
    );
    const disciplinasWithProgress: DisciplinaWithProgress[] = [];
    let courseTotalMaterials = 0;
    let courseCompletedMaterials = 0;
    for (const disciplina of courseDisciplinas) {
      const disciplinaMaterials = materialsForStudent.filter(
        (m) => m.disciplina_id === disciplina.id
      );
      const completed = disciplinaMaterials.filter((m) => viewed.includes(m.id)).length;
      const total = disciplinaMaterials.length;
      const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
      courseTotalMaterials += total;
      courseCompletedMaterials += completed;
      if (total > 0) {
        disciplinasWithProgress.push({
          disciplina,
          materials: disciplinaMaterials,
          completed,
          total,
          percentage,
        });
      }
    }
    const generalMaterials = materialsForStudent.filter(
      (m) => m.course_id === courseId && !m.disciplina_id
    );
    if (generalMaterials.length > 0) {
      const generalCompleted = generalMaterials.filter((m) => viewed.includes(m.id)).length;
      courseTotalMaterials += generalMaterials.length;
      courseCompletedMaterials += generalCompleted;
      disciplinasWithProgress.unshift({
        disciplina: { id: 'geral', name: 'Material Geral', status: 'ativa' },
        materials: generalMaterials,
        completed: generalCompleted,
        total: generalMaterials.length,
        percentage: Math.round((generalCompleted / generalMaterials.length) * 100),
      });
    }
    if (disciplinasWithProgress.length > 0) {
      progress.push({
        course,
        disciplinas: disciplinasWithProgress,
        totalMaterials: courseTotalMaterials,
        completedMaterials: courseCompletedMaterials,
        percentage:
          courseTotalMaterials > 0
            ? Math.round((courseCompletedMaterials / courseTotalMaterials) * 100)
            : 0,
      });
    }
  }
  return progress;
}

export default function StudentMaterials() {
  const { isPreviewMode } = useStudentPreview();
  const currentStudent = useCurrentStudent();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [courseProgress, setCourseProgress] = useState<CourseProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<SystemUserItem | null>(null);
  const [accessBlocked, setAccessBlocked] = useState(false);
  const [blockMessage, setBlockMessage] = useState('');
  
  // Dados base para recálculo de progresso
  const [baseData, setBaseData] = useState<{
    materials: MaterialItem[];
    disciplinas: DisciplinaItem[];
    courses: CourseItem[];
    allowedDisciplinaIds: string[];
    allowedCourseIds: string[];
  } | null>(null);
  
  // Estado de navegação
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [selectedDisciplina, setSelectedDisciplina] = useState<string | null>(null);
  const [viewingMaterial, setViewingMaterial] = useState<MaterialItem | null>(null);
  
  // Materiais visualizados (em modo preview não persiste)
  const [viewedMaterials, setViewedMaterials] = useState<string[]>([]);
  const [viewedMeta, setViewedMeta] = useState<Record<string, { viewedAt?: string; unviewedAt?: string }>>({});
  const [portalUserId, setPortalUserId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [isPreviewMode, currentStudent?.id]);

  // Recalcular progresso quando viewedMaterials mudar (sem buscar dados do servidor)
  useEffect(() => {
    if (baseData) {
      const progress = buildProgress(
        baseData.materials,
        baseData.disciplinas,
        baseData.courses,
        new Set(baseData.allowedDisciplinaIds),
        new Set(baseData.allowedCourseIds),
        viewedMaterials
      );
      setCourseProgress(progress);
    }
  }, [viewedMaterials, baseData]);

  const saveViewedMaterial = (materialId: string) => {
    if (viewedMaterials.includes(materialId)) return;
    const updated = [...viewedMaterials, materialId];
    const metaUpdated: Record<string, { viewedAt?: string; unviewedAt?: string }> = {
      ...viewedMeta,
      [materialId]: { ...(viewedMeta[materialId] || {}), viewedAt: new Date().toISOString(), unviewedAt: undefined },
    };
    setViewedMaterials(updated);
    setViewedMeta(metaUpdated);
    if (!isPreviewMode && portalUserId) {
      writeLocalViewedCache(portalUserId, updated, metaUpdated);
      void setStudentMaterialViewed(portalUserId, materialId, true);
    }
  };

  const markMaterialUnviewed = (materialId: string) => {
    if (!viewedMaterials.includes(materialId)) return;
    const updated = viewedMaterials.filter((id) => id !== materialId);
    const metaUpdated: Record<string, { viewedAt?: string; unviewedAt?: string }> = {
      ...viewedMeta,
      [materialId]: { ...(viewedMeta[materialId] || {}), unviewedAt: new Date().toISOString() },
    };
    setViewedMaterials(updated);
    setViewedMeta(metaUpdated);
    if (!isPreviewMode && portalUserId) {
      writeLocalViewedCache(portalUserId, updated, metaUpdated);
      void setStudentMaterialViewed(portalUserId, materialId, false);
    }
  };

  const loadData = async () => {
    if (isPreviewMode && currentStudent) {
      setCurrentUser(null);
      setPortalUserId(null);
      setAccessBlocked(false);
      setViewedMaterials([]);
      setViewedMeta({});
      const viewed: string[] = [];
      try {
        const [allMaterials, disciplinasData, coursesData, enrollments, turmas] = await Promise.all([
          getMaterials(),
          getDisciplinas(),
          getCourses(),
          getPortalStudentEnrollments(currentStudent.id),
          getTurmas(),
        ]);
        const { allowedDisciplinaIds, allowedCourseIds } = getAllowedDisciplinaAndCourseIds(enrollments, turmas);
        setBaseData({
          materials: allMaterials,
          disciplinas: disciplinasData,
          courses: coursesData,
          allowedDisciplinaIds: Array.from(allowedDisciplinaIds),
          allowedCourseIds: Array.from(allowedCourseIds),
        });
        const progress = buildProgress(allMaterials, disciplinasData, coursesData, allowedDisciplinaIds, allowedCourseIds, viewed);
        setCourseProgress(progress);
        if (progress.length === 1) setSelectedCourse(progress[0].course.id);
      } catch (e) {
        console.error('Erro ao carregar materiais (preview):', e);
      } finally {
        setLoading(false);
      }
      return;
    }

    const user = getCurrentUser();
    setCurrentUser(user);
    if (!user || !isStudentRole(user.role)) {
      setPortalUserId(null);
      setLoading(false);
      return;
    }

    setPortalUserId(user.id);
    let viewed: string[] = [];
    let meta: Record<string, { viewedAt?: string; unviewedAt?: string }> = {};
    try {
      const resolved = await resolveViewedMaterialsForUser(user.id);
      viewed = resolved.ids;
      meta = resolved.meta;
      setViewedMaterials(viewed);
      setViewedMeta(meta);
    } catch (e) {
      console.error('Erro ao carregar progresso de materiais:', e);
      viewed = readLocalViewedIds(user.id);
      meta = readLocalViewedMeta(user.id);
      setViewedMaterials(viewed);
      setViewedMeta(meta);
    }
    
    if (user.materialsAccess === false) {
      setAccessBlocked(true);
      setBlockMessage(user.materialsBlockMessage || 'Seu acesso aos materiais foi suspenso. Entre em contato com a secretaria para mais informações.');
      setLoading(false);
      return;
    }

    try {
      const [allMaterials, disciplinasData, coursesData, enrollments, turmas] = await Promise.all([
        getMaterials(),
        getDisciplinas(),
        getCourses(),
        getPortalStudentEnrollments(user.id),
        getTurmas(),
      ]);
      const { allowedDisciplinaIds, allowedCourseIds } = getAllowedDisciplinaAndCourseIds(enrollments, turmas);
      setBaseData({
        materials: allMaterials,
        disciplinas: disciplinasData,
        courses: coursesData,
        allowedDisciplinaIds: Array.from(allowedDisciplinaIds),
        allowedCourseIds: Array.from(allowedCourseIds),
      });
      const progress = buildProgress(allMaterials, disciplinasData, coursesData, allowedDisciplinaIds, allowedCourseIds, viewed);
      setCourseProgress(progress);
      if (progress.length === 1) setSelectedCourse(progress[0].course.id);
    } catch (error) {
      console.error('Erro ao carregar materiais:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = (fileType?: string) => {
    const t = (fileType || '').toLowerCase();
    if (t === 'pdf') return '📕';
    if (['doc', 'docx'].includes(t)) return '📘';
    if (['xls', 'xlsx'].includes(t)) return '📗';
    if (['ppt', 'pptx'].includes(t)) return '📙';
    return '📄';
  };

  const getTypeIcon = (type?: string) => {
    switch (type) {
      case 'video': return '🎬';
      case 'documento': return '📄';
      case 'arquivo': return '📁';
      case 'texto': return '📝';
      default: return '🔗';
    }
  };

  const selectedCourseData = courseProgress.find(cp => cp.course.id === selectedCourse);
  const selectedDisciplinaData = selectedCourseData?.disciplinas.find(d => d.disciplina.id === selectedDisciplina);

  // Marcar material como visto ao abrir
  const handleOpenMaterial = (material: MaterialItem) => {
    saveViewedMaterial(material.id);
    setViewingMaterial(material);
    // O recálculo do progresso é feito automaticamente pelo useEffect que observa viewedMaterials
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className={`animate-spin rounded-full h-16 w-16 border-b-2 ${isDark ? 'border-blue-400' : 'border-orange-500'}`}></div>
      </div>
    );
  }

  // Tela de acesso bloqueado
  if (accessBlocked) {
    return (
      <div className="space-y-6">
        <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Materiais de Estudo</h1>
        </div>
        
        <div className="bg-red-500/20 border border-red-400/30 rounded-2xl p-8 text-center">
          <div className="text-6xl mb-4">🚫</div>
          <h2 className="text-xl font-semibold text-red-200 mb-3">
            Acesso aos Materiais Bloqueado
          </h2>
          <p className="text-red-300 max-w-md mx-auto">
            {blockMessage}
          </p>
          <div className={`mt-6 text-sm ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>
            Aluno: {currentUser?.name}
          </div>
        </div>
      </div>
    );
  }

  // Modal de visualização de material
  if (viewingMaterial) {
    const rawType = viewingMaterial.type || 'link';
    const type = (rawType === 'pdf' ? 'documento' : rawType) as MaterialType;
    const videoUrl = viewingMaterial.url;
    let files: { id: string; name: string; type: string; url: string }[] = [];
    try {
      if (viewingMaterial.files && Array.isArray(viewingMaterial.files)) {
        files = viewingMaterial.files;
      }
    } catch (e) {}

    return (
      <div className="space-y-6">
        {/* Header com botão voltar */}
        <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setViewingMaterial(null)}
              className={`p-2 rounded-lg transition-all ${isDark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-orange-100 hover:bg-orange-200 text-orange-800'}`}
            >
              ← Voltar
            </button>
            <div>
              <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{viewingMaterial.title}</h1>
              <p className={`text-sm ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>{viewingMaterial.description}</p>
            </div>
            <span className={`ml-auto px-3 py-1 rounded-full text-sm ${isDark ? 'bg-green-500/30 text-green-200' : 'bg-green-100 text-green-800'}`}>
              ✓ Visualizado
            </span>
          </div>
        </div>

        {/* Conteúdo do material */}
        <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
          {/* Vídeo */}
          {type === 'video' && videoUrl && (
            <div className="rounded-xl overflow-hidden bg-black">
              {isEmbedOrDirectVideo(videoUrl) ? (
                videoUrl.match(/\.(mp4|webm|ogg)(\?|$)/i) ? (
                  <video controls className="w-full max-h-[70vh]" src={videoUrl} title={viewingMaterial.title}>
                    Seu navegador não suporta vídeo.
                  </video>
                ) : (
                  <iframe
                    title={viewingMaterial.title}
                    src={toEmbedVideoUrl(videoUrl)}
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

          {/* PDF/Documento */}
          {type === 'documento' && viewingMaterial.url && (
            <div className="space-y-4">
              {viewingMaterial.content?.trim() && (
                <div className="space-y-2">
                  <h3 className={`text-sm font-semibold ${isDark ? 'text-blue-200' : 'text-gray-800'}`}>Complemento</h3>
                  <div
                    className={`prose prose-sm max-w-none whitespace-pre-line rounded-xl p-4 border ${isDark ? 'prose-invert border-white/20 bg-white/5' : 'border-orange-200 bg-orange-50/50 text-gray-800'}`}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(viewingMaterial.content || '') }}
                  />
                </div>
              )}
              <iframe
                title={viewingMaterial.title}
                src={isPptUrl(viewingMaterial.url) ? `https://docs.google.com/viewer?url=${encodeURIComponent(viewingMaterial.url)}&embedded=true` : viewingMaterial.url}
                className={`w-full h-[70vh] rounded-xl border ${isDark ? 'border-white/20' : 'border-orange-200'}`}
              />
              <div className="flex gap-3">
                <a 
                  href={viewingMaterial.url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className={`px-4 py-2 rounded-lg transition-all ${isDark ? 'bg-blue-500/30 text-blue-200 hover:bg-blue-500/50' : 'bg-orange-500 text-white hover:bg-orange-600'}`}
                >
                  Abrir em nova aba
                </a>
                <a 
                  href={viewingMaterial.url} 
                  download 
                  className={`px-4 py-2 rounded-lg transition-all ${isDark ? 'bg-green-500/30 text-green-200 hover:bg-green-500/50' : 'bg-green-500 text-white hover:bg-green-600'}`}
                >
                  Download
                </a>
              </div>
            </div>
          )}

          {/* Arquivos */}
          {type === 'arquivo' && files.length > 0 && (
            <div className="space-y-3">
              <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Arquivos disponíveis:</h3>
              {files.map((f) => (
                <div key={f.id} className={`flex items-center gap-4 p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-orange-50 border-orange-200'}`}>
                  <span className="text-3xl">{getFileIcon(f.type)}</span>
                  <span className={`flex-1 font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{f.name}</span>
                  <button
                    onClick={() => openFile(f.url, f.name)}
                    className={`px-4 py-2 rounded-lg transition-all ${isDark ? 'bg-blue-500/30 text-blue-200 hover:bg-blue-500/50' : 'bg-orange-500 text-white hover:bg-orange-600'}`}
                  >
                    Visualizar
                  </button>
                  <a
                    href={f.url}
                    download={f.name}
                    className={`px-4 py-2 rounded-lg transition-all ${isDark ? 'bg-green-500/30 text-green-200 hover:bg-green-500/50' : 'bg-green-500 text-white hover:bg-green-600'}`}
                  >
                    Download
                  </a>
                </div>
              ))}
            </div>
          )}

          {/* Texto/HTML */}
          {type === 'texto' && (
            (viewingMaterial as { content?: string }).content ? (
              <div
                className={`prose prose-sm max-w-none whitespace-pre-line rounded-xl p-4 ${isDark ? 'prose-invert text-white' : 'text-gray-800'}`}
                dangerouslySetInnerHTML={{ __html: sanitizeHtml((viewingMaterial as { content?: string }).content || '') }}
              />
            ) : (
              <p className={isDark ? 'text-blue-200' : 'text-gray-600'}>Nenhum conteúdo disponível.</p>
            )
          )}

          {/* Link */}
          {type === 'link' && viewingMaterial.url && (
            <div className="text-center py-8">
              <p className={`mb-4 ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>Este material é um link externo.</p>
              <a
                href={viewingMaterial.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl transition-all text-lg ${isDark ? 'bg-blue-500/30 text-blue-200 hover:bg-blue-500/50' : 'bg-orange-500 text-white hover:bg-orange-600'}`}
              >
                🔗 Abrir link externo
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Materiais de Estudo</h1>
        <p className={`mt-2 ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>
          Vídeos, PDFs e arquivos disponibilizados pelos professores organizados por disciplina.
        </p>
      </div>

      {/* Navegação: Cursos */}
      {!selectedCourse && (
        <div className="space-y-4">
          <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Seus Cursos</h2>
          {courseProgress.length === 0 ? (
            <div className={`rounded-2xl p-8 border text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
              <p className={isDark ? 'text-blue-200' : 'text-gray-700'}>Nenhum material disponível para seus cursos.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courseProgress.map((cp) => (
                <button
                  key={cp.course.id}
                  onClick={() => setSelectedCourse(cp.course.id)}
                  className={`rounded-2xl p-6 border transition-all text-left group ${isDark ? 'bg-white/10 border-white/20 hover:bg-white/20' : 'bg-white border-orange-200 shadow hover:bg-orange-50'}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className={`text-lg font-semibold transition-colors ${isDark ? 'text-white group-hover:text-blue-200' : 'text-gray-900 group-hover:text-orange-600'}`}>
                      {cp.course.name}
                    </h3>
                    <span className={isDark ? 'text-blue-200' : 'text-orange-600'} aria-hidden="true">→</span>
                  </div>
                  
                  {/* Barra de progresso */}
                  <div className="mb-3">
                    <div className={`flex justify-between text-sm mb-1 ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>
                      <span>{cp.completedMaterials} de {cp.totalMaterials} materiais</span>
                      <span className="font-medium">{cp.percentage}%</span>
                    </div>
                    <div className={`h-3 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-orange-200'}`}>
                      <div 
                        className={`h-full rounded-full transition-all ${
                          cp.percentage === 100 ? 'bg-green-500' :
                          cp.percentage > 50 ? 'bg-blue-500' :
                          'bg-amber-500'
                        }`}
                        style={{ width: `${cp.percentage}%` }}
                      />
                    </div>
                  </div>
                  
                  <p className={`text-sm ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>{cp.disciplinas.length} disciplina(s)</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Navegação: Disciplinas */}
      {selectedCourse && !selectedDisciplina && selectedCourseData && (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSelectedCourse(null)}
              className={`p-2 rounded-lg transition-all ${isDark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-orange-100 hover:bg-orange-200 text-orange-800'}`}
            >
              ← Voltar
            </button>
            <div>
              <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{selectedCourseData.course.name}</h2>
              <p className={`text-sm ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>
                Progresso geral: {selectedCourseData.percentage}% ({selectedCourseData.completedMaterials}/{selectedCourseData.totalMaterials})
              </p>
            </div>
          </div>

          {/* Barra de progresso geral do curso */}
          <div className={`rounded-xl p-4 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
            <div className={`flex justify-between text-sm mb-2 ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>
              <span>Progresso do Curso</span>
              <span className="font-bold text-lg">{selectedCourseData.percentage}%</span>
            </div>
            <div className={`h-4 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-orange-200'}`}>
              <div 
                className={`h-full rounded-full transition-all ${
                  selectedCourseData.percentage === 100 ? 'bg-green-500' :
                  selectedCourseData.percentage > 50 ? 'bg-blue-500' :
                  'bg-amber-500'
                }`}
                style={{ width: `${selectedCourseData.percentage}%` }}
              />
            </div>
          </div>

          <h3 className={`text-lg font-medium mt-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>Disciplinas</h3>
          <div className="grid grid-cols-1 gap-3">
            {selectedCourseData.disciplinas.map((dp) => (
              <button
                key={dp.disciplina.id}
                onClick={() => setSelectedDisciplina(dp.disciplina.id)}
                className={`rounded-xl p-4 border transition-all text-left flex items-center gap-4 ${isDark ? 'bg-white/10 border-white/20 hover:bg-white/20' : 'bg-white border-orange-200 shadow hover:bg-orange-50'}`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${
                  dp.percentage === 100 ? 'bg-green-500/30' :
                  dp.percentage > 50 ? 'bg-blue-500/30' :
                  'bg-amber-500/30'
                }`}>
                  {dp.percentage === 100 ? '✅' : '📚'}
                </div>
                <div className="flex-1">
                  <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{dp.disciplina.name}</h4>
                  <p className={`text-sm ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>{dp.completed}/{dp.total} materiais concluídos</p>
                </div>
                <div className="text-right">
                  <div className={`text-2xl font-bold ${
                    dp.percentage === 100 ? 'text-green-500' :
                    dp.percentage > 50 ? 'text-blue-500' :
                    'text-amber-500'
                  }`}>
                    {dp.percentage}%
                  </div>
                </div>
                <span className={isDark ? 'text-blue-200' : 'text-orange-600'} aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Lista de Materiais da Disciplina */}
      {selectedDisciplina && selectedDisciplinaData && (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSelectedDisciplina(null)}
              className={`p-2 rounded-lg transition-all ${isDark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-orange-100 hover:bg-orange-200 text-orange-800'}`}
            >
              ← Voltar
            </button>
            <div>
              <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{selectedDisciplinaData.disciplina.name}</h2>
              <p className={`text-sm ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>
                {selectedDisciplinaData.completed}/{selectedDisciplinaData.total} materiais concluídos ({selectedDisciplinaData.percentage}%)
              </p>
            </div>
          </div>

          {/* Barra de progresso da disciplina */}
          <div className={`rounded-xl p-4 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
            <div className={`flex justify-between text-sm mb-2 ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>
              <span>Progresso da Disciplina</span>
              <span className="font-bold text-lg">{selectedDisciplinaData.percentage}%</span>
            </div>
            <div className={`h-4 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-orange-200'}`}>
              <div 
                className={`h-full rounded-full transition-all ${
                  selectedDisciplinaData.percentage === 100 ? 'bg-green-500' :
                  selectedDisciplinaData.percentage > 50 ? 'bg-blue-500' :
                  'bg-amber-500'
                }`}
                style={{ width: `${selectedDisciplinaData.percentage}%` }}
              />
            </div>
          </div>

          {/* Lista de materiais */}
          <div className="space-y-3">
            {selectedDisciplinaData.materials.map((material) => {
              const isViewed = viewedMaterials.includes(material.id);
              const meta = viewedMeta[material.id];
              const unviewedAt = meta?.unviewedAt ? new Date(meta.unviewedAt) : null;
              
              return (
                <div
                  key={material.id}
                  className={`w-full rounded-xl p-4 border transition-all text-left flex flex-col gap-2 ${
                    isViewed 
                      ? isDark ? 'border-green-400/30 hover:bg-green-500/10 bg-white/10' : 'border-green-300 hover:bg-green-50 bg-white'
                      : isDark ? 'border-white/20 hover:bg-white/20 bg-white/10' : 'border-orange-200 hover:bg-orange-50 bg-white'
                  }`}
                >
                  <div
                    className="flex items-center gap-4 cursor-pointer"
                    onClick={() => handleOpenMaterial(material)}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${
                      isViewed ? 'bg-green-500/30' : 'bg-blue-500/30'
                    }`}>
                      {isViewed ? '✅' : getTypeIcon(material.type)}
                    </div>
                    <div className="flex-1">
                      <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{material.title}</h4>
                      {material.description && (
                        <p className={`text-sm line-clamp-1 ${isDark ? 'text-blue-200' : 'text-gray-700'}`}>{material.description}</p>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      material.type === 'video' ? (isDark ? 'bg-red-500/30 text-red-200' : 'bg-red-100 text-red-800') :
                      material.type === 'documento' ? (isDark ? 'bg-blue-500/30 text-blue-200' : 'bg-blue-100 text-blue-800') :
                      material.type === 'arquivo' ? (isDark ? 'bg-purple-500/30 text-purple-200' : 'bg-purple-100 text-purple-800') :
                      material.type === 'texto' ? (isDark ? 'bg-amber-500/30 text-amber-200' : 'bg-amber-100 text-amber-800') :
                      isDark ? 'bg-gray-500/30 text-gray-200' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {material.type || 'link'}
                    </span>
                    {isViewed && (
                      <span className="text-green-500 text-sm">Concluído</span>
                    )}
                  </div>

                  {isViewed ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className={isDark ? 'text-blue-200' : 'text-gray-600'}>
                        Se marcou por engano, você pode marcar como não visto.
                      </span>
                      <button
                        type="button"
                        onClick={() => markMaterialUnviewed(material.id)}
                        className={isDark ? 'text-amber-300 hover:text-white underline' : 'text-orange-600 hover:text-orange-800 underline'}
                      >
                        Marcar como não visto
                      </button>
                    </div>
                  ) : unviewedAt ? (
                    <p className={`text-xs italic ${isDark ? 'text-blue-200' : 'text-gray-500'}`}>
                      Marcado como não visto em {unviewedAt.toLocaleString('pt-BR')}.
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
