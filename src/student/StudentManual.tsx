import { Link } from 'react-router-dom';
import {
  AcademicCapIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  BookOpenIcon,
  ArrowDownTrayIcon,
  SwatchIcon,
  EnvelopeIcon,
  KeyIcon,
  LightBulbIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline';
import { useTheme } from '../contexts/ThemeContext';
import { STUDENT_MENU_ITEMS } from './StudentLayout';
import { isVercelPortal } from '../lib/vercelFinance';

type MenuDoc = {
  path: string;
  /** Título amigável (pode ser sobrescrito pelo rótulo do menu). */
  title: string;
  subtitle: string;
  bullets: string[];
  tip?: string;
  /** Cor do bloco visual (gradiente) */
  accent: 'orange' | 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan' | 'slate';
};

const ACCENT_CLASS: Record<MenuDoc['accent'], string> = {
  orange: 'from-orange-400 to-amber-500 shadow-orange-200/50',
  blue: 'from-blue-500 to-indigo-600 shadow-blue-200/50',
  emerald: 'from-emerald-400 to-teal-600 shadow-emerald-200/50',
  violet: 'from-violet-500 to-purple-600 shadow-violet-200/50',
  amber: 'from-amber-400 to-orange-500 shadow-amber-200/50',
  rose: 'from-rose-400 to-pink-600 shadow-rose-200/50',
  cyan: 'from-cyan-400 to-sky-600 shadow-cyan-200/50',
  slate: 'from-slate-500 to-slate-700 shadow-slate-300/50',
};

/** Ilustração genérica tipo “tela” (lista + barra lateral) — não é captura real. */
function IllustrationPanel({ variant }: { variant: 'sidebar' | 'list' | 'calendar' | 'grades' }) {
  const bar = 'rounded bg-white/25';
  if (variant === 'sidebar') {
    return (
      <svg viewBox="0 0 120 80" className="w-full h-auto max-h-28 opacity-95" aria-hidden>
        <rect x="0" y="0" width="120" height="80" rx="6" fill="currentColor" className="text-white/20" />
        <rect x="6" y="8" width="28" height="64" rx="3" fill="currentColor" className="text-white/35" />
        <rect x="40" y="12" width="70" height="8" rx="2" className={bar} />
        <rect x="40" y="26" width="58" height="6" rx="2" className={bar} />
        <rect x="40" y="36" width="64" height="6" rx="2" className={bar} />
        <rect x="40" y="46" width="52" height="6" rx="2" className={bar} />
        <rect x="40" y="60" width="70" height="14" rx="3" className="rounded bg-white/15" />
      </svg>
    );
  }
  if (variant === 'calendar') {
    return (
      <svg viewBox="0 0 120 80" className="w-full h-auto max-h-28 opacity-95" aria-hidden>
        <rect x="0" y="0" width="120" height="80" rx="6" fill="currentColor" className="text-white/20" />
        <rect x="8" y="10" width="104" height="10" rx="2" className={bar} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={10 + i * 20} y="28" width="16" height="14" rx="2" className="fill-white/20" />
        ))}
        <rect x="50" y="48" width="18" height="18" rx="3" className="fill-white/45" />
      </svg>
    );
  }
  if (variant === 'grades') {
    return (
      <svg viewBox="0 0 120 80" className="w-full h-auto max-h-28 opacity-95" aria-hidden>
        <rect x="0" y="0" width="120" height="80" rx="6" fill="currentColor" className="text-white/20" />
        <rect x="10" y="14" width="100" height="6" rx="2" className={bar} />
        <rect x="10" y="28" width="24" height="40" rx="2" className="fill-emerald-300/40" />
        <rect x="40" y="36" width="24" height="32" rx="2" className="fill-amber-300/40" />
        <rect x="70" y="44" width="24" height="24" rx="2" className="fill-rose-300/40" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 80" className="w-full h-auto max-h-28 opacity-95" aria-hidden>
      <rect x="0" y="0" width="120" height="80" rx="6" fill="currentColor" className="text-white/20" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x="12" y={12 + i * 16} width={96 - i * 6} height="8" rx="2" className={bar} />
      ))}
    </svg>
  );
}

const DOCS_BY_PATH: Record<string, Omit<MenuDoc, 'path'>> = {
  '/aluno': {
    title: 'Início',
    subtitle: 'Sua página inicial no portal: visão geral do que importa para você.',
    bullets: [
      'Veja em destaque seu curso, turma e as disciplinas em que está matriculado(a).',
      'Confira próximas aulas ou eventos e atalhos para materiais e agenda.',
      'Se a escola usar financeiro no portal, podem aparecer lembretes de parcelas (vencidas ou a vencer).',
    ],
    accent: 'orange',
  },
  '/aluno/materiais': {
    title: 'Materiais',
    subtitle: 'Tudo o que os professores e a coordenação publicaram para a sua turma ou disciplina.',
    bullets: [
      'Baixe arquivos (PDF, imagens, etc.) organizados por turma ou disciplina.',
      'Se houver busca no topo da área do estudante, use para achar conteúdo mais rápido.',
      'Materiais novos podem substituir versões antigas: se algo “sumiu”, atualize a página (F5).',
    ],
    tip: 'Em dúvida sobre qual arquivo usar, confira a disciplina e a data de publicação na lista.',
    accent: 'blue',
  },
  '/aluno/inscricoes': {
    title: 'Inscrições',
    subtitle: 'Pedir matrícula em outra turma quando a escola abrir essa possibilidade para o seu perfil.',
    bullets: [
      'Só aparecem turmas que a instituição liberou e para as quais você se enquadra (por exemplo, por estar em uma turma de origem indicada pela escola).',
      'Ao confirmar, sua solicitação fica registrada no sistema. Na própria tela, uma confirmação fica visível por cerca de uma semana (no seu aparelho) para você ter certeza de que enviou.',
      'Esse fluxo não gera cobrança automática no financeiro; em dúvidas, procure a secretaria.',
    ],
    accent: 'emerald',
  },
  '/aluno/explorar-cursos': {
    title: 'Vitrine de cursos',
    subtitle: 'Divulgação de outros cursos e vídeos da instituição — para você conhecer o que mais a escola oferece.',
    bullets: [
      'Navegue pelos cursos em destaque e abra detalhes ou vídeos quando disponíveis.',
      'Conteúdos aqui são informativos; sua matrícula oficial continua sendo a que aparece no início e no perfil.',
    ],
    accent: 'violet',
  },
  '/aluno/agenda': {
    title: 'Agenda',
    subtitle: 'Onde e quando você tem aula ou evento acadêmico.',
    bullets: [
      'Veja data, horário de início e fim, local ou link, e se a atividade é presencial ou online.',
      'Perto do horário, podem aparecer atalhos para entrar em aula ao vivo (quando a escola configurar).',
      'Use a agenda para se organizar; se algo estiver errado (horário ou disciplina), avise a secretaria com calma.',
    ],
    accent: 'cyan',
  },
  '/aluno/frequencia': {
    title: 'Frequência',
    subtitle: 'Seu registro de presenças e faltas nas aulas.',
    bullets: [
      'Acompanhe o que já foi lançado e, se a escola exibir, percentuais ou totais por disciplina.',
      'Se notar falta indevida ou atraso na atualização, anote a data da aula e fale com a secretaria pelo Fale conosco.',
    ],
    accent: 'emerald',
  },
  '/aluno/parcelas': {
    title: 'Minhas parcelas',
    subtitle: 'Suas parcelas e situação de pagamento (quando o portal financeiro está ativo na sua escola).',
    bullets: [
      'Consulte vencimentos, valores e se a parcela está paga ou em aberto.',
      'O menu pode mostrar um número quando há parcelas em atraso — é um lembrete para você organizar ou falar com a secretaria.',
    ],
    tip: 'Este menu só aparece em ambientes em que o financeiro está integrado ao portal.',
    accent: 'amber',
  },
  '/aluno/provas': {
    title: 'Provas',
    subtitle: 'Provas online ou agendadas que valem para a sua turma.',
    bullets: [
      'Abra a prova só quando estiver com tempo e conexão estáveis; leia as instruções antes de começar.',
      'Algumas provas permitem uma ou mais tentativas; outras só uma — siga o que a tela indicar.',
      'Depois da correção, você pode ver nota ou feedback conforme a regra da disciplina.',
    ],
    accent: 'rose',
  },
  '/aluno/exercicios': {
    title: 'Exercícios',
    subtitle: 'Listas e atividades que podem contar como prática ou bônus.',
    bullets: [
      'Responda por conjunto ou lista, salvando quando o sistema pedir.',
      'Pontos extras (bônus), se existirem, entram na composição da nota conforme combinado na disciplina.',
    ],
    accent: 'orange',
  },
  '/aluno/notas': {
    title: 'Notas e desempenho',
    subtitle: 'Suas notas, médias e situação em cada disciplina.',
    bullets: [
      'Veja notas parciais, médias, frequência (se exibida) e situação (aprovado, em andamento, etc.).',
      'Quando disponível, use “Baixar boletim” ou exportar PDF para guardar um comprovante.',
      'Cada disciplina pode ter regras diferentes (prova, trabalho, bônus): em dúvida, pergunte ao professor ou coordenação.',
    ],
    accent: 'blue',
  },
  '/aluno/recados': {
    title: 'Recados',
    subtitle: 'Avisos importantes da escola diretamente para você.',
    bullets: [
      'Leia os recados novos e marque como lidos quando terminar.',
      'Um número vermelho no menu indica que ainda há recados não lidos.',
    ],
    accent: 'slate',
  },
  '/aluno/documentos': {
    title: 'Documentos',
    subtitle: 'Declarações, históricos e outros PDFs liberados para o seu cadastro.',
    bullets: [
      'Gere ou baixe documentos que a escola disponibilizar para o seu perfil.',
      'Se algum documento não aparecer, pode faltar dado no cadastro — atualize o perfil ou peça ajuda na secretaria.',
    ],
    accent: 'violet',
  },
  '/aluno/contato': {
    title: 'Fale conosco',
    subtitle: 'Falar com a secretaria ou coordenação sem precisar ir pessoalmente.',
    bullets: [
      'Use para dúvidas sobre matrícula, notas, frequência, acesso ao portal ou documentos.',
      'Sempre que possível, diga seu nome completo, turma e disciplina envolvida para o atendimento ser mais rápido.',
    ],
    accent: 'emerald',
  },
  '/aluno/perfil': {
    title: 'Meu perfil',
    subtitle: 'Seus dados pessoais e foto no portal.',
    bullets: [
      'Mantenha telefone, e-mail e endereço atualizados para a escola conseguir falar com você.',
      'Se puder alterar foto, use uma imagem nítida e adequada ao ambiente escolar.',
      'A senha de acesso é seu CPF (só números). Se você tiver trocado a senha e não lembrar, use “Esqueci minha senha” na tela de login ou peça ajuda à secretaria.',
    ],
    accent: 'orange',
  },
};

function docForPath(path: string): MenuDoc | null {
  const meta = DOCS_BY_PATH[path];
  if (!meta) return null;
  return { path, ...meta };
}

function illustrationFor(path: string): 'sidebar' | 'list' | 'calendar' | 'grades' {
  if (path === '/aluno/agenda') return 'calendar';
  if (path === '/aluno/notas') return 'grades';
  if (path === '/aluno' || path === '/aluno/materiais' || path === '/aluno/explorar-cursos') return 'sidebar';
  return 'list';
}

export default function StudentManual() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const handlePrintManual = () => window.print();

  const menuForDoc = STUDENT_MENU_ITEMS.filter(
    (item) => item.path !== '/aluno/manual' && (isVercelPortal() || item.path !== '/aluno/parcelas')
  );

  const cards: MenuDoc[] = menuForDoc
    .map((item) => {
      const d = docForPath(item.path);
      if (!d) return null;
      return { ...d, title: item.label };
    })
    .filter((x): x is MenuDoc => x != null);

  return (
    <div className="student-manual-print-root space-y-10 pb-16 max-w-4xl mx-auto print:max-w-none print:space-y-5 print:pb-6 print:bg-white">
      <div className="hidden print:block border-b border-gray-300 pb-4 mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Manual do aluno</h1>
        <p className="text-sm text-gray-700 mt-1">Guia para uso do Portal do Aluno (você, estudante).</p>
        <p className="text-xs text-gray-600 mt-2">
          Impresso em {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
        </p>
        <p className="text-xs text-gray-600 mt-1">
          Dica: no diálogo de impressão do navegador, escolha “Salvar como PDF” para gerar um arquivo.
        </p>
      </div>

      <div className="print:hidden flex justify-end">
        <button
          type="button"
          onClick={handlePrintManual}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
            isDark
              ? 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
              : 'bg-orange-500 text-white hover:bg-orange-600 shadow'
          }`}
        >
          <ArrowDownTrayIcon className="w-5 h-5" />
          Imprimir ou salvar em PDF
        </button>
      </div>

      {/* Cabeçalho */}
      <div
        className={`rounded-2xl overflow-hidden border print:hidden ${
          isDark ? 'bg-white/10 border-white/20' : 'bg-white border-orange-200 shadow-lg'
        }`}
      >
        <div
          className={`px-6 py-8 md:px-10 md:py-10 bg-gradient-to-br ${
            isDark ? 'from-indigo-900/80 to-slate-900/90' : 'from-orange-500 to-amber-500'
          } text-white`}
        >
          <div className="flex flex-col md:flex-row md:items-start gap-6">
            <div className="shrink-0 w-20 h-20 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow-lg border border-white/30">
              <BookOpenIcon className="w-11 h-11" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Manual do aluno</h1>
              <p className="mt-2 text-white/90 text-sm md:text-base max-w-2xl leading-relaxed">
                Este texto é para <strong className="font-semibold text-white">você</strong>, estudante: como entrar no
                portal, usar o menu e o que esperar em cada área. Use o sumário abaixo para ir direto ao assunto.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href="#para-voce"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-sm font-medium border border-white/30"
                >
                  Antes de começar
                </a>
                <a
                  href="#acesso"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-sm font-medium border border-white/30"
                >
                  Acesso
                </a>
                <a
                  href="#navegacao"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-sm font-medium border border-white/30"
                >
                  Menu lateral
                </a>
                <a
                  href="#secoes"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-sm font-medium border border-white/30"
                >
                  Todas as seções
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Público-alvo + dicas rápidas */}
      <section id="para-voce" className="scroll-mt-24 print:scroll-mt-0">
        <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <LightBulbIcon className="w-7 h-7 text-amber-400 shrink-0" />
          Antes de começar
        </h2>
        <div
          className={`mt-4 rounded-2xl p-6 border ${
            isDark ? 'bg-white/5 border-white/15' : 'bg-amber-50/80 border-amber-100'
          }`}
        >
          <div className={`space-y-3 text-sm leading-relaxed ${isDark ? 'text-blue-100/90' : 'text-gray-700'}`}>
            <p>
              <strong className={isDark ? 'text-white' : 'text-gray-900'}>Para quem é este manual:</strong> somente para
              alunos que já têm acesso ao <strong>Portal do Aluno</strong>. Se você é funcionário ou professor, use o
              painel da sua função — não é o foco deste guia.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Use de preferência um <strong>navegador atualizado</strong> (Chrome, Edge, Firefox ou Safari) e conexão
                estável para provas e vídeos.
              </li>
              <li>
                Mantenha seu <strong>e-mail e telefone</strong> corretos no perfil; a escola usa esses dados para falar
                com você.
              </li>
              <li>
                O que cada escola exibe pode variar: itens de menu podem ser ocultados pelas configurações da instituição.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Acesso */}
      <section id="acesso" className="scroll-mt-24 print:scroll-mt-0">
        <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <KeyIcon className="w-7 h-7 text-orange-500 shrink-0" />
          Como acessar o portal
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div
            className={`rounded-2xl p-6 border ${
              isDark ? 'bg-white/5 border-white/15' : 'bg-orange-50/80 border-orange-100'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${
                  isDark ? 'bg-blue-500/30 text-blue-200' : 'bg-white text-orange-600 shadow'
                }`}
              >
                <ArrowRightOnRectangleIcon className="w-7 h-7" />
              </div>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>1. Página de login</h3>
                <p className={`mt-1 text-sm leading-relaxed ${isDark ? 'text-blue-200/90' : 'text-gray-600'}`}>
                  Use o endereço do portal que a escola informou (site, QR Code, e-mail ou grupo). É o mesmo lugar em que
                  você já entra para ver notas, materiais e agenda — guarde o link nos favoritos do celular ou do
                  computador para achar rápido.
                </p>
              </div>
            </div>
          </div>
          <div
            className={`rounded-2xl p-6 border ${
              isDark ? 'bg-white/5 border-white/15' : 'bg-white border-orange-100 shadow-sm'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${
                  isDark ? 'bg-emerald-500/30 text-emerald-200' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <EnvelopeIcon className="w-7 h-7" />
              </div>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>2. Usuário e senha</h3>
                <p className={`mt-1 text-sm leading-relaxed ${isDark ? 'text-blue-200/90' : 'text-gray-600'}`}>
                  Use o <strong>e-mail cadastrado na matrícula</strong> como usuário (login). A senha é o seu{' '}
                  <strong>CPF somente com números</strong>, sem pontos e sem traço (onze dígitos). Se não conseguir entrar
                  ou tiver alterado a senha antes e não lembrar, procure a secretaria.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div
          className={`mt-4 rounded-xl p-4 flex gap-3 border ${
            isDark ? 'bg-amber-950/40 border-amber-800/50 text-amber-100' : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <LightBulbIcon className="w-6 h-6 shrink-0 opacity-90" />
          <p className="text-sm leading-relaxed">
            Depois do login, você entra na <strong>área do estudante</strong>. Se no mesmo computador outra pessoa usa
            outro tipo de acesso (por exemplo, equipe), peça para sair do sistema ou use o perfil correto para não
            misturar dados.
          </p>
        </div>
      </section>

      {/* Navegação visual */}
      <section id="navegacao" className="scroll-mt-24 print:scroll-mt-0">
        <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <Bars3Icon className="w-7 h-7 text-orange-500 shrink-0" />
          Menu lateral e topo
        </h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-2 items-start">
          <div
            className={`rounded-2xl border overflow-hidden ${
              isDark ? 'bg-slate-900/60 border-white/10' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className={`text-xs font-semibold px-4 py-2 border-b ${isDark ? 'border-white/10 text-slate-300' : 'border-slate-200 text-slate-600'}`}>
              Ilustração — layout típico no computador
            </div>
            <div className="p-4 flex gap-3 min-h-[200px] print:min-h-0">
              <div
                className={`w-24 shrink-0 rounded-xl flex flex-col gap-2 p-2 ${
                  isDark ? 'bg-white/10' : 'bg-white shadow-sm border border-slate-100'
                }`}
              >
                <div className={`h-2 rounded ${isDark ? 'bg-white/20' : 'bg-slate-200'}`} />
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className={`h-6 rounded-lg ${isDark ? 'bg-white/10' : 'bg-orange-50'}`} />
                ))}
              </div>
              <div className={`flex-1 rounded-xl p-3 ${isDark ? 'bg-white/5' : 'bg-white border border-slate-100'}`}>
                <div className={`h-3 w-1/3 rounded mb-3 ${isDark ? 'bg-white/20' : 'bg-slate-200'}`} />
                <div className={`h-2 w-full rounded mb-2 ${isDark ? 'bg-white/10' : 'bg-slate-100'}`} />
                <div className={`h-2 w-5/6 rounded mb-2 ${isDark ? 'bg-white/10' : 'bg-slate-100'}`} />
                <div className={`h-2 w-4/6 rounded ${isDark ? 'bg-white/10' : 'bg-slate-100'}`} />
              </div>
            </div>
          </div>
          <ul className={`space-y-3 text-sm leading-relaxed ${isDark ? 'text-blue-100/90' : 'text-gray-600'}`}>
            <li className="flex gap-2">
              <span className="text-orange-500 font-bold">•</span>
              <span>
                No <strong>celular</strong>, toque no ícone de três linhas (<Bars3Icon className="w-4 h-4 inline" />) no
                topo para abrir ou fechar o menu.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-orange-500 font-bold">•</span>
              <span>
                No <strong>topo</strong> pode haver busca global e notificações — depende da configuração da escola.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-orange-500 font-bold">•</span>
              <span>
                Use <strong className="inline-flex items-center gap-1"><SunIcon className="w-4 h-4" /> / <MoonIcon className="w-4 h-4" /></strong>{' '}
                no rodapé do menu para alternar tema claro/escuro.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-orange-500 font-bold">•</span>
              <span>
                A escola pode <strong>ocultar alguns itens</strong> do menu; o que não aparecer foi desativado nas
                configurações (exceto este manual e o início, quando aplicável).
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* Cards por seção */}
      <section id="secoes" className="scroll-mt-24 print:scroll-mt-0">
        <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <AcademicCapIcon className="w-7 h-7 text-orange-500 shrink-0" />
          O que cada menu oferece
        </h2>
        <p className={`mt-2 text-sm ${isDark ? 'text-blue-200/80' : 'text-gray-500'}`}>
          Cada cartão combina ícone do menu, ilustração esquemática e texto. Toque em “Abrir” para ir à tela real.
        </p>

        <div className="mt-6 grid gap-6">
          {cards.map((doc) => {
            const menuItem = STUDENT_MENU_ITEMS.find((m) => m.path === doc.path);
            const emoji = menuItem?.icon ?? '📌';
            const grad = ACCENT_CLASS[doc.accent];
            return (
              <article
                key={doc.path}
                className={`break-inside-avoid print:break-inside-auto rounded-2xl border overflow-hidden flex flex-col md:flex-row ${
                  isDark ? 'bg-white/5 border-white/15' : 'bg-white border-orange-100 shadow-md'
                }`}
              >
                <div
                  className={`md:w-52 shrink-0 p-6 flex flex-col items-center justify-center text-white bg-gradient-to-br ${grad} shadow-lg`}
                >
                  <span className="text-5xl drop-shadow-md mb-3" aria-hidden>
                    {emoji}
                  </span>
                  <div className="w-full max-w-[140px] text-white/90 [&_svg]:text-white">
                    <IllustrationPanel variant={illustrationFor(doc.path)} />
                  </div>
                </div>
                <div className="flex-1 p-6 md:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{doc.title}</h3>
                      <p className={`mt-1 text-sm ${isDark ? 'text-blue-200/85' : 'text-gray-600'}`}>{doc.subtitle}</p>
                    </div>
                    <Link
                      to={doc.path}
                      className={`print:hidden inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold shrink-0 ${
                        isDark
                          ? 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                          : 'bg-orange-500 hover:bg-orange-600 text-white shadow'
                      }`}
                    >
                      Abrir
                    </Link>
                  </div>
                  <ul className={`mt-4 space-y-2 text-sm list-disc pl-5 ${isDark ? 'text-blue-100/90' : 'text-gray-600'}`}>
                    {doc.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  {doc.tip && (
                    <p
                      className={`mt-4 text-xs rounded-lg px-3 py-2 border ${
                        isDark ? 'bg-amber-950/30 border-amber-800/40 text-amber-100' : 'bg-amber-50 border-amber-100 text-amber-900'
                      }`}
                    >
                      <strong>Dica:</strong> {doc.tip}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Manual do manual + ajuda */}
      <section
        className={`print:hidden rounded-2xl p-6 border ${
          isDark ? 'bg-white/5 border-white/15' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <h2 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <MagnifyingGlassIcon className="w-6 h-6 text-orange-500" />
          Não encontrou o manual no menu?
        </h2>
        <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-blue-200/85' : 'text-gray-600'}`}>
          A coordenação pode restringir itens do portal. Peça para incluírem o path{' '}
          <code className="text-xs px-1 rounded bg-black/10">/aluno/manual</code> na lista de menus habilitados em
          configurações da escola, ou acesse direto pelo link na página inicial.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/aluno"
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${
              isDark ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-white text-orange-700 border border-orange-200 shadow-sm'
            }`}
          >
            Voltar ao início
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${
              isDark ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-white text-gray-700 border border-slate-200'
            }`}
          >
            <SwatchIcon className="w-5 h-5 opacity-80" />
            Testar tema {isDark ? 'claro' : 'escuro'}
          </button>
        </div>
      </section>
    </div>
  );
}
