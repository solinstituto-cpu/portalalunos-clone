import { supabase } from '../../lib/supabase';

export type RecadoAudience = 'teacher' | 'student';

// Tipos de destinatário expandidos
export type RecadoTargetType = 
  | 'all_students'      // Todos os alunos
  | 'all_teachers'      // Todos os professores
  | 'turma'             // Alunos de turmas específicas
  | 'curso'             // Alunos de cursos específicos
  | 'disciplina'        // Alunos de disciplinas específicas
  | 'user'              // Usuários específicos (alunos ou professores)
  | 'teacher_disciplina' // Professores de disciplinas específicas
  | 'teacher_curso';     // Professores de cursos específicos

export interface SchoolRecado {
  id: string;
  audience: RecadoAudience;
  title: string;
  body: string;
  created_at: string;
  created_by: string | null;
  valid_until?: string | null;
  attachment_url?: string | null;
  attachment_name?: string | null;
  // Novos campos para destinatários específicos
  target_type?: RecadoTargetType | null;
  target_ids?: string[] | null;
}

// Interface para status de leitura
export interface RecadoReadStatus {
  recado_id: string;
  user_id: string;
  user_name: string;
  user_email?: string;
  user_role?: string;
  is_read: boolean;
  first_read_at: string | null;
  read_at: string | null;
}

// Interface para resumo de leituras
export interface RecadoReadSummary {
  total_recipients: number;
  total_read: number;
  total_unread: number;
  readers: RecadoReadStatus[];
}

/** Colunas leves para listagem (sem attachment_url, que pode ser base64 enorme). */
const RECADOS_LIST_COLUMNS = 'id, audience, title, body, created_at, created_by, valid_until, attachment_name, target_type, target_ids';

/** Lista recados visíveis (não expirados) para o público. Não traz attachment_url para evitar falha com anexos grandes. */
export async function getRecados(audience: RecadoAudience): Promise<SchoolRecado[]> {
  const { data, error } = await supabase
    .from('school_recados')
    .select(RECADOS_LIST_COLUMNS)
    .eq('audience', audience)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Erro ao buscar recados:', error);
    return [];
  }
  const list = (data || []) as SchoolRecado[];
  const now = new Date();
  const filtered = list.filter((r) => {
    if (!r.valid_until) return true;
    const until = new Date(r.valid_until);
    const valid = until >= now;
    if (!valid) console.debug('[Recados] Recado fora da validade (valid_until já passou):', r.id, r.title, r.valid_until);
    return valid;
  });
  if (list.length !== filtered.length) console.debug('[Recados] Do banco:', list.length, '| Visíveis (após valid_until):', filtered.length);
  return filtered;
}

/** Retorna a URL do anexo de um recado (para abrir ao clicar). Usar só quando attachment_name existir. */
export async function getRecadoAttachmentUrl(recadoId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('school_recados')
    .select('attachment_url')
    .eq('id', recadoId)
    .single();
  if (error || !data?.attachment_url) return null;
  return data.attachment_url as string;
}

/** Retorna os IDs dos recados que o usuário já leu (para exibir Lido/Não lido). */
export async function getRecadosReadIds(userId: string, recadoIds: string[]): Promise<Set<string>> {
  if (recadoIds.length === 0) return new Set();
  const { data, error } = await supabase
    .from('recado_reads')
    .select('recado_id')
    .eq('user_id', userId)
    .in('recado_id', recadoIds);
  if (error) return new Set();
  return new Set((data || []).map((r: { recado_id: string }) => r.recado_id));
}

/** Conta total de recados (para gestão). Não filtra por valid_until. */
export async function getRecadosCount(audience: RecadoAudience): Promise<number> {
  const { count, error } = await supabase
    .from('school_recados')
    .select('*', { count: 'exact', head: true })
    .eq('audience', audience);
  if (error) {
    console.error('Erro ao contar recados:', error);
    return 0;
  }
  return count ?? 0;
}

/**
 * Conta recados não lidos pelo usuário (badge do menu / sino).
 * Usa a mesma regra de visibilidade que a lista do portal (`getRecadosForUser`): só conta recados
 * destinados a esse aluno/professor (turma, curso, disciplina, usuário específico ou “todos”).
 */
export async function getRecadosUnreadCount(audience: RecadoAudience, userId: string): Promise<number> {
  const role = audience === 'teacher' ? 'teacher' : 'student';
  const recados = await getRecadosForUser(userId, role);
  if (recados.length === 0) return 0;
  const readIds = await getRecadosReadIds(userId, recados.map((r) => r.id));
  return recados.filter((r) => !readIds.has(r.id)).length;
}

/** Marca um recado como lido pelo usuário. */
export async function markRecadoAsRead(recadoId: string, userId: string): Promise<void> {
  await supabase.from('recado_reads').upsert(
    { recado_id: recadoId, user_id: userId, read_at: new Date().toISOString() },
    { onConflict: 'recado_id,user_id' }
  );
}

/** Marca todos os recados da lista como lidos pelo usuário. */
export async function markAllRecadosAsRead(recados: SchoolRecado[], userId: string): Promise<void> {
  for (const r of recados) {
    await markRecadoAsRead(r.id, userId);
  }
}

/** Lista todos os recados (gestão), sem filtrar por valid_until. Não traz attachment_url. */
export async function getAllRecados(): Promise<SchoolRecado[]> {
  const { data, error } = await supabase
    .from('school_recados')
    .select(RECADOS_LIST_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Erro ao buscar recados:', error);
    return [];
  }
  return (data || []) as SchoolRecado[];
}

/** Busca um recado completo para edição (inclui `attachment_url`; pode ser pesado se for base64 grande). */
export async function getRecadoForEdit(id: string): Promise<SchoolRecado | null> {
  const { data, error } = await supabase
    .from('school_recados')
    .select(
      'id, audience, title, body, created_at, created_by, valid_until, attachment_url, attachment_name, target_type, target_ids'
    )
    .eq('id', id)
    .single();
  if (error || !data) {
    console.error('Erro ao buscar recado para edição:', error);
    return null;
  }
  return data as SchoolRecado;
}

export async function updateRecado(
  id: string,
  payload: {
    audience: RecadoAudience;
    title: string;
    body: string;
    valid_until?: string | null;
    target_type?: RecadoTargetType | null;
    target_ids?: string[] | null;
    /** Se false, não altera `attachment_url` / `attachment_name` no banco. */
    patchAttachment: boolean;
    attachment_url?: string | null;
    attachment_name?: string | null;
  }
): Promise<SchoolRecado | null> {
  const row: Record<string, unknown> = {
    audience: payload.audience,
    title: payload.title.trim(),
    body: payload.body.trim(),
    valid_until: payload.valid_until || null,
    target_type: payload.target_type || (payload.audience === 'teacher' ? 'all_teachers' : 'all_students'),
    target_ids: payload.target_ids || [],
  };
  if (payload.patchAttachment) {
    row.attachment_url = payload.attachment_url ?? null;
    row.attachment_name = payload.attachment_name ?? null;
  }
  const { data, error } = await supabase
    .from('school_recados')
    .update(row)
    .eq('id', id)
    .select(RECADOS_LIST_COLUMNS)
    .single();
  if (error) {
    console.error('Erro ao atualizar recado:', error);
    throw new Error(error.message || 'Falha ao atualizar recado no banco.');
  }
  return data as SchoolRecado;
}

export async function createRecado(payload: {
  audience: RecadoAudience;
  title: string;
  body: string;
  created_by?: string | null;
  valid_until?: string | null;
  attachment_url?: string | null;
  attachment_name?: string | null;
  target_type?: RecadoTargetType | null;
  target_ids?: string[] | null;
}): Promise<SchoolRecado | null> {
  const { data, error } = await supabase
    .from('school_recados')
    .insert({
      audience: payload.audience,
      title: payload.title.trim(),
      body: payload.body.trim(),
      created_by: payload.created_by || null,
      valid_until: payload.valid_until || null,
      attachment_url: payload.attachment_url || null,
      attachment_name: payload.attachment_name || null,
      target_type: payload.target_type || (payload.audience === 'teacher' ? 'all_teachers' : 'all_students'),
      target_ids: payload.target_ids || [],
    })
    .select()
    .single();
  if (error) {
    console.error('Erro ao criar recado:', error);
    throw new Error(error.message || 'Falha ao criar recado no banco.');
  }
  return data as SchoolRecado;
}

export async function deleteRecado(id: string): Promise<boolean> {
  const { error } = await supabase.from('school_recados').delete().eq('id', id);
  if (error) {
    console.error('Erro ao excluir recado:', error);
    return false;
  }
  return true;
}

// =============================================
// FUNÇÕES PARA RASTREAMENTO DE LEITURAS
// =============================================

/** Buscar status de leitura de um recado (quem leu, quem não leu). */
export async function getRecadoReadStatus(recadoId: string): Promise<RecadoReadSummary> {
  // 1. Buscar o recado para saber os destinatários
  const { data: recado } = await supabase
    .from('school_recados')
    .select('*')
    .eq('id', recadoId)
    .single();
  
  if (!recado) {
    return { total_recipients: 0, total_read: 0, total_unread: 0, readers: [] };
  }
  
  // 2. Determinar quem são os destinatários
  let recipientIds: string[] = [];
  const targetType = recado.target_type || (recado.audience === 'teacher' ? 'all_teachers' : 'all_students');
  const targetIds = recado.target_ids || [];
  
  if (targetType === 'all_students') {
    const { data: students } = await supabase.from('users').select('id, name, email, role').eq('role', 'student');
    recipientIds = (students || []).map((s: { id: string }) => s.id);
  } else if (targetType === 'all_teachers') {
    const { data: teachers } = await supabase.from('users').select('id, name, email, role').eq('role', 'teacher');
    recipientIds = (teachers || []).map((t: { id: string }) => t.id);
  } else if (targetType === 'user' && targetIds.length > 0) {
    recipientIds = targetIds;
  } else if (targetType === 'turma' && targetIds.length > 0) {
    // Alunos matriculados nas turmas
    const { data: enrollments } = await supabase.from('student_enrollments').select('user_id, student_id').in('turma_id', targetIds);
    const userIds = (enrollments || []).map((e: { user_id?: string; student_id?: string }) => e.user_id || e.student_id).filter(Boolean) as string[];
    recipientIds = [...new Set(userIds)];
  } else if (targetType === 'curso' && targetIds.length > 0) {
    // Alunos matriculados nos cursos
    const { data: enrollments } = await supabase.from('student_enrollments').select('user_id, student_id').in('course_id', targetIds);
    const userIds = (enrollments || []).map((e: { user_id?: string; student_id?: string }) => e.user_id || e.student_id).filter(Boolean) as string[];
    recipientIds = [...new Set(userIds)];
  } else if (targetType === 'disciplina' && targetIds.length > 0) {
    // Alunos de turmas que têm essas disciplinas
    const { data: turmas } = await supabase.from('turmas').select('id, disciplina_ids');
    const turmaIds = (turmas || []).filter((t: { disciplina_ids?: string[] }) => 
      t.disciplina_ids?.some((dId: string) => targetIds.includes(dId))
    ).map((t: { id: string }) => t.id);
    if (turmaIds.length > 0) {
      const { data: enrollments } = await supabase.from('student_enrollments').select('user_id, student_id').in('turma_id', turmaIds);
      const userIds = (enrollments || []).map((e: { user_id?: string; student_id?: string }) => e.user_id || e.student_id).filter(Boolean) as string[];
      recipientIds = [...new Set(userIds)];
    }
  } else if (targetType === 'teacher_disciplina' && targetIds.length > 0) {
    // Professores que lecionam essas disciplinas
    const { data: teachers } = await supabase.from('teachers').select('user_id, disciplina_ids');
    const userIds = (teachers || []).filter((t: { disciplina_ids?: string[] }) => 
      t.disciplina_ids?.some((dId: string) => targetIds.includes(dId))
    ).map((t: { user_id: string }) => t.user_id).filter(Boolean);
    recipientIds = [...new Set(userIds)];
  } else if (targetType === 'teacher_curso' && targetIds.length > 0) {
    // Professores de turmas desses cursos
    const { data: turmas } = await supabase.from('turmas').select('id, teacher_id').in('course_id', targetIds);
    const teacherIds = (turmas || []).map((t: { teacher_id?: string }) => t.teacher_id).filter(Boolean) as string[];
    recipientIds = [...new Set(teacherIds)];
  }
  
  // 3. Buscar dados dos usuários destinatários
  const { data: users } = await supabase
    .from('users')
    .select('id, name, email, role')
    .in('id', recipientIds.length > 0 ? recipientIds : ['00000000-0000-0000-0000-000000000000']);
  
  // 4. Buscar registros de leitura
  const { data: reads } = await supabase
    .from('recado_reads')
    .select('*')
    .eq('recado_id', recadoId);
  
  const readsMap = new Map<string, { is_read: boolean; first_read_at: string | null; read_at: string | null }>();
  for (const r of reads || []) {
    readsMap.set(r.user_id, {
      is_read: r.is_read !== false,
      first_read_at: r.first_read_at || r.read_at,
      read_at: r.read_at,
    });
  }
  
  // 5. Montar lista de status
  const readers: RecadoReadStatus[] = (users || []).map((u: { id: string; name: string; email?: string; role?: string }) => {
    const readInfo = readsMap.get(u.id);
    return {
      recado_id: recadoId,
      user_id: u.id,
      user_name: u.name,
      user_email: u.email,
      user_role: u.role,
      is_read: readInfo?.is_read ?? false,
      first_read_at: readInfo?.first_read_at || null,
      read_at: readInfo?.read_at || null,
    };
  });
  
  // Ordenar: lidos primeiro, depois por nome
  readers.sort((a, b) => {
    if (a.is_read !== b.is_read) return a.is_read ? -1 : 1;
    return a.user_name.localeCompare(b.user_name);
  });
  
  const totalRead = readers.filter(r => r.is_read).length;
  
  return {
    total_recipients: readers.length,
    total_read: totalRead,
    total_unread: readers.length - totalRead,
    readers,
  };
}

/** Buscar recados destinados a um usuário específico (inclui critérios de turma, curso, etc). */
export async function getRecadosForUser(userId: string, userRole: 'student' | 'teacher'): Promise<SchoolRecado[]> {
  const audience: RecadoAudience = userRole === 'teacher' ? 'teacher' : 'student';
  // Só recados do público correto (evita misturar e reduz volume)
  const { data: allRecados, error } = await supabase
    .from('school_recados')
    .select(RECADOS_LIST_COLUMNS)
    .eq('audience', audience)
    .order('created_at', { ascending: false });
  
  if (error || !allRecados) {
    console.error('Erro ao buscar recados:', error);
    return [];
  }
  
  // Filtrar por validade
  const now = new Date();
  const validRecados = allRecados.filter((r: SchoolRecado) => {
    if (!r.valid_until) return true;
    return new Date(r.valid_until) >= now;
  });
  
  // Buscar dados do usuário para filtrar
  const { data: userData } = await supabase
    .from('users')
    .select('id, course_id, turma_id, enrolled_disciplinas')
    .eq('id', userId)
    .single();
  
  // Buscar matrículas do aluno
  const { data: enrollments } = await supabase
    .from('student_enrollments')
    .select('course_id, turma_id, disciplina_ids')
    .or(`user_id.eq.${userId},student_id.eq.${userId}`);
  
  const userTurmaIds = new Set<string>();
  const userCourseIds = new Set<string>();
  const userDisciplinaIds = new Set<string>();
  
  if (userData?.turma_id) userTurmaIds.add(userData.turma_id);
  if (userData?.course_id) userCourseIds.add(userData.course_id);
  if (userData?.enrolled_disciplinas) {
    for (const d of userData.enrolled_disciplinas) userDisciplinaIds.add(d);
  }
  
  for (const e of enrollments || []) {
    if (e.turma_id) userTurmaIds.add(e.turma_id);
    if (e.course_id) userCourseIds.add(e.course_id);
    if (e.disciplina_ids) {
      for (const d of e.disciplina_ids) userDisciplinaIds.add(d);
    }
  }
  
  // Se for professor, buscar disciplinas que leciona
  let teacherDisciplinaIds = new Set<string>();
  let teacherCourseIds = new Set<string>();
  if (userRole === 'teacher') {
    const { data: teacher } = await supabase
      .from('teachers')
      .select('disciplina_ids')
      .eq('user_id', userId)
      .single();
    if (teacher?.disciplina_ids) {
      for (const d of teacher.disciplina_ids) teacherDisciplinaIds.add(d);
    }
    // Cursos das turmas que o professor dá aula
    const { data: turmas } = await supabase
      .from('turmas')
      .select('course_id')
      .eq('teacher_id', userId);
    for (const t of turmas || []) {
      if (t.course_id) teacherCourseIds.add(t.course_id);
    }
  }
  
  // Filtrar recados por destinatário
  const filtered = validRecados.filter((r: SchoolRecado) => {
    const targetType = r.target_type || (r.audience === 'teacher' ? 'all_teachers' : 'all_students');
    const targetIds = r.target_ids || [];
    
    // Recados para todos
    if (targetType === 'all_students' && userRole === 'student') return true;
    if (targetType === 'all_teachers' && userRole === 'teacher') return true;
    
    // Recados para usuários específicos
    if (targetType === 'user' && targetIds.includes(userId)) return true;
    
    // Recados por turma (para alunos)
    if (targetType === 'turma' && userRole === 'student') {
      return targetIds.some(tid => userTurmaIds.has(tid));
    }
    
    // Recados por curso (para alunos)
    if (targetType === 'curso' && userRole === 'student') {
      return targetIds.some(cid => userCourseIds.has(cid));
    }
    
    // Recados por disciplina (para alunos)
    if (targetType === 'disciplina' && userRole === 'student') {
      return targetIds.some(did => userDisciplinaIds.has(did));
    }
    
    // Recados para professores de disciplinas
    if (targetType === 'teacher_disciplina' && userRole === 'teacher') {
      return targetIds.some(did => teacherDisciplinaIds.has(did));
    }
    
    // Recados para professores de cursos
    if (targetType === 'teacher_curso' && userRole === 'teacher') {
      return targetIds.some(cid => teacherCourseIds.has(cid));
    }
    
    // Compatibilidade com recados antigos (audience)
    if (!r.target_type && r.audience === userRole) return true;
    
    return false;
  });
  
  return filtered;
}

/** Marcar como lido com registro de primeira leitura. */
export async function markRecadoAsReadAdvanced(recadoId: string, userId: string): Promise<void> {
  // Verificar se já existe registro
  const { data: existing } = await supabase
    .from('recado_reads')
    .select('id, first_read_at')
    .eq('recado_id', recadoId)
    .eq('user_id', userId)
    .single();
  
  if (existing) {
    // Atualizar apenas is_read e read_at
    await supabase
      .from('recado_reads')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', existing.id);
  } else {
    // Criar novo registro com first_read_at
    const now = new Date().toISOString();
    await supabase.from('recado_reads').insert({
      recado_id: recadoId,
      user_id: userId,
      read_at: now,
      first_read_at: now,
      is_read: true,
    });
  }
}

/** Marcar como não lido (mantém first_read_at). */
export async function markRecadoAsUnread(recadoId: string, userId: string): Promise<void> {
  await supabase
    .from('recado_reads')
    .update({ is_read: false })
    .eq('recado_id', recadoId)
    .eq('user_id', userId);
}

/** Obter label legível para o tipo de destinatário. */
export function getTargetTypeLabel(targetType: RecadoTargetType | null | undefined): string {
  const labels: Record<RecadoTargetType, string> = {
    all_students: 'Todos os alunos',
    all_teachers: 'Todos os professores',
    turma: 'Turma(s) específica(s)',
    curso: 'Curso(s) específico(s)',
    disciplina: 'Disciplina(s) específica(s)',
    user: 'Usuário(s) específico(s)',
    teacher_disciplina: 'Professores de disciplina(s)',
    teacher_curso: 'Professores de curso(s)',
  };
  return labels[targetType || 'all_students'] || 'Desconhecido';
}