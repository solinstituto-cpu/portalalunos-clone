import { supabase } from './supabase';

export interface TutorialCategory {
  id: string;
  name: string;
  slug: string;
  order_index: number;
  created_at?: string;
}

export interface Tutorial {
  id: string;
  category_id: string;
  title: string;
  short_description: string | null;
  content: string;
  order_index: number;
  created_at?: string;
  updated_at?: string;
}

export interface TutorialWithCategory extends Tutorial {
  category?: TutorialCategory;
}

export async function getTutorialCategories(): Promise<TutorialCategory[]> {
  const { data, error } = await supabase
    .from('tutorial_categories')
    .select('*')
    .order('order_index', { ascending: true });
  if (error) {
    console.error('Erro ao carregar categorias de tutorial:', error);
    return [];
  }
  return (data ?? []) as TutorialCategory[];
}

export async function getTutoriais(categoryId?: string): Promise<Tutorial[]> {
  let q = supabase
    .from('tutoriais')
    .select('*')
    .order('order_index', { ascending: true });
  if (categoryId) {
    q = q.eq('category_id', categoryId);
  }
  const { data, error } = await q;
  if (error) {
    console.error('Erro ao carregar tutoriais:', error);
    return [];
  }
  return (data ?? []) as Tutorial[];
}

export async function getTutorialById(id: string): Promise<Tutorial | null> {
  const { data, error } = await supabase
    .from('tutoriais')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) return null;
  return data as Tutorial;
}

export async function createTutorialCategory(payload: { name: string; slug: string; order_index?: number }): Promise<TutorialCategory | null> {
  const slug = payload.slug.trim() || payload.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const { data, error } = await supabase
    .from('tutorial_categories')
    .insert({ name: payload.name.trim(), slug, order_index: payload.order_index ?? 0 })
    .select()
    .single();
  if (error) {
    console.error('Erro ao criar categoria:', error);
    return null;
  }
  return data as TutorialCategory;
}

export async function updateTutorialCategory(id: string, payload: { name?: string; slug?: string; order_index?: number }): Promise<TutorialCategory | null> {
  const updates: Record<string, unknown> = {};
  if (payload.name != null) updates.name = payload.name.trim();
  if (payload.slug != null) updates.slug = payload.slug.trim();
  if (payload.order_index != null) updates.order_index = payload.order_index;
  const { data, error } = await supabase
    .from('tutorial_categories')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) {
    console.error('Erro ao atualizar categoria:', error);
    return null;
  }
  return data as TutorialCategory;
}

export async function deleteTutorialCategory(id: string): Promise<boolean> {
  const { error } = await supabase.from('tutorial_categories').delete().eq('id', id);
  if (error) {
    console.error('Erro ao excluir categoria:', error);
    return false;
  }
  return true;
}

export async function createTutorial(payload: {
  category_id: string;
  title: string;
  short_description?: string;
  content?: string;
  order_index?: number;
}): Promise<Tutorial | null> {
  const { data, error } = await supabase
    .from('tutoriais')
    .insert({
      category_id: payload.category_id,
      title: payload.title.trim(),
      short_description: payload.short_description?.trim() || null,
      content: payload.content?.trim() || '',
      order_index: payload.order_index ?? 0,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) {
    console.error('Erro ao criar tutorial:', error);
    return null;
  }
  return data as Tutorial;
}

export async function updateTutorial(
  id: string,
  payload: { category_id?: string; title?: string; short_description?: string; content?: string; order_index?: number }
): Promise<Tutorial | null> {
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (payload.category_id != null) updates.category_id = payload.category_id;
  if (payload.title != null) updates.title = payload.title.trim();
  if (payload.short_description != null) updates.short_description = payload.short_description.trim() || null;
  if (payload.content != null) updates.content = payload.content.trim();
  if (payload.order_index != null) updates.order_index = payload.order_index;
  const { data, error } = await supabase.from('tutoriais').update(updates).eq('id', id).select().single();
  if (error) {
    console.error('Erro ao atualizar tutorial:', error);
    return null;
  }
  return data as Tutorial;
}

export async function deleteTutorial(id: string): Promise<boolean> {
  const { error } = await supabase.from('tutoriais').delete().eq('id', id);
  if (error) {
    console.error('Erro ao excluir tutorial:', error);
    return false;
  }
  return true;
}
