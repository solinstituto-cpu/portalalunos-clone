import { useState } from 'react';
import { ArrowTopRightOnSquareIcon, CodeBracketIcon, CpuChipIcon, PaintBrushIcon, ChartBarIcon, CommandLineIcon, DevicePhoneMobileIcon, SparklesIcon } from '@heroicons/react/24/outline';

const PHOTO_PNG = '/portfolios/deni-foto.png';
const PHOTO_JPG = '/portfolios/deni-foto.jpg';
const WHATSAPP_NUMBER = '5511992964792';

function waLink(text: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** Faixa em loop com palavras/ícones passando (destaque visual). */
function MarqueeStrip({ items, className = '' }: { items: string[]; className?: string }) {
  const duplicated = [...items, ...items];
  return (
    <div className={`overflow-hidden py-3 ${className}`} aria-hidden>
      <div className="flex w-max animate-marquee gap-4">
        {duplicated.map((label, i) => (
          <span
            key={i}
            className="shrink-0 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-200/90"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function PortfolioDeni() {
  const [photoError, setPhotoError] = useState(false);
  const [useJpg, setUseJpg] = useState(false);
  const photoSrc = useJpg ? PHOTO_JPG : PHOTO_PNG;

  const handlePhotoError = () => {
    if (!useJpg) {
      setUseJpg(true); // tenta .jpg após falha do .png
    } else {
      setPhotoError(true); // ambos falharam, mostra iniciais DRM
    }
  };

  return (
    <div className="public-page-scroll-safe bg-[#0c0c14] text-gray-100 antialiased overflow-x-hidden w-full max-w-full">
      {/* Background: grid sutil + gradientes suaves (sem blobs pesados) */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_0%,rgba(99,102,241,0.12),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_80%_80%,rgba(139,92,246,0.08),transparent_50%)]" />
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px),
                             linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)`,
            backgroundSize: '64px 64px',
          }}
        />
      </div>

      <div className="relative w-full max-w-full min-w-0">
        {/* Hero */}
        <section className="relative pt-14 pb-16 px-4 min-w-0">
          <div className="max-w-4xl mx-auto w-full min-w-0 text-center">
            <div className="flex justify-center mb-8">
              <div className="relative group">
                {!photoError ? (
                  <img
                    src={photoSrc}
                    alt="Deni Rodrigues de Morais"
                    className="w-40 h-40 sm:w-52 sm:h-52 rounded-2xl object-cover ring-2 ring-indigo-500/40 ring-offset-4 ring-offset-[#0c0c14] shadow-xl shadow-indigo-500/10 transition-all duration-300 group-hover:ring-indigo-400/60 group-hover:scale-[1.02]"
                    onError={handlePhotoError}
                  />
                ) : null}
                {photoError ? (
                  <div className="w-40 h-40 sm:w-52 sm:h-52 rounded-2xl ring-2 ring-indigo-500/40 ring-offset-4 ring-offset-[#0c0c14] bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center shadow-xl group-hover:scale-[1.02] transition-transform">
                    <span className="text-4xl font-bold text-white/90">DRM</span>
                  </div>
                ) : null}
              </div>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-3">
              Deni Rodrigues de Morais
            </h1>
            <p className="text-lg sm:text-xl text-indigo-300 font-medium mb-1">
              Design Gráfico e Programação com Automações
            </p>
            <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto break-words">
              Estudante de IA · Desenvolvedor de Sistemas · Especialista em Automações
            </p>
            {/* Faixa em loop: palavras em destaque */}
            <MarqueeStrip
              items={['Sistemas Web', 'CRM', 'Inteligência Artificial', 'Automação', 'WhatsApp', 'Design', 'Full Stack', 'APIs', 'Chatbots', 'Landing Pages']}
              className="mt-6"
            />
          </div>
        </section>

        {/* Bloco criativo: logo DRM com animação “andando” */}
        <section className="relative py-5 sm:py-6 px-4 overflow-hidden min-w-0" aria-hidden>
          <div className="flex justify-center items-center animate-drm-drift">
            <div className="flex justify-center items-center gap-2 sm:gap-3 animate-logo-glow" style={{ animationDelay: '1.8s' }}>
              {['D', 'R', 'M'].map((letter) => (
                <span
                  key={letter}
                  className="animate-letter-form inline-block text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-indigo-400 via-violet-400 to-indigo-500 drop-shadow-lg will-change-transform"
                  style={{ opacity: 0 }}
                >
                  {letter}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Sobre */}
        <section className="py-10 sm:py-12 px-4 min-w-0">
          <div className="max-w-4xl mx-auto w-full min-w-0">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-5 flex items-center gap-3 flex-wrap">
              <span className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/20">
                <CpuChipIcon className="w-6 h-6 text-indigo-400" />
              </span>
              Sobre mim
            </h2>
            <div className="space-y-5 text-gray-400 leading-relaxed text-base sm:text-lg break-words">
              <p>
                Sou <strong className="text-white">desenvolvedor de sistemas</strong>, <strong className="text-white">designer gráfico</strong> e <strong className="text-white">especialista em automações digitais</strong>. Atuo na criação de sistemas web, CRM personalizados, portais administrativos, chatbots e automações com integração de planilhas, WhatsApp e fluxos inteligentes.
              </p>
              {/* Segunda faixa em loop: ícones/palavras */}
              <MarqueeStrip
                items={['Web', 'React', 'Node', 'Planilhas', 'IA', 'Fluxos', 'Integração', 'Sistemas']}
                className="my-5"
              />
              <p>
                Experiência em: Desenvolvimento Full Stack, APIs, Sistemas Web responsivos, CRM, Automação de processos, Chatbots WhatsApp, Sites e Landing Pages, Automação de planilhas (Sheets/Excel), Design gráfico, Funis digitais e soluções com <strong className="text-white">Inteligência Artificial</strong>.
              </p>
              <p className="text-indigo-300/90">
                Estudo IA ativamente e aplico para melhorar processos e automatizar atendimentos. Foco em <strong className="text-white">transformar tarefas manuais em sistemas inteligentes</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* Projetos */}
        <section className="py-10 sm:py-12 px-4 min-w-0">
          <div className="max-w-5xl mx-auto w-full min-w-0">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-6 flex items-center gap-3 flex-wrap">
              <span className="p-2.5 rounded-xl bg-violet-500/15 border border-violet-500/20">
                <CodeBracketIcon className="w-6 h-6 text-violet-400" />
              </span>
              Projetos Desenvolvidos
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 min-w-0">
              <a href="https://solinstituto.com.br/portalsolalunos/login" target="_blank" rel="noopener noreferrer" className="group block bg-white/[0.03] border border-white/10 rounded-2xl p-5 sm:p-6 hover:border-indigo-500/30 hover:bg-white/[0.06] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/5 min-w-0 overflow-hidden">
                <div className="text-3xl mb-3">🏫</div>
                <h3 className="text-base sm:text-lg font-semibold text-white mb-2 break-words">Sistema de Gestão de Cursos – Sol Instituto</h3>
                <p className="text-sm text-gray-500 mb-4 leading-relaxed break-words">Gestão de alunos, controle administrativo, portal do aluno e organização institucional.</p>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm text-indigo-400 group-hover:text-indigo-300">
                    <ArrowTopRightOnSquareIcon className="w-4 h-4" /> Login original
                  </span>
                  <span className="text-xs bg-emerald-500/15 text-emerald-400 px-2.5 py-1 rounded-lg border border-emerald-500/20">À venda</span>
                </div>
              </a>
              <a href="https://portalalunos.vercel.app/login" target="_blank" rel="noopener noreferrer" className="group block bg-white/[0.03] border border-white/10 rounded-2xl p-5 sm:p-6 hover:border-indigo-500/30 hover:bg-white/[0.06] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/5 min-w-0 overflow-hidden">
                <div className="text-3xl mb-3">🔗</div>
                <h3 className="text-base sm:text-lg font-semibold text-white mb-2 break-words">Portal de Cursos – Demo</h3>
                <p className="text-sm text-gray-500 mb-4 leading-relaxed break-words">Versão para testes do sistema de gestão de cursos.</p>
                <span className="inline-flex items-center gap-1.5 text-sm text-indigo-400 group-hover:text-indigo-300">
                  <ArrowTopRightOnSquareIcon className="w-4 h-4" /> Link para testes
                </span>
              </a>
              <a href="https://whatsapp-crm-eight.vercel.app/auth/login" target="_blank" rel="noopener noreferrer" className="group block bg-white/[0.03] border border-white/10 rounded-2xl p-5 sm:p-6 hover:border-indigo-500/30 hover:bg-white/[0.06] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/5 min-w-0 overflow-hidden">
                <div className="text-3xl mb-3">💬</div>
                <h3 className="text-base sm:text-lg font-semibold text-white mb-2 break-words">CRM WhatsApp com Chatbot</h3>
                <p className="text-sm text-gray-500 mb-4 leading-relaxed break-words">CRM integrado ao WhatsApp, chatbot, gestão de contatos e histórico de conversas.</p>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm text-indigo-400 group-hover:text-indigo-300">
                    <ArrowTopRightOnSquareIcon className="w-4 h-4" /> Acesso
                  </span>
                  <span className="text-xs bg-emerald-500/15 text-emerald-400 px-2.5 py-1 rounded-lg border border-emerald-500/20">À venda</span>
                </div>
              </a>
              <a href="https://solinstituto.com.br/sistemasol/" target="_blank" rel="noopener noreferrer" className="group block bg-white/[0.03] border border-white/10 rounded-2xl p-5 sm:p-6 hover:border-indigo-500/30 hover:bg-white/[0.06] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/5 min-w-0 overflow-hidden sm:col-span-2 lg:col-span-1">
                <div className="text-3xl mb-3">📅</div>
                <h3 className="text-base sm:text-lg font-semibold text-white mb-2 break-words">Portal Sol – Agendamentos</h3>
                <p className="text-sm text-gray-500 mb-4 leading-relaxed break-words">Portal administrativo para gestão de agendamentos e horários.</p>
                <span className="inline-flex items-center gap-1.5 text-sm text-indigo-400 group-hover:text-indigo-300">
                  <ArrowTopRightOnSquareIcon className="w-4 h-4" /> Acesso
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* Serviços */}
        <section className="py-10 sm:py-12 px-4 min-w-0">
          <div className="max-w-5xl mx-auto w-full min-w-0">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-6 flex items-center gap-3 flex-wrap">
              <span className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/20">
                <CommandLineIcon className="w-6 h-6 text-indigo-400" />
              </span>
              Serviços
            </h2>
            <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 min-w-0">
              {[
                { icon: CodeBracketIcon, title: 'Sistemas Web', items: ['CRM personalizados', 'Portais administrativos', 'Plataformas de cursos'] },
                { icon: DevicePhoneMobileIcon, title: 'CRM WhatsApp + Chatbot', items: ['Atendimento automatizado', 'Gestão de clientes', 'Fluxos inteligentes'] },
                { icon: ChartBarIcon, title: 'Portal de Gestão Empresarial', items: ['Controle administrativo', 'Gestão de usuários', 'Relatórios'] },
                { icon: SparklesIcon, title: 'Automações de Planilhas', items: ['Google Sheets / Excel', 'Integração WhatsApp', 'Dashboards automáticos'] },
                { icon: PaintBrushIcon, title: 'Sites e Landing Pages', items: ['Sites institucionais', 'Páginas de vendas', 'Marketing digital'] },
                { icon: PaintBrushIcon, title: 'Design Gráfico', items: ['Identidade visual', 'Materiais promocionais', 'Redes sociais'] },
                { icon: CpuChipIcon, title: 'Inteligência Artificial', items: ['Chatbots com IA', 'Automatização de atendimento', 'Otimização de processos'] },
              ].map((srv, i) => (
                <div key={i} className="group bg-white/[0.03] border border-white/10 rounded-2xl p-5 hover:border-violet-500/25 hover:bg-white/[0.06] transition-all duration-300 hover:-translate-y-0.5 min-w-0 overflow-hidden">
                  <div className="flex items-center gap-3 mb-3 min-w-0">
                    <span className="p-2 rounded-lg bg-violet-500/15 border border-violet-500/20 shrink-0">
                      <srv.icon className="w-5 h-5 text-violet-400 shrink-0" />
                    </span>
                    <h3 className="font-semibold text-white text-sm sm:text-base break-words min-w-0">{srv.title}</h3>
                  </div>
                  <ul className="space-y-1.5 text-sm text-gray-500">
                    {srv.items.map((item, j) => (
                      <li key={j} className="flex items-center gap-2">
                        <span className="text-emerald-500">✔</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Vendas */}
        <section className="py-10 sm:py-12 px-4 min-w-0">
          <div className="max-w-3xl mx-auto w-full min-w-0">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-6 text-center">
              Produtos à venda
            </h2>
            <div className="space-y-6 min-w-0">
              <div className="bg-white/[0.03] border border-indigo-500/20 rounded-2xl p-6 sm:p-8 text-center hover:border-indigo-500/35 hover:bg-white/[0.05] transition-all duration-300 break-words">
                <div className="text-4xl mb-4">🔥</div>
                <h3 className="text-xl font-semibold text-white mb-2">CRM WhatsApp</h3>
                <p className="text-gray-500 text-sm mb-6 leading-relaxed">Sistema completo com chatbot e gestão comercial. Ideal para automatizar atendimento e organizar clientes.</p>
                <a href={waLink('Olá Deni! Gostaria de solicitar uma *demonstração* do CRM WhatsApp com Chatbot. Podemos agendar?')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-all shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30">
                  Solicitar Demonstração
                </a>
              </div>
              <div className="bg-white/[0.03] border border-violet-500/20 rounded-2xl p-6 sm:p-8 text-center hover:border-violet-500/35 hover:bg-white/[0.05] transition-all duration-300 break-words">
                <div className="text-4xl mb-4">🔥</div>
                <h3 className="text-xl font-semibold text-white mb-2">Portal de Gestão Empresarial</h3>
                <p className="text-gray-500 text-sm mb-6 leading-relaxed">Sistema administrativo completo para controle e organização interna.</p>
                <a href={waLink('Olá Deni! Tenho interesse no *Portal de Gestão Empresarial*. Gostaria de receber uma proposta comercial.')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-violet-600 hover:bg-violet-500 text-white font-medium rounded-xl transition-all shadow-lg shadow-violet-500/20 hover:shadow-violet-500/30">
                  Solicitar Proposta
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section id="contato" className="py-12 sm:py-16 px-4 min-w-0">
          <div className="max-w-2xl mx-auto w-full min-w-0 text-center break-words">
            <p className="text-xl sm:text-2xl font-semibold text-white mb-3">
              &ldquo;Transformo processos manuais em sistemas inteligentes.&rdquo;
            </p>
            <p className="text-gray-500 mb-6">Vamos conversar sobre sua solução digital?</p>
            <a
              href={waLink('Olá Deni! Gostaria de criar minha solução digital. Podemos conversar?')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all"
            >
              Vamos criar sua solução digital
            </a>
          </div>
        </section>

        <footer className="py-8 px-4 text-center text-gray-500 text-sm border-t border-white/5 break-words min-w-0">
          Deni Rodrigues de Morais · Design Gráfico e Programação com Automações
        </footer>
      </div>
    </div>
  );
}
