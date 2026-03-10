// Script para debugar e corrigir permissões
console.log('=== PERMISSIONS DEBUG ===');

// 1. Verificar estado atual
console.log('currentUser:', localStorage.getItem('currentUser'));
console.log('username:', localStorage.getItem('username'));
console.log('userRole:', localStorage.getItem('userRole'));

// 2. Forçar permissões para admin
const adminPermissions = [
  'users_manage',
  'courses_manage', 
  'students_manage',
  'teachers_manage',
  'schedule_manage',
  'materials_manage',
  'exams_manage',
  'rooms_manage',
  'reports_view',
  'financial_manage',
  'students_view',
  'schedule_view',
  'materials_view',
  'courses_view',
  'delete_rooms',
  'delete_movements',
  'delete_professionals',
  'delete_students',
  'delete_courses',
  'delete_disciplines', 
  'delete_classes',
  'delete_materials',
  'delete_exams',
  'student_preview'
];

// 3. Aplicar permissões
function fixAdminPermissions() {
  try {
    // Pegar usuários do localStorage
    const users = JSON.parse(localStorage.getItem('systemUsers') || '[]');
    console.log('Usuários encontrados:', users.length);
    
    // Encontrar usuário admin
    const adminUser = users.find(u => u.username === 'admin');
    if (adminUser) {
      console.log('Admin encontrado:', adminUser);
      
      // Atualizar permissões
      adminUser.permissions = adminPermissions;
      
      // Salvar de volta
      localStorage.setItem('systemUsers', JSON.stringify(users));
      localStorage.setItem('currentUser', JSON.stringify(adminUser));
      
      console.log('✅ Permissões aplicadas com sucesso!');
      console.log('Novas permissões:', adminUser.permissions);
      
      return true;
    } else {
      console.log('❌ Usuário admin não encontrado');
      return false;
    }
  } catch (error) {
    console.error('❌ Erro:', error);
    return false;
  }
}

// Executar
if (fixAdminPermissions()) {
  console.log('🔄 Recarregando página...');
  setTimeout(() => window.location.reload(), 1000);
}
