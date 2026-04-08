-- Vitrine de videos para o Portal do Aluno (aulas abertas de outros cursos)
create table if not exists public.portal_showcase_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  video_url text not null,
  thumbnail_url text,
  origin_course_id uuid references public.courses(id) on delete set null,
  tags text[] not null default '{}',
  sort_order integer not null default 0,
  is_featured boolean not null default false,
  cta_text text,
  cta_url text,
  is_published boolean not null default false,
  is_active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_showcase_videos_published
  on public.portal_showcase_videos (is_published, is_active, sort_order, created_at desc);

create index if not exists idx_portal_showcase_videos_origin_course
  on public.portal_showcase_videos (origin_course_id);

create or replace function public.set_portal_showcase_videos_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_portal_showcase_videos_updated_at on public.portal_showcase_videos;
create trigger trg_portal_showcase_videos_updated_at
before update on public.portal_showcase_videos
for each row execute function public.set_portal_showcase_videos_updated_at();

alter table public.portal_showcase_videos
  add column if not exists is_featured boolean not null default false;
alter table public.portal_showcase_videos
  add column if not exists cta_text text;
alter table public.portal_showcase_videos
  add column if not exists cta_url text;

create index if not exists idx_portal_showcase_videos_featured
  on public.portal_showcase_videos (is_featured, sort_order);

create table if not exists public.portal_showcase_video_views (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.portal_showcase_videos(id) on delete cascade,
  student_id uuid,
  viewed_at timestamptz not null default now()
);

create index if not exists idx_portal_showcase_video_views_video
  on public.portal_showcase_video_views (video_id, viewed_at desc);

