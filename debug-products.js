// Script para debug - execute no console do navegador

console.log('=== DEBUG PRODUTOS ===');

// Verificar localStorage atual
console.log('1. Dados antigos no localStorage:');
console.log('products (antigo):', localStorage.getItem('products'));
console.log('secretaria_products (novo):', localStorage.getItem('secretaria_products'));

// Limpar dados antigos se existirem
if (localStorage.getItem('products')) {
  console.log('2. Removendo dados antigos...');
  localStorage.removeItem('products');
  localStorage.removeItem('sales');
}

// Verificar dados do sistema de estoque
console.log('3. Dados no sistema de estoque:');
try {
  const estoque = JSON.parse(localStorage.getItem('secretaria_products') || '[]');
  console.log('Produtos no estoque:', estoque);
  
  const produtosAtivos = estoque.filter(p => p.isActive && p.stockQuantity > 0);
  console.log('Produtos ativos com estoque:', produtosAtivos);
} catch (e) {
  console.error('Erro ao ler dados do estoque:', e);
}

console.log('=== FIM DEBUG ===');

// Recarregar a página após limpeza
setTimeout(() => {
  console.log('Recarregando página...');
  location.reload();
}, 2000);
