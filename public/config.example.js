// Configuração Supabase em tempo de execução (opcional).
// No Sol Instituto (HostGator): o config.js define a URL do Supabase do Sol apenas quando
// o hostname é solinstituto.com.br. Em outros domínios (ex: Vercel) não define nada,
// e o app usa VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (definidas no build / Vercel).
(function () {
  var h = typeof window !== 'undefined' && window.location && window.location.hostname;
  if (h === 'solinstituto.com.br' || h === 'www.solinstituto.com.br') {
    window.__SUPABASE_URL__ = 'https://jfbduyvqrrtxymbjocdf.supabase.co'; // Portal Sol Instituto
    window.__SUPABASE_ANON_KEY__ = 'sb_publishable_SS3GMlLldIjUvyBykDrxUw_7vfj90pb';
    // Backend das rotas /api (Vercel/Node). Aceita com ou sem /api no final.
    window.__API_BASE_URL__ = 'https://portalalunos.vercel.app';
  }
})();
