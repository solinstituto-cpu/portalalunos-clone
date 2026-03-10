import { 
  createCourse, 
  createDisciplina, 
  createStudent, 
  createTeacher, 
  createTurma, 
  createUser,
  createMaterial,
  createTurmaExam,
  createExamQuestion
} from './database.js';
import type { UserInsert } from './database.js';

// Script para migrar dados do localStorage para o Supabase
// Execute este script no console do navegador ou como um utilitário Node.js

export async function migrateLocalStorageToSupabase() {
  console.log('🚀 Iniciando migração dos dados do localStorage para Supabase...');
  
  try {
    // 1. Migrar Cursos
    console.log('📚 Migrando cursos...');
    const localCourses = JSON.parse(localStorage.getItem('courses') || '[]');
    const migratedCourses = [];
    
    for (const course of localCourses) {
      const newCourse = await createCourse({
        name: course.name,
        description: course.description,
        duration: course.duration,
        status: course.status === 'ativo' ? 'active' : 'inactive'
      });
      migratedCourses.push({ old: course, new: newCourse });
      console.log(`✅ Curso migrado: ${course.name}`);
    }

    // 2. Migrar Disciplinas
    console.log('📖 Migrando disciplinas...');
    const localDisciplinas = JSON.parse(localStorage.getItem('disciplinas') || '[]');
    const migratedDisciplinas = [];
    
    for (const disciplina of localDisciplinas) {
      // Encontrar o novo ID do curso
      const courseMapping = migratedCourses.find(c => c.old.id === disciplina.courseId);
      
      const newDisciplina = await createDisciplina({
        name: disciplina.name,
        description: disciplina.description,
        course_id: courseMapping?.new.id || null,
        hours: disciplina.hours,
        semester: disciplina.semester,
        status: disciplina.status === 'ativa' ? 'active' : 'inactive'
      });
      migratedDisciplinas.push({ old: disciplina, new: newDisciplina });
      console.log(`✅ Disciplina migrada: ${disciplina.name}`);
    }

    // 3. Migrar Professores
    console.log('👨‍🏫 Migrando professores...');
    const localTeachers = JSON.parse(localStorage.getItem('teachers') || '[]');
    const migratedTeachers = [];
    
    for (const teacher of localTeachers) {
      // Primeiro criar o usuário
      const newUser = await createUser({
        email: teacher.email,
        name: teacher.name,
        password: 'temp123', // Senha temporária - deve ser alterada após migração
        role: 'teacher',
        status: teacher.status === 'ativo' ? 'active' : 'inactive'
      });

      // Depois criar o professor
      const newTeacher = await createTeacher({
        user_id: newUser.id,
        name: teacher.name,
        email: teacher.email,
        phone: teacher.phone,
        specialties: teacher.specialties || [],
        status: teacher.status === 'ativo' ? 'active' : 'inactive'
      });
      migratedTeachers.push({ old: teacher, new: newTeacher, user: newUser });
      console.log(`✅ Professor migrado: ${teacher.name}`);
    }

    // 4. Migrar Turmas
    console.log('🎓 Migrando turmas...');
    const localTurmas = JSON.parse(localStorage.getItem('turmas') || '[]');
    const migratedTurmas = [];
    
    for (const turma of localTurmas) {
      // Encontrar os novos IDs
      const courseMapping = migratedCourses.find(c => c.old.id === turma.courseId);
      const disciplinaMapping = migratedDisciplinas.find(d => d.old.id === turma.disciplinaId);
      const teacherMapping = migratedTeachers.find(t => t.old.id === turma.teacherId);
      
      const newTurma = await createTurma({
        name: turma.name,
        description: turma.description,
        course_id: courseMapping?.new.id || '',
        disciplina_id: disciplinaMapping?.new.id || '',
        teacher_id: teacherMapping?.new.id || null,
        start_date: new Date(turma.startDate).toISOString().split('T')[0],
        end_date: turma.endDate ? new Date(turma.endDate).toISOString().split('T')[0] : null,
        max_students: turma.maxStudents,
        schedule: turma.schedule,
        status: turma.status === 'ativa' ? 'active' : turma.status === 'finalizada' ? 'finished' : 'inactive'
      });
      migratedTurmas.push({ old: turma, new: newTurma });
      console.log(`✅ Turma migrada: ${turma.name}`);
    }

    // 5. Migrar Alunos
    console.log('👨‍🎓 Migrando alunos...');
    const localStudents = JSON.parse(localStorage.getItem('students') || '[]');
    const migratedStudents = [];
    
    for (const student of localStudents) {
      // Primeiro criar o usuário
      const newUser = await createUser({
        email: student.email,
        name: student.name,
        password: 'temp123', // Senha temporária - deve ser alterada após migração
        role: 'student',
        status: student.status === 'ativo' ? 'active' : 'inactive'
      } as UserInsert);

      // Encontrar nova turma
      const turmaMapping = migratedTurmas.find(t => t.old.id === student.turmaId);

      // Depois criar o aluno
      const newStudent = await createStudent({
        user_id: newUser.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        cpf: student.cpf,
        birth_date: student.birthDate ? new Date(student.birthDate).toISOString().split('T')[0] : null,
        address: student.address,
        turma_id: turmaMapping?.new.id || null,
        status: student.status === 'ativo' ? 'active' : 
                student.status === 'formado' ? 'graduated' : 
                student.status === 'desistente' ? 'dropped' : 'inactive',
        enrollment_date: new Date(student.enrollmentDate).toISOString().split('T')[0]
      });
      migratedStudents.push({ old: student, new: newStudent, user: newUser });
      console.log(`✅ Aluno migrado: ${student.name}`);
    }

    // 6. Migrar Materiais
    console.log('📁 Migrando materiais...');
    const localMaterials = JSON.parse(localStorage.getItem('materials') || '[]');
    
    for (const material of localMaterials) {
      // Encontrar os novos IDs
      const disciplinaMapping = migratedDisciplinas.find(d => d.old.id === material.disciplinaId);
      const courseMapping = migratedCourses.find(c => c.old.id === material.courseId);
      const turmaMapping = migratedTurmas.find(t => t.old.id === material.turmaId);
      
      await createMaterial({
        title: material.title,
        description: material.description,
        url: material.url,
        file_type: material.fileType,
        disciplina_id: disciplinaMapping?.new.id || null,
        course_id: courseMapping?.new.id || null,
        turma_id: turmaMapping?.new.id || null
      });
      console.log(`✅ Material migrado: ${material.title}`);
    }

    // 7. Migrar Provas por Turma
    console.log('📝 Migrando provas por turma...');
    const localTurmaExams = JSON.parse(localStorage.getItem('turma_exams') || '[]');
    const migratedExams = [];
    
    for (const exam of localTurmaExams) {
      // Encontrar os novos IDs
      const disciplinaMapping = migratedDisciplinas.find(d => d.old.id === exam.disciplinaId);
      const turmaMapping = migratedTurmas.find(t => t.old.id === exam.turmaId);
      
      const newExam = await createTurmaExam({
        title: exam.title,
        description: exam.description,
        disciplina_id: disciplinaMapping?.new.id || '',
        turma_id: turmaMapping?.new.id || '',
        total_questions: exam.totalQuestions,
        duration_minutes: exam.durationMinutes,
        available_from: new Date(exam.availableFrom).toISOString(),
        available_until: new Date(exam.availableUntil).toISOString(),
        max_attempts: exam.maxAttempts,
        passing_score: exam.passingScore,
        is_active: exam.isActive
      });
      migratedExams.push({ old: exam, new: newExam });
      console.log(`✅ Prova migrada: ${exam.title}`);
    }

    // 8. Migrar Questões de Prova
    console.log('❓ Migrando questões de prova...');
    const localQuestions = JSON.parse(localStorage.getItem('exam_questions') || '[]');
    
    for (const question of localQuestions) {
      // Encontrar o novo ID da disciplina
      const disciplinaMapping = migratedDisciplinas.find(d => d.old.id === question.disciplinaId);
      
      await createExamQuestion({
        disciplina_id: disciplinaMapping?.new.id || '',
        question: question.question,
        options: question.options,
        correct_answer: question.correctAnswer,
        difficulty: question.difficulty || 'medium'
      });
      console.log(`✅ Questão migrada para disciplina: ${disciplinaMapping?.new.name}`);
    }

    console.log('🎉 Migração concluída com sucesso!');
    console.log('📊 Resumo da migração:');
    console.log(`- Cursos: ${migratedCourses.length}`);
    console.log(`- Disciplinas: ${migratedDisciplinas.length}`);
    console.log(`- Professores: ${migratedTeachers.length}`);
    console.log(`- Turmas: ${migratedTurmas.length}`);
    console.log(`- Alunos: ${migratedStudents.length}`);
    console.log(`- Materiais: ${localMaterials.length}`);
    console.log(`- Provas: ${migratedExams.length}`);
    console.log(`- Questões: ${localQuestions.length}`);

    // Salvar mapeamento para referência
    const migrationMapping = {
      courses: migratedCourses,
      disciplinas: migratedDisciplinas,
      teachers: migratedTeachers,
      turmas: migratedTurmas,
      students: migratedStudents,
      exams: migratedExams,
      timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('migration_mapping', JSON.stringify(migrationMapping));
    console.log('💾 Mapeamento da migração salvo no localStorage como "migration_mapping"');

  } catch (error) {
    console.error('❌ Erro durante a migração:', error);
    throw error;
  }
}

// Função para limpar dados do localStorage após migração bem-sucedida
export function clearLocalStorageAfterMigration() {
  const keysToRemove = [
    'courses', 'disciplinas', 'teachers', 'turmas', 'students', 
    'materials', 'turma_exams', 'exam_questions', 'student_exam_attempts',
    'events', 'demo_populated'
  ];
  
  console.log('🧹 Limpando localStorage...');
  keysToRemove.forEach(key => {
    localStorage.removeItem(key);
    console.log(`🗑️ Removido: ${key}`);
  });
  console.log('✅ LocalStorage limpo!');
}

// Para uso no console do navegador:
// window.migrateLocalStorageToSupabase = migrateLocalStorageToSupabase;
// window.clearLocalStorageAfterMigration = clearLocalStorageAfterMigration;
