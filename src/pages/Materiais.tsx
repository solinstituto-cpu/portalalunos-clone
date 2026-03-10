import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudentPreview, useCurrentStudent } from '../contexts/StudentPreviewContext';
import { getMaterials, getMaterialsByUser, getDisciplinas, getCourses, getCurrentUser, getStudentByUserId, type MaterialItem, type MaterialType } from '../lib/storage';

// Verifica se é role de aluno (aceita variações)
function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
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

export default function Materiais() {
    const [materials, setMaterials] = useState<MaterialItem[]>([]);
    const [studentDisciplinas, setStudentDisciplinas] = useState<any[]>([]);
    const [selectedDisciplina, setSelectedDisciplina] = useState<string | null>(null);
    const [viewedMaterials, setViewedMaterials] = useState<string[]>([]);
    const [courseInfo, setCourseInfo] = useState<any>(null);
    const navigate = useNavigate();
    
    const { isPreviewMode } = useStudentPreview();
    const currentStudent = useCurrentStudent();

    useEffect(() => {
        loadStudentMaterials();
        loadViewedMaterials();
    }, [isPreviewMode, currentStudent]);

    const loadViewedMaterials = () => {
        if (isPreviewMode) {
            setViewedMaterials([]);
            return;
        }
        const stored = localStorage.getItem('viewedMaterials');
        if (stored) {
            setViewedMaterials(JSON.parse(stored));
        }
    };

    const markMaterialAsViewed = (materialId: string) => {
        const updated = [...viewedMaterials, materialId];
        setViewedMaterials(updated);
        if (!isPreviewMode) {
            localStorage.setItem('viewedMaterials', JSON.stringify(updated));
        }
    };

    const loadStudentMaterials = () => {
        console.log('=== DEBUG Materiais ===');
        console.log('isPreviewMode:', isPreviewMode);
        console.log('currentStudent:', currentStudent);
        
        let targetStudent: any = null;
        let studentMaterials: MaterialItem[] = [];
        
        if (isPreviewMode && currentStudent) {
            targetStudent = currentStudent;
            console.log('🎯 MODO PREVIEW - Carregando materiais para:', targetStudent.name);
            
            // No modo preview, usar os dados do student
            const allMaterials = getMaterials();
            studentMaterials = allMaterials.filter(material => {
                const matchesCourse = material.courseId === targetStudent.courseId;
                const matchesTurma = material.turmaId === targetStudent.turmaId;
                const isGeneral = !material.courseId && !material.turmaId;
                
                return matchesCourse || matchesTurma || isGeneral;
            });
        } else {
            const currentUser = getCurrentUser();
            console.log('🔍 Current User:', currentUser);
            
            if (currentUser && isStudentRole(currentUser.role)) {
                console.log('�‍🎓 ALUNO REAL - Usando dados do usuário diretamente');
                console.log('User courseId:', currentUser.courseId);
                console.log('User turmaId:', currentUser.turmaId);
                
                // Usar a nova função que funciona com os dados do usuário
                studentMaterials = getMaterialsByUser(currentUser);
                console.log('� Materiais encontrados:', studentMaterials.length);
                
                // Criar um pseudo-student para compatibilidade com o resto do código
                targetStudent = {
                    id: 'user-based-student',
                    name: currentUser.name,
                    email: currentUser.email,
                    courseId: currentUser.courseId,
                    turmaId: currentUser.turmaId,
                    status: 'ativo' as const,
                    enrollmentDate: currentUser.createdAt,
                    createdAt: currentUser.createdAt,
                    userId: currentUser.id
                };
                
                // Debug adicional - Também tentar buscar pelo método antigo para comparação
                const studentRecord = getStudentByUserId(currentUser.id);
                console.log('🔍 Student record (método antigo):', studentRecord);
                if (!studentRecord) {
                    console.log('⚠️ Não encontrou student record, mas usando dados do usuário!');
                }
            } else {
                console.log('🚫 Usuário não é aluno ou não está logado');
            }
        }
        
        if (!targetStudent) {
            console.log('Dados insuficientes - nenhum aluno encontrado');
            setMaterials([]);
            setStudentDisciplinas([]);
            setCourseInfo(null);
            return;
        }

        try {
            const allDisciplinas = getDisciplinas();
            const allCourses = getCourses();
            
            // Buscar informações do curso
            const course = allCourses.find(c => c.id === targetStudent.courseId);
            setCourseInfo(course);
            
            const disciplinaIds = [...new Set(studentMaterials.map(m => m.disciplinaId).filter(Boolean))];
            const relevantDisciplinas = allDisciplinas.filter(d => disciplinaIds.includes(d.id));
            
            setMaterials(studentMaterials);
            setStudentDisciplinas(relevantDisciplinas);
            
            console.log('✅ Materiais carregados com sucesso:', studentMaterials.length);
            
        } catch (error) {
            console.error('Erro ao carregar materiais:', error);
            setMaterials([]);
            setStudentDisciplinas([]);
            setCourseInfo(null);
        }
    };

    // Calcular progresso total do curso
    const calculateCourseProgress = () => {
        if (materials.length === 0) return { percent: 0, viewed: 0, total: 0 };
        
        const viewedCount = materials.filter(m => viewedMaterials.includes(m.id)).length;
        const percent = Math.round((viewedCount / materials.length) * 100);
        
        return { percent, viewed: viewedCount, total: materials.length };
    };

    // Calcular progresso por disciplina
    const calculateDisciplinaProgress = (disciplinaId: string) => {
        const disciplinaMaterials = materials.filter(m => m.disciplinaId === disciplinaId);
        if (disciplinaMaterials.length === 0) return { percent: 0, viewed: 0, total: 0 };
        
        const viewedCount = disciplinaMaterials.filter(m => viewedMaterials.includes(m.id)).length;
        const percent = Math.round((viewedCount / disciplinaMaterials.length) * 100);
        
        return { percent, viewed: viewedCount, total: disciplinaMaterials.length };
    };

    // Filtrar materiais da disciplina selecionada
    const filteredMaterials = selectedDisciplina 
        ? materials.filter(material => material.disciplinaId === selectedDisciplina)
        : [];

    const getFileIcon = (fileType?: string, type?: MaterialType) => {
        if (type === 'video') return '🎥';
        if (type === 'pdf') return '📕';
        if (type === 'files') return '📁';
        switch ((fileType || '').toLowerCase()) {
            case 'pdf': return '📄';
            case 'doc':
            case 'docx': return '📝';
            case 'ppt':
            case 'pptx': return '📊';
            case 'video':
            case 'mp4': return '🎥';
            default: return '📁';
        }
    };

    const isPreviewHeader = isPreviewMode && currentStudent;
    const courseProgress = calculateCourseProgress();

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
            {/* Header com design melhorado */}
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-xl">
                <div className="max-w-7xl mx-auto px-4 py-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold mb-2">
                                {isPreviewHeader ? '👁️ Portal do Aluno - Materiais' : '📚 Materiais'}
                            </h1>
                            {isPreviewHeader && (
                                <p className="text-blue-100">
                                    Visualizando como: {currentStudent?.name}
                                </p>
                            )}
                        </div>
                        <button
                            onClick={() => navigate('/')}
                            className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition-colors"
                        >
                            ← Voltar
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Breadcrumb */}
                <div className="mb-6 flex items-center space-x-2 text-sm">
                    <span className="text-gray-500">Você está em:</span>
                    {!selectedDisciplina && <span className="font-medium text-blue-600">Visão Geral do Curso</span>}
                    {selectedDisciplina && (
                        <>
                            <button 
                                onClick={() => setSelectedDisciplina(null)} 
                                className="text-blue-600 hover:underline"
                            >
                                Visão Geral
                            </button>
                            <span className="text-gray-400">→</span>
                            <span className="font-medium text-blue-600">
                                {studentDisciplinas.find(d => d.id === selectedDisciplina)?.name}
                            </span>
                        </>
                    )}
                </div>

                {/* Visão Geral do Curso */}
                {!selectedDisciplina && (
                    <div className="space-y-6">
                        {/* Card de Progresso do Curso */}
                        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800">
                                        {courseInfo?.name || 'Curso de Análise e Desenvolvimento de Sistemas'}
                                    </h2>
                                    <p className="text-gray-600 mt-1">Progresso geral dos materiais</p>
                                </div>
                                <div className="text-right">
                                    <div className="text-3xl font-bold text-blue-600">{courseProgress.percent}%</div>
                                    <div className="text-sm text-gray-500">concluído</div>
                                </div>
                            </div>
                            
                            {/* Barra de Progresso Principal */}
                            <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden mb-4">
                                <div
                                    className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 rounded-full transition-all duration-700"
                                    style={{ width: `${courseProgress.percent}%` }}
                                ></div>
                            </div>
                            
                            <div className="flex justify-between text-sm text-gray-600">
                                <span>{courseProgress.viewed} de {courseProgress.total} materiais visualizados</span>
                                <span>{courseProgress.total - courseProgress.viewed} restantes</span>
                            </div>
                        </div>

                        {/* Lista de Disciplinas */}
                        <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                            <div className="p-6 border-b border-gray-200">
                                <h3 className="text-xl font-semibold text-gray-900">
                                    Disciplinas do Curso
                                </h3>
                                <p className="text-gray-600 mt-1">
                                    Clique em uma disciplina para acessar os materiais
                                </p>
                            </div>

                            {studentDisciplinas.length === 0 ? (
                                <div className="p-8 text-center">
                                    <div className="text-6xl mb-4">📚</div>
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        Nenhuma disciplina encontrada
                                    </h3>
                                    <p className="text-gray-600">
                                        Materiais em breve para este curso!
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-200">
                                    {studentDisciplinas.map((disciplina) => {
                                        const progress = calculateDisciplinaProgress(disciplina.id);
                                        
                                        return (
                                            <div
                                                key={disciplina.id}
                                                className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                                                onClick={() => setSelectedDisciplina(disciplina.id)}
                                            >
                                                <div className="flex items-center justify-between mb-4">
                                                    <h4 className="text-lg font-semibold text-gray-800">
                                                        {disciplina.name}
                                                    </h4>
                                                    <div className="flex items-center space-x-3">
                                                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                                                            progress.percent === 100 ? 'bg-green-100 text-green-800' :
                                                            progress.percent > 0 ? 'bg-blue-100 text-blue-800' :
                                                            'bg-gray-100 text-gray-600'
                                                        }`}>
                                                            {progress.percent}% concluído
                                                        </span>
                                                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                        </svg>
                                                    </div>
                                                </div>
                                                
                                                {/* Barra de Progresso da Disciplina */}
                                                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden mb-2">
                                                    <div
                                                        className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 rounded-full transition-all duration-500"
                                                        style={{ width: `${progress.percent}%` }}
                                                    ></div>
                                                </div>
                                                
                                                <div className="flex justify-between text-sm text-gray-600">
                                                    <span>{progress.total} material(is) disponível(is)</span>
                                                    <span>{progress.viewed} visualizado(s)</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Lista de Materiais da Disciplina */}
                {selectedDisciplina && (
                    <div className="space-y-6">
                        {/* Header da Disciplina */}
                        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xl font-semibold text-gray-900">
                                        {studentDisciplinas.find(d => d.id === selectedDisciplina)?.name}
                                    </h3>
                                    <p className="text-gray-600 mt-1">
                                        {(() => {
                                            const progress = calculateDisciplinaProgress(selectedDisciplina);
                                            return `${progress.viewed} de ${progress.total} materiais visualizados`;
                                        })()}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-blue-600">
                                        {calculateDisciplinaProgress(selectedDisciplina).percent}%
                                    </div>
                                    <div className="text-sm text-gray-500">concluído</div>
                                </div>
                            </div>
                        </div>

                        {/* Materiais */}
                        <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                            <div className="p-6 border-b border-gray-200">
                                <h4 className="text-lg font-semibold text-gray-900">
                                    Materiais da Disciplina
                                </h4>
                            </div>

                            {filteredMaterials.length === 0 ? (
                                <div className="p-8 text-center">
                                    <div className="text-6xl mb-4">📋</div>
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        Nenhum material encontrado
                                    </h3>
                                    <p className="text-gray-600">
                                        Materiais em breve para esta disciplina!
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-200">
                                    {filteredMaterials.map((material) => {
                                        const isViewed = viewedMaterials.includes(material.id);
                                        const type = (material.type || 'link') as MaterialType;
                                        return (
                                            <div 
                                                key={material.id} 
                                                className={`p-6 transition-all duration-300 ${
                                                    isViewed 
                                                        ? 'bg-green-50/50 border-l-4 border-green-500' 
                                                        : 'hover:bg-gray-50 cursor-pointer'
                                                }`}
                                                onClick={() => !isViewed && markMaterialAsViewed(material.id)}
                                            >
                                                <div className="flex items-start justify-between">
                                                    <div className="flex items-start space-x-4">
                                                        <div className="text-2xl">
                                                            {getFileIcon(material.fileType, type)}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h5 className="text-lg font-medium text-gray-900 mb-1">
                                                                {material.title}
                                                            </h5>
                                                            {material.description && (
                                                                <p className="text-gray-600 mb-2">
                                                                    {material.description}
                                                                </p>
                                                            )}
                                                            <div className="flex items-center text-sm text-gray-500 space-x-4 flex-wrap gap-1">
                                                                {material.fileType && (
                                                                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs font-medium">
                                                                        {material.fileType.toUpperCase()}
                                                                    </span>
                                                                )}
                                                                {isViewed && (
                                                                    <span className="text-green-600 bg-green-100 px-2 py-1 rounded-full text-xs font-medium">
                                                                        ✓ Visualizado
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                {/* Vídeo: player incorporado */}
                                                {type === 'video' && material.videoUrl && (
                                                    <div className="mt-4 rounded-lg overflow-hidden bg-black max-w-3xl">
                                                        {material.videoUrl.match(/\.(mp4|webm|ogg)(\?|$)/i) ? (
                                                            <video controls className="w-full" src={material.videoUrl} title={material.title}>
                                                                <a href={material.videoUrl} target="_blank" rel="noopener noreferrer">Abrir vídeo</a>
                                                            </video>
                                                        ) : (
                                                            <iframe title={material.title} src={toEmbedVideoUrl(material.videoUrl)} className="w-full aspect-video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                                                        )}
                                                    </div>
                                                )}
                                                {/* PDF: visualizador */}
                                                {type === 'pdf' && material.url && (
                                                    <div className="mt-4 rounded-lg border border-gray-200 overflow-hidden bg-gray-100 max-w-4xl">
                                                        <iframe title={material.title} src={material.url} className="w-full h-[500px]" />
                                                        <div className="p-2 bg-gray-50 border-t flex gap-2">
                                                            <a href={material.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">Abrir PDF em nova aba</a>
                                                            <a href={material.url} download className="text-sm text-blue-600 hover:underline">Download</a>
                                                        </div>
                                                    </div>
                                                )}
                                                {/* Arquivos: lista */}
                                                {type === 'files' && material.files && material.files.length > 0 && (
                                                    <div className="mt-4 space-y-2">
                                                        <p className="text-sm font-medium text-gray-700">Arquivos:</p>
                                                        <ul className="space-y-2">
                                                            {material.files.map((f) => (
                                                                <li key={f.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                                                    <span className="font-medium text-gray-900 truncate flex-1">{f.name}</span>
                                                                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">Visualizar</a>
                                                                    <a href={f.url} download={f.name} className="text-sm text-blue-600 hover:underline">Download</a>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}
                                                {/* Link: botão */}
                                                {(type === 'link' || (!material.videoUrl && !material.url && !(material.files?.length))) && material.url && (
                                                    <div className="mt-4">
                                                        <a href={material.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700" onClick={(e) => e.stopPropagation()}>
                                                            Visualizar
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}