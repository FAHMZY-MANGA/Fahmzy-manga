-- FAHMZY MANGA: forum Komunitas.
-- Jalankan setelah post_auth_fixes.sql dan anti_judol.sql. Aman dijalankan ulang.

create table if not exists public.fahmzy_forum_posts (
  id bigint generated always as identity primary key,
  category text not null check (category in ('pengumuman','info-komik','tanya','teori','rekomendasi','off-topic','polling','review')),
  title text not null check (char_length(title) between 3 and 80),
  body text not null check (char_length(body) between 1 and 4000),
  comic_id text,
  comic_title text,
  comic_cover text,
  images jsonb not null default '[]'::jsonb,
  spoiler boolean not null default false,
  pinned boolean not null default false,
  edited_at timestamptz,
  owner_id uuid not null references auth.users (id) on delete cascade,
  user_key text,
  display_name text not null,
  username text,
  avatar text,
  frame text,
  is_admin boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fahmzy_forum_comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.fahmzy_forum_posts (id) on delete cascade,
  parent_id bigint references public.fahmzy_forum_comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  owner_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  username text,
  avatar text,
  frame text,
  is_admin boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.fahmzy_forum_likes (
  id bigint generated always as identity primary key,
  post_id bigint references public.fahmzy_forum_posts (id) on delete cascade,
  comment_id bigint references public.fahmzy_forum_comments (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((post_id is null) <> (comment_id is null))
);
create unique index if not exists fahmzy_forum_like_post_uidx on public.fahmzy_forum_likes (post_id, owner_id) where post_id is not null;
create unique index if not exists fahmzy_forum_like_comment_uidx on public.fahmzy_forum_likes (comment_id, owner_id) where comment_id is not null;

create table if not exists public.fahmzy_forum_poll_options (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.fahmzy_forum_posts (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  sort int not null default 0
);

create table if not exists public.fahmzy_forum_poll_votes (
  post_id bigint not null references public.fahmzy_forum_posts (id) on delete cascade,
  option_id bigint not null references public.fahmzy_forum_poll_options (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, owner_id)
);

create index if not exists fahmzy_forum_posts_cat_idx on public.fahmzy_forum_posts (category, created_at desc);
create index if not exists fahmzy_forum_comments_post_idx on public.fahmzy_forum_comments (post_id, created_at);

alter table public.fahmzy_forum_posts enable row level security;
alter table public.fahmzy_forum_comments enable row level security;
alter table public.fahmzy_forum_likes enable row level security;
alter table public.fahmzy_forum_poll_options enable row level security;
alter table public.fahmzy_forum_poll_votes enable row level security;

drop policy if exists forum_posts_read on public.fahmzy_forum_posts;
create policy forum_posts_read on public.fahmzy_forum_posts for select to anon, authenticated using (not deleted);
drop policy if exists forum_posts_insert on public.fahmzy_forum_posts;
create policy forum_posts_insert on public.fahmzy_forum_posts for insert to authenticated
  with check (owner_id = (select auth.uid()) and deleted = false and (category <> 'pengumuman' or public.fahmzy_is_admin()));
drop policy if exists forum_posts_update on public.fahmzy_forum_posts;
create policy forum_posts_update on public.fahmzy_forum_posts for update to authenticated
  using (owner_id = (select auth.uid()) or public.fahmzy_is_admin())
  with check (owner_id = (select auth.uid()) or public.fahmzy_is_admin());

drop policy if exists forum_comments_read on public.fahmzy_forum_comments;
create policy forum_comments_read on public.fahmzy_forum_comments for select to anon, authenticated using (not deleted);
drop policy if exists forum_comments_insert on public.fahmzy_forum_comments;
create policy forum_comments_insert on public.fahmzy_forum_comments for insert to authenticated
  with check (owner_id = (select auth.uid()) and deleted = false);
drop policy if exists forum_comments_update on public.fahmzy_forum_comments;
create policy forum_comments_update on public.fahmzy_forum_comments for update to authenticated
  using (owner_id = (select auth.uid()) or public.fahmzy_is_admin())
  with check (owner_id = (select auth.uid()) or public.fahmzy_is_admin());

drop policy if exists forum_likes_read on public.fahmzy_forum_likes;
create policy forum_likes_read on public.fahmzy_forum_likes for select to anon, authenticated using (true);
drop policy if exists forum_likes_insert on public.fahmzy_forum_likes;
create policy forum_likes_insert on public.fahmzy_forum_likes for insert to authenticated
  with check (owner_id = (select auth.uid()));
drop policy if exists forum_likes_delete on public.fahmzy_forum_likes;
create policy forum_likes_delete on public.fahmzy_forum_likes for delete to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists forum_poll_opt_read on public.fahmzy_forum_poll_options;
create policy forum_poll_opt_read on public.fahmzy_forum_poll_options for select to anon, authenticated using (true);
drop policy if exists forum_poll_opt_insert on public.fahmzy_forum_poll_options;
create policy forum_poll_opt_insert on public.fahmzy_forum_poll_options for insert to authenticated
  with check (exists (select 1 from public.fahmzy_forum_posts p where p.id = post_id and p.owner_id = (select auth.uid())));

drop policy if exists forum_poll_vote_read on public.fahmzy_forum_poll_votes;
create policy forum_poll_vote_read on public.fahmzy_forum_poll_votes for select to anon, authenticated using (true);
drop policy if exists forum_poll_vote_insert on public.fahmzy_forum_poll_votes;
create policy forum_poll_vote_insert on public.fahmzy_forum_poll_votes for insert to authenticated
  with check (owner_id = (select auth.uid()));

grant select on public.fahmzy_forum_posts, public.fahmzy_forum_comments, public.fahmzy_forum_likes, public.fahmzy_forum_poll_options, public.fahmzy_forum_poll_votes to anon, authenticated;
grant insert (category, title, body, comic_id, comic_title, comic_cover, images, spoiler, owner_id, user_key, display_name, username, avatar, frame) on public.fahmzy_forum_posts to authenticated;
grant update (title, body, comic_id, comic_title, comic_cover, images, spoiler, pinned, edited_at, deleted, updated_at) on public.fahmzy_forum_posts to authenticated;
grant insert (post_id, parent_id, body, owner_id, display_name, username, avatar, frame) on public.fahmzy_forum_comments to authenticated;
grant update (deleted) on public.fahmzy_forum_comments to authenticated;
grant insert (post_id, comment_id, owner_id) on public.fahmzy_forum_likes to authenticated;
grant delete on public.fahmzy_forum_likes to authenticated;
grant insert (post_id, label, sort) on public.fahmzy_forum_poll_options to authenticated;
grant insert (post_id, option_id, owner_id) on public.fahmzy_forum_poll_votes to authenticated;

create or replace function public.fahmzy_forum_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  blob text := '';
  recent int;
begin
  if tg_table_name = 'fahmzy_forum_posts' then
    blob := coalesce(new.title, '') || ' ' || coalesce(new.body, '');
    if tg_op = 'INSERT' then
      select count(*) into recent from public.fahmzy_forum_posts
        where owner_id = new.owner_id and created_at > now() - interval '20 seconds';
      if recent > 0 then raise exception 'Terlalu cepat. Tunggu sebentar sebelum posting lagi.'; end if;
    end if;
    if tg_op = 'UPDATE' and new.pinned is distinct from old.pinned and not public.fahmzy_is_admin() then
      raise exception 'Hanya admin yang bisa pin.';
    end if;
    if tg_op = 'UPDATE' and new.deleted and old.owner_id <> (select auth.uid()) and not public.fahmzy_is_admin() then
      raise exception 'Tidak bisa menghapus post ini.';
    end if;
    new.is_admin := public.fahmzy_is_admin();
  elsif tg_table_name = 'fahmzy_forum_comments' then
    blob := coalesce(new.body, '');
    if tg_op = 'INSERT' then
      select count(*) into recent from public.fahmzy_forum_comments
        where owner_id = new.owner_id and created_at > now() - interval '5 seconds';
      if recent > 0 then raise exception 'Terlalu cepat. Tunggu sebentar sebelum berkomentar lagi.'; end if;
    end if;
    new.is_admin := public.fahmzy_is_admin();
  end if;
  if public.fahmzy_judol_hit(blob) then
    raise exception 'Teks ini tidak diizinkan. Hapus kata atau tautan judi, lalu kirim lagi.';
  end if;
  return new;
end $$;

drop trigger if exists fahmzy_forum_posts_guard on public.fahmzy_forum_posts;
create trigger fahmzy_forum_posts_guard before insert or update on public.fahmzy_forum_posts
  for each row execute function public.fahmzy_forum_guard();
drop trigger if exists fahmzy_forum_comments_guard on public.fahmzy_forum_comments;
create trigger fahmzy_forum_comments_guard before insert or update on public.fahmzy_forum_comments
  for each row execute function public.fahmzy_forum_guard();

revoke all on function public.fahmzy_forum_guard() from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fahmzy-forum', 'fahmzy-forum', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880;

drop policy if exists forum_storage_read on storage.objects;
create policy forum_storage_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'fahmzy-forum');
drop policy if exists forum_storage_write on storage.objects;
create policy forum_storage_write on storage.objects for insert to authenticated
  with check (bucket_id = 'fahmzy-forum' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists forum_storage_update on storage.objects;
create policy forum_storage_update on storage.objects for update to authenticated
  using (bucket_id = 'fahmzy-forum' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'fahmzy-forum' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists forum_storage_delete on storage.objects;
create policy forum_storage_delete on storage.objects for delete to authenticated
  using (bucket_id = 'fahmzy-forum' and (storage.foldername(name))[1] = (select auth.uid())::text);
