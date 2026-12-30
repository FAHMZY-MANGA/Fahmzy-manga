-- FAHMZY MANGA: komentar, review, rating, dan statistik per serial.
-- Jalankan setelah post_auth_fixes.sql dan anti_judol.sql. Aman dijalankan ulang.

create table if not exists public.fahmzy_series_comments (
  id bigint generated always as identity primary key,
  series_id text not null check (char_length(series_id) between 1 and 180),
  owner_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  username text,
  avatar text,
  frame text,
  body text not null check (char_length(body) between 1 and 1000),
  is_admin boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.fahmzy_series_comment_votes (
  comment_id bigint not null references public.fahmzy_series_comments (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, owner_id)
);

create table if not exists public.fahmzy_series_reviews (
  id bigint generated always as identity primary key,
  series_id text not null check (char_length(series_id) between 1 and 180),
  owner_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  username text,
  avatar text,
  frame text,
  body text not null check (char_length(body) between 1 and 2000),
  art text check (art is null or char_length(art) <= 20),
  story text check (story is null or char_length(story) <= 20),
  score text check (score is null or char_length(score) <= 20),
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  unique (series_id, owner_id)
);

create table if not exists public.fahmzy_series_ratings (
  series_id text not null check (char_length(series_id) between 1 and 180),
  owner_id uuid not null references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (series_id, owner_id)
);

create table if not exists public.fahmzy_series_stats (
  series_id text primary key check (char_length(series_id) between 1 and 180),
  views bigint not null default 0,
  bookmarks bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.fahmzy_series_bookmarks (
  series_id text not null check (char_length(series_id) between 1 and 180),
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (series_id, owner_id)
);

create index if not exists fahmzy_series_comments_series_idx
  on public.fahmzy_series_comments (series_id, created_at desc);
create index if not exists fahmzy_series_reviews_series_idx
  on public.fahmzy_series_reviews (series_id, created_at desc);
create index if not exists fahmzy_series_ratings_series_idx
  on public.fahmzy_series_ratings (series_id);
create index if not exists fahmzy_series_bookmarks_series_idx
  on public.fahmzy_series_bookmarks (series_id);

alter table public.fahmzy_series_comments enable row level security;
alter table public.fahmzy_series_comment_votes enable row level security;
alter table public.fahmzy_series_reviews enable row level security;
alter table public.fahmzy_series_ratings enable row level security;
alter table public.fahmzy_series_stats enable row level security;
alter table public.fahmzy_series_bookmarks enable row level security;

drop policy if exists series_comments_read on public.fahmzy_series_comments;
create policy series_comments_read on public.fahmzy_series_comments
  for select to anon, authenticated using (not deleted);
drop policy if exists series_comments_insert on public.fahmzy_series_comments;
create policy series_comments_insert on public.fahmzy_series_comments
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and deleted = false);
drop policy if exists series_comments_update on public.fahmzy_series_comments;
create policy series_comments_update on public.fahmzy_series_comments
  for update to authenticated
  using (owner_id = (select auth.uid()) or public.fahmzy_is_admin())
  with check (owner_id = (select auth.uid()) or public.fahmzy_is_admin());

drop policy if exists series_votes_read on public.fahmzy_series_comment_votes;
create policy series_votes_read on public.fahmzy_series_comment_votes
  for select to anon, authenticated using (true);
drop policy if exists series_votes_insert on public.fahmzy_series_comment_votes;
create policy series_votes_insert on public.fahmzy_series_comment_votes
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists series_votes_delete on public.fahmzy_series_comment_votes;
create policy series_votes_delete on public.fahmzy_series_comment_votes
  for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists series_reviews_read on public.fahmzy_series_reviews;
create policy series_reviews_read on public.fahmzy_series_reviews
  for select to anon, authenticated using (not deleted);
drop policy if exists series_reviews_insert on public.fahmzy_series_reviews;
create policy series_reviews_insert on public.fahmzy_series_reviews
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and deleted = false);
drop policy if exists series_reviews_update on public.fahmzy_series_reviews;
create policy series_reviews_update on public.fahmzy_series_reviews
  for update to authenticated
  using (owner_id = (select auth.uid()) or public.fahmzy_is_admin())
  with check (owner_id = (select auth.uid()) or public.fahmzy_is_admin());

drop policy if exists series_ratings_read on public.fahmzy_series_ratings;
create policy series_ratings_read on public.fahmzy_series_ratings
  for select to anon, authenticated using (true);
drop policy if exists series_ratings_insert on public.fahmzy_series_ratings;
create policy series_ratings_insert on public.fahmzy_series_ratings
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists series_ratings_update on public.fahmzy_series_ratings;
create policy series_ratings_update on public.fahmzy_series_ratings
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists series_stats_read on public.fahmzy_series_stats;
create policy series_stats_read on public.fahmzy_series_stats
  for select to anon, authenticated using (true);

drop policy if exists series_bookmarks_read on public.fahmzy_series_bookmarks;
create policy series_bookmarks_read on public.fahmzy_series_bookmarks
  for select to anon, authenticated using (true);
drop policy if exists series_bookmarks_insert on public.fahmzy_series_bookmarks;
create policy series_bookmarks_insert on public.fahmzy_series_bookmarks
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists series_bookmarks_delete on public.fahmzy_series_bookmarks;
create policy series_bookmarks_delete on public.fahmzy_series_bookmarks
  for delete to authenticated using (owner_id = (select auth.uid()));

grant select on public.fahmzy_series_comments, public.fahmzy_series_comment_votes,
  public.fahmzy_series_reviews, public.fahmzy_series_ratings, public.fahmzy_series_stats,
  public.fahmzy_series_bookmarks to anon, authenticated;
grant insert (series_id, owner_id, display_name, username, avatar, frame, body)
  on public.fahmzy_series_comments to authenticated;
grant update (deleted) on public.fahmzy_series_comments to authenticated;
grant insert (comment_id, owner_id) on public.fahmzy_series_comment_votes to authenticated;
grant delete on public.fahmzy_series_comment_votes to authenticated;
grant insert (series_id, owner_id, display_name, username, avatar, frame, body, art, story, score)
  on public.fahmzy_series_reviews to authenticated;
grant update (body, art, story, score, deleted) on public.fahmzy_series_reviews to authenticated;
grant insert (series_id, owner_id, rating) on public.fahmzy_series_ratings to authenticated;
grant update (rating, updated_at) on public.fahmzy_series_ratings to authenticated;
grant insert (series_id, owner_id) on public.fahmzy_series_bookmarks to authenticated;
grant delete on public.fahmzy_series_bookmarks to authenticated;

create or replace function public.fahmzy_series_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  blob text := '';
  recent int;
begin
  if tg_table_name = 'fahmzy_series_comments' then
    blob := coalesce(new.body, '');
    if tg_op = 'INSERT' then
      select count(*) into recent from public.fahmzy_series_comments
        where owner_id = new.owner_id and created_at > now() - interval '4 seconds';
      if recent > 0 then raise exception 'Terlalu cepat. Tunggu sebentar sebelum berkomentar lagi.'; end if;
    end if;
    new.is_admin := public.fahmzy_is_admin();
  elsif tg_table_name = 'fahmzy_series_reviews' then
    blob := coalesce(new.body, '');
  end if;
  if public.fahmzy_judol_hit(blob) then
    raise exception 'Teks ini tidak diizinkan. Hapus kata atau tautan judi, lalu kirim lagi.';
  end if;
  return new;
end $$;

drop trigger if exists fahmzy_series_comments_guard on public.fahmzy_series_comments;
create trigger fahmzy_series_comments_guard
  before insert or update on public.fahmzy_series_comments
  for each row execute function public.fahmzy_series_guard();
drop trigger if exists fahmzy_series_reviews_guard on public.fahmzy_series_reviews;
create trigger fahmzy_series_reviews_guard
  before insert or update on public.fahmzy_series_reviews
  for each row execute function public.fahmzy_series_guard();

create or replace function public.fahmzy_series_touch(p_series text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_series is null or char_length(btrim(p_series)) < 1 or char_length(p_series) > 180 then
    return;
  end if;
  insert into public.fahmzy_series_stats (series_id, views, bookmarks, updated_at)
  values (btrim(p_series), 1, 0, now())
  on conflict (series_id) do update
    set views = public.fahmzy_series_stats.views + 1,
        updated_at = now();
end $$;

create or replace function public.fahmzy_series_bookmark(p_series text, p_on boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := (select auth.uid());
  n bigint;
begin
  if uid is null then raise exception 'Masuk dulu.'; end if;
  if p_series is null or char_length(btrim(p_series)) < 1 then return; end if;
  if p_on then
    insert into public.fahmzy_series_bookmarks (series_id, owner_id)
    values (btrim(p_series), uid)
    on conflict do nothing;
  else
    delete from public.fahmzy_series_bookmarks
      where series_id = btrim(p_series) and owner_id = uid;
  end if;
  select count(*) into n from public.fahmzy_series_bookmarks where series_id = btrim(p_series);
  insert into public.fahmzy_series_stats (series_id, views, bookmarks, updated_at)
  values (btrim(p_series), 0, n, now())
  on conflict (series_id) do update
    set bookmarks = n, updated_at = now();
end $$;

create or replace function public.fahmzy_series_summary(p_series text)
returns table (
  rating numeric,
  rating_count bigint,
  bookmarks bigint,
  views bigint,
  rank bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with mine as (
    select
      round(avg(r.rating)::numeric, 1) as rating,
      count(r.rating) as rating_count
    from public.fahmzy_series_ratings r
    where r.series_id = p_series
  ),
  st as (
    select coalesce(s.views, 0) as views, coalesce(s.bookmarks, 0) as bookmarks
    from public.fahmzy_series_stats s
    where s.series_id = p_series
  ),
  ranked as (
    select series_id, rank() over (order by views desc, series_id) as rank
    from public.fahmzy_series_stats
    where views > 0
  )
  select
    mine.rating,
    mine.rating_count,
    coalesce((select bookmarks from st), 0),
    coalesce((select views from st), 0),
    (select rank from ranked where series_id = p_series)
  from mine;
$$;

create or replace function public.fahmzy_series_readers(p_series text)
returns table (
  owner_id uuid,
  display_name text,
  username text,
  avatar text,
  frame text
)
language sql
stable
security definer
set search_path = public
as $$
  select p.owner_id, p.display_name, p.username, p.avatar, p.frame
  from (
    select c.owner_id, max(c.created_at) as last_at
    from public.fahmzy_series_comments c
    where c.series_id = p_series and not c.deleted
    group by c.owner_id
    union
    select r.owner_id, max(r.updated_at)
    from public.fahmzy_series_ratings r
    where r.series_id = p_series
    group by r.owner_id
    union
    select v.owner_id, max(v.created_at)
    from public.fahmzy_series_reviews v
    where v.series_id = p_series and not v.deleted
    group by v.owner_id
  ) a
  join public.fahmzy_profiles p on p.owner_id = a.owner_id
  order by a.last_at desc
  limit 8;
$$;

revoke all on function public.fahmzy_series_guard() from public, anon, authenticated;
revoke all on function public.fahmzy_series_touch(text) from public;
revoke all on function public.fahmzy_series_bookmark(text, boolean) from public, anon;
revoke all on function public.fahmzy_series_summary(text) from public;
revoke all on function public.fahmzy_series_readers(text) from public;

grant execute on function public.fahmzy_series_touch(text) to anon, authenticated;
grant execute on function public.fahmzy_series_bookmark(text, boolean) to authenticated;
grant execute on function public.fahmzy_series_summary(text) to anon, authenticated;
grant execute on function public.fahmzy_series_readers(text) to anon, authenticated;
