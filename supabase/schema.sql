-- ============================================================================
-- VANCE // ARCHIVES CONFIDENTIELLES — SCHÉMA SUPABASE COMPLET
-- ============================================================================
-- Copiez tout ce fichier et collez-le dans :
-- Supabase Dashboard > SQL Editor > New query > Run
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLE PROFIL DU PERSONNAGE RP (site_profile)
-- ----------------------------------------------------------------------------
create table if not exists public.site_profile (
  id text primary key default 'main',
  character_name text not null default 'VANCE',
  agency_label text not null default 'UNITÉ D''ARCHIVAGE CONFIDENTIEL',
  dossier_code text not null default 'DOSSIER #VN-09',
  status_label text not null default 'ACTIF // SUR LE TERRAIN',
  clearance_label text not null default 'ACCÈS AUTORISÉ',
  bio text not null default 'Archive centrale regroupant les enregistrements bodycam, extraits de surveillance et rapports vidéo liés aux opérations de Vance. Diffusion strictement réservée aux destinataires disposant de ce lien.',
  avatar_url text,
  footer_notice text not null default 'ARCHIVES CONFIDENTIELLES RP — TOUTE DIFFUSION NON AUTORISÉE EST TRAÇÉE',
  updated_at timestamptz not null default now()
);

insert into public.site_profile (id)
values ('main')
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 2. TABLE DES VIDÉOS / DOSSIERS (videos)
-- ----------------------------------------------------------------------------
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  case_code text not null,
  title text not null,
  description text not null default '',
  category text not null default 'BODYCAM',
  classification text not null default 'CONFIDENTIEL',
  rp_date text not null default '',
  location text not null default '',
  tags text[] not null default '{}',
  source_type text not null default 'upload' check (source_type in ('upload', 'external')),
  video_url text not null,
  storage_path text,
  thumbnail_url text,
  thumbnail_path text,
  duration_seconds integer not null default 0,
  file_size_bytes bigint not null default 0,
  allow_download boolean not null default false,
  show_hud_default boolean not null default true,
  is_published boolean not null default true,
  is_featured boolean not null default false,
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_videos_published_created
  on public.videos (is_published, created_at desc);

create index if not exists idx_videos_case_code
  on public.videos (case_code);

-- Trigger pour mettre à jour updated_at automatiquement
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_videos_updated_at on public.videos;
create trigger trg_videos_updated_at
  before update on public.videos
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profile_updated_at on public.site_profile;
create trigger trg_profile_updated_at
  before update on public.site_profile
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. DROITS POSTGRESQL & SÉCURITÉ ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on table public.site_profile to anon, authenticated;
grant insert, update, delete on table public.site_profile to authenticated;
grant select on table public.videos to anon, authenticated;
grant insert, update, delete on table public.videos to authenticated;

alter table public.site_profile enable row level security;
alter table public.videos enable row level security;

-- Profil : lecture publique, modification réservée à l'admin connecté
drop policy if exists "Public can read site profile" on public.site_profile;
create policy "Public can read site profile"
  on public.site_profile
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can manage site profile" on public.site_profile;
create policy "Admin can manage site profile"
  on public.site_profile
  for all
  to authenticated
  using (true)
  with check (true);

-- Vidéos : les visiteurs voient uniquement les vidéos publiées ;
-- l'admin connecté voit, ajoute, modifie et supprime tout.
drop policy if exists "Public can read published videos" on public.videos;
create policy "Public can read published videos"
  on public.videos
  for select
  to anon
  using (is_published = true);

drop policy if exists "Admin can read all videos" on public.videos;
create policy "Admin can read all videos"
  on public.videos
  for select
  to authenticated
  using (true);

drop policy if exists "Admin can insert videos" on public.videos;
create policy "Admin can insert videos"
  on public.videos
  for insert
  to authenticated
  with check (true);

drop policy if exists "Admin can update videos" on public.videos;
create policy "Admin can update videos"
  on public.videos
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin can delete videos" on public.videos;
create policy "Admin can delete videos"
  on public.videos
  for delete
  to authenticated
  using (true);

-- Fonction sécurisée pour incrémenter le compteur de vues depuis le mode visiteur
create or replace function public.increment_video_views(target_video_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.videos
  set views = views + 1
  where id = target_video_id
    and is_published = true;
end;
$$;

grant execute on function public.increment_video_views(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. BUCKETS DE STOCKAGE (VIDÉOS & MINIATURES)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'videos',
  'videos',
  true,
  52428800, -- 50 Mo (limite par fichier du plan gratuit Supabase)
  array['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'thumbnails',
  'thumbnails',
  true,
  5242880, -- 5 Mo
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Politiques Storage : lecture publique, upload/suppression réservés à l'admin
drop policy if exists "Public can view videos" on storage.objects;
create policy "Public can view videos"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id in ('videos', 'thumbnails'));

drop policy if exists "Admin can upload media" on storage.objects;
create policy "Admin can upload media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id in ('videos', 'thumbnails'));

drop policy if exists "Admin can update media" on storage.objects;
create policy "Admin can update media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id in ('videos', 'thumbnails'))
  with check (bucket_id in ('videos', 'thumbnails'));

drop policy if exists "Admin can delete media" on storage.objects;
create policy "Admin can delete media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id in ('videos', 'thumbnails'));
