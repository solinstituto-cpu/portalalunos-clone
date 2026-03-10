// Script para inicializar dados de exemplo
import { initializeSampleData, createTestUsers } from './lib/storage';
import { createSamplePlanningData } from './features/planejamento/sampleData';

// Executar quando a página carregar
window.addEventListener('DOMContentLoaded', () => {
  // Sempre garantir usuários de teste
  createTestUsers();
  
  // Inicializar outros dados se necessário
  initializeSampleData();
  
  // Inicializar dados de planejamento
  setTimeout(() => {
    createSamplePlanningData();
  }, 200);
  
  console.log('✅ Dados de exemplo inicializados');
});

// Também executar imediatamente
createTestUsers();
initializeSampleData();

// Inicializar dados de planejamento após dados básicos
setTimeout(() => {
  createSamplePlanningData();
}, 300);

export {};
