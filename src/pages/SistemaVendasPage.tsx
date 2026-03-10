import { Link } from 'react-router-dom';

const DEMO_URL = 'https://portalalunos.vercel.app';
const WHATSAPP_NUMBER = '11992964792';
const WHATSAPP_LINK = `https://wa.me/55${WHATSAPP_NUMBER.replace(/\D/g, '')}`;

export default function SistemaVendasPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans antialiased overflow-x-hidden">
      {/* Hero */}
      <header className="relative py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-block px-4 py-1.5 rounded-full bg-amber-500/20 text-amber-400 text-sm font-medium tracking-wide uppercase mb-6">
            Portal educacional completo
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-6">
            Sistema{' '}
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
              DRM
            </span>
            <br />
            Gestão escolar que simplifica o dia a dia
          </h1>
          <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto mb-10">
            Portal do aluno, gestão acadêmica, secretaria, planejamento de aulas, documentos e muito mais em uma única plataforma.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <a
              href={DEMO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold text-lg shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-[1.02] transition-all duration-200"
            >
              <span>Ver demonstração</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 rounded-xl bg-emerald-600 text-white font-semibold text-lg hover:bg-emerald-500 transition-colors"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              <span>Chamar no WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      {/* Features */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-800">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-white mb-12">
            Tudo que sua instituição precisa
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: 'Portal do aluno', desc: 'Acesso a materiais, agenda, provas, frequência e recados.' },
              { title: 'Gestão acadêmica', desc: 'Cursos, turmas, disciplinas, professores e salas.' },
              { title: 'Secretaria', desc: 'Caixa, vendas, estoque, consultas e pacientes.' },
              { title: 'Planejamento de aulas', desc: 'Aulas com recorrência, vagas e seleção de professor.' },
              { title: 'Documentos', desc: 'Contratos, dados dos alunos e configuração da escola.' },
              { title: 'Notificações', desc: 'Frequência, aniversários, feriados e avisos por e-mail.' },
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50 hover:border-amber-500/30 transition-colors"
              >
                <h3 className="text-lg font-semibold text-amber-400 mb-2">{item.title}</h3>
                <p className="text-slate-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Vídeo demonstrativo – Gestão Escolar */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-800">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-white mb-8">
            Demonstração em vídeo
          </h2>
          <p className="text-slate-500 text-center mb-6 max-w-xl mx-auto">
            Conheça o painel de Gestão Escolar do Sistema DRM.
          </p>
          <div className="aspect-video rounded-2xl bg-slate-900 overflow-hidden border border-slate-700 shadow-xl">
            <video
              className="w-full h-full object-contain"
              controls
              playsInline
              preload="metadata"
            >
              <source src="/videos/gestao-escolar-demo.mp4" type="video/mp4" />
              Seu navegador não suporta a reprodução de vídeo.
            </video>
          </div>
        </div>
      </section>

      {/* Clientes */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-800">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-white mb-2">
            Clientes
          </h2>
          <p className="text-slate-500 text-center mb-10">Quem já usa o sistema</p>
          <div className="rounded-2xl bg-slate-800/60 border border-slate-700 p-8 sm:p-10">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-amber-400 mb-2">Sol Instituto Terapêutico</h3>
                <p className="text-slate-400 mb-6">
                  Escola com mais de 25 anos de tradição em todo o Brasil. Formação profissional em terapias integrativas, pós-graduação e cursos reconhecidos.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href="https://solinstituto.com.br/portalsolalunos/login"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500/20 text-amber-400 font-medium hover:bg-amber-500/30 transition-colors text-sm"
                  >
                    Ver portal dos alunos
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                  <a
                    href="https://solinstituto.com.br/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-700 text-slate-300 font-medium hover:bg-slate-600 transition-colors text-sm"
                  >
                    Site da escola
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                  <a
                    href={DEMO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600/20 text-emerald-400 font-medium hover:bg-emerald-600/30 border border-emerald-500/40 transition-colors text-sm"
                  >
                    Ver demonstração ao vivo
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Preço */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-800">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
            Valor único
          </h2>
          <p className="text-slate-400 mb-2">
            Adquira o sistema com configuração inclusa. Sem mensalidade: você paga uma vez e leva para sua instituição.
          </p>
          <p className="text-slate-500 text-sm mb-8">
            O sistema pode ser customizado conforme sua solicitação.
          </p>
          <div className="flex flex-col items-center gap-6">
            <div className="w-full max-w-sm px-8 py-6 rounded-2xl bg-slate-800/70 border border-amber-500/40">
              <p className="text-slate-400 text-sm uppercase tracking-wide mb-1">Investimento</p>
              <p className="text-3xl sm:text-4xl font-bold text-amber-400">Sob consulta</p>
              <p className="text-slate-500 text-sm mt-2">Configuração e suporte inclusos</p>
            </div>
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full max-w-sm inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition-colors"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              Falar no WhatsApp: (11) 99296-4792
            </a>
          </div>
        </div>
      </section>

      {/* Sobre mim */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-800">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
            Sobre mim
          </h2>
          <p className="text-slate-400 mb-6 leading-relaxed">
            Sou <strong className="text-amber-400/90">Deni Rodrigues de Morais</strong>, desenvolvedor do Sistema DRM. Atuo com design gráfico, programação e automações — desde sistemas web e CRM até integração com WhatsApp e IA. O portal que você está conhecendo foi desenvolvido para instituições que querem gestão escolar completa, sem mensalidade.
          </p>
          <Link
            to="/portfolio"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-500/20 text-amber-400 font-medium border border-amber-500/40 hover:bg-amber-500/30 transition-colors"
          >
            Se quiser saber mais, clique e acesse meu portfólio
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </Link>
        </div>
      </section>

      {/* CTA final */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-800">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-xl sm:text-2xl font-bold text-white mb-4">
            Pronto para ver na prática?
          </h2>
          <p className="text-slate-400 mb-6">
            Acesse a demonstração e navegue pelo sistema. Depois, fale conosco para um orçamento sob medida.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href={DEMO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-500/20 text-amber-400 font-medium border border-amber-500/40 hover:bg-amber-500/30 transition-colors"
            >
              Abrir demonstração
            </a>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-700 text-slate-200 font-medium hover:bg-slate-600 transition-colors"
            >
              Ir para o login
            </Link>
          </div>
        </div>
      </section>

      <footer className="py-8 px-4 border-t border-slate-800 text-center text-slate-500 text-sm">
        Sistema DRM — Portal educacional. Contato: (11) 99296-4792
      </footer>
    </div>
  );
}
