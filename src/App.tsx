import { useState, useEffect, useContext } from 'react';
import type { ReactNode } from 'react';
import { ThemeContext } from './contexts/ThemeContext';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
// import { initializeSampleData } from './lib/storage'; // 🛑 DESATIVADO
import { StudentPreviewProvider } from './contexts/StudentPreviewContext';
import { useStudentPreviewStore } from './stores/studentPreviewStore';
import { ThemeProvider } from './contexts/ThemeContext';
import StudentPreviewBanner from './components/StudentPreviewBanner';
import ErrorBoundary from './components/ErrorBoundary';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SistemaVendasPage from './pages/SistemaVendasPage';
import PortfolioDeni from './pages/PortfolioDeni';
import Financeiro from './pages/Financeiro';
import Materiais from './pages/Materiais';
import Provas from './pages/Provas';
import StaffLayout from './staff/StaffLayout';
import GestaoPathGuard from './staff/GestaoPathGuard';
import Usuarios from './staff/Usuarios';
import Alunos from './staff/Alunos';
import ImportarAlunos from './staff/ImportarAlunos';
import RiscosCancelamento from './staff/RiscosCancelamento';
import StaffHome from './staff/StaffHome';
import UltimosAcessosPage from './staff/UltimosAcessosPage';
import Indicadores from './staff/Indicadores';
import Cursos from './staff/Cursos';
import Disciplinas from './staff/Disciplinas';
import Professores from './staff/Professores';
import Turmas from './staff/Turmas';
import Salas from './staff/Salas';
import Agenda from './staff/Agenda';
import FeriasFeriados from './staff/FeriasFeriados';
import MateriaisGestao from './staff/Materiais';
import ProvasGestao from './staff/Provas';
import ExerciciosGestao from './staff/Exercicios';
import VitrineVideos from './staff/VitrineVideos';
import NotasPraticas from './staff/NotasPraticas';
import NotasGerais from './staff/NotasGerais';
import Relatorios from './staff/Relatorios';
import FrequenciaGestao from './staff/Frequencia';
import Notificadores from './staff/Notificadores';
import Recados from './staff/Recados';
import Ajuda from './staff/Ajuda';
import StudentSimulatedLayout from './student-simulated/StudentSimulatedLayout';
import StudentSimulatedHome from './student-simulated/StudentSimulatedHome';
import StudentSimulatedMaterials from './student-simulated/StudentSimulatedMaterials';
import StudentSimulatedAgenda from './student-simulated/StudentSimulatedAgenda';
// Portal do Aluno Real
import StudentLayout from './student/StudentLayout';
import StudentHome from './student/StudentHome';
import StudentMaterials from './student/StudentMaterials';
import StudentAgenda from './student/StudentAgenda';
import StudentFrequencia from './student/StudentFrequencia';
import StudentProvas from './student/StudentProvas';
import StudentExercicios from './student/StudentExercicios';
import StudentExplorarCursos from './student/StudentExplorarCursos';
import StudentNotas from './student/StudentNotas';
import StudentPerfil from './student/StudentPerfil';
import StudentContato from './student/StudentContato';
import MinhasParcelasPage from './features/financeiro-alunos/MinhasParcelasPage';
import StudentRecados from './student/StudentRecados';
import StudentDocumentos from './student/StudentDocumentos';
import StudentManual from './student/StudentManual';
import StudentInscricoes from './student/StudentInscricoes';
import { TeacherLayout, TeacherHome, TeacherAgenda, TeacherAttendance, TeacherMaterials, TeacherRecados, TeacherNotasPraticas } from './teacher';
import TeacherPerfil from './teacher/TeacherPerfil';
// Secretaria imports
import SecretariaLayout from './features/secretaria/SecretariaLayout';
// Planejamento imports
import PlanejamentoPage from './features/planejamento/pages/PlanejamentoPage';
import TeacherPlanningPage from './features/planejamento/pages/TeacherPlanningPage';
import LessonDetailsPage from './features/planejamento/pages/LessonDetailsPage';
import PlanejamentoFinanceiroPage from './features/planejamento/pages/PlanejamentoFinanceiroPage';
import SecretariaDashboard from './features/secretaria/pages/Dashboard';
import CashboxPage from './features/secretaria/pages/CashboxPage';
import CaixaCofrePage from './features/secretaria/pages/CaixaCofrePage';
import MovimentacoesFechamentosPage from './features/secretaria/pages/MovimentacoesFechamentosPage';
import VendasPage from './features/secretaria/pages/VendasPage';
import EstoquePage from './features/secretaria/pages/EstoquePage';
import AppointmentsPage from './features/secretaria/pages/AppointmentsPage';
import PatientsPage from './features/secretaria/pages/PatientsPage';
import ProfessionalsPage from './features/secretaria/pages/ProfessionalsPage';
import ConfigurationsPage from './features/secretaria/pages/ConfigurationsPage';
// Módulo de Documentos
import {
  DocumentosPage,
  ConfigEscolaPage,
  DadosAlunoPage,
  ContratoModelosPage,
  DeclaracaoMatriculaPosConfigPage,
  DocumentCategoryConfigPage,
} from './features/documentos/pages';
import FinanceiroAlunosPage from './features/financeiro-alunos/FinanceiroAlunosPage';
import FinancePortalWrapper from './features/financeiro-alunos/FinancePortalWrapper';
import PixCobrancasPage from './features/financeiro-alunos/PixCobrancasPage';
import BoletoCobrancasPage from './features/financeiro-alunos/BoletoCobrancasPage';
import DashboardFinanceiroPage from './features/financeiro-alunos/DashboardFinanceiroPage';
import InadimplenciaPage from './features/financeiro-alunos/InadimplenciaPage';
import RecebimentosPage from './features/financeiro-alunos/RecebimentosPage';
import NegociacoesPage from './features/financeiro-alunos/NegociacoesPage';
import HistoricoFinanceiroPage from './features/financeiro-alunos/HistoricoFinanceiroPage';
import PrevisaoReceitaPage from './features/financeiro-alunos/PrevisaoReceitaPage';
import FluxoCaixaPage from './features/financeiro-alunos/FluxoCaixaPage';
import NotaFiscalPage from './features/financeiro-alunos/NotaFiscalPage';
import RemessaRetornoPage from './features/financeiro-alunos/RemessaRetornoPage';
import PublicParcelaPaymentPage from './features/financeiro-alunos/PublicParcelaPaymentPage';
import { currentUserHasPermission } from './lib/storage';
import { normalizeAppRole, toCanonicalUserRole } from './lib/roleNormalization';
import { currentUserCanAccessModule, type ModuleKey } from './lib/modulePermissions';
import './App.css';

// Verifica se um role corresponde a um dos roles permitidos (acentos e variações do banco)
function roleMatches(userRole: string, allowedRoles: string[]): boolean {
  const u = normalizeAppRole(userRole);
  if (!u) return false;
  return allowedRoles.some((a) => u === normalizeAppRole(a));
}

function PrivateRoute({ children, allowed }: { children: ReactNode, allowed: string[] }) {
  const role = localStorage.getItem('role');
  if (!role) return <Navigate to="/login" replace />;
  if (!roleMatches(role, allowed)) return <Navigate to="/dashboard" replace />;
  return children;
}

/**
 * Guard de módulo staff: bloqueia o acesso à rota se o usuário (não-admin)
 * não tiver o módulo liberado em `users.modules_access`.
 */
function ModuleRoute({ moduleKey, children }: { moduleKey: ModuleKey; children: ReactNode }) {
  const role = localStorage.getItem('role') || '';
  const canonical = toCanonicalUserRole(role);
  if (canonical === 'admin') return <>{children}</>;
  if (!currentUserCanAccessModule(moduleKey)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

/** Permite acesso ao portal do aluno quando role é 'aluno' OU quando o staff está em "Visualizar como Aluno". */
function StudentPortalRoute({ children }: { children: ReactNode }) {
  const role = localStorage.getItem('role');
  const isPreviewActive = useStudentPreviewStore((s) => s.isActive);
  if (!role) return <Navigate to="/login" replace />;
  if (roleMatches(role, ['aluno'])) return <>{children}</>;
  if (isPreviewActive) return <>{children}</>;
  return <Navigate to="/dashboard" replace />;
}

/** Rota que exige permissão config_escola (Configurações da Escola). Quem não tiver volta para Documentos. */
function ConfigEscolaRoute({ children }: { children: ReactNode }) {
  if (!currentUserHasPermission('config_escola')) return <Navigate to="/gestao/documentos" replace />;
  return <>{children}</>;
}

/** Gestão de usuários: admin ou permissão users_manage (perfil personalizado). */
function UsersManageRoute({ children }: { children: ReactNode }) {
  const role = localStorage.getItem('role');
  const canonical = role ? toCanonicalUserRole(role) : '';
  if (canonical === 'admin') return <>{children}</>;
  if (currentUserHasPermission('users_manage')) return <>{children}</>;
  return <Navigate to="/gestao" replace />;
}

/** Módulo Secretaria: perfil secretaria precisa de secretaria_manage (admin entra sempre). */
function SecretariaManageRoute({ children }: { children: ReactNode }) {
  const role = localStorage.getItem('role');
  const canonical = role ? toCanonicalUserRole(role) : '';
  if (canonical === 'admin') return <>{children}</>;
  if (canonical === 'secretaria' && !currentUserHasPermission('secretaria_manage')) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function LayoutInner({ children }: { children: ReactNode }) {
  const ctx = useContext(ThemeContext);
  const isDark = ctx?.theme === 'dark';
  return (
    <StudentPreviewProvider>
      <div className={`fixed inset-0 w-full h-full min-h-screen min-w-screen flex flex-col transition-colors duration-300 ${isDark ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-100 via-white to-pink-100'}`}>
        <StudentPreviewBanner />
        <div className="flex-1 flex flex-col w-full h-full min-h-0 overflow-y-auto overflow-x-hidden">{children}</div>
      </div>
    </StudentPreviewProvider>
  );
}

function Layout({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <LayoutInner>{children}</LayoutInner>
    </ThemeProvider>
  );
}

function App() {
  const [role, setRole] = useState(localStorage.getItem('role'));
  const payTokenFromQuery =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('pagar')
      : null;

  // Initialize sample data on first load
  useEffect(() => {
    // initializeSampleData(); // 🛑 DESATIVADO - Não criar mais dados automáticos
    console.log('🛑 Dados automáticos DESATIVADOS - Sistema limpo');
  }, []);

  function handleLogin(newRole: string) {
    const canonical = toCanonicalUserRole(newRole);
    localStorage.setItem('role', canonical);
    setRole(canonical);
    try {
      const raw = localStorage.getItem('currentUser');
      if (raw) {
        const u = JSON.parse(raw) as { role?: string };
        if (u && typeof u === 'object' && u.role !== undefined) {
          u.role = canonical;
          localStorage.setItem('currentUser', JSON.stringify(u));
        }
      }
    } catch { /* ignore */ }
  }

  return (
    <BrowserRouter basename={(import.meta.env.VITE_BASE_PATH || '/portalsolalunos/').replace(/\/$/, '') || '/'}>
      <Routes>
        <Route path="/sistemadrm" element={<SistemaVendasPage />} />
        <Route path="/portfolio" element={<PortfolioDeni />} />
        <Route path="/pagar/:token" element={<PublicParcelaPaymentPage />} />
        <Route path="*" element={
      <Layout>
        <Routes>
          <Route
            path="/"
            element={
              payTokenFromQuery
                ? <Navigate to={`/pagar/${payTokenFromQuery}`} replace />
                : <Navigate to={role ? "/dashboard" : "/login"} replace />
            }
          />
          <Route path="/login" element={<Login onLogin={handleLogin} role={role} />} />
          <Route path="/dashboard" element={role ? <ErrorBoundary><Dashboard role={role} /></ErrorBoundary> : <Navigate to="/login" replace />} />
          {/* Portal Pagamentos: aluno vê Minhas Parcelas; staff vê layout com menu lateral */}
          <Route path="/financeiro" element={<PrivateRoute allowed={['admin','aluno','funcionario','coordenador','secretaria']}><ModuleRoute moduleKey="financeiro"><ErrorBoundary><FinancePortalWrapper /></ErrorBoundary></ModuleRoute></PrivateRoute>}>
            <Route index element={<DashboardFinanceiroPage />} />
            <Route path="alunos" element={<FinanceiroAlunosPage />} />
            <Route path="pix" element={<PixCobrancasPage />} />
            <Route path="boletos" element={<BoletoCobrancasPage />} />
            <Route path="inadimplencia" element={<InadimplenciaPage />} />
            <Route path="recebimentos" element={<RecebimentosPage />} />
            <Route path="negociacoes" element={<NegociacoesPage />} />
            <Route path="historico" element={<HistoricoFinanceiroPage />} />
            <Route path="previsao" element={<PrevisaoReceitaPage />} />
            <Route path="fluxo-caixa" element={<FluxoCaixaPage />} />
            <Route path="nota-fiscal" element={<NotaFiscalPage />} />
            <Route path="remessa-retorno" element={<RemessaRetornoPage />} />
          </Route>
          
          {/* Rotas específicas primeiro */}
          <Route path="/aluno-simulado" element={<PrivateRoute allowed={['admin', 'funcionario']}><StudentSimulatedLayout /></PrivateRoute>}>
            <Route index element={<StudentSimulatedHome />} />
            <Route path="materiais" element={<StudentSimulatedMaterials />} />
            <Route path="agenda" element={<StudentSimulatedAgenda />} />
            <Route path="provas" element={<div className="p-8 text-center text-gray-500">Provas do aluno em desenvolvimento</div>} />
            <Route path="notas" element={<div className="p-8 text-center text-gray-500">Notas do aluno em desenvolvimento</div>} />
          </Route>

          {/* Portal do Aluno Real (acessível também em modo "Visualizar como Aluno") */}
          <Route path="/aluno" element={<StudentPortalRoute><StudentLayout /></StudentPortalRoute>}>
            <Route index element={<StudentHome />} />
            <Route path="manual" element={<StudentManual />} />
            <Route path="inscricoes" element={<StudentInscricoes />} />
            <Route path="materiais" element={<StudentMaterials />} />
            <Route path="explorar-cursos" element={<StudentExplorarCursos />} />
            <Route path="agenda" element={<StudentAgenda />} />
            <Route path="frequencia" element={<StudentFrequencia />} />
            <Route path="parcelas" element={<MinhasParcelasPage />} />
            <Route path="provas" element={<StudentProvas />} />
            <Route path="exercicios" element={<StudentExercicios />} />
            <Route path="notas" element={<StudentNotas />} />
            <Route path="recados" element={<StudentRecados />} />
            <Route path="documentos" element={<StudentDocumentos />} />
          <Route path="contato" element={<StudentContato />} />
            <Route path="perfil" element={<StudentPerfil />} />
          </Route>
          
          {/* Rotas genéricas depois */}
          <Route path="/materiais" element={<PrivateRoute allowed={['admin','professor','aluno']}><Materiais /></PrivateRoute>} />
          <Route path="/provas" element={<PrivateRoute allowed={['admin','professor','aluno']}><Provas /></PrivateRoute>} />
          <Route path="/gestao" element={<PrivateRoute allowed={['admin', 'funcionario', 'coordenador', 'secretaria']}><ModuleRoute moduleKey="gestao"><StaffLayout /></ModuleRoute></PrivateRoute>}>
            <Route index element={<GestaoPathGuard path="/gestao"><StaffHome /></GestaoPathGuard>} />
            <Route path="ultimos-acessos" element={<GestaoPathGuard path="/gestao/ultimos-acessos"><UltimosAcessosPage /></GestaoPathGuard>} />
            <Route path="usuarios" element={<GestaoPathGuard path="/gestao/usuarios"><UsersManageRoute><Usuarios /></UsersManageRoute></GestaoPathGuard>} />
            <Route path="alunos" element={<GestaoPathGuard path="/gestao/alunos"><Alunos /></GestaoPathGuard>} />
            <Route path="importar-alunos" element={<GestaoPathGuard path="/gestao/importar-alunos"><ImportarAlunos /></GestaoPathGuard>} />
            <Route path="riscos-cancelamento" element={<GestaoPathGuard path="/gestao/riscos-cancelamento"><RiscosCancelamento /></GestaoPathGuard>} />
            <Route path="indicadores" element={<GestaoPathGuard path="/gestao/indicadores"><Indicadores /></GestaoPathGuard>} />
            <Route path="cursos" element={<GestaoPathGuard path="/gestao/cursos"><Cursos /></GestaoPathGuard>} />
            <Route path="disciplinas" element={<GestaoPathGuard path="/gestao/disciplinas"><Disciplinas /></GestaoPathGuard>} />
            <Route path="professores" element={<GestaoPathGuard path="/gestao/professores"><Professores /></GestaoPathGuard>} />
            <Route path="turmas" element={<GestaoPathGuard path="/gestao/turmas"><Turmas /></GestaoPathGuard>} />
            <Route path="salas" element={<GestaoPathGuard path="/gestao/salas"><Salas /></GestaoPathGuard>} />
            <Route path="agenda" element={<GestaoPathGuard path="/gestao/agenda"><Agenda /></GestaoPathGuard>} />
            <Route path="frequencia" element={<GestaoPathGuard path="/gestao/frequencia"><FrequenciaGestao /></GestaoPathGuard>} />
            <Route path="planejamento" element={<GestaoPathGuard path="/gestao/planejamento"><PlanejamentoPage /></GestaoPathGuard>} />
            <Route path="planejamento/:id" element={<GestaoPathGuard path="/gestao/planejamento"><LessonDetailsPage /></GestaoPathGuard>} />
            <Route path="planejamento-financeiro" element={<GestaoPathGuard path="/gestao/planejamento-financeiro"><PlanejamentoFinanceiroPage /></GestaoPathGuard>} />
            <Route path="ferias-feriados" element={<GestaoPathGuard path="/gestao/ferias-feriados"><FeriasFeriados /></GestaoPathGuard>} />
            <Route path="materiais" element={<GestaoPathGuard path="/gestao/materiais"><MateriaisGestao /></GestaoPathGuard>} />
            <Route path="provas" element={<GestaoPathGuard path="/gestao/provas"><ProvasGestao /></GestaoPathGuard>} />
            <Route path="exercicios" element={<GestaoPathGuard path="/gestao/exercicios"><ExerciciosGestao /></GestaoPathGuard>} />
            <Route path="vitrine-videos" element={<GestaoPathGuard path="/gestao/vitrine-videos"><VitrineVideos /></GestaoPathGuard>} />
            <Route path="notas-praticas" element={<GestaoPathGuard path="/gestao/notas-praticas"><NotasPraticas /></GestaoPathGuard>} />
            <Route path="notas-gerais" element={<GestaoPathGuard path="/gestao/notas-gerais"><NotasGerais /></GestaoPathGuard>} />
            <Route path="relatorios" element={<GestaoPathGuard path="/gestao/relatorios"><Relatorios /></GestaoPathGuard>} />
            <Route path="notificadores" element={<GestaoPathGuard path="/gestao/notificadores"><Notificadores /></GestaoPathGuard>} />
            <Route path="recados" element={<GestaoPathGuard path="/gestao/recados"><Recados /></GestaoPathGuard>} />
            <Route path="ajuda" element={<GestaoPathGuard path="/gestao/ajuda"><Ajuda /></GestaoPathGuard>} />
            <Route path="documentos" element={<GestaoPathGuard path="/gestao/documentos"><DocumentosPage /></GestaoPathGuard>} />
            <Route path="documentos/contrato-modelos" element={<GestaoPathGuard path="/gestao/documentos/contrato-modelos"><ContratoModelosPage /></GestaoPathGuard>} />
            <Route path="documentos/config-escola" element={<GestaoPathGuard path="/gestao/documentos/config-escola"><ConfigEscolaRoute><ConfigEscolaPage /></ConfigEscolaRoute></GestaoPathGuard>} />
            <Route
              path="documentos/declaracao-matricula-pos"
              element={
                <GestaoPathGuard path="/gestao/documentos/declaracao-matricula-pos">
                  <ConfigEscolaRoute>
                    <DeclaracaoMatriculaPosConfigPage />
                  </ConfigEscolaRoute>
                </GestaoPathGuard>
              }
            />
            <Route path="documentos/dados-alunos" element={<GestaoPathGuard path="/gestao/documentos/dados-alunos"><DadosAlunoPage /></GestaoPathGuard>} />
            <Route
              path="documentos/categorias"
              element={
                <GestaoPathGuard path="/gestao/documentos/categorias">
                  <DocumentCategoryConfigPage />
                </GestaoPathGuard>
              }
            />
          </Route>
          <Route path="/prof" element={<PrivateRoute allowed={['professor']}><TeacherLayout /></PrivateRoute>}>
            <Route index element={<TeacherHome />} />
            <Route path="agenda" element={<TeacherAgenda />} />
            <Route path="frequencia" element={<TeacherAttendance />} />
            <Route path="planejamento" element={<TeacherPlanningPage />} />
            <Route path="notas-praticas" element={<TeacherNotasPraticas />} />
            <Route path="materiais" element={<TeacherMaterials />} />
            <Route path="recados" element={<TeacherRecados />} />
            <Route path="perfil" element={<TeacherPerfil />} />
          </Route>
          <Route path="/secretaria" element={<PrivateRoute allowed={['admin', 'secretaria', 'funcionario', 'coordenador']}><ModuleRoute moduleKey="secretaria"><SecretariaManageRoute><ErrorBoundary><SecretariaLayout /></ErrorBoundary></SecretariaManageRoute></ModuleRoute></PrivateRoute>}>
            <Route index element={<SecretariaDashboard />} />
            <Route path="caixa" element={<CashboxPage />} />
            <Route path="caixa-cofre" element={<CaixaCofrePage />} />
            <Route path="movimentacoes-fechamentos" element={<MovimentacoesFechamentosPage />} />
            <Route path="vendas" element={<VendasPage />} />
            <Route path="estoque" element={<EstoquePage />} />
            <Route path="consultas" element={<AppointmentsPage />} />
            <Route path="pacientes" element={<PatientsPage />} />
            <Route path="profissionais" element={<ProfessionalsPage />} />
            <Route path="configuracoes" element={<ConfigurationsPage />} />
          </Route>
          <Route path="*" element={<Navigate to={role ? "/dashboard" : "/login"} replace />} />
        </Routes>
      </Layout>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
