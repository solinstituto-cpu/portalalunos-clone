// Configuração Supabase em tempo de execução.
// Só define Supabase do Sol no domínio do Sol (HostGator). Em outros domínios (ex: Vercel)
// não define nada, para o app usar VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY do build.
(function () {
  var h = typeof window !== 'undefined' && window.location && window.location.hostname;
  if (h === 'solinstituto.com.br' || h === 'www.solinstituto.com.br') {
    window.__SUPABASE_URL__ = 'https://jfbduyvqrrtxymbjocdf.supabase.co';
    window.__SUPABASE_ANON_KEY__ = 'sb_publishable_SS3GMlLldIjUvyBykDrxUw_7vfj90pb';
    // Backend das rotas /api (Vercel/Node).
    // Aceita com ou sem /api no final.
    window.__API_BASE_URL__ = 'https://portalalunos.vercel.app';
  }
})();
