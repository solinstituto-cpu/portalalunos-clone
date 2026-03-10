import { Link } from 'react-router-dom';
import { getCurrentUser } from '../lib/storage';
import { useEffect, useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { 
  getEvents, getMaterials, getDisciplinas, getTurmas, getTeacherByCurrentUser,
  type EventItem, type MaterialItem 
} from '../lib/supabaseService';

export default function TeacherHome() {
  const [teacherName, setTeacherName] = useState('Professor(a)');
  const [nextClasses, setNextClasses] = useState<(EventItem & { disciplinaName?: string; turmaName?: string })[]>([]);
  const [recentMaterials, setRecentMaterials] = useState<(MaterialItem & { disciplinaName?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalClasses: 0, totalMaterials: 0, classesThisWeek: 0 });
  const [teacherLinked, setTeacherLinked] = useState(true);
  const { theme } = useTheme();
  const isLight = theme === 'light';

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const currentUser = getCurrentUser();
    if (currentUser?.name) {
      setTeacherName(currentUser.name);
    }

    try {
      const userId = currentUser?.id || localStorage.getItem('userId') || '';
      const teacher = await getTeacherByCurrentUser(userId, currentUser?.email);
      setTeacherLinked(!!teacher);

      const [events, materials, disciplinas, turmas] = await Promise.all([
        getEvents(),
        getMaterials(),
        getDisciplinas(),
        getTurmas()
      ]);

      const now = new Date();
      // Início e fim da semana atual (segunda a domingo)
      const dayOfWeek = now.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() + diffToMonday);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      // Início de hoje (para “próximas” = de hoje em diante)
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

      const allTeacherEvents = events.filter(e =>
        e.teacher_id === teacher?.id && e.status !== 'cancelado'
      );

      // Aulas desta semana (para o card “Aulas esta semana” e lista “Próximas Aulas”)
      const eventsThisWeek = allTeacherEvents.filter(e => {
        const d = new Date(e.start_time);
        return d >= weekStart && d <= weekEnd;
      }).sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

      // Próximas aulas = de hoje em diante (se não houver, mostrar as desta semana)
      const upcomingFromToday = allTeacherEvents.filter(e => new Date(e.start_time) >= startOfToday)
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
      const nextList = upcomingFromToday.length > 0 ? upcomingFromToday : eventsThisWeek;

      const eventsWithNames = nextList.slice(0, 5).map(event => ({
        ...event,
        disciplinaName: disciplinas.find(d => d.id === event.disciplina_id)?.name || 'Não definida',
        turmaName: turmas.find(t => t.id === event.turma_id)?.name || 'Não definida'
      }));

      setNextClasses(eventsWithNames);

      // Extrair disciplinas das aulas FUTURAS (de hoje em diante) para filtrar materiais
      const futureDisciplinaIds = new Set<string>();
      upcomingFromToday.forEach(e => {
        if (e.disciplina_id) futureDisciplinaIds.add(e.disciplina_id);
      });

      // Filtrar materiais: apenas das disciplinas com aulas futuras do professor
      const teacherMaterials = futureDisciplinaIds.size > 0
        ? materials.filter(m => m.disciplina_id && futureDisciplinaIds.has(m.disciplina_id))
            .slice(0, 5).map(m => ({
              ...m,
              disciplinaName: disciplinas.find(d => d.id === m.disciplina_id)?.name || 'Geral'
            }))
        : [];

      setRecentMaterials(teacherMaterials);

      // Contar total de materiais disponíveis (das disciplinas com aulas futuras)
      const totalMats = futureDisciplinaIds.size > 0
        ? materials.filter(m => m.disciplina_id && futureDisciplinaIds.has(m.disciplina_id)).length
        : 0;
      setStats({
        totalClasses: upcomingFromToday.length > 0 ? upcomingFromToday.length : eventsThisWeek.length,
        totalMaterials: totalMats,
        classesThisWeek: eventsThisWeek.length
      });

    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const getTypeIcon = (type?: string) => {
    switch (type) {
      case 'video': return '🎬';
      case 'documento': return '📄';
      case 'arquivo': return '📁';
      default: return '🔗';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-400"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!teacherLinked && (
        <div className="bg-amber-500/20 backdrop-blur border border-amber-400/50 rounded-2xl p-4 text-amber-900 dark:bg-amber-900/30 dark:border-amber-500/50 dark:text-amber-100">
          <p className="font-medium">Usuário ainda não vinculado a um professor</p>
          <p className="text-sm mt-1">Peça a um administrador para vincular seu usuário ao registro de professor em <strong>Gestão Escolar → Professores</strong> (mesmo e-mail ou vínculo por usuário).</p>
        </div>
      )}
      {/* Header de boas-vindas */}
      <div className={isLight ? 'bg-white rounded-2xl p-6 border border-orange-200 shadow' : 'bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20'}>
        <h1 className={`text-2xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>Bem-vindo(a), {teacherName}!</h1>
        <p className={`mt-2 ${isLight ? 'text-orange-700' : 'text-orange-200'}`}>
          Gerencie sua agenda, aulas e materiais didáticos.
        </p>
      </div>

      {/* Estatísticas rápidas */}
      <div className="grid grid-cols-3 gap-4">
        <div className={isLight ? 'bg-white rounded-xl p-4 border border-orange-200 shadow text-center text-gray-900' : 'bg-white/10 backdrop-blur-xl rounded-xl p-4 border border-white/20 text-center'}>
          <div className={`text-3xl font-bold ${isLight ? 'text-orange-600' : 'text-white'}`}>{stats.classesThisWeek}</div>
          <div className={isLight ? 'text-gray-600 text-sm' : 'text-orange-300 text-sm'}>Aulas esta semana</div>
        </div>
        <div className={isLight ? 'bg-white rounded-xl p-4 border border-orange-200 shadow text-center text-gray-900' : 'bg-white/10 backdrop-blur-xl rounded-xl p-4 border border-white/20 text-center'}>
          <div className={`text-3xl font-bold ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`}>{stats.totalClasses}</div>
          <div className={isLight ? 'text-gray-600 text-sm' : 'text-orange-300 text-sm'}>Total agendadas</div>
        </div>
        <div className={isLight ? 'bg-white rounded-xl p-4 border border-orange-200 shadow text-center text-gray-900' : 'bg-white/10 backdrop-blur-xl rounded-xl p-4 border border-white/20 text-center'}>
          <div className={`text-3xl font-bold ${isLight ? 'text-amber-600' : 'text-amber-400'}`}>{stats.totalMaterials}</div>
          <div className={isLight ? 'text-gray-600 text-sm' : 'text-orange-300 text-sm'}>Materiais</div>
        </div>
      </div>

      {/* Cards de informações */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Próximas Aulas */}
        <div className={isLight ? 'bg-white rounded-2xl p-6 border border-orange-200 shadow' : 'bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20'}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-orange-500/30 rounded-xl p-3">
                <span className="text-2xl">📅</span>
              </div>
              <div className={`font-bold text-xl ${isLight ? 'text-gray-900' : 'text-white'}`}>Próximas Aulas</div>
            </div>
            <Link to="/prof/agenda" className={isLight ? 'text-orange-600 hover:text-orange-700 text-sm' : 'text-orange-300 hover:text-orange-200 text-sm'}>
              Ver todas →
            </Link>
          </div>
          
          {nextClasses.length === 0 ? (
            <div className={isLight ? 'bg-orange-50 border border-orange-200 rounded-xl p-4 text-center text-gray-700' : 'bg-white/5 border border-white/10 rounded-xl p-4 text-center'}>
              <p className={isLight ? 'text-orange-700' : 'text-orange-300'}>Nenhuma aula agendada</p>
              <p className={`text-sm mt-1 ${isLight ? 'text-gray-600' : 'text-orange-400'}`}>Suas próximas aulas aparecerão aqui.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {nextClasses.map((event) => (
                <div key={event.id} className={isLight ? 'bg-orange-50 border border-orange-100 rounded-xl p-4 hover:bg-orange-100 transition-all' : 'bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-all'}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className={`font-medium ${isLight ? 'text-gray-900' : 'text-white'}`}>{event.title}</h4>
                      <p className={`text-sm ${isLight ? 'text-orange-700' : 'text-orange-300'}`}>{event.disciplinaName}</p>
                      <p className={`text-xs ${isLight ? 'text-gray-600' : 'text-orange-400'}`}>{event.turmaName}</p>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-medium ${isLight ? 'text-orange-700' : 'text-orange-200'}`}>{formatDate(event.start_time)}</div>
                      <div className={`text-xs ${isLight ? 'text-gray-600' : 'text-orange-400'}`}>{formatTime(event.start_time)}</div>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs ${
                        event.modality === 'online' ? 'bg-blue-500/30 text-blue-200' :
                        event.modality === 'presencial' ? 'bg-green-500/30 text-green-200' :
                        'bg-purple-500/30 text-purple-200'
                      }`}>
                        {event.modality || 'presencial'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Materiais Recentes */}
        <div className={isLight ? 'bg-white rounded-2xl p-6 border border-orange-200 shadow' : 'bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20'}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-amber-500/30 rounded-xl p-3">
                <span className="text-2xl">📚</span>
              </div>
              <div className={`font-bold text-xl ${isLight ? 'text-gray-900' : 'text-white'}`}>Materiais Recentes</div>
            </div>
            <Link to="/prof/materiais" className={isLight ? 'text-orange-600 hover:text-orange-700 text-sm' : 'text-orange-300 hover:text-orange-200 text-sm'}>
              Ver todos →
            </Link>
          </div>
          
          {recentMaterials.length === 0 ? (
            <div className={isLight ? 'bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-gray-700' : 'bg-white/5 border border-white/10 rounded-xl p-4 text-center'}>
              <p className={isLight ? 'text-amber-800' : 'text-amber-300'}>Nenhum material publicado</p>
              <p className={`text-sm mt-1 ${isLight ? 'text-gray-600' : 'text-amber-400'}`}>Seus materiais aparecerão aqui.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentMaterials.map((material) => (
                <div key={material.id} className={isLight ? 'bg-orange-50 border border-orange-100 rounded-xl p-4 hover:bg-orange-100 transition-all' : 'bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-all'}>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getTypeIcon(material.type)}</span>
                    <div className="flex-1">
                      <h4 className={`font-medium ${isLight ? 'text-gray-900' : 'text-white'}`}>{material.title}</h4>
                      <p className={`text-sm ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>{material.disciplinaName}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs ${
                      material.type === 'video' ? 'bg-red-500/30 text-red-200' :
                      material.type === 'documento' ? 'bg-blue-500/30 text-blue-200' :
                      'bg-gray-500/30 text-gray-200'
                    }`}>
                      {material.type}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ações rápidas */}
      <div className={isLight ? 'bg-white rounded-2xl p-6 border border-orange-200 shadow' : 'bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20'}>
        <h2 className={`text-xl font-bold mb-4 ${isLight ? 'text-gray-900' : 'text-white'}`}>Acesso Rápido</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link to="/prof/agenda" className="group">
            <div className={isLight ? 'bg-orange-50 rounded-xl p-4 hover:bg-orange-100 transition-all group-hover:scale-105 transform border border-orange-200' : 'bg-orange-500/20 rounded-xl p-4 hover:bg-orange-500/30 transition-all group-hover:scale-105 transform border border-orange-400/30'}>
              <div className="text-center">
                <span className="text-3xl mb-2 block">📅</span>
                <span className={`font-medium ${isLight ? 'text-orange-800' : 'text-white'}`}>Agenda</span>
              </div>
            </div>
          </Link>
          
          <Link to="/prof/frequencia" className="group">
            <div className={isLight ? 'bg-green-50 rounded-xl p-4 hover:bg-green-100 transition-all group-hover:scale-105 transform border border-green-200' : 'bg-green-500/20 rounded-xl p-4 hover:bg-green-500/30 transition-all group-hover:scale-105 transform border border-green-400/30'}>
              <div className="text-center">
                <span className="text-3xl mb-2 block">✅</span>
                <span className={`font-medium ${isLight ? 'text-green-800' : 'text-white'}`}>Frequência</span>
              </div>
            </div>
          </Link>
          
          <Link to="/prof/planejamento" className="group">
            <div className={isLight ? 'bg-blue-50 rounded-xl p-4 hover:bg-blue-100 transition-all group-hover:scale-105 transform border border-blue-200' : 'bg-blue-500/20 rounded-xl p-4 hover:bg-blue-500/30 transition-all group-hover:scale-105 transform border border-blue-400/30'}>
              <div className="text-center">
                <span className="text-3xl mb-2 block">📋</span>
                <span className={`font-medium ${isLight ? 'text-blue-800' : 'text-white'}`}>Planejamento</span>
              </div>
            </div>
          </Link>
          
          <Link to="/prof/materiais" className="group">
            <div className={isLight ? 'bg-purple-50 rounded-xl p-4 hover:bg-purple-100 transition-all group-hover:scale-105 transform border border-purple-200' : 'bg-purple-500/20 rounded-xl p-4 hover:bg-purple-500/30 transition-all group-hover:scale-105 transform border border-purple-400/30'}>
              <div className="text-center">
                <span className="text-3xl mb-2 block">📚</span>
                <span className={`font-medium ${isLight ? 'text-purple-800' : 'text-white'}`}>Materiais</span>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
