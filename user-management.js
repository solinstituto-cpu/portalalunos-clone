// 🎓 SISTEMA DE CADASTRO DE USUÁRIOS - SEMPRE COM EMAIL
// Execute no console do navegador após criar o admin

console.log('🎓 Funções para cadastrar usuários no sistema');

// Função para criar alunos
async function createStudent(name, email, course = 'Não definido') {
  const studentData = {
    id: 'student_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    email: email,
    name: name,
    role: 'student',
    password: 'student123', // Senha padrão para alunos
    status: 'active',
    course: course,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  
  return await createUser(studentData, 'Aluno');
}

// Função para criar professores
async function createTeacher(name, email, department = 'Geral') {
  const teacherData = {
    id: 'teacher_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    email: email,
    name: name,
    role: 'teacher',
    password: 'teacher123', // Senha padrão para professores
    status: 'active',
    department: department,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  
  return await createUser(teacherData, 'Professor');
}

// Função para criar staff (funcionários)
async function createStaff(name, email, department = 'Administrativo') {
  const staffData = {
    id: 'staff_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    email: email,
    name: name,
    role: 'staff',
    password: 'staff123', // Senha padrão para staff
    status: 'active',
    department: department,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  
  return await createUser(staffData, 'Funcionário');
}

// Função genérica para criar usuário
async function createUser(userData, userType) {
  try {
    const response = await fetch('https://dtxiatftsktkxkkfvluy.supabase.co/rest/v1/users', {
      method: 'POST',
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(userData)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log(`✅ ${userType} criado:`, result[0]);
      console.log(`📧 Login: ${userData.email}`);
      console.log(`🔑 Senha: ${userData.password}`);
      console.log(`👤 Role: ${userData.role}`);
      return result[0];
    } else {
      const error = await response.text();
      console.error(`❌ Erro ao criar ${userType}:`, error);
      return null;
    }
  } catch (error) {
    console.error(`❌ Erro geral ao criar ${userType}:`, error);
    return null;
  }
}

// Exemplos de uso:
console.log('\n📋 EXEMPLOS DE USO:');
console.log('createStudent("João Silva", "joao.silva@email.com", "Engenharia");');
console.log('createTeacher("Maria Santos", "maria.santos@escola.com", "Matemática");');
console.log('createStaff("Ana Costa", "ana.costa@escola.com", "Secretaria");');

console.log('\n✅ SISTEMA DE LOGIN CONFIGURADO:');
console.log('🔑 Login sempre com EMAIL');
console.log('🔒 Senhas padrão por tipo de usuário');
console.log('📧 Email é único para cada usuário');
console.log('👥 Roles: admin, teacher, student, staff');

// Função para listar usuários
async function listUsers() {
  try {
    const response = await fetch('https://dtxiatftsktkxkkfvluy.supabase.co/rest/v1/users?select=*', {
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY'
      }
    });
    
    if (response.ok) {
      const users = await response.json();
      console.log('👥 Usuários cadastrados:', users);
      users.forEach(user => {
        console.log(`📧 ${user.email} | 👤 ${user.role} | ✅ ${user.status}`);
      });
      return users;
    }
  } catch (error) {
    console.error('❌ Erro ao listar usuários:', error);
  }
}

console.log('\n🔍 Para ver todos os usuários: listUsers()');

// Disponibilizar as funções globalmente
window.createStudent = createStudent;
window.createTeacher = createTeacher;
window.createStaff = createStaff;
window.listUsers = listUsers;
