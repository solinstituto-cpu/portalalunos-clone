import { supabase } from '../../../lib/supabase';

export interface VitrineVideoItem {
  id: string;
  title: string;
  description?: string;
  video_url: string;
  thumbnail_url?: string;
  origin_course_id?: string;
  tags?: string[];
  sort_order?: number;
  is_featured?: boolean;
  cta_text?: string;
  cta_url?: string;
  is_published?: boolean;
  is_active?: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VitrineVideoStatsItem {
  video_id: string;
  total_views: number;
  unique_students: number;
  last_viewed_at?: string;
}

const TABLE = 'portal_showcase_videos';
const VIEWS_TABLE = 'portal_showcase_video_views';

export async function getVitrineVideos(): Promise<VitrineVideoItem[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Erro ao carregar vitrine de vídeos:', error);
    return [];
  }
  return (data || []) as VitrineVideoItem[];
}

export async function getVitrineVideosPublicados(): Promise<VitrineVideoItem[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('is_active', true)
    .eq('is_published', true)
    .order('is_featured', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Erro ao carregar vídeos publicados:', error);
    return [];
  }
  return (data || []) as VitrineVideoItem[];
}

export async function upsertVitrineVideo(input: Partial<VitrineVideoItem>): Promise<VitrineVideoItem | null> {
  const payload: Record<string, unknown> = {
    title: input.title?.trim(),
    description: input.description?.trim() || null,
    video_url: input.video_url?.trim(),
    thumbnail_url: input.thumbnail_url?.trim() || null,
    origin_course_id: input.origin_course_id || null,
    tags: Array.isArray(input.tags) ? input.tags : [],
    sort_order: input.sort_order ?? 0,
    is_featured: input.is_featured ?? false,
    cta_text: input.cta_text?.trim() || null,
    cta_url: input.cta_url?.trim() || null,
    is_published: input.is_published ?? false,
    is_active: input.is_active ?? true,
    created_by: input.created_by ?? null,
  };

  if (!payload.title || !payload.video_url) {
    throw new Error('Título e URL do vídeo são obrigatórios.');
  }

  if (input.id) {
    const { data, error } = await supabase
      .from(TABLE)
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) {
      console.error('Erro ao atualizar vídeo da vitrine:', error);
      return null;
    }
    return data as VitrineVideoItem;
  }

  const { data, error } = await supabase
    .from(TABLE)
    .insert(payload)
    .select('*')
    .single();
  if (error) {
    console.error('Erro ao criar vídeo da vitrine:', error);
    return null;
  }
  return data as VitrineVideoItem;
}

export async function deleteVitrineVideo(id: string): Promise<boolean> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) {
    console.error('Erro ao excluir vídeo da vitrine:', error);
    return false;
  }
  return true;
}

export async function registrarVisualizacaoVitrineVideo(input: {
  video_id: string;
  student_id?: string;
}): Promise<void> {
  if (!input.video_id) return;
  const { error } = await supabase.from(VIEWS_TABLE).insert({
    video_id: input.video_id,
    student_id: input.student_id || null,
  });
  if (error) {
    console.error('Erro ao registrar visualização da vitrine:', error);
  }
}

export async function getVitrineVideosStats(): Promise<VitrineVideoStatsItem[]> {
  const { data, error } = await supabase
    .from(VIEWS_TABLE)
    .select('video_id, student_id, viewed_at')
    .order('viewed_at', { ascending: false });
  if (error) {
    console.error('Erro ao carregar analytics da vitrine:', error);
    return [];
  }

  const map = new Map<string, { total: number; students: Set<string>; last?: string }>();
  for (const row of (data || []) as Array<{ video_id: string; student_id?: string; viewed_at?: string }>) {
    if (!map.has(row.video_id)) {
      map.set(row.video_id, { total: 0, students: new Set<string>(), last: row.viewed_at });
    }
    const agg = map.get(row.video_id)!;
    agg.total += 1;
    if (row.student_id) agg.students.add(row.student_id);
    if (!agg.last || (row.viewed_at && row.viewed_at > agg.last)) agg.last = row.viewed_at;
  }

  return Array.from(map.entries()).map(([video_id, x]) => ({
    video_id,
    total_views: x.total,
    unique_students: x.students.size,
    last_viewed_at: x.last,
  }));
}

