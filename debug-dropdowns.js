// Script para debugar dados carregados nos dropdowns
console.log('🔍 === DEBUG: DADOS DOS DROPDOWNS ===\n');

// Simular dados que devem estar no localStorage
function debugDropdownData() {
  console.log('📊 VERIFICANDO DADOS DO LOCALSTORAGE:');
  console.log('');
  
  // Simular leitura do localStorage
  console.log('// Execute isso no console do navegador para verificar:');
  console.log('');
  
  console.log('// 1. Verificar cursos:');
  console.log('const courses = JSON.parse(localStorage.getItem("school_courses") || "[]");');
  console.log('console.log("Cursos encontrados:", courses.length);');
  console.log('console.log("Estrutura do primeiro curso:", courses[0]);');
  console.log('courses.forEach((course, i) => console.log(`${i+1}. ${course.name} (${course.id})`));');
  console.log('');
  
  console.log('// 2. Verificar disciplinas:');
  console.log('const disciplinas = JSON.parse(localStorage.getItem("school_disciplinas") || "[]");');
  console.log('console.log("Disciplinas encontradas:", disciplinas.length);');
  console.log('console.log("Estrutura da primeira disciplina:", disciplinas[0]);');
  console.log('disciplinas.forEach((disc, i) => console.log(`${i+1}. ${disc.name} (${disc.id})`));');
  console.log('');
  
  console.log('// 3. Verificar turmas:');
  console.log('const turmas = JSON.parse(localStorage.getItem("school_turmas") || "[]");');
  console.log('console.log("Turmas encontradas:", turmas.length);');
  console.log('console.log("Estrutura da primeira turma:", turmas[0]);');
  console.log('turmas.forEach((turma, i) => console.log(`${i+1}. ${turma.name} (${turma.id})`));');
  console.log('');
  
  console.log('🔧 POSSÍVEIS PROBLEMAS E SOLUÇÕES:');
  console.log('');
  
  console.log('❌ PROBLEMA 1: Dados não existem');
  console.log('• Solução: Execute o script de inicialização que enviei antes');
  console.log('• Comando: Cole aqueles dados no console do navegador');
  console.log('');
  
  console.log('❌ PROBLEMA 2: Propriedades erradas');
  console.log('• Antes usava: course.nome, disciplina.nome, turma.nome');
  console.log('• Agora usa: course.name, disciplina.name, turma.name');
  console.log('• ✅ JÁ CORRIGIDO no código!');
  console.log('');
  
  console.log('❌ PROBLEMA 3: Dados não carregam no componente');
  console.log('• Verificar se getCourses(), getDisciplinas(), getTurmas() funcionam');
  console.log('• Verificar se useEffect está executando');
  console.log('');
  
  console.log('🎯 TESTE RÁPIDO - COLE NO CONSOLE:');
  console.log('');
  console.log('// Forçar dados se não existem:');
  console.log('if (!localStorage.getItem("school_courses")) {');
  console.log('  console.log("❌ Dados não encontrados! Criando...");');
  console.log('  ');
  console.log('  localStorage.setItem("school_courses", JSON.stringify([');
  console.log('    {id: "course_ads_fixed_id", name: "Análise e Desenvolvimento de Sistemas", status: "ativo"},');
  console.log('    {id: "course_adm_123", name: "Administração", status: "ativo"}');
  console.log('  ]));');
  console.log('  ');
  console.log('  localStorage.setItem("school_disciplinas", JSON.stringify([');
  console.log('    {id: "disc_prog_123", name: "Programação I", courseId: "course_ads_fixed_id"},');
  console.log('    {id: "disc_bd_123", name: "Banco de Dados", courseId: "course_ads_fixed_id"},');
  console.log('    {id: "disc_web_123", name: "Desenvolvimento Web", courseId: "course_ads_fixed_id"}');
  console.log('  ]));');
  console.log('  ');
  console.log('  localStorage.setItem("school_turmas", JSON.stringify([');
  console.log('    {id: "turma_a_fixed_id", name: "ADS 2024.1 - Turma A", courseId: "course_ads_fixed_id"},');
  console.log('    {id: "turma_b_fixed_id", name: "ADS 2024.1 - Turma B", courseId: "course_ads_fixed_id"}');
  console.log('  ]));');
  console.log('  ');
  console.log('  console.log("✅ Dados criados! Recarregando...");');
  console.log('  window.location.reload();');
  console.log('} else {');
  console.log('  console.log("✅ Dados existem! Verificando estrutura...");');
  console.log('  console.log("Cursos:", JSON.parse(localStorage.getItem("school_courses")));');
  console.log('  console.log("Disciplinas:", JSON.parse(localStorage.getItem("school_disciplinas")));');
  console.log('  console.log("Turmas:", JSON.parse(localStorage.getItem("school_turmas")));');
  console.log('}');
  console.log('');
  
  console.log('📋 CHECKLIST DE VERIFICAÇÃO:');
  console.log('□ Dados existem no localStorage');
  console.log('□ Propriedades usam .name (não .nome)');
  console.log('□ getCourses() retorna array com dados');
  console.log('□ getDisciplinas() retorna array com dados');
  console.log('□ getTurmas() retorna array com dados');
  console.log('□ useEffect executa e carrega dados');
  console.log('□ Dropdowns mostram opções');
  
  console.log('\n🚨 SE AINDA NÃO FUNCIONAR:');
  console.log('1. Abra F12 → Console');
  console.log('2. Cole o teste rápido acima');
  console.log('3. Recarregue a página');
  console.log('4. Vá em Usuários → Novo Usuário → Aluno');
  console.log('5. Dropdowns devem mostrar opções');
}

debugDropdownData();

console.log('\n📱 DADOS DE EXEMPLO PARA TESTE:');
console.log('Cursos esperados:');
console.log('1. Análise e Desenvolvimento de Sistemas');
console.log('2. Administração');
console.log('');
console.log('Disciplinas esperadas:');
console.log('1. Programação I');
console.log('2. Banco de Dados');
console.log('3. Desenvolvimento Web');
console.log('');
console.log('Turmas esperadas:');
console.log('1. ADS 2024.1 - Turma A');
console.log('2. ADS 2024.1 - Turma B');
