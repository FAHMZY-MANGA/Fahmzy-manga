-- FAHMZY MANGA: panel admin, kustomisasi lencana, dan gaya nama.
-- Semua tulis-menulis admin dicek dengan fahmzy_is_admin(). Non-admin tidak mendapat data.

create or replace function public.fahmzy_color_ok(p text)
returns boolean language sql immutable as $$
  select p is null or p = '' or p ~ '^#[0-9A-Fa-f]{6}$';
$$;

create or replace function public.fahmzy_name_color_ok(p text)
returns boolean language plpgsql immutable as $$
declare r int; g int; b int; lum numeric;
begin
  if p is null or p = '' then return true; end if;
  if p !~ '^#[0-9A-Fa-f]{6}$' then return false; end if;
  r := ('x' || substr(p, 2, 2))::bit(8)::int;
  g := ('x' || substr(p, 4, 2))::bit(8)::int;
  b := ('x' || substr(p, 6, 2))::bit(8)::int;
  lum := (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum >= 0.42;
end $$;

create or replace function public.fahmzy_svg_ok(p text)
returns boolean language sql immutable as $$
  select p is null or (
    char_length(p) between 20 and 12000
    and p ~* '^\s*<svg[\s>]'
    and p !~* '<script|foreignObject|onload|onclick|onerror|javascript:|data:text/html|<iframe'
  );
$$;

alter table public.fahmzy_badges add column if not exists custom boolean not null default false;
alter table public.fahmzy_badges add column if not exists color text;
alter table public.fahmzy_badges add column if not exists color2 text;
alter table public.fahmzy_badges add column if not exists glow boolean not null default false;
alter table public.fahmzy_badges add column if not exists glow_level numeric not null default 0.4;
alter table public.fahmzy_badges add column if not exists shimmer boolean not null default false;
alter table public.fahmzy_badges add column if not exists icon_url text;
alter table public.fahmzy_badges add column if not exists svg text;

create table if not exists public.fahmzy_user_style (
  owner_id uuid primary key,
  name_color text,
  name_color2 text,
  name_animated boolean not null default false,
  bubble_color text,
  frame text,
  name_glow boolean not null default false,
  updated_by uuid,
  updated_at timestamptz not null default now()
);
alter table public.fahmzy_user_style enable row level security;
drop policy if exists style_read on public.fahmzy_user_style;
create policy style_read on public.fahmzy_user_style for select to anon, authenticated using (true);
revoke all on public.fahmzy_user_style from anon, authenticated;
grant select on public.fahmzy_user_style to anon, authenticated;

create table if not exists public.fahmzy_style_defaults (
  id int primary key default 1 check (id = 1),
  admin_name_color text not null default '#F6D58A',
  admin_badge jsonb not null default '{"color":"#F6D58A","color2":"#64D8CB","glow":true,"glow_level":0.55,"shimmer":true}'::jsonb,
  dewa_badge jsonb not null default '{"color":"#FFE08A","color2":"#64D8CB","glow":true,"glow_level":0.8,"shimmer":true}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.fahmzy_style_defaults (id) values (1) on conflict (id) do nothing;
alter table public.fahmzy_style_defaults enable row level security;
drop policy if exists style_defaults_read on public.fahmzy_style_defaults;
create policy style_defaults_read on public.fahmzy_style_defaults for select to anon, authenticated using (true);
revoke all on public.fahmzy_style_defaults from anon, authenticated;
grant select on public.fahmzy_style_defaults to anon, authenticated;

create table if not exists public.fahmzy_badge_gifts (
  id bigint generated always as identity primary key,
  badge_id text not null,
  recipient uuid not null,
  actor uuid,
  action text not null check (action in ('give', 'revoke')),
  note text check (note is null or char_length(note) <= 180),
  created_at timestamptz not null default now()
);
alter table public.fahmzy_badge_gifts enable row level security;
revoke all on public.fahmzy_badge_gifts from anon, authenticated;

create table if not exists public.fahmzy_badge_notices (
  id bigint generated always as identity primary key,
  owner_id uuid not null,
  badge_id text not null,
  badge_name text not null,
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.fahmzy_badge_notices enable row level security;
drop policy if exists badge_notice_own on public.fahmzy_badge_notices;
create policy badge_notice_own on public.fahmzy_badge_notices
  for select to authenticated using (owner_id = (select auth.uid()));
revoke all on public.fahmzy_badge_notices from anon, authenticated;
grant select on public.fahmzy_badge_notices to authenticated;

create table if not exists public.fahmzy_app_copy (
  id int primary key default 1 check (id = 1),
  changelog jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.fahmzy_app_copy (id) values (1) on conflict (id) do nothing;
alter table public.fahmzy_app_copy enable row level security;
drop policy if exists app_copy_read on public.fahmzy_app_copy;
create policy app_copy_read on public.fahmzy_app_copy for select to anon, authenticated using (true);
revoke all on public.fahmzy_app_copy from anon, authenticated;
grant select on public.fahmzy_app_copy to anon, authenticated;

insert into storage.buckets (id, name, public)
values ('fahmzy-badges', 'fahmzy-badges', true)
on conflict (id) do nothing;

drop policy if exists fahmzy_badge_read on storage.objects;
create policy fahmzy_badge_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'fahmzy-badges');
drop policy if exists fahmzy_badge_write on storage.objects;
create policy fahmzy_badge_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fahmzy-badges' and public.fahmzy_is_admin());

create or replace function public.fahmzy_require_admin()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.fahmzy_is_admin() then
    raise exception 'Hanya admin.';
  end if;
end $$;

create or replace function public.fahmzy_admin_chat_history(
  p_room text default '', p_q text default '', p_user text default '',
  p_from timestamptz default null, p_to timestamptz default null,
  p_deleted boolean default false, p_limit int default 30, p_offset int default 0
) returns table (
  id bigint, room text, username text, display_name text, body text,
  deleted boolean, created_at timestamptz, total bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  p_limit := greatest(1, least(coalesce(p_limit, 30), 50));
  p_offset := greatest(0, coalesce(p_offset, 0));
  return query
  with src as (
    select m.*
    from public.fahmzy_chat_messages m
    where m.room not like 'dm_%'
      and (coalesce(p_room, '') = '' or m.room = p_room)
      and (p_deleted or not m.deleted)
      and (coalesce(p_user, '') = '' or m.username ilike '%' || p_user || '%' or m.display_name ilike '%' || p_user || '%')
      and (coalesce(p_q, '') = '' or m.body ilike '%' || p_q || '%')
      and (p_from is null or m.created_at >= p_from)
      and (p_to is null or m.created_at < p_to + interval '1 day')
  )
  select s.id, s.room, s.username, s.display_name,
    case when s.body like 'fzd1.%' then '[pesan terenkripsi]' else s.body end,
    s.deleted, s.created_at, (select count(*) from src)
  from src s
  order by s.id desc
  limit p_limit offset p_offset;
end $$;

create or replace function public.fahmzy_admin_chat_delete(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  update public.fahmzy_chat_messages
    set deleted = true
    where id = p_id and room not like 'dm_%';
end $$;

create or replace function public.fahmzy_admin_forum_reports()
returns table (id bigint, post_id bigint, comment_id bigint, reason text, created_at timestamptz, title text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  return query
  select r.id, r.post_id, r.comment_id, r.reason, r.created_at,
    coalesce(p.title, left(c.body, 80), '')
  from public.fahmzy_forum_reports r
  left join public.fahmzy_forum_posts p on p.id = r.post_id
  left join public.fahmzy_forum_comments c on c.id = r.comment_id
  order by r.id desc
  limit 50;
end $$;

create or replace function public.fahmzy_admin_forum_pins()
returns table (kind text, id bigint, title text, pinned boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  return query
  select 'post'::text, p.id, p.title, p.pinned
  from public.fahmzy_forum_posts p
  where not p.deleted
  order by p.pinned desc, p.id desc
  limit 40;
end $$;

create or replace function public.fahmzy_admin_forum_pin(p_id bigint, p_pinned boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  update public.fahmzy_forum_posts set pinned = coalesce(p_pinned, false) where id = p_id;
end $$;

create or replace function public.fahmzy_admin_users(p_q text default '', p_limit int default 30, p_offset int default 0)
returns table (owner_id uuid, username text, display_name text, badges text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  p_limit := greatest(1, least(coalesce(p_limit, 30), 50));
  return query
  select p.owner_id, p.username, p.display_name,
    coalesce((
      select string_agg(b.name, ', ' order by b.sort)
      from public.fahmzy_user_badges ub
      join public.fahmzy_badges b on b.id = ub.badge_id
      where ub.owner_id = p.owner_id
    ), '')
  from public.fahmzy_profiles p
  where p.owner_id is not null
    and (coalesce(p_q, '') = '' or p.username ilike '%' || p_q || '%' or p.display_name ilike '%' || p_q || '%')
  order by p.display_name
  limit p_limit offset greatest(0, coalesce(p_offset, 0));
end $$;

create or replace function public.fahmzy_admin_save_badge(
  p_id text, p_name text, p_how text, p_rarity text,
  p_color text, p_color2 text, p_glow boolean, p_glow_level numeric,
  p_shimmer boolean, p_icon text, p_icon_url text, p_svg text
) returns text language plpgsql security definer set search_path = public as $$
declare v_id text;
begin
  perform public.fahmzy_require_admin();
  if coalesce(p_name, '') = '' or char_length(p_name) > 32 then raise exception 'Nama lencana tidak valid.'; end if;
  if lower(coalesce(p_rarity, '')) not in ('common','rare','epic','legendary','mythic','dewa') then raise exception 'Kelangkaan tidak valid.'; end if;
  if not public.fahmzy_color_ok(p_color) or not public.fahmzy_color_ok(p_color2) then raise exception 'Warna tidak valid.'; end if;
  if not public.fahmzy_svg_ok(p_svg) then raise exception 'SVG tidak aman.'; end if;
  if p_icon_url is not null and p_icon_url <> '' and p_icon_url !~ '^https://[a-z0-9.-]+\.supabase\.co/storage/v1/object/public/fahmzy-badges/' then
    raise exception 'Ikon harus dari penyimpanan lencana.';
  end if;
  v_id := coalesce(nullif(p_id, ''), 'c_' || substr(md5(p_name || clock_timestamp()::text), 1, 10));
  if exists (select 1 from public.fahmzy_badges where id = v_id and custom = false) then
    raise exception 'Lencana bawaan tidak diubah di sini.';
  end if;
  insert into public.fahmzy_badges (id, name, category, rarity, how, sort, icon, custom, color, color2, glow, glow_level, shimmer, icon_url, svg)
  values (
    v_id, left(p_name, 32), 'custom', lower(p_rarity), left(coalesce(p_how, ''), 180), 900,
    left(coalesce(p_icon, 'star'), 24), true, nullif(p_color, ''), nullif(p_color2, ''),
    coalesce(p_glow, false), greatest(0, least(coalesce(p_glow_level, 0.4), 1)),
    coalesce(p_shimmer, false), nullif(p_icon_url, ''), nullif(p_svg, '')
  )
  on conflict (id) do update set
    name = excluded.name, rarity = excluded.rarity, how = excluded.how, icon = excluded.icon,
    color = excluded.color, color2 = excluded.color2, glow = excluded.glow, glow_level = excluded.glow_level,
    shimmer = excluded.shimmer, icon_url = excluded.icon_url, svg = excluded.svg
  where public.fahmzy_badges.custom;
  return v_id;
end $$;

create or replace function public.fahmzy_admin_delete_badge(p_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  delete from public.fahmzy_user_badges where badge_id = p_id and exists (
    select 1 from public.fahmzy_badges b where b.id = p_id and b.custom
  );
  delete from public.fahmzy_badges where id = p_id and custom;
end $$;

create or replace function public.fahmzy_admin_gift_badge(p_owner uuid, p_badge text, p_note text, p_give boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  perform public.fahmzy_require_admin();
  select name into v_name from public.fahmzy_badges where id = p_badge;
  if v_name is null then raise exception 'Lencana tidak ditemukan.'; end if;
  if p_give then
    insert into public.fahmzy_user_badges (owner_id, badge_id) values (p_owner, p_badge)
    on conflict do nothing;
    insert into public.fahmzy_badge_notices (owner_id, badge_id, badge_name) values (p_owner, p_badge, v_name);
  else
    delete from public.fahmzy_user_badges where owner_id = p_owner and badge_id = p_badge;
  end if;
  insert into public.fahmzy_badge_gifts (badge_id, recipient, actor, action, note)
  values (p_badge, p_owner, (select auth.uid()), case when p_give then 'give' else 'revoke' end, left(nullif(p_note, ''), 180));
end $$;

create or replace function public.fahmzy_admin_gift_log()
returns table (id bigint, badge_id text, recipient uuid, action text, note text, created_at timestamptz, username text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  return query
  select g.id, g.badge_id, g.recipient, g.action, g.note, g.created_at, coalesce(p.username, '')
  from public.fahmzy_badge_gifts g
  left join public.fahmzy_profiles p on p.owner_id = g.recipient
  order by g.id desc
  limit 40;
end $$;

create or replace function public.fahmzy_admin_set_style(
  p_owner uuid, p_name_color text, p_name_color2 text, p_animated boolean,
  p_bubble text, p_frame text, p_glow boolean
) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  if not public.fahmzy_name_color_ok(p_name_color) or not public.fahmzy_name_color_ok(p_name_color2) then
    raise exception 'Warna nama harus cukup terang agar terbaca.';
  end if;
  if not public.fahmzy_color_ok(p_bubble) then raise exception 'Warna gelembung tidak valid.'; end if;
  insert into public.fahmzy_user_style (owner_id, name_color, name_color2, name_animated, bubble_color, frame, name_glow, updated_by, updated_at)
  values (p_owner, nullif(p_name_color, ''), nullif(p_name_color2, ''), coalesce(p_animated, false), nullif(p_bubble, ''), nullif(p_frame, ''), coalesce(p_glow, false), (select auth.uid()), now())
  on conflict (owner_id) do update set
    name_color = excluded.name_color, name_color2 = excluded.name_color2, name_animated = excluded.name_animated,
    bubble_color = excluded.bubble_color, frame = excluded.frame, name_glow = excluded.name_glow,
    updated_by = excluded.updated_by, updated_at = now();
end $$;

create or replace function public.fahmzy_admin_set_defaults(p_admin_color text, p_admin_badge jsonb, p_dewa_badge jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  if not public.fahmzy_name_color_ok(p_admin_color) then raise exception 'Warna nama admin harus cukup terang.'; end if;
  update public.fahmzy_style_defaults
    set admin_name_color = p_admin_color,
        admin_badge = coalesce(p_admin_badge, admin_badge),
        dewa_badge = coalesce(p_dewa_badge, dewa_badge),
        updated_at = now()
    where id = 1;
end $$;

create or replace function public.fahmzy_admin_save_changelog(p_lines jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.fahmzy_require_admin();
  if jsonb_typeof(p_lines) <> 'array' then raise exception 'Changelog harus berupa daftar.'; end if;
  update public.fahmzy_app_copy set changelog = p_lines, updated_at = now() where id = 1;
end $$;

create or replace function public.fahmzy_my_badge_notices()
returns table (id bigint, badge_name text)
language sql security definer set search_path = public as $$
  update public.fahmzy_badge_notices
    set seen = true
    where owner_id = (select auth.uid()) and not seen
  returning id, badge_name;
$$;

create or replace function public.fahmzy_styles_for(p_owners uuid[])
returns setof public.fahmzy_user_style
language sql stable security definer set search_path = public as $$
  select * from public.fahmzy_user_style where owner_id = any (p_owners);
$$;

revoke all on function public.fahmzy_require_admin() from public, anon, authenticated;
revoke all on function public.fahmzy_admin_chat_history(text, text, text, timestamptz, timestamptz, boolean, int, int) from public, anon;
revoke all on function public.fahmzy_admin_chat_delete(bigint) from public, anon;
revoke all on function public.fahmzy_admin_forum_reports() from public, anon;
revoke all on function public.fahmzy_admin_forum_pins() from public, anon;
revoke all on function public.fahmzy_admin_forum_pin(bigint, boolean) from public, anon;
revoke all on function public.fahmzy_admin_users(text, int, int) from public, anon;
revoke all on function public.fahmzy_admin_save_badge(text, text, text, text, text, text, boolean, numeric, boolean, text, text, text) from public, anon;
revoke all on function public.fahmzy_admin_delete_badge(text) from public, anon;
revoke all on function public.fahmzy_admin_gift_badge(uuid, text, text, boolean) from public, anon;
revoke all on function public.fahmzy_admin_gift_log() from public, anon;
revoke all on function public.fahmzy_admin_set_style(uuid, text, text, boolean, text, text, boolean) from public, anon;
revoke all on function public.fahmzy_admin_set_defaults(text, jsonb, jsonb) from public, anon;
revoke all on function public.fahmzy_admin_save_changelog(jsonb) from public, anon;
revoke all on function public.fahmzy_my_badge_notices() from public, anon;

grant execute on function public.fahmzy_admin_chat_history(text, text, text, timestamptz, timestamptz, boolean, int, int) to authenticated;
grant execute on function public.fahmzy_admin_chat_delete(bigint) to authenticated;
grant execute on function public.fahmzy_admin_forum_reports() to authenticated;
grant execute on function public.fahmzy_admin_forum_pins() to authenticated;
grant execute on function public.fahmzy_admin_forum_pin(bigint, boolean) to authenticated;
grant execute on function public.fahmzy_admin_users(text, int, int) to authenticated;
grant execute on function public.fahmzy_admin_save_badge(text, text, text, text, text, text, boolean, numeric, boolean, text, text, text) to authenticated;
grant execute on function public.fahmzy_admin_delete_badge(text) to authenticated;
grant execute on function public.fahmzy_admin_gift_badge(uuid, text, text, boolean) to authenticated;
grant execute on function public.fahmzy_admin_gift_log() to authenticated;
grant execute on function public.fahmzy_admin_set_style(uuid, text, text, boolean, text, text, boolean) to authenticated;
grant execute on function public.fahmzy_admin_set_defaults(text, jsonb, jsonb) to authenticated;
grant execute on function public.fahmzy_admin_save_changelog(jsonb) to authenticated;
grant execute on function public.fahmzy_my_badge_notices() to authenticated;
grant execute on function public.fahmzy_styles_for(uuid[]) to anon, authenticated;

create or replace function public.fahmzy_style_by_username(p_username text)
returns table (
  owner_id uuid, name_color text, name_color2 text, name_animated boolean,
  bubble_color text, frame text, name_glow boolean
)
language sql stable security definer set search_path = public as $$
  select s.owner_id, s.name_color, s.name_color2, s.name_animated, s.bubble_color, s.frame, s.name_glow
  from public.fahmzy_profiles p
  join public.fahmzy_user_style s on s.owner_id = p.owner_id
  where lower(p.username) = lower(coalesce(p_username, ''))
  limit 1;
$$;
revoke all on function public.fahmzy_style_by_username(text) from public;
grant execute on function public.fahmzy_style_by_username(text) to anon, authenticated;
grant select on public.fahmzy_badges to anon, authenticated;
