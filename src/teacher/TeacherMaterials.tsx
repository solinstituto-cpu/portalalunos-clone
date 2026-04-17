import { useEffect, useMemo, useState } from 'react';
import { getMaterials as getSupabaseMaterials, getDisciplinas, getCourses, getTeacherByCurrentUser, getTeacherFutureDisciplinaIds, type MaterialItem, type DisciplinaItem, type CourseItem } from '../lib/supabaseService';
import { getTeacherGiven, markMaterialGiven, unmarkMaterialGiven, getCurrentUser } from '../lib/storage';
import { useTheme } from '../contexts/ThemeContext';

/** Remove scripts e atributos perigosos do HTML para exibição segura */
function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/\s on\w+=["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '');
}

// Converte data: (base64) em Blob URL para abrir em iframe/aba sem ERR_CONNECTION_CLOSED ou "blocked"
function dataUrlToBlobUrl(dataUrl: string): string {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const base64 = parts[1];
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
  const blob = new Blob([new Uint8Array(byteNumbers)], { type: mime });
  return URL.createObjectURL(blob);
}

// Abre arquivo: data: vira Blob URL antes de abrir (igual ao portal do aluno)
function openFile(url: string) {
  if (url.startsWith('data:')) {
    try {
      const blobUrl = dataUrlToBlobUrl(url);
      window.open(blobUrl, '_blank');
    } catch (e) {
      console.error('Erro ao abrir arquivo Base64:', e);
      alert('Erro ao abrir arquivo. Tente fazer o download.');
    }
  } else {
    window.open(url, '_blank');
  }
}

export default function TeacherMaterials() {
  const [q, setQ] = useState('');
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [openCourseId, setOpenCourseId] = useState<string | null>(null);
  const [openDisciplinaByCourse, setOpenDisciplinaByCourse] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(true);
  const currentUser = getCurrentUser();
  const userId = currentUser?.id || localStorage.getItem('userId') || 'prof';
  const [givenTick, setGivenTick] = useState(0);
  const [pdfModal, setPdfModal] = useState<{ url: string; title: string; content?: string; revoke?: () => void } | null>(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const user = getCurrentUser();
      const email = user?.email;
      const uid = user?.id;
      
      // Buscar professor vinculado ao usuário atual
      const teacher = uid ? await getTeacherByCurrentUser(uid, email) : null;
      
      // Buscar dados em paralelo
      const [mats, discs, crs] = await Promise.all([
        getSupabaseMaterials(),
        getDisciplinas(),
        getCourses()
      ]);
      
      setDisciplinas(discs);
      setCourses(crs);
      
      // Filtrar materiais apenas das disciplinas com aulas FUTURAS do professor
      if (teacher?.id) {
        const futureDisciplinaIds = await getTeacherFutureDisciplinaIds(teacher.id);
        const allowedIds = new Set(futureDisciplinaIds);
        
        if (allowedIds.size > 0) {
          setMaterials(mats.filter((m) => m.disciplina_id && allowedIds.has(m.disciplina_id)));
        } else {
          // Professor sem aulas futuras = sem materiais
          setMaterials([]);
        }
      } else {
        // Usuário não é professor vinculado = sem materiais
        setMaterials([]);
      }
    } catch (err) {
      console.error('Erro ao carregar materiais:', err);
    } finally {
      setLoading(false);
    }
  }

  const groupedData = useMemo(() => {
    const query = q.trim().toLowerCase();
    const sortedMaterials = [...materials].sort((a, b) => {
      const orderDiff = (a.display_order ?? 0) - (b.display_order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return (a.title || '').localeCompare(b.title || '', 'pt-BR');
    });

    const out = courses
      .map((course) => {
        const courseDisciplinas = disciplinas.filter((d) => d.course_id === course.id);
        const disciplinasComMateriais = courseDisciplinas
          .map((disciplina) => {
            let mats = sortedMaterials.filter((m) => m.disciplina_id === disciplina.id);
            if (query) {
              mats = mats.filter((m) => {
                const courseName = course.name || '';
                const discName = disciplina.name || '';
                return (
                  (m.title || '').toLowerCase().includes(query) ||
                  (m.description || '').toLowerCase().includes(query) ||
                  courseName.toLowerCase().includes(query) ||
                  discName.toLowerCase().includes(query)
                );
              });
            }
            return { disciplina, materials: mats };
          })
          .filter((x) => x.materials.length > 0);

        if (disciplinasComMateriais.length === 0) return null;
        return {
          course,
          disciplinas: disciplinasComMateriais,
          total: disciplinasComMateriais.reduce((acc, d) => acc + d.materials.length, 0),
        };
      })
      .filter(Boolean) as {
      course: CourseItem;
      disciplinas: { disciplina: DisciplinaItem; materials: MaterialItem[] }[];
      total: number;
    }[];

    return out;
  }, [q, materials, disciplinas, courses]);

  const isPdf = (m: MaterialItem, url: string) => {
    if (m.type === 'pdf' || (m as { file_type?: string }).file_type === 'pdf') return true;
    return /\.pdf(\?|$)/i.test(url);
  };

  // URL absoluta (evita about:blank quando o anexo é path relativo). Não altera data: (base64).
  const toAbsoluteUrl = (url: string) => {
    if (!url) return url;
    if (url.startsWith('data:')) return url;
    if (/^https?:\/\//i.test(url)) return url;
    if (url.startsWith('//')) return `${window.location.protocol}${url}`;
    return url.startsWith('/') ? `${window.location.origin}${url}` : `${window.location.origin}/${url}`;
  };

  const handleOpenMaterial = (m: MaterialItem, openUrl: string) => {
    if (isPdf(m, openUrl)) {
      let url = toAbsoluteUrl(openUrl);
      let revoke: (() => void) | undefined;
      if (openUrl.startsWith('data:')) {
        try {
          url = dataUrlToBlobUrl(openUrl);
          revoke = () => URL.revokeObjectURL(url);
        } catch {
          url = openUrl;
        }
      }
      setPdfModal({ url, title: m.title, content: m.content?.trim() || undefined, revoke });
    }
  };

  const closePdfModal = () => {
    if (pdfModal?.revoke) pdfModal.revoke();
    setPdfModal(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${isDark ? 'border-orange-400' : 'border-orange-600'}`}></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent'}`}>Materiais das Aulas</h2>
      <div className="flex gap-4">
        <input className={`rounded-lg p-3 w-full focus:ring-2 focus:ring-orange-500 transition-all border ${isDark ? 'bg-white/10 border-white/20 text-white placeholder-orange-400' : 'border-orange-200 bg-white text-gray-900'}`} placeholder="Buscar por título ou disciplina" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className={`rounded-xl border shadow-lg ${isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200'}`}>
        <div className={`px-6 py-4 border-b font-bold text-lg ${isDark ? 'bg-white/5 border-white/10 text-orange-200' : 'border-orange-100 bg-gradient-to-r from-orange-50 to-amber-50 text-orange-800'}`}>
          Materiais por Curso e Disciplina ({groupedData.reduce((acc, x) => acc + x.total, 0)})
        </div>
        <div className="p-6 space-y-4">
          {groupedData.map(({ course, disciplinas: groupedDisciplinas, total }) => {
            const isCourseOpen = openCourseId === course.id;
            return (
              <div key={course.id} className={`rounded-xl border ${isDark ? 'border-white/20 bg-white/5' : 'border-orange-100 bg-white'}`}>
                <button
                  type="button"
                  onClick={() => setOpenCourseId((prev) => (prev === course.id ? null : course.id))}
                  className={`w-full px-4 py-3 flex items-center justify-between text-left ${isDark ? 'hover:bg-white/10' : 'hover:bg-orange-50'} rounded-xl`}
                >
                  <div>
                    <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{course.name}</h3>
                    <p className={`text-xs ${isDark ? 'text-orange-300' : 'text-gray-500'}`}>
                      {groupedDisciplinas.length} disciplina(s) • {total} material(is)
                    </p>
                  </div>
                  <span className={`text-sm font-medium ${isDark ? 'text-orange-300' : 'text-orange-700'}`}>{isCourseOpen ? 'Fechar' : 'Abrir'}</span>
                </button>

                {isCourseOpen && (
                  <div className="px-4 pb-4 space-y-3">
                    {groupedDisciplinas.map(({ disciplina, materials: discMaterials }) => {
                      const isDiscOpen = openDisciplinaByCourse[course.id] === disciplina.id;
                      return (
                        <div key={disciplina.id} className={`rounded-lg border ${isDark ? 'border-white/15 bg-white/5' : 'border-gray-200 bg-gray-50'}`}>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenDisciplinaByCourse((prev) => ({
                                ...prev,
                                [course.id]: prev[course.id] === disciplina.id ? null : disciplina.id,
                              }))
                            }
                            className={`w-full px-3 py-2 flex items-center justify-between text-left ${isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'} rounded-lg`}
                          >
                            <span className={`font-medium ${isDark ? 'text-orange-100' : 'text-gray-800'}`}>{disciplina.name}</span>
                            <span className={`text-xs ${isDark ? 'text-orange-300' : 'text-gray-500'}`}>{discMaterials.length} material(is)</span>
                          </button>

                          {isDiscOpen && (
                            <div className="px-3 pb-3 space-y-2">
                              {discMaterials.map((m) => {
                                const given = getTeacherGiven(userId).some((i) => i.materialId === m.id);
                                const mainUrl = m.url?.trim() || '';
                                const fileUrl = Array.isArray(m.files) && m.files[0] && (m.files[0].url || m.files[0].path || m.files[0].file_url);
                                const openUrl = mainUrl || fileUrl || '';
                                const isAnexo = !mainUrl && Boolean(fileUrl);
                                return (
                                  <div key={m.id} className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border ${isDark ? 'border-white/15 bg-white/5' : 'border-gray-200 bg-white'}`}>
                                    <div className="flex-1 min-w-0">
                                      <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{m.title}</p>
                                      {m.description && (
                                        <p className={`text-sm mt-0.5 line-clamp-2 ${isDark ? 'text-orange-200' : 'text-gray-600'}`}>{m.description}</p>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {openUrl ? (
                                        isPdf(m, openUrl) ? (
                                          <button
                                            type="button"
                                            onClick={() => handleOpenMaterial(m, openUrl)}
                                            className="px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 transition-colors"
                                          >
                                            {isAnexo ? 'Abrir anexo' : 'Abrir material'}
                                          </button>
                                        ) : openUrl.startsWith('data:') ? (
                                          <button
                                            type="button"
                                            onClick={() => openFile(openUrl)}
                                            className="px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 transition-colors"
                                          >
                                            {isAnexo ? 'Abrir anexo' : 'Abrir material'}
                                          </button>
                                        ) : (
                                          <a
                                            href={toAbsoluteUrl(openUrl)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 transition-colors inline-block"
                                          >
                                            {isAnexo ? 'Abrir anexo' : 'Abrir material'}
                                          </a>
                                        )
                                      ) : (
                                        <span className={`text-sm px-2 py-1 ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>Sem link/anexo</span>
                                      )}
                                      {given ? (
                                        <button
                                          className={`text-xs px-2.5 py-1.5 rounded-lg transition-all font-medium border ${isDark ? 'bg-green-500/30 border-green-400/30 text-green-200 hover:bg-green-500/50' : 'bg-green-100 border-green-200 text-green-700 hover:bg-green-200'}`}
                                          onClick={() => { unmarkMaterialGiven(userId, m.id); setGivenTick((x) => x + 1); }}
                                        >
                                          Aula dada ✓
                                        </button>
                                      ) : (
                                        <button
                                          className={`text-xs px-2.5 py-1.5 rounded-lg transition-all font-medium border ${isDark ? 'bg-orange-500/30 border-orange-400/30 text-orange-200 hover:bg-orange-500/50' : 'bg-orange-100 border-orange-200 text-orange-700 hover:bg-orange-200'}`}
                                          onClick={() => { markMaterialGiven(userId, m.id); setGivenTick((x) => x + 1); }}
                                        >
                                          Marcar como dada
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {groupedData.length === 0 && (
            <div className={`text-sm text-center py-8 rounded-lg border ${isDark ? 'text-orange-300 bg-white/5 border-white/20' : 'text-orange-600 bg-orange-50 border-orange-200'}`}>
              Nenhum material encontrado.
            </div>
          )}
        </div>
      </div>

      {/* Modal para PDF (data: vira Blob URL para não dar blocked/ERR_CONNECTION_CLOSED) */}
      {pdfModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={closePdfModal}>
          <div className={`rounded-xl shadow-xl flex flex-col max-w-4xl w-full max-h-[90vh] ${isDark ? 'bg-slate-800 border border-white/20' : 'bg-white'}`} onClick={e => e.stopPropagation()}>
            <div className={`flex items-center justify-between px-4 py-2 border-b ${isDark ? 'border-white/20' : 'border-gray-200'}`}>
              <span className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>{pdfModal.title}</span>
              <button type="button" onClick={closePdfModal} className={isDark ? 'text-orange-300 hover:text-white text-xl leading-none' : 'text-gray-500 hover:text-gray-700 text-xl leading-none'}>×</button>
            </div>
            <div className="flex-1 min-h-0 p-2 overflow-y-auto space-y-4">
              {pdfModal.content && (
                <div className="space-y-2">
                  <h3 className={`text-sm font-semibold ${isDark ? 'text-blue-200' : 'text-gray-800'}`}>Complemento</h3>
                  <div
                    className={`prose prose-sm max-w-none whitespace-pre-line rounded-xl p-4 border ${isDark ? 'prose-invert border-white/20 bg-white/5' : 'border-orange-200 bg-orange-50/50 text-gray-800'}`}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(pdfModal.content) }}
                  />
                </div>
              )}
              <iframe title={pdfModal.title} src={pdfModal.url} className={`w-full h-[min(80vh,720px)] rounded border ${isDark ? 'border-white/20' : 'border-gray-200'}`} />
              <p className={`text-xs ${isDark ? 'text-orange-400' : 'text-gray-500'}`}>
                Se o PDF não aparecer acima,{' '}
                <a href={pdfModal.url} target="_blank" rel="noreferrer noopener" className="text-orange-500 hover:underline">abrir em nova aba</a>.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
