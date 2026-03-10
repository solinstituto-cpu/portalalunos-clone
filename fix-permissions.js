// Script para adicionar permissões de exclusão rapidamente

const fs = require('fs');
const path = require('path');

const modules = [
  {
    file: 'src/staff/Turmas.tsx',
    permission: 'delete_classes',
    variableName: 'canDeleteClasses'
  },
  {
    file: 'src/staff/Salas.tsx', 
    permission: 'delete_rooms',
    variableName: 'canDeleteRooms'
  },
  {
    file: 'src/staff/Materiais.tsx',
    permission: 'delete_materials', 
    variableName: 'canDeleteMaterials'
  },
  {
    file: 'src/staff/Provas.tsx',
    permission: 'delete_exams',
    variableName: 'canDeleteExams'
  }
];

modules.forEach(module => {
  const filePath = path.join(__dirname, module.file);
  
  if (!fs.existsSync(filePath)) {
    console.log(`Arquivo não encontrado: ${module.file}`);
    return;
  }
  
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Adicionar import se não existir
  if (!content.includes('currentUserHasPermission')) {
    content = content.replace(
      /} from '\.\.\/lib\/storage';/, 
      `, currentUserHasPermission } from '../lib/storage';`
    );
  }
  
  // Adicionar variável de permissão se não existir
  if (!content.includes(module.variableName)) {
    // Procurar por uma função próxima para adicionar depois
    const match = content.match(/(const handle\w+ = \([^}]+\};)/);
    if (match) {
      content = content.replace(
        match[0],
        match[0] + `\n\n  const ${module.variableName} = currentUserHasPermission('${module.permission}');`
      );
    }
  }
  
  // Procurar por botões de exclusão e adicionar verificação
  if (content.includes('Excluir') && !content.includes(`{${module.variableName} &&`)) {
    content = content.replace(
      /(<button[^>]*onClick[^>]*>[^<]*Excluir[^<]*<\/button>)/g,
      `{${module.variableName} && (\n                          $1\n                        )}`
    );
  }
  
  fs.writeFileSync(filePath, content);
  console.log(`Atualizado: ${module.file}`);
});

console.log('Permissões aplicadas com sucesso!');
