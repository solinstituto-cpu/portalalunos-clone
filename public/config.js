// Configuração em tempo de execução (copiado para dist/ no build).
// HostGator Sol: API no Vercel; front em /portalsolalunos/
(function () {
  var h = typeof window !== 'undefined' && window.location && window.location.hostname;
  if (h === 'solinstituto.com.br' || h === 'www.solinstituto.com.br') {
    window.__SUPABASE_URL__ = 'https://jfbduyvqrrtxymbjocdf.supabase.co';
    window.__SUPABASE_ANON_KEY__ = 'sb_publishable_SS3GMlLldIjUvyBykDrxUw_7vfj90pb';
    window.__API_BASE_URL__ = 'https://portalalunos.vercel.app';
  }
})();
