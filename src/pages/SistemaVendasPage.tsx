import { useState } from 'react';
import { getLoginPath } from '../lib/basePath';

const WHATSAPP_NUMBER = '11992964792';
const WHATSAPP_LINK = `https://wa.me/55${WHATSAPP_NUMBER.replace(/\D/g, '')}`;
const EMAIL_CONTATO = 'contato@drmschool.com';

/** Mockup do dashboard DRM School para a hero section (interativo só visualmente) */
function DashboardMockup() {
  const [activeSection, setActiveSection] = useState<number>(0);

  const sections = [
    { icon: '📊', label: 'Visão geral' },
    { icon: '👥', label: 'Alunos' },
    { icon: '📚', label: 'Turmas' },
    { icon: '📅', label: 'Agenda' },
    { icon: '💰', label: 'Financeiro' },
    { icon: '⚙️', label: 'Configurações' },
  ];

  const headerTitle =
    activeSection === 1 ? 'Alunos' : activeSection === 2 ? 'Turmas' : activeSection === 3 ? 'Agenda' : activeSection === 4 ? 'Financeiro' : activeSection === 5 ? 'Configurações' : 'Visão geral';

  const renderContent = () => {
    switch (activeSection) {
      case 1: // Alunos — lista com busca, avatares, sem barras
        return (
          <>
            <div className="mb-3 flex gap-2">
              <div className="flex-1 h-8 rounded-lg bg-slate-200/80" />
              <div className="w-16 h-8 rounded-lg bg-indigo-500/80" />
            </div>
            <div className="space-y-2">
              {['Maria Silva', 'João Santos', 'Ana Costa', 'Pedro Lima', 'Carla Mendes'].map((name, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg bg-white border border-slate-100 p-2">
                  <div className="w-8 h-8 rounded-full bg-indigo-200 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-800 truncate">{name}</p>
                    <p className="text-[10px] text-slate-500 truncate">Curso · Turma</p>
                  </div>
                  <span className="text-[10px] text-emerald-600 font-medium">Ativo</span>
                </div>
              ))}
            </div>
          </>
        );
      case 2: // Turmas — grid de cards, sem barras nem tabela
        return (
          <>
            <div className="grid grid-cols-2 gap-2 mb-3">
              {[
                { name: 'Acupuntura 4ª M', n: 28, max: 30, barPct: 93 },
                { name: 'Reiki Nível I', n: 15, max: 20, barPct: 75 },
                { name: 'Fitoterapia', n: 22, max: 25, barPct: 88 },
                { name: 'Auriculoterapia', n: 12, max: 18, barPct: 67 },
              ].map((t, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-xs font-semibold text-slate-800 truncate">{t.name}</p>
                  <p className="text-lg font-bold text-slate-700 mt-0.5">{t.n}<span className="text-slate-400 font-normal text-xs">/{t.max}</span></p>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${t.barPct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-500">42 turmas ativas</p>
          </>
        );
      case 3: // Agenda — mini calendário + lista de horários
        return (
          <>
            <div className="grid grid-cols-7 gap-0.5 mb-3 text-center text-[9px] text-slate-500">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (<span key={i}>{d}</span>))}
              {Array.from({ length: 28 }, (_, i) => (
                <span key={i} className={`aspect-square rounded flex items-center justify-center ${i === 11 ? 'bg-indigo-100 text-indigo-700 font-semibold' : 'text-slate-600'}`}>{i + 1}</span>
              ))}
            </div>
            <div className="border-t border-slate-200 pt-2 space-y-1.5">
              {[
                { h: '19:00', tit: 'Acupuntura 4ª M', sala: 'Sala 1' },
                { h: '20:30', tit: 'Reiki Nível I', sala: 'Sala 2' },
                { h: '21:00', tit: 'Fitoterapia', sala: 'Sala 1' },
              ].map((e, i) => (
                <div key={i} className="flex gap-2 text-[10px]">
                  <span className="w-8 shrink-0 font-medium text-slate-600">{e.h}</span>
                  <div>
                    <p className="font-medium text-slate-800">{e.tit}</p>
                    <p className="text-slate-500">{e.sala}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        );
      case 4: // Financeiro — números em destaque + lista de lançamentos (sem barras)
        return (
          <>
            <div className="grid grid-cols-2 gap-2 mb-4">
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-center">
                <p className="text-[10px] text-emerald-700">Receita do mês</p>
                <p className="text-lg font-bold text-emerald-800">R$ 48k</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-center">
                <p className="text-[10px] text-amber-700">Em aberto</p>
                <p className="text-lg font-bold text-amber-800">R$ 6,2k</p>
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-2">Últimos lançamentos</p>
            <div className="space-y-1.5">
              {[
                { desc: 'Mensalidade recebida', val: '+ R$ 890', cor: 'emerald' },
                { desc: 'Parcela em atraso', val: '− R$ 450', cor: 'red' },
                { desc: 'Boleto gerado', val: 'R$ 756', cor: 'slate' },
              ].map((l, i) => (
                <div key={i} className="flex justify-between items-center text-[10px] py-1.5 px-2 rounded bg-slate-50">
                  <span className="text-slate-700">{l.desc}</span>
                  <span className={`font-medium ${l.cor === 'emerald' ? 'text-emerald-600' : l.cor === 'red' ? 'text-red-600' : 'text-slate-600'}`}>{l.val}</span>
                </div>
              ))}
            </div>
          </>
        );
      case 5: // Configurações — lista de itens (links/toggles), sem gráficos
        return (
          <>
            <div className="space-y-1">
              {[
                { label: 'Calendário letivo', sub: '2024' },
                { label: 'Modelos de documento', sub: '5 modelos' },
                { label: 'Notificações', sub: 'Email e WhatsApp' },
                { label: 'Perfis de acesso', sub: '4 perfis' },
                { label: 'Integrações', sub: '3 ativas' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2 px-3 rounded-lg bg-white border border-slate-100">
                  <div>
                    <p className="text-xs font-medium text-slate-800">{item.label}</p>
                    <p className="text-[10px] text-slate-500">{item.sub}</p>
                  </div>
                  <span className="text-slate-400 text-xs">›</span>
                </div>
              ))}
            </div>
          </>
        );
      default: // Visão geral — cards + barras + lista + tabela (original)
        return (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-4">
              {[
                { label: 'Alunos ativos', value: '1.247' },
                { label: 'Turmas', value: '42' },
                { label: 'Frequência média', value: '94%' },
                { label: 'Receita mês', value: 'R$ 48k' },
              ].map((c, i) => (
                <div key={i} className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm">
                  <p className="text-[10px] sm:text-xs text-slate-500 truncate">{c.label}</p>
                  <p className="text-base sm:text-lg font-bold text-slate-800">{c.value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm">
                <p className="text-xs text-slate-500 mb-2">Matrículas por mês</p>
                <div className="flex items-end gap-1 h-20">
                  {[40, 65, 45, 80, 55, 70, 58].map((h, i) => (
                    <div key={i} className="flex-1 rounded-t bg-indigo-500/80 min-h-[4px]" style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm">
                <p className="text-xs text-slate-500 mb-2">Últimas movimentações</p>
                <div className="space-y-1.5">
                  {['Matrícula Nova', 'Mensalidade recebida', 'Aluno transferido'].map((t, i) => (
                    <div key={i} className="flex justify-between text-[10px] sm:text-xs text-slate-600">
                      <span>{t}</span>
                      <span className="text-slate-400">Hoje</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
              <p className="text-xs text-slate-500 px-3 py-2 border-b border-slate-100">Turmas ativas</p>
              <table className="w-full text-[10px] sm:text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500">
                    <th className="text-left py-2 px-3 font-medium">Turma</th>
                    <th className="text-left py-2 px-3 font-medium">Alunos</th>
                    <th className="text-left py-2 px-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="text-slate-700">
                  {[['Acupuntura 4ª M', '28', 'Ativa'], ['Reiki Nível I', '15', 'Ativa'], ['Fitoterapia', '22', 'Ativa']].map((row, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="py-2 px-3">{row[0]}</td>
                      <td className="py-2 px-3">{row[1]}</td>
                      <td className="py-2 px-3"><span className="text-emerald-600">{row[2]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        );
    }
  };

  return (
    <div
      className="w-full max-w-2xl mx-auto rounded-2xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white"
      style={{ boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05)' }}
    >
      {/* Barra superior */}
      <div className="h-10 bg-slate-800 flex items-center px-4 gap-2">
        <div className="w-3 h-3 rounded-full bg-red-400" />
        <div className="w-3 h-3 rounded-full bg-amber-400" />
        <div className="w-3 h-3 rounded-full bg-emerald-400" />
        <span className="ml-4 text-slate-400 text-xs font-medium">DRM School — Painel</span>
      </div>
      <div className="flex min-h-[320px]">
        {/* Sidebar */}
        <aside className="w-16 sm:w-20 bg-slate-50 border-r border-slate-200 flex flex-col items-center py-4 gap-2">
          {sections.map((item, i) => {
            const isActive = i === activeSection;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setActiveSection(i)}
                className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg transition-colors ${
                  isActive
                    ? 'bg-indigo-100 text-indigo-600 shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
                aria-label={item.label}
              >
                {item.icon}
              </button>
            );
          })}
        </aside>
        {/* Conteúdo */}
        <main className="flex-1 p-4 sm:p-5 bg-slate-50/50 overflow-hidden">
          <h3 className="text-slate-800 font-semibold text-sm mb-3">{headerTitle}</h3>
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

/** Ícones simples em SVG para funcionalidades */
const IconPortal = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
);
const IconAlunos = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
);
const IconTurmas = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
);
const IconFinanceiro = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
);
const IconPainel = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
);
const IconRelatorios = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
);

export default function SistemaVendasPage() {
  const [alunosSimulador, setAlunosSimulador] = useState(150);

  return (
    <div className="public-page-scroll-safe bg-slate-50 text-slate-800 antialiased overflow-x-hidden">
      {/* ========== 1. HERO ========== */}
      <header className="relative pt-12 pb-16 sm:pt-16 sm:pb-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <span className="inline-block px-4 py-1.5 rounded-full bg-indigo-100 text-indigo-600 text-sm font-medium mb-6">
                Plataforma de gestão escolar
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 mb-4">
                DRM School
                <br />
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Gestão Inteligente para Escolas e Cursos
                </span>
              </h1>
              <p className="text-lg sm:text-xl text-slate-600 max-w-xl mb-8 leading-relaxed">
                Controle alunos, turmas, disciplinas, notas e informações financeiras em uma única plataforma simples e poderosa.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a
                  href={getLoginPath()}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 hover:scale-[1.02] transition-all"
                >
                  Ver demonstração
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                </a>
                <a
                  href={WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition-colors"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                  Falar no WhatsApp
                </a>
              </div>
            </div>
            <div className="relative lg:pl-8">
              <DashboardMockup />
            </div>
          </div>
        </div>
      </header>

      {/* ========== 2. SOBRE O SISTEMA ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-6">Sobre o sistema</h2>
          <p className="text-slate-600 leading-relaxed mb-4">
            O <strong className="text-slate-800">DRM School</strong> é uma plataforma completa desenvolvida para modernizar a gestão de escolas e cursos livres.
          </p>
          <p className="text-slate-600 leading-relaxed mb-4">
            Com uma interface simples e intuitiva, ele permite organizar alunos, turmas, disciplinas, notas, frequência e informações administrativas em um único ambiente online.
          </p>
          <p className="text-slate-600 leading-relaxed">
            Ideal para instituições que buscam mais organização, eficiência e profissionalismo.
          </p>
        </div>
      </section>

      {/* ========== 3. PRINCIPAIS FUNCIONALIDADES ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-12">Principais funcionalidades</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { Icon: IconPortal, title: 'Portal do Aluno', desc: 'Área exclusiva onde alunos acessam notas, frequência, materiais e informações do curso.' },
              { Icon: IconAlunos, title: 'Gestão de Alunos', desc: 'Cadastro completo de alunos com histórico acadêmico.' },
              { Icon: IconTurmas, title: 'Gestão de Turmas e Disciplinas', desc: 'Organização de turmas, professores, disciplinas e calendário.' },
              { Icon: IconFinanceiro, title: 'Controle Financeiro', desc: 'Gestão de mensalidades e acompanhamento financeiro da escola.' },
              { Icon: IconPainel, title: 'Painel Administrativo', desc: 'Visualização rápida das principais informações da instituição.' },
              { Icon: IconRelatorios, title: 'Relatórios Inteligentes', desc: 'Dashboard com gráficos de alunos ativos e cursos mais procurados.' },
            ].map((item, i) => (
              <div
                key={i}
                className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all"
              >
                <div className="w-14 h-14 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
                  <item.Icon />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== 4. BENEFÍCIOS ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-10">Benefícios</h2>
          <ul className="grid sm:grid-cols-2 gap-4">
            {[
              'Sistema simples e fácil de usar',
              'Acesso online de qualquer lugar',
              'Portal exclusivo para alunos',
              'Organização completa da escola',
              'Interface moderna',
              'Ideal para cursos livres e institutos de formação',
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-700">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-sm font-bold">✔</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ========== 5. PARA QUEM É ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-10">Para quem é o sistema</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              'Institutos de formação',
              'Cursos profissionalizantes',
              'Escolas de terapias naturais',
              'Cursos livres',
              'Treinamentos e workshops',
              'Centros educacionais independentes',
            ].map((item, i) => (
              <span
                key={i}
                className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-medium shadow-sm hover:border-indigo-200 hover:shadow-md transition-all"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ========== 6. COMPARAÇÃO ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-10">
            DRM School vs Sistemas tradicionais
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-4 font-semibold text-slate-900 w-1/2">DRM School</th>
                  <th className="p-4 font-semibold text-slate-900">Outros sistemas</th>
                </tr>
              </thead>
              <tbody className="text-slate-700">
                <tr className="border-b border-slate-100"><td className="p-4">✔ Interface moderna</td><td className="p-4">✖ Sistemas antigos</td></tr>
                <tr className="border-b border-slate-100"><td className="p-4">✔ Acesso online</td><td className="p-4">✖ Difíceis de usar</td></tr>
                <tr className="border-b border-slate-100"><td className="p-4">✔ Fácil de usar</td><td className="p-4">✖ Instalação complicada</td></tr>
                <tr><td className="p-4">✔ Implementação rápida</td><td className="p-4">✖ Custo elevado</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ========== 7. SIMULADOR DE ECONOMIA ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-6">Simulador de economia</h2>
          <p className="text-slate-600 text-center mb-8">Informe o número de alunos da sua instituição:</p>
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm">
            <label className="block text-sm font-medium text-slate-700 mb-2">Número de alunos</label>
            <input
              type="number"
              min={10}
              max={5000}
              value={alunosSimulador}
              onChange={(e) => setAlunosSimulador(Number(e.target.value) || 50)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900"
            />
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50 text-indigo-800">
                <span>Economia de tempo administrativo</span>
                <span className="font-semibold">~{Math.round(alunosSimulador * 0.5)} h/mês</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 text-emerald-800">
                <span>Redução de erros</span>
                <span className="font-semibold">Menos retrabalho</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-violet-50 text-violet-800">
                <span>Melhor organização</span>
                <span className="font-semibold">Tudo em um lugar</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========== 8. PREÇOS ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-12">Planos para sua escola</h2>
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {/* Essencial */}
            <div className="bg-white rounded-2xl border-2 border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col">
              <h3 className="text-xl font-bold text-slate-900 mb-1">Plano Essencial</h3>
              <div className="mt-4 mb-6">
                <span className="text-3xl font-extrabold text-slate-900">R$ 79</span>
                <span className="text-slate-500">/ mês</span>
              </div>
              <p className="text-sm text-slate-500 mb-4">ou R$ 790/ano (equivalente a R$ 65/mês)</p>
              <ul className="space-y-3 text-slate-600 text-sm flex-1 mb-8">
                {['até 100 alunos', 'portal do aluno', 'gestão de turmas', 'cadastro de alunos', 'suporte por email'].map((x, i) => (
                  <li key={i} className="flex items-center gap-2">✔ {x}</li>
                ))}
              </ul>
              <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="block w-full py-3 rounded-xl border-2 border-indigo-600 text-indigo-600 font-semibold text-center hover:bg-indigo-50 transition-colors">Começar agora</a>
            </div>

            {/* Profissional - Destaque */}
            <div className="bg-gradient-to-b from-indigo-600 to-violet-600 rounded-2xl border-2 border-indigo-500 p-6 sm:p-8 shadow-xl flex flex-col relative transform lg:scale-105">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-amber-400 text-amber-900 text-xs font-bold">RECOMENDADO</div>
              <h3 className="text-xl font-bold text-white mb-1">Plano Profissional</h3>
              <div className="mt-4 mb-2">
                <span className="text-3xl font-extrabold text-white">R$ 149</span>
                <span className="text-indigo-200">/ mês</span>
              </div>
              <p className="text-sm text-indigo-100 mb-4">ou R$ 1.490/ano (R$ 124/mês) — 2 meses grátis no anual</p>
              <ul className="space-y-3 text-indigo-50 text-sm flex-1 mb-8">
                {['até 300 alunos', 'todos recursos do Essencial', 'relatórios avançados', 'painel administrativo completo'].map((x, i) => (
                  <li key={i} className="flex items-center gap-2">✔ {x}</li>
                ))}
              </ul>
              <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="block w-full py-3 rounded-xl bg-white text-indigo-600 font-semibold text-center hover:bg-indigo-50 transition-colors">Começar agora</a>
            </div>

            {/* Institucional */}
            <div className="bg-white rounded-2xl border-2 border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col">
              <h3 className="text-xl font-bold text-slate-900 mb-1">Plano Institucional</h3>
              <div className="mt-4 mb-6">
                <span className="text-3xl font-extrabold text-slate-900">R$ 299</span>
                <span className="text-slate-500">/ mês</span>
              </div>
              <p className="text-sm text-slate-500 mb-4">ou R$ 2.990/ano (R$ 249/mês) — 2 meses grátis no anual</p>
              <ul className="space-y-3 text-slate-600 text-sm flex-1 mb-8">
                {['alunos ilimitados', 'todos recursos liberados', 'suporte prioritário', 'personalização básica'].map((x, i) => (
                  <li key={i} className="flex items-center gap-2">✔ {x}</li>
                ))}
              </ul>
              <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="block w-full py-3 rounded-xl border-2 border-indigo-600 text-indigo-600 font-semibold text-center hover:bg-indigo-50 transition-colors">Solicitar demonstração</a>
            </div>
          </div>
        </div>
      </section>

      {/* ========== 9. PROVA SOCIAL ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-12">O que dizem gestores escolares</h2>
          <div className="grid sm:grid-cols-2 gap-6">
            {[
              { text: 'O DRM School facilitou muito a organização da nossa escola. Tudo em um só lugar.', author: 'Maria S., coordenadora' },
              { text: 'A gestão das turmas ficou muito mais simples. Recomendo para institutos de formação.', author: 'Carlos R., diretor' },
              { text: 'Interface clara e suporte rápido. Nossos alunos adoram o portal.', author: 'Ana P., secretária' },
              { text: 'Implementamos em poucos dias. O painel de indicadores é muito útil.', author: 'João M., gestor' },
            ].map((d, i) => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <p className="text-slate-700 italic mb-4">"{d.text}"</p>
                <p className="text-sm text-slate-500">— {d.author}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== 10. DEMONSTRAÇÃO ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4">Demonstração do sistema</h2>
          <p className="text-slate-600 mb-8">Teste o DRM School e veja na prática como simplificar a gestão da sua instituição.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <a href={getLoginPath()} className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 transition-colors">
              Ver demonstração do sistema
            </a>
            <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl border-2 border-indigo-600 text-indigo-600 font-semibold hover:bg-indigo-50 transition-colors">
              Solicitar acesso de teste
            </a>
          </div>
          <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-slate-50 p-8">
            <p className="text-slate-500 text-sm mb-4 text-center">Simulação do painel administrativo</p>
            <div className="max-w-xl mx-auto scale-90 origin-center">
              <DashboardMockup />
            </div>
          </div>
        </div>
      </section>

      {/* ========== 11. CTA FINAL ========== */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-indigo-600 to-violet-700 text-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Transforme a gestão da sua escola</h2>
          <p className="text-indigo-100 mb-8 text-lg">
            Modernize a organização da sua instituição com uma plataforma simples, inteligente e acessível.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white text-indigo-600 font-semibold hover:bg-indigo-50 transition-colors">
              Solicitar demonstração
            </a>
            <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-emerald-500 text-white font-semibold hover:bg-emerald-400 transition-colors">
              Falar no WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* ========== 12. RODAPÉ ========== */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 bg-slate-900 text-slate-300">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <p className="text-white font-bold text-lg">DRM School</p>
              <p className="text-slate-400 text-sm">Gestão Escolar Inteligente</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-8">
              <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-emerald-400 hover:text-emerald-300">
                WhatsApp
              </a>
              <a href={`mailto:${EMAIL_CONTATO}`} className="hover:text-white transition-colors">Email</a>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-slate-700 text-center text-slate-500 text-sm">
            © {new Date().getFullYear()} DRM School. Todos os direitos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}
