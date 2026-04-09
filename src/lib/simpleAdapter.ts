// 🔧 Usa o mesmo cliente Supabase que o resto do app (supabase.ts) – uma única fonte de URL/chave
import { supabase } from './supabase';
import { sanitizeUserForStorage, safeSetItem } from './storage';
import { clearSession } from './authToken';
import { toCanonicalUserRole } from './roleNormalization';

// 🔐 LOGIN DIRETO COM SUPABASE
export async function loginUser(email: string, password: string) {
  console.log('🔐 Tentando login com:', email);
  
  try {
    // Buscar usuário na nossa tabela customizada
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .eq('password', password) // ⚠️ Em produção, use hash
      .eq('status', 'active')
      .single();
    
    if (error) {
      console.error('❌ Erro na busca:', error);
      return null;
    }
    
    if (data) {
      console.log('✅ Usuário encontrado:', data);
      
      // Registrar último login (não bloqueia o login se a coluna não existir)
      try {
        const { error: updateErr } = await supabase
          .from('users')
          .update({ last_login: new Date().toISOString() })
          .eq('id', data.id);
        if (updateErr) console.warn('Último login não atualizado (adicione coluna last_login?):', updateErr.message);
      } catch (_) { /* ignora */ }
      
      // Permissões: Supabase JSONB pode vir como array ou string
      const rawP = data.permissions;
      const permissions = rawP != null && Array.isArray(rawP) ? rawP : (typeof rawP === 'string' ? (() => { try { return JSON.parse(rawP); } catch { return []; } })() : []);
      const mappedRole = data.role === 'student' ? 'aluno' : data.role === 'teacher' ? 'professor' : data.role;
      const role = toCanonicalUserRole(String(mappedRole ?? ''));
      // Normalizar campos do Supabase para o formato esperado pelo app
      const normalizedUser = {
        ...data,
        courseId: data.course_id,
        courseIds: data.course_id ? [data.course_id] : [],
        turmaId: data.turma_id,
        materialsAccess: data.materials_access !== false,
        materialsBlockMessage: data.materials_block_message,
        photoUrl: data.photo_url,
        lastLogin: data.last_login,
        isActive: data.status === 'active',
        role,
        permissions
      };
      
      // Salvar no localStorage para manter sessão
      if (typeof window !== 'undefined') {
        const sanitized = sanitizeUserForStorage(normalizedUser as unknown as Record<string, unknown>);
        safeSetItem('currentUser', JSON.stringify(sanitized));
        safeSetItem('role', normalizedUser.role);
      }
      
      return normalizedUser;
    }
    
    return null;
  } catch (error) {
    console.error('❌ Erro geral no login:', error);
    return null;
  }
}

// 🚪 LOGOUT
export async function logoutUser() {
  if (typeof window !== 'undefined') {
    clearSession();
  }
}

// 👤 USUÁRIO ATUAL
export function getCurrentUser() {
  if (typeof window !== 'undefined') {
    const user = localStorage.getItem('currentUser');
    return user ? JSON.parse(user) : null;
  }
  return null;
}
