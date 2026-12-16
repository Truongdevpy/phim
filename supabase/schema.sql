-- ============================================================================
-- DUX Cinema — Supabase PostgreSQL Schema, RLS Policies & Realtime Setup
-- Target Project: nhdkhnmbdejevwmwmpii
-- ============================================================================

-- 1. PROFILES (linked to auth.users; role cannot be self-escalated)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Thành viên DUX',
  email text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  exp integer not null default 100,
  muted boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper to check admin role without RLS recursion (search_path locked)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

-- Auto-create profile row when a new user signs up via Email or Google OAuth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  display_name text;
begin
  display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'member@dux.vn'), '@', 1)
  );

  insert into public.profiles (id, name, email, role, exp, muted)
  values (new.id, display_name, coalesce(new.email, ''), 'member', 100, false)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create policy "profiles_select_public"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "profiles_update_own_name"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    and muted = (select p.muted from public.profiles p where p.id = (select auth.uid()))
  );

create policy "profiles_admin_manage"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. PRESENCE (fallback table alongside Supabase Realtime Presence)
create table if not exists public.presence (
  client_id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  user_name text,
  is_member boolean not null default false,
  current_path text not null default '/',
  last_seen timestamptz not null default now()
);

alter table public.presence enable row level security;

create policy "presence_select_all"
  on public.presence for select
  to anon, authenticated
  using (true);

create policy "presence_insert_all"
  on public.presence for insert
  to anon, authenticated
  with check (true);

create policy "presence_update_all"
  on public.presence for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "presence_delete_all"
  on public.presence for delete
  to anon, authenticated
  using (true);

-- 3. CHAT MESSAGES (Kênh Chat Tổng + Phòng Xem Chung)
create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  room_id text not null default 'global',
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  type text not null default 'text' check (type in ('text', 'watching')),
  text text,
  movie_title text,
  movie_slug text,
  episode_label text,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_room_created
  on public.chat_messages (room_id, created_at desc);

alter table public.chat_messages enable row level security;

create policy "chat_select_all"
  on public.chat_messages for select
  to anon, authenticated
  using (true);

create policy "chat_insert_authenticated_unmuted"
  on public.chat_messages for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.muted = false
    )
  );

create policy "chat_delete_admin_only"
  on public.chat_messages for delete
  to authenticated
  using (public.is_admin());

-- 4. WATCH ROOMS (Xem Chung)
create table if not exists public.watch_rooms (
  id text primary key,
  title text not null,
  host_id uuid not null references auth.users(id) on delete cascade,
  host_name text not null,
  movie_slug text not null,
  movie_title text not null,
  movie_poster text,
  episode_idx integer not null default 0,
  is_playing boolean not null default true,
  playback_time double precision not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.watch_rooms enable row level security;

create policy "rooms_select_all"
  on public.watch_rooms for select
  to anon, authenticated
  using (true);

create policy "rooms_insert_authenticated"
  on public.watch_rooms for insert
  to authenticated
  with check ((select auth.uid()) = host_id);

create policy "rooms_update_host_or_member"
  on public.watch_rooms for update
  to authenticated
  using ((select auth.uid()) = host_id or public.is_admin())
  with check ((select auth.uid()) = host_id or public.is_admin());

create policy "rooms_delete_host_or_admin"
  on public.watch_rooms for delete
  to authenticated
  using ((select auth.uid()) = host_id or public.is_admin());

-- 5. COMMENTS (Bình luận & Đánh giá phim)
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  movie_slug text not null,
  movie_title text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  rating integer not null default 5 check (rating between 1 and 5),
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_movie_slug
  on public.comments (movie_slug, created_at desc);

alter table public.comments enable row level security;

create policy "comments_select_all"
  on public.comments for select
  to anon, authenticated
  using (true);

create policy "comments_insert_own"
  on public.comments for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "comments_delete_admin_only"
  on public.comments for delete
  to authenticated
  using (public.is_admin());

-- 6. LIBRARY ITEMS (Yêu thích & Lịch sử xem đúng tập/giây — strictly owner-only)
create table if not exists public.library_items (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  movie_slug text not null,
  movie_title text not null,
  poster text not null default '',
  kind text not null check (kind in ('favorite', 'history')),
  episode_idx integer not null default 0,
  progress_sec double precision not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, movie_slug, kind)
);

create index if not exists idx_library_user_updated
  on public.library_items (user_id, updated_at desc);

alter table public.library_items enable row level security;

create policy "library_select_own"
  on public.library_items for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "library_insert_own"
  on public.library_items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "library_update_own"
  on public.library_items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "library_delete_own"
  on public.library_items for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 7. SITE SETTINGS (Admin-only write, public read)
create table if not exists public.site_settings (
  key text primary key,
  value text not null
);

alter table public.site_settings enable row level security;

create policy "settings_select_all"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "settings_admin_insert"
  on public.site_settings for insert
  to authenticated
  with check (public.is_admin());

create policy "settings_admin_update"
  on public.site_settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "settings_admin_delete"
  on public.site_settings for delete
  to authenticated
  using (public.is_admin());

insert into public.site_settings (key, value) values
  ('pinned_notice', 'Chào mừng đến với DUX Cinema — Phòng chat realtime & xem phim HD/4K trực tiếp!'),
  ('pinned_hero_slugs', '[]'),
  ('ad_banner_text', ''),
  ('ad_banner_href', ''),
  ('chat_enabled', '1'),
  ('ai_enabled', '1'),
  ('maintenance_mode', '0')
on conflict (key) do nothing;

-- 8. PAGE VIEWS (Analytics)
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  path text not null,
  created_at timestamptz not null default now()
);

alter table public.page_views enable row level security;

create policy "page_views_insert_all"
  on public.page_views for insert
  to anon, authenticated
  with check (true);

create policy "page_views_select_admin_only"
  on public.page_views for select
  to authenticated
  using (public.is_admin());

-- 9. ERROR REPORTS (Báo lỗi phát phim từ người xem)
create table if not exists public.error_reports (
  id bigint generated always as identity primary key,
  movie_slug text not null,
  movie_title text not null,
  episode_label text not null default 'Full',
  server_name text not null default 'Unknown',
  reason text not null default 'Không tải được video',
  reporter_name text not null default 'Khách',
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.error_reports enable row level security;

create policy "error_reports_insert_all"
  on public.error_reports for insert
  to anon, authenticated
  with check (true);

create policy "error_reports_admin_select"
  on public.error_reports for select
  to authenticated
  using (public.is_admin());

create policy "error_reports_admin_update"
  on public.error_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "error_reports_admin_delete"
  on public.error_reports for delete
  to authenticated
  using (public.is_admin());

-- 10. ADMIN AUDIT LOGS
create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users(id) on delete set null,
  admin_name text not null,
  action text not null,
  target text not null,
  details text,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;

create policy "audit_logs_admin_select"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_admin());

create policy "audit_logs_admin_insert"
  on public.admin_audit_logs for insert
  to authenticated
  with check (public.is_admin());

-- 11. DEVICE PAIRINGS (QR / Mã ghép nối đăng nhập TV / PC)
create table if not exists public.device_pairings (
  code text primary key,
  device_secret text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'consumed')),
  user_id uuid references auth.users(id) on delete cascade,
  user_email text,
  user_name text,
  access_token text,
  refresh_token text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.device_pairings enable row level security;

create policy "pairings_insert_all"
  on public.device_pairings for insert
  to anon, authenticated
  with check (status = 'pending');

create policy "pairings_select_all"
  on public.device_pairings for select
  to anon, authenticated
  using (true);

create policy "pairings_update_authenticated"
  on public.device_pairings for update
  to anon, authenticated
  using (true);

-- 12. ENABLE SUPABASE REALTIME FOR CHAT & WATCH ROOMS
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.watch_rooms;
