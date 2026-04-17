import { useEffect, useState, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { getCurrentUser, setCurrentUser } from '../lib/storage';
import { getCourses, getTurmas, getDisciplinas, updateUserPhoto, uploadProfilePhoto, updateUserProfilePhoto, MAX_PHOTO_SIZE_MB, getPortalStudentEnrollments, type CourseItem, type TurmaItem, type StudentEnrollment } from '../lib/supabaseService';
import { useStudentPreview } from '../contexts/StudentPreviewContext';

// Verifica se é role de aluno (aceita variações)
function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

export default function StudentPerfil() {
  const { isDark } = useOutletContext<{ isDark: boolean }>();
  const { isPreviewMode, currentStudent, previewCourse, previewTurma } = useStudentPreview();
  const [user, setUser] = useState<any>(null);
  const [course, setCourse] = useState<CourseItem | null>(null);
  const [turma, setTurma] = useState<TurmaItem | null>(null);
  const [enrollmentsList, setEnrollmentsList] = useState<Array<{ course: CourseItem; turma: TurmaItem; enrollment: StudentEnrollment }>>([]);
  const [disciplinasById, setDisciplinasById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, [isPreviewMode, currentStudent?.id]);

  const loadData = async () => {
    // Modo "Visualizar como Aluno": usar aluno do contexto de preview,
    // sem depender do usuário logado real (admin/professor).
    if (isPreviewMode && currentStudent) {
      const previewUser = {
        id: currentStudent.id,
        name: currentStudent.name,
        email: currentStudent.email,
        role: 'aluno',
        courseId: currentStudent.courseId,
        turmaId: currentStudent.turmaId,
        photoUrl: null as string | null,
      };

      setUser(previewUser);
      setPhotoUrl(previewUser.photoUrl);

      // Usar curso/turma do contexto quando disponíveis,
      // senão buscar do Supabase como fallback.
      try {
        const [courses, turmas, disciplinas] = await Promise.all([getCourses(), getTurmas(), getDisciplinas()]);
        setDisciplinasById(Object.fromEntries(disciplinas.map((d) => [d.id, d.name])));
        const enrollments = await getPortalStudentEnrollments(currentStudent.id);
        const list = enrollments.length > 0
          ? enrollments.map((e) => ({
              enrollment: e,
              course: courses.find((c) => c.id === e.course_id),
              turma: turmas.find((t) => t.id === e.turma_id)
            })).filter((x): x is { enrollment: StudentEnrollment; course: CourseItem; turma: TurmaItem } => !!(x.course && x.turma))
          : [];
        if (list.length > 0) {
          setEnrollmentsList(list);
          setCourse(list[0].course);
          setTurma(list[0].turma);
        } else if (previewCourse || previewTurma) {
          if (previewCourse) {
            const c = { id: previewCourse.id, name: previewCourse.name } as CourseItem;
            setCourse(c);
            if (previewTurma) {
              const t = { id: previewTurma.id, name: previewTurma.name } as TurmaItem;
              setTurma(t);
              setEnrollmentsList([{ course: c, turma: t }]);
            }
          }
          if (previewTurma && !previewCourse) {
            const t = { id: previewTurma.id, name: previewTurma.name } as TurmaItem;
            setTurma(t);
          }
        } else if (previewUser.courseId || previewUser.turmaId) {
          let c: CourseItem | null = null;
          let t: TurmaItem | null = null;
          if (previewUser.courseId) {
            c = courses.find(cx => cx.id === previewUser.courseId) || null;
            setCourse(c);
          }
          if (previewUser.turmaId) {
            t = turmas.find(tx => tx.id === previewUser.turmaId) || null;
            setTurma(t);
          }
          if (c && t) setEnrollmentsList([{ course: c, turma: t }]);
        }
      } catch (error) {
        console.error('Erro ao carregar curso/turma (preview):', error);
      } finally {
        setLoading(false);
      }
      return;
    }

    const currentUser = getCurrentUser();
    if (!currentUser || !isStudentRole(currentUser.role)) {
      setLoading(false);
      return;
    }

    setUser(currentUser);
    setPhotoUrl(currentUser.photoUrl || null);

    try {
      const [courses, turmas, disciplinas, enrollments] = await Promise.all([
        getCourses(),
        getTurmas(),
        getDisciplinas(),
        getPortalStudentEnrollments(currentUser.id)
      ]);
      setDisciplinasById(Object.fromEntries(disciplinas.map((d) => [d.id, d.name])));

      const list = enrollments.length > 0
        ? enrollments.map((e) => ({
            enrollment: e,
            course: courses.find((c) => c.id === e.course_id),
            turma: turmas.find((t) => t.id === e.turma_id)
          })).filter((x): x is { enrollment: StudentEnrollment; course: CourseItem; turma: TurmaItem } => !!(x.course && x.turma))
        : [];

      if (list.length > 0) {
        setEnrollmentsList(list);
        setCourse(list[0].course);
        setTurma(list[0].turma);
      } else {
        if (currentUser.courseId) {
          const courseData = courses.find(c => c.id === currentUser.courseId);
          setCourse(courseData || null);
        }
        if (currentUser.turmaId) {
          const turmaData = turmas.find(t => t.id === currentUser.turmaId);
          setTurma(turmaData || null);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione uma imagem válida.');
      return;
    }

    // Validar tamanho (máximo 2MB)
    if (file.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
      alert(`A imagem deve ter no máximo ${MAX_PHOTO_SIZE_MB}MB. Tamanho atual: ${(file.size / 1024 / 1024).toFixed(1)}MB.`);
      return;
    }

    setUploading(true);

    try {
      // Upload para Supabase Storage
      const url = await uploadProfilePhoto(file, user.id);
      setPhotoUrl(url);
      
      // Atualizar no banco de dados
      await updateUserProfilePhoto(user.id, url);
      
      // Atualizar no localStorage (sem a foto base64, apenas a URL)
      const updatedUser = { ...user, photoUrl: url };
      setCurrentUser(updatedUser);
      setUser(updatedUser);
      
      window.dispatchEvent(new Event('currentUserUpdated'));
      setUploading(false);
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      alert(error.message || 'Erro ao fazer upload da foto.');
      setUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!user) return;
    
    setPhotoUrl(null);
    const updatedUser = { ...user, photoUrl: null };
    setCurrentUser(updatedUser);
    setUser(updatedUser);
    
    // Remover do banco
    await updateUserProfilePhoto(user.id, null).catch(console.error);
    window.dispatchEvent(new Event('currentUserUpdated'));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className={`animate-spin rounded-full h-16 w-16 border-b-2 ${isDark ? 'border-blue-400' : 'border-orange-500'}`}></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`rounded-2xl p-8 text-center border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <p className={isDark ? 'text-blue-300' : 'text-gray-600'}>Usuário não encontrado.</p>
      </div>
    );
  }

  const formatEnrollmentCourseLabel = (entry?: { course: CourseItem; enrollment: StudentEnrollment } | null) => {
    if (!entry) return course?.name || 'Não informado';
    const discIds = Array.isArray(entry.enrollment.disciplina_ids) ? entry.enrollment.disciplina_ids : [];
    if (discIds.length === 0) return entry.course.name || 'Não informado';
    const names = discIds.map((id) => disciplinasById[id]).filter(Boolean);
    if (names.length === 0) return 'Disciplina contratada';
    return names.length === 1 ? `Disciplina contratada: ${names[0]}` : `Disciplinas contratadas: ${names.join(', ')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Meu Perfil</h1>
        <p className={`mt-2 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>
          Visualize e edite suas informações pessoais.
        </p>
      </div>

      {/* Foto e informações principais */}
      <div className={`rounded-2xl p-8 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* Foto */}
          <div className="relative">
            <div 
              onClick={handlePhotoClick}
              className="w-32 h-32 rounded-full overflow-hidden bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center cursor-pointer hover:opacity-90 transition-all group"
            >
              {uploading ? (
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
              ) : photoUrl ? (
                <img 
                  src={photoUrl} 
                  alt="Foto do perfil" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-5xl text-white">
                  {user.name?.charAt(0).toUpperCase() || '?'}
                </span>
              )}
              
              {/* Overlay de edição */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="text-white text-sm">📷 Alterar foto</span>
              </div>
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
            
            {photoUrl && (
              <button
                onClick={handleRemovePhoto}
                className="absolute -bottom-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition-all"
                title="Remover foto"
              >
                ✕
              </button>
            )}
          </div>

          {/* Informações */}
          <div className="flex-1 text-center md:text-left">
            <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.name}</h2>
            <p className={`mt-1 ${isDark ? 'text-blue-300' : 'text-gray-600'}`}>{user.email}</p>
            
            <div className="mt-4 flex flex-wrap gap-2 justify-center md:justify-start">
              <span className={`px-3 py-1 rounded-full text-sm ${isDark ? 'bg-blue-500/30 text-blue-200' : 'bg-blue-100 text-blue-800'}`}>
                👨‍🎓 Aluno
              </span>
              {enrollmentsList.length > 0 ? (
                enrollmentsList.map((item, idx) => (
                  <span key={idx} className={`px-3 py-1 rounded-full text-sm ${isDark ? 'bg-green-500/30 text-green-200' : 'bg-green-100 text-green-800'}`}>
                    📚 {formatEnrollmentCourseLabel(item)} — {item.turma.name}
                  </span>
                ))
              ) : (
                <>
                  {course && (
                    <span className={`px-3 py-1 rounded-full text-sm ${isDark ? 'bg-green-500/30 text-green-200' : 'bg-green-100 text-green-800'}`}>
                      📚 {course.name}
                    </span>
                  )}
                  {turma && (
                    <span className={`px-3 py-1 rounded-full text-sm ${isDark ? 'bg-purple-500/30 text-purple-200' : 'bg-purple-100 text-purple-800'}`}>
                      👥 {turma.name}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Detalhes do perfil */}
      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/10 backdrop-blur-xl border-white/20' : 'bg-white border-orange-200 shadow'}`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Informações Pessoais</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
            <label className={`text-sm ${isDark ? 'text-blue-400' : 'text-orange-600'}`}>Nome completo</label>
            <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.name}</p>
          </div>
          
          <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
            <label className={`text-sm ${isDark ? 'text-blue-400' : 'text-orange-600'}`}>E-mail</label>
            <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.email}</p>
          </div>
          
          {enrollmentsList.length > 0 ? (
            <div className={`p-4 rounded-xl md:col-span-2 ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
              <label className={`text-sm ${isDark ? 'text-blue-400' : 'text-orange-600'}`}>Cursos e turmas (matrículas)</label>
              <ul className={`mt-2 space-y-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {enrollmentsList.map((item, idx) => (
                  <li key={idx} className="font-medium flex items-center gap-2">
                    <span className={isDark ? 'text-green-300' : 'text-green-700'}>📚 {formatEnrollmentCourseLabel(item)}</span>
                    <span className={isDark ? 'text-blue-300' : 'text-gray-600'}>—</span>
                    <span className={isDark ? 'text-purple-300' : 'text-purple-700'}>👥 {item.turma.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
                <label className={`text-sm ${isDark ? 'text-blue-400' : 'text-orange-600'}`}>Curso</label>
                <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{course?.name || 'Não informado'}</p>
              </div>
              
              <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
                <label className={`text-sm ${isDark ? 'text-blue-400' : 'text-orange-600'}`}>Turma</label>
                <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{turma?.name || 'Não informado'}</p>
              </div>
            </>
          )}
          
          {user.phone && (
            <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
              <label className={`text-sm ${isDark ? 'text-blue-400' : 'text-orange-600'}`}>Telefone</label>
              <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.phone}</p>
            </div>
          )}
          
          <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
            <label className={`text-sm ${isDark ? 'text-blue-400' : 'text-orange-600'}`}>Status</label>
            <p className={`font-medium mt-1 ${isDark ? 'text-green-400' : 'text-green-700'}`}>✓ Ativo</p>
          </div>
        </div>
      </div>

      {/* Dicas */}
      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/5 backdrop-blur-xl border-white/10' : 'bg-orange-50 border-orange-200'}`}>
        <h3 className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>💡 Dicas</h3>
        <ul className={`space-y-2 text-sm ${isDark ? 'text-blue-300' : 'text-orange-700'}`}>
          <li>• Clique na sua foto para alterá-la</li>
          <li>• A foto deve ter no máximo 10MB</li>
          <li>• Para alterar outras informações, entre em contato com a secretaria</li>
        </ul>
      </div>
    </div>
  );
}
