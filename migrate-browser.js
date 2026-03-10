// Migração simplificada para executar no console do navegador
// Cole todo este código no console e execute

async function migrateToSupabase() {
    console.log('🚀 Iniciando migração dos dados para Supabase...');
    
    // Configuração do cliente Supabase
    const { createClient } = window.supabase || await import('https://cdn.skypack.dev/@supabase/supabase-js');
    
    const supabaseUrl = 'https://dtxiatftsktkxkkfvluy.supabase.co';
    const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU0NDkzOTksImV4cCI6MjA3MTAyNTM5OX0.-0P0WbeX6gHU1VGCEAIdZewuiOggHaJNQ3lmcd0DEc0';
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    try {
        // 1. Migrar Cursos
        console.log('📚 Migrando cursos...');
        const localCourses = JSON.parse(localStorage.getItem('courses') || '[]');
        const migratedCourses = [];
        
        for (const course of localCourses) {
            const { data, error } = await supabase
                .from('courses')
                .insert({
                    name: course.name,
                    description: course.description,
                    duration: course.duration,
                    status: course.status === 'ativo' ? 'active' : 'inactive'
                })
                .select()
                .single();
            
            if (error) {
                console.error('Erro ao migrar curso:', course.name, error);
                continue;
            }
            
            migratedCourses.push({ old: course, new: data });
            console.log(`✅ Curso migrado: ${course.name}`);
        }

        // 2. Migrar Disciplinas
        console.log('📖 Migrando disciplinas...');
        const localDisciplinas = JSON.parse(localStorage.getItem('disciplinas') || '[]');
        const migratedDisciplinas = [];
        
        for (const disciplina of localDisciplinas) {
            const courseMapping = migratedCourses.find(c => c.old.id === disciplina.courseId);
            
            const { data, error } = await supabase
                .from('disciplinas')
                .insert({
                    name: disciplina.name,
                    description: disciplina.description,
                    course_id: courseMapping?.new.id || null,
                    hours: disciplina.hours,
                    semester: disciplina.semester,
                    status: disciplina.status === 'ativa' ? 'active' : 'inactive'
                })
                .select()
                .single();
            
            if (error) {
                console.error('Erro ao migrar disciplina:', disciplina.name, error);
                continue;
            }
            
            migratedDisciplinas.push({ old: disciplina, new: data });
            console.log(`✅ Disciplina migrada: ${disciplina.name}`);
        }

        // 3. Migrar Professores
        console.log('👨‍🏫 Migrando professores...');
        const localTeachers = JSON.parse(localStorage.getItem('teachers') || '[]');
        const migratedTeachers = [];
        
        for (const teacher of localTeachers) {
            // Primeiro criar o usuário
            const { data: newUser, error: userError } = await supabase
                .from('users')
                .insert({
                    email: teacher.email,
                    name: teacher.name,
                    role: 'teacher',
                    status: teacher.status === 'ativo' ? 'active' : 'inactive'
                })
                .select()
                .single();

            if (userError) {
                console.error('Erro ao criar usuário professor:', teacher.name, userError);
                continue;
            }

            // Depois criar o professor
            const { data: newTeacher, error: teacherError } = await supabase
                .from('teachers')
                .insert({
                    user_id: newUser.id,
                    name: teacher.name,
                    email: teacher.email,
                    phone: teacher.phone,
                    specialties: teacher.specialties || [],
                    status: teacher.status === 'ativo' ? 'active' : 'inactive'
                })
                .select()
                .single();

            if (teacherError) {
                console.error('Erro ao migrar professor:', teacher.name, teacherError);
                continue;
            }
            
            migratedTeachers.push({ old: teacher, new: newTeacher, user: newUser });
            console.log(`✅ Professor migrado: ${teacher.name}`);
        }

        // 4. Migrar Turmas
        console.log('🎓 Migrando turmas...');
        const localTurmas = JSON.parse(localStorage.getItem('turmas') || '[]');
        const migratedTurmas = [];
        
        for (const turma of localTurmas) {
            const courseMapping = migratedCourses.find(c => c.old.id === turma.courseId);
            const disciplinaMapping = migratedDisciplinas.find(d => d.old.id === turma.disciplinaId);
            const teacherMapping = migratedTeachers.find(t => t.old.id === turma.teacherId);
            
            const { data, error } = await supabase
                .from('turmas')
                .insert({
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
                })
                .select()
                .single();
            
            if (error) {
                console.error('Erro ao migrar turma:', turma.name, error);
                continue;
            }
            
            migratedTurmas.push({ old: turma, new: data });
            console.log(`✅ Turma migrada: ${turma.name}`);
        }

        // 5. Migrar Questões de Prova
        console.log('❓ Migrando questões de prova...');
        const localQuestions = JSON.parse(localStorage.getItem('exam_questions') || '[]');
        
        for (const question of localQuestions) {
            const disciplinaMapping = migratedDisciplinas.find(d => d.old.id === question.disciplinaId);
            
            if (!disciplinaMapping) {
                console.warn('Disciplina não encontrada para questão:', question);
                continue;
            }
            
            const { error } = await supabase
                .from('exam_questions')
                .insert({
                    disciplina_id: disciplinaMapping.new.id,
                    question: question.question,
                    options: question.options,
                    correct_answer: question.correctAnswer,
                    difficulty: question.difficulty || 'medium'
                });
            
            if (error) {
                console.error('Erro ao migrar questão:', error);
                continue;
            }
            
            console.log(`✅ Questão migrada para: ${disciplinaMapping.new.name}`);
        }

        // 6. Migrar Provas por Turma
        console.log('📝 Migrando provas por turma...');
        const localTurmaExams = JSON.parse(localStorage.getItem('turma_exams') || '[]');
        
        for (const exam of localTurmaExams) {
            const disciplinaMapping = migratedDisciplinas.find(d => d.old.id === exam.disciplinaId);
            const turmaMapping = migratedTurmas.find(t => t.old.id === exam.turmaId);
            
            if (!disciplinaMapping || !turmaMapping) {
                console.warn('Disciplina ou turma não encontrada para prova:', exam);
                continue;
            }
            
            const { error } = await supabase
                .from('turma_exams')
                .insert({
                    title: exam.title,
                    description: exam.description,
                    disciplina_id: disciplinaMapping.new.id,
                    turma_id: turmaMapping.new.id,
                    total_questions: exam.totalQuestions,
                    duration_minutes: exam.durationMinutes,
                    available_from: new Date(exam.availableFrom).toISOString(),
                    available_until: new Date(exam.availableUntil).toISOString(),
                    max_attempts: exam.maxAttempts,
                    passing_score: exam.passingScore,
                    is_active: exam.isActive
                });
            
            if (error) {
                console.error('Erro ao migrar prova:', exam.title, error);
                continue;
            }
            
            console.log(`✅ Prova migrada: ${exam.title}`);
        }

        console.log('🎉 Migração concluída com sucesso!');
        console.log('📊 Resumo:');
        console.log(`- Cursos: ${migratedCourses.length}`);
        console.log(`- Disciplinas: ${migratedDisciplinas.length}`);
        console.log(`- Professores: ${migratedTeachers.length}`);
        console.log(`- Turmas: ${migratedTurmas.length}`);
        console.log(`- Questões: ${localQuestions.length}`);
        console.log(`- Provas: ${localTurmaExams.length}`);

        // Salvar mapeamento
        const migrationMapping = {
            courses: migratedCourses,
            disciplinas: migratedDisciplinas,
            teachers: migratedTeachers,
            turmas: migratedTurmas,
            timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('migration_mapping', JSON.stringify(migrationMapping));
        console.log('💾 Mapeamento salvo como "migration_mapping"');

    } catch (error) {
        console.error('❌ Erro durante a migração:', error);
    }
}

// Executar a migração
migrateToSupabase();
