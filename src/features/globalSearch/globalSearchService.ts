import { getMaterials, getEvents, getTurmaExamsFromSupabase, getPortalStudentEnrollments, type MaterialItem, type EventItem } from '../../lib/supabaseService';
import { getRecados, type SchoolRecado } from '../recados/recadosService';

const MAX_PER_CATEGORY = 5;

function matchQuery(text: string, q: string): boolean {
  if (!q.trim()) return true;
  const lower = (text || '').toLowerCase();
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return terms.every((t) => lower.includes(t));
}

export type GlobalSearchResultItem =
  | { type: 'material'; id: string; title: string; subtitle?: string; href: string }
  | { type: 'event'; id: string; title: string; subtitle?: string; href: string }
  | { type: 'exam'; id: string; title: string; subtitle?: string; href: string }
  | { type: 'recado'; id: string; title: string; subtitle?: string; href: string };

export type GlobalSearchResult = {
  materials: GlobalSearchResultItem[];
  events: GlobalSearchResultItem[];
  exams: GlobalSearchResultItem[];
  recados: GlobalSearchResultItem[];
  total: number;
};

/** Pesquisa global para o portal do aluno: materiais, agenda, provas e recados (filtrados por turmas/cursos do aluno). */
export async function searchGlobalStudent(
  query: string,
  studentId: string
): Promise<GlobalSearchResult> {
  const q = query.trim();
  const [allMaterials, allEvents, enrollments, recados] = await Promise.all([
    getMaterials(),
    getEvents(),
    getPortalStudentEnrollments(studentId),
    getRecados('student'),
  ]);

  const turmaIds = enrollments.map((e) => e.turma_id).filter(Boolean) as string[];
  const courseIds = new Set(enrollments.map((e) => e.course_id).filter(Boolean));

  const studentEvents = allEvents.filter((e) => {
    if (!e.turma_id && !e.course_id) return true;
    if (e.turma_id && turmaIds.includes(e.turma_id)) return true;
    if (e.course_id && courseIds.has(e.course_id)) return true;
    return false;
  });

  const studentMaterials = allMaterials.filter((m) => {
    if (!m.course_id) return true;
    return courseIds.has(m.course_id);
  });

  let exams: { id: string; title: string; description?: string | null }[] = [];
  if (turmaIds.length > 0) {
    exams = await getTurmaExamsFromSupabase(turmaIds);
  }

  const materials: GlobalSearchResultItem[] = studentMaterials
    .filter((m) => matchQuery([m.title, m.description].join(' '), q))
    .slice(0, MAX_PER_CATEGORY)
    .map((m) => ({
      type: 'material' as const,
      id: m.id,
      title: m.title,
      subtitle: m.description || undefined,
      href: '/aluno/materiais',
    }));

  const events: GlobalSearchResultItem[] = studentEvents
    .filter((e) => matchQuery([e.title, e.description].join(' '), q))
    .slice(0, MAX_PER_CATEGORY)
    .map((e) => ({
      type: 'event' as const,
      id: e.id,
      title: e.title,
      subtitle: e.start_time ? new Date(e.start_time).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      href: '/aluno/agenda',
    }));

  const examItems: GlobalSearchResultItem[] = exams
    .filter((ex) => matchQuery([ex.title, ex.description].join(' '), q))
    .slice(0, MAX_PER_CATEGORY)
    .map((ex) => ({
      type: 'exam' as const,
      id: ex.id,
      title: ex.title,
      subtitle: ex.description || undefined,
      href: '/aluno/provas',
    }));

  const recadoItems: GlobalSearchResultItem[] = (recados as SchoolRecado[])
    .filter((r) => matchQuery([r.title, r.body].join(' '), q))
    .slice(0, MAX_PER_CATEGORY)
    .map((r) => ({
      type: 'recado' as const,
      id: r.id,
      title: r.title,
      subtitle: r.body?.slice(0, 80) + (r.body && r.body.length > 80 ? '…' : '') || undefined,
      href: '/aluno/recados',
    }));

  return {
    materials,
    events,
    exams: examItems,
    recados: recadoItems,
    total: materials.length + events.length + examItems.length + recadoItems.length,
  };
}

/** Pesquisa global para o portal do professor: materiais, agenda e recados. */
export async function searchGlobalTeacher(query: string): Promise<GlobalSearchResult> {
  const q = query.trim();
  const [allMaterials, allEvents, recados] = await Promise.all([
    getMaterials(),
    getEvents(),
    getRecados('teacher'),
  ]);

  const materials: GlobalSearchResultItem[] = (allMaterials as MaterialItem[])
    .filter((m) => matchQuery([m.title, m.description].join(' '), q))
    .slice(0, MAX_PER_CATEGORY)
    .map((m) => ({
      type: 'material' as const,
      id: m.id,
      title: m.title,
      subtitle: m.description || undefined,
      href: '/prof/materiais',
    }));

  const events: GlobalSearchResultItem[] = (allEvents as EventItem[])
    .filter((e) => matchQuery([e.title, e.description].join(' '), q))
    .slice(0, MAX_PER_CATEGORY)
    .map((e) => ({
      type: 'event' as const,
      id: e.id,
      title: e.title,
      subtitle: e.start_time ? new Date(e.start_time).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      href: '/prof/agenda',
    }));

  const recadoItems: GlobalSearchResultItem[] = (recados as SchoolRecado[])
    .filter((r) => matchQuery([r.title, r.body].join(' '), q))
    .slice(0, MAX_PER_CATEGORY)
    .map((r) => ({
      type: 'recado' as const,
      id: r.id,
      title: r.title,
      subtitle: r.body?.slice(0, 80) + (r.body && r.body.length > 80 ? '…' : '') || undefined,
      href: '/prof/recados',
    }));

  return {
    materials,
    events,
    exams: [],
    recados: recadoItems,
    total: materials.length + events.length + recadoItems.length,
  };
}
