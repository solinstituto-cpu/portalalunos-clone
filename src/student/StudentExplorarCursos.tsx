import { useEffect, useMemo, useState } from 'react';
import { getCurrentUser } from '../lib/storage';
import {
  getCourses,
  getStudentEnrollments,
  getEnrollmentsFromTable,
  type CourseItem,
  type StudentEnrollment,
} from '../lib/supabaseService';
import { useCurrentStudent, useStudentPreview } from '../contexts/StudentPreviewContext';
import {
  getVitrineVideosPublicados,
  registrarVisualizacaoVitrineVideo,
  type VitrineVideoItem,
} from '../features/vitrine-videos/services/vitrineVideosService';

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

export default function StudentExplorarCursos() {
  const { isPreviewMode } = useStudentPreview();
  const currentStudent = useCurrentStudent();
  const [loading, setLoading] = useState(true);
  const [videos, setVideos] = useState<VitrineVideoItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [myCourseIds, setMyCourseIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<VitrineVideoItem | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [videosData, coursesData] = await Promise.all([
          getVitrineVideosPublicados(),
          getCourses(),
        ]);
        setVideos(videosData);
        setCourses(coursesData);

        let enrollments: StudentEnrollment[] = [];
        if (isPreviewMode && currentStudent) {
          enrollments = await getEnrollmentsFromTable(
            currentStudent.id,
            (currentStudent as { user_id?: string }).user_id ?? currentStudent.id
          );
        } else {
          const u = getCurrentUser();
          if (u?.id) {
            enrollments = await getStudentEnrollments(u.id, u.id);
          }
        }
        const ids = new Set<string>();
        enrollments.forEach((e) => {
          if (e.course_id) ids.add(e.course_id);
        });
        setMyCourseIds(ids);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isPreviewMode, currentStudent]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) => {
      if (v.origin_course_id && myCourseIds.has(v.origin_course_id)) return false;
      if (!q) return true;
      const courseName = courses.find((c) => c.id === v.origin_course_id)?.name || '';
      const tags = Array.isArray(v.tags) ? v.tags.join(' ') : '';
      return (
        v.title.toLowerCase().includes(q) ||
        (v.description || '').toLowerCase().includes(q) ||
        courseName.toLowerCase().includes(q) ||
        tags.toLowerCase().includes(q)
      );
    }).sort((a, b) => {
      if (!!a.is_featured !== !!b.is_featured) return a.is_featured ? -1 : 1;
      return (a.sort_order || 0) - (b.sort_order || 0);
    });
  }, [videos, myCourseIds, search, courses]);

  const openVideo = async (video: VitrineVideoItem) => {
    setSelectedVideo(video);
    const userId = isPreviewMode
      ? currentStudent?.id
      : getCurrentUser()?.id;
    await registrarVisualizacaoVitrineVideo({
      video_id: video.id,
      student_id: userId,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Vitrine de Cursos</h1>
        <p className="text-sm text-gray-600 mt-1">
          Aulas abertas de outros cursos da escola para você descobrir novos temas.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por tema, curso ou tag..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500">
          Nenhum vídeo aberto disponível no momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((v) => {
            const courseName = courses.find((c) => c.id === v.origin_course_id)?.name || 'Curso aberto';
            return (
              <div key={v.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                <button
                  type="button"
                  onClick={() => openVideo(v)}
                  className="w-full aspect-video bg-black block"
                >
                  {v.thumbnail_url ? (
                    <img src={v.thumbnail_url} alt={v.title} className="w-full h-full object-cover" />
                  ) : (
                    <iframe
                      src={toEmbedVideoUrl(v.video_url)}
                      title={v.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )}
                </button>
                <div className="p-4">
                  <p className="text-xs text-orange-700 font-medium">
                    {v.is_featured ? '⭐ Destaque' : 'Aula aberta'} • {courseName}
                  </p>
                  <h3 className="font-semibold text-gray-800 mt-1 line-clamp-2">{v.title}</h3>
                  {v.description && <p className="text-sm text-gray-600 mt-2 line-clamp-3">{v.description}</p>}
                  {Array.isArray(v.tags) && v.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {v.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="text-xs px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-100">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {!!v.cta_url && (
                    <a
                      href={v.cta_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex mt-3 px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-100 text-orange-700 hover:bg-orange-200"
                    >
                      {v.cta_text || 'Conheça o curso completo'}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedVideo && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setSelectedVideo(null)}>
          <div className="bg-white w-full max-w-4xl rounded-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold text-gray-800">{selectedVideo.title}</h3>
              <button type="button" onClick={() => setSelectedVideo(null)} className="text-gray-500 hover:text-gray-700">Fechar</button>
            </div>
            <div className="aspect-video bg-black">
              <iframe
                src={toEmbedVideoUrl(selectedVideo.video_url)}
                title={selectedVideo.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            {selectedVideo.description && (
              <div className="p-4 text-sm text-gray-700">{selectedVideo.description}</div>
            )}
            {!!selectedVideo.cta_url && (
              <div className="px-4 pb-4">
                <a
                  href={selectedVideo.cta_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex px-4 py-2 rounded-lg text-white btn-primary-dynamic"
                >
                  {selectedVideo.cta_text || 'Conheça o curso completo'}
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

