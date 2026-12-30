-- FAHMZY MANGA: suara komentar forum, pin komentar, dan lencana.
-- Jalankan setelah forum.sql, series_social.sql, dan post_auth_fixes.sql.
-- Aman dijalankan ulang.

alter table public.fahmzy_forum_comments add column if not exists pinned boolean not null default false;
alter table public.fahmzy_forum_comments add column if not exists image_url text;
alter table public.fahmzy_forum_comments add column if not exists spoiler boolean not null default false;
alter table public.fahmzy_forum_comments add column if not exists sticker text;
alter table public.fahmzy_forum_comments drop constraint if exists fahmzy_forum_comments_body_check;
alter table public.fahmzy_forum_comments add constraint fahmzy_forum_comments_body_check
  check (char_length(body) between 0 and 1000);

create table if not exists public.fahmzy_forum_comment_votes (
  comment_id bigint not null references public.fahmzy_forum_comments (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (comment_id, owner_id)
);

create table if not exists public.fahmzy_forum_reports (
  id bigint generated always as identity primary key,
  post_id bigint references public.fahmzy_forum_posts (id) on delete cascade,
  comment_id bigint references public.fahmzy_forum_comments (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  reason text not null default 'dilaporkan' check (char_length(reason) between 1 and 200),
  created_at timestamptz not null default now()
);

create table if not exists public.fahmzy_moderators (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.fahmzy_badges (
  id text primary key,
  name text not null,
  category text not null,
  rarity text not null check (rarity in ('common', 'rare', 'epic', 'legendary', 'mythic', 'dewa')),
  how text not null,
  sort int not null default 0,
  icon text not null default 'star'
);

create table if not exists public.fahmzy_user_badges (
  owner_id uuid not null references auth.users (id) on delete cascade,
  badge_id text not null references public.fahmzy_badges (id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (owner_id, badge_id)
);

create index if not exists fahmzy_forum_comment_votes_comment_idx on public.fahmzy_forum_comment_votes (comment_id);
create index if not exists fahmzy_user_badges_owner_idx on public.fahmzy_user_badges (owner_id);

alter table public.fahmzy_forum_comment_votes enable row level security;
alter table public.fahmzy_forum_reports enable row level security;
alter table public.fahmzy_moderators enable row level security;
alter table public.fahmzy_badges enable row level security;
alter table public.fahmzy_user_badges enable row level security;

drop policy if exists forum_cvote_read on public.fahmzy_forum_comment_votes;
create policy forum_cvote_read on public.fahmzy_forum_comment_votes for select to anon, authenticated using (true);
drop policy if exists forum_cvote_insert on public.fahmzy_forum_comment_votes;
create policy forum_cvote_insert on public.fahmzy_forum_comment_votes for insert to authenticated
  with check (owner_id = (select auth.uid()));
drop policy if exists forum_cvote_update on public.fahmzy_forum_comment_votes;
create policy forum_cvote_update on public.fahmzy_forum_comment_votes for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists forum_cvote_delete on public.fahmzy_forum_comment_votes;
create policy forum_cvote_delete on public.fahmzy_forum_comment_votes for delete to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists forum_reports_insert on public.fahmzy_forum_reports;
create policy forum_reports_insert on public.fahmzy_forum_reports for insert to authenticated
  with check (owner_id = (select auth.uid()));
drop policy if exists forum_reports_read on public.fahmzy_forum_reports;
create policy forum_reports_read on public.fahmzy_forum_reports for select to authenticated
  using (owner_id = (select auth.uid()) or public.fahmzy_is_admin());

drop policy if exists badges_read on public.fahmzy_badges;
create policy badges_read on public.fahmzy_badges for select to anon, authenticated using (true);
drop policy if exists user_badges_read on public.fahmzy_user_badges;
create policy user_badges_read on public.fahmzy_user_badges for select to anon, authenticated using (true);
drop policy if exists moderators_read on public.fahmzy_moderators;
create policy moderators_read on public.fahmzy_moderators for select to anon, authenticated using (true);

grant select on public.fahmzy_forum_comment_votes, public.fahmzy_badges, public.fahmzy_user_badges, public.fahmzy_moderators to anon, authenticated;
grant insert, update, delete on public.fahmzy_forum_comment_votes to authenticated;
grant insert on public.fahmzy_forum_reports to authenticated;
grant select on public.fahmzy_forum_reports to authenticated;
grant update (pinned, deleted) on public.fahmzy_forum_comments to authenticated;
grant insert (post_id, parent_id, body, owner_id, display_name, username, avatar, frame, image_url, spoiler, sticker) on public.fahmzy_forum_comments to authenticated;

insert into public.fahmzy_badges (id, name, category, rarity, how, sort, icon) values
  ('dewa', 'DEWA', 'Spesial', 'dewa', 'Khusus admin FAHMZY.', 1, 'crown'),
  ('moderator', 'Moderator', 'Spesial', 'legendary', 'Ditunjuk admin untuk menjaga komunitas.', 2, 'shield'),
  ('founder', 'Pendiri', 'Spesial', 'mythic', 'Akun pertama yang terdaftar.', 3, 'flag'),
  ('early', 'Anggota Awal', 'Spesial', 'epic', 'Termasuk 50 akun pertama.', 4, 'spark'),
  ('read_v', 'Pembaca V', 'Pembaca', 'common', 'Baca 5 chapter.', 10, 'book'),
  ('read_iv', 'Pembaca IV', 'Pembaca', 'common', 'Baca 20 chapter.', 11, 'book'),
  ('read_iii', 'Pembaca III', 'Pembaca', 'rare', 'Baca 50 chapter.', 12, 'book'),
  ('read_ii', 'Pembaca II', 'Pembaca', 'epic', 'Baca 120 chapter.', 13, 'book'),
  ('read_i', 'Pembaca I', 'Pembaca', 'legendary', 'Baca 300 chapter.', 14, 'book'),
  ('kom_v', 'Komentator V', 'Komentator', 'common', 'Tulis 5 komentar.', 20, 'chat'),
  ('kom_iv', 'Komentator IV', 'Komentator', 'rare', 'Tulis 20 komentar.', 21, 'chat'),
  ('kom_iii', 'Komentator III', 'Komentator', 'epic', 'Tulis 60 komentar.', 22, 'chat'),
  ('kom_ii', 'Komentator II', 'Komentator', 'legendary', 'Tulis 150 komentar.', 23, 'chat'),
  ('kom_i', 'Komentator I', 'Komentator', 'mythic', 'Tulis 400 komentar.', 24, 'chat'),
  ('kol_v', 'Kolektor V', 'Kolektor', 'common', 'Simpan 3 bookmark.', 30, 'mark'),
  ('kol_iv', 'Kolektor IV', 'Kolektor', 'rare', 'Simpan 10 bookmark.', 31, 'mark'),
  ('kol_iii', 'Kolektor III', 'Kolektor', 'epic', 'Simpan 25 bookmark.', 32, 'mark'),
  ('kol_ii', 'Kolektor II', 'Kolektor', 'legendary', 'Simpan 50 bookmark.', 33, 'mark'),
  ('jel_v', 'Penjelajah V', 'Penjelajah', 'common', 'Komentari 3 serial berbeda.', 40, 'compass'),
  ('jel_iv', 'Penjelajah IV', 'Penjelajah', 'rare', 'Komentari 8 serial berbeda.', 41, 'compass'),
  ('jel_iii', 'Penjelajah III', 'Penjelajah', 'epic', 'Komentari 20 serial berbeda.', 42, 'compass'),
  ('first_post', 'Post Pertama', 'Pertama kali', 'common', 'Terbitkan post forum pertamamu.', 50, 'pen'),
  ('first_up', 'Suara Pertama', 'Pertama kali', 'rare', 'Dapat upvote pertama di komentar.', 51, 'up'),
  ('first_chat', 'Sapa Pertama', 'Pertama kali', 'common', 'Kirim pesan chat pertamamu.', 52, 'wave'),
  ('teori', 'Teoris', 'Spesial', 'epic', 'Punya 3 post Teori yang mendapat suka.', 60, 'eye')
on conflict (id) do update set name = excluded.name, category = excluded.category, rarity = excluded.rarity, how = excluded.how, sort = excluded.sort, icon = excluded.icon;

create or replace function public.fahmzy_grant_badge(p_owner uuid, p_badge text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_owner is null or p_badge is null then return; end if;
  insert into public.fahmzy_user_badges (owner_id, badge_id)
  values (p_owner, p_badge)
  on conflict do nothing;
end $$;

create or replace function public.fahmzy_eval_badges(p_owner uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  reads int := 0;
  comments int := 0;
  marks int := 0;
  series_n int := 0;
  posts int := 0;
  teori_n int := 0;
  ups int := 0;
  chats int := 0;
  rank_n int := 0;
  is_adm boolean := false;
begin
  if p_owner is null then return; end if;

  select count(distinct chapter_id) into reads
    from public.fahmzy_access_logs
    where user_id = p_owner and event = 'chapter_open' and chapter_id is not null;

  select count(*) into comments from (
    select id from public.fahmzy_forum_comments where owner_id = p_owner and not deleted
    union all
    select id from public.fahmzy_series_comments where owner_id = p_owner and not deleted
  ) c;

  select coalesce(jsonb_array_length(bookmarks), 0) into marks
    from public.fahmzy_profiles where owner_id = p_owner;
  select greatest(marks, count(*)) into marks
    from public.fahmzy_series_bookmarks where owner_id = p_owner;

  select count(distinct series_id) into series_n
    from public.fahmzy_series_comments where owner_id = p_owner and not deleted;

  select count(*) into posts from public.fahmzy_forum_posts where owner_id = p_owner and not deleted;
  select count(*) into teori_n
    from public.fahmzy_forum_posts p
    where p.owner_id = p_owner and p.category = 'teori' and not p.deleted
      and exists (select 1 from public.fahmzy_forum_likes l where l.post_id = p.id);

  select count(*) into ups
    from public.fahmzy_forum_comment_votes v
    join public.fahmzy_forum_comments c on c.id = v.comment_id
    where c.owner_id = p_owner and v.value = 1 and v.owner_id <> p_owner;

  select count(*) into chats from public.fahmzy_chat_messages where owner_id = p_owner and not deleted;

  select count(*) into rank_n from auth.users u
    where u.created_at <= (select created_at from auth.users where id = p_owner);

  select exists (
    select 1 from auth.users u
    join public.fahmzy_admin_emails a on a.email = lower(u.email)
    where u.id = p_owner
  ) into is_adm;

  if is_adm then perform public.fahmzy_grant_badge(p_owner, 'dewa'); end if;
  if exists (select 1 from public.fahmzy_moderators where owner_id = p_owner) then
    perform public.fahmzy_grant_badge(p_owner, 'moderator');
  end if;
  if rank_n = 1 then perform public.fahmzy_grant_badge(p_owner, 'founder'); end if;
  if rank_n > 0 and rank_n <= 50 then perform public.fahmzy_grant_badge(p_owner, 'early'); end if;

  if reads >= 5 then perform public.fahmzy_grant_badge(p_owner, 'read_v'); end if;
  if reads >= 20 then perform public.fahmzy_grant_badge(p_owner, 'read_iv'); end if;
  if reads >= 50 then perform public.fahmzy_grant_badge(p_owner, 'read_iii'); end if;
  if reads >= 120 then perform public.fahmzy_grant_badge(p_owner, 'read_ii'); end if;
  if reads >= 300 then perform public.fahmzy_grant_badge(p_owner, 'read_i'); end if;

  if comments >= 5 then perform public.fahmzy_grant_badge(p_owner, 'kom_v'); end if;
  if comments >= 20 then perform public.fahmzy_grant_badge(p_owner, 'kom_iv'); end if;
  if comments >= 60 then perform public.fahmzy_grant_badge(p_owner, 'kom_iii'); end if;
  if comments >= 150 then perform public.fahmzy_grant_badge(p_owner, 'kom_ii'); end if;
  if comments >= 400 then perform public.fahmzy_grant_badge(p_owner, 'kom_i'); end if;

  if marks >= 3 then perform public.fahmzy_grant_badge(p_owner, 'kol_v'); end if;
  if marks >= 10 then perform public.fahmzy_grant_badge(p_owner, 'kol_iv'); end if;
  if marks >= 25 then perform public.fahmzy_grant_badge(p_owner, 'kol_iii'); end if;
  if marks >= 50 then perform public.fahmzy_grant_badge(p_owner, 'kol_ii'); end if;

  if series_n >= 3 then perform public.fahmzy_grant_badge(p_owner, 'jel_v'); end if;
  if series_n >= 8 then perform public.fahmzy_grant_badge(p_owner, 'jel_iv'); end if;
  if series_n >= 20 then perform public.fahmzy_grant_badge(p_owner, 'jel_iii'); end if;

  if posts >= 1 then perform public.fahmzy_grant_badge(p_owner, 'first_post'); end if;
  if ups >= 1 then perform public.fahmzy_grant_badge(p_owner, 'first_up'); end if;
  if chats >= 1 then perform public.fahmzy_grant_badge(p_owner, 'first_chat'); end if;
  if teori_n >= 3 then perform public.fahmzy_grant_badge(p_owner, 'teori'); end if;
end $$;

create or replace function public.fahmzy_badge_touch()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.fahmzy_eval_badges(coalesce(new.owner_id, old.owner_id));
  return coalesce(new, old);
end $$;

drop trigger if exists fahmzy_badge_forum_posts on public.fahmzy_forum_posts;
create trigger fahmzy_badge_forum_posts after insert on public.fahmzy_forum_posts
  for each row execute function public.fahmzy_badge_touch();
drop trigger if exists fahmzy_badge_forum_comments on public.fahmzy_forum_comments;
create trigger fahmzy_badge_forum_comments after insert on public.fahmzy_forum_comments
  for each row execute function public.fahmzy_badge_touch();
drop trigger if exists fahmzy_badge_series_comments on public.fahmzy_series_comments;
create trigger fahmzy_badge_series_comments after insert on public.fahmzy_series_comments
  for each row execute function public.fahmzy_badge_touch();

create or replace function public.fahmzy_refresh_my_badges()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) is null then return; end if;
  perform public.fahmzy_eval_badges((select auth.uid()));
end $$;

create or replace function public.fahmzy_badges_for(p_owners uuid[])
returns table (owner_id uuid, badge_id text, name text, rarity text, how text, icon text, category text)
language sql
stable
security definer
set search_path = public
as $$
  select ub.owner_id, b.id, b.name, b.rarity, b.how, b.icon, b.category
  from public.fahmzy_user_badges ub
  join public.fahmzy_badges b on b.id = ub.badge_id
  where p_owners is not null and ub.owner_id = any (p_owners)
  order by case b.rarity
    when 'dewa' then 0 when 'mythic' then 1 when 'legendary' then 2
    when 'epic' then 3 when 'rare' then 4 else 5 end, b.sort;
$$;

create or replace function public.fahmzy_forum_comment_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.pinned is distinct from old.pinned and not public.fahmzy_is_admin() then
    raise exception 'Hanya admin yang bisa pin komentar.';
  end if;
  if new.parent_id is not null then
    if exists (
      select 1 from public.fahmzy_forum_comments p
      where p.id = new.parent_id and p.parent_id is not null
    ) then
      select parent_id into new.parent_id from public.fahmzy_forum_comments where id = new.parent_id;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists fahmzy_forum_comment_pin on public.fahmzy_forum_comments;
create trigger fahmzy_forum_comment_pin before insert or update on public.fahmzy_forum_comments
  for each row execute function public.fahmzy_forum_comment_guard();

revoke all on function public.fahmzy_grant_badge(uuid, text) from public, anon, authenticated;
revoke all on function public.fahmzy_eval_badges(uuid) from public, anon, authenticated;
revoke all on function public.fahmzy_badge_touch() from public, anon, authenticated;
revoke all on function public.fahmzy_forum_comment_guard() from public, anon, authenticated;
revoke all on function public.fahmzy_refresh_my_badges() from public, anon;
revoke all on function public.fahmzy_badges_for(uuid[]) from public;
grant execute on function public.fahmzy_refresh_my_badges() to authenticated;
grant execute on function public.fahmzy_badges_for(uuid[]) to anon, authenticated;

-- Nilai awal untuk akun yang sudah ada.
do $$
declare r record;
begin
  for r in select owner_id from public.fahmzy_profiles where owner_id is not null loop
    perform public.fahmzy_eval_badges(r.owner_id);
  end loop;
end $$;
