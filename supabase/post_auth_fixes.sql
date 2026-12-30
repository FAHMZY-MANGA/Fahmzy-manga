-- FAHMZY MANGA: profil sesi Auth, kode teman, dan admin dari email login.
-- Jalankan setelah auth_rls.sql, friends_profiles.sql, chat.sql, dan access_logs.sql.
-- Aman dijalankan ulang.

create extension if not exists pgcrypto;

-- ---------- Profil milik sesi yang sedang masuk
-- Kolom privat (reading, bookmarks) hanya keluar lewat fahmzy_ensure_profile / fahmzy_friend_profile.
grant select (owner_id) on public.fahmzy_profiles to authenticated;

drop policy if exists profiles_read on public.fahmzy_profiles;
create policy profiles_read on public.fahmzy_profiles
  for select to anon, authenticated
  using (true);

-- Pembaca lain hanya melihat kolom publik lewat view ini, bukan seluruh tabel.
create or replace view public.fahmzy_public_profiles
with (security_invoker = true) as
select user_key, display_name, username, avatar, frame, bio, banner, updated_at
from public.fahmzy_profiles;

revoke all on public.fahmzy_public_profiles from public, anon, authenticated;
grant select on public.fahmzy_public_profiles to anon, authenticated;

create or replace function public.fahmzy_legacy_user_key(p_email text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  select substr(encode(digest('fahmzy-chat-user-v2|' || lower(trim(coalesce(p_email, ''))), 'sha256'), 'hex'), 1, 32);
$$;

create or replace function public.fahmzy_uid_user_key()
returns text
language sql
stable
set search_path = public, extensions
as $$
  select substr(encode(digest('fahmzy-user-v3|' || (select auth.uid())::text, 'sha256'), 'hex'), 1, 32);
$$;

create or replace function public.fahmzy_ensure_profile()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  uid uuid := (select auth.uid());
  mail text := lower(trim(coalesce((select auth.jwt() ->> 'email'), '')));
  legacy text;
  fresh text;
  prof public.fahmzy_profiles%rowtype;
  meta jsonb;
begin
  if uid is null then
    raise exception 'Masuk dulu.';
  end if;

  select * into prof from public.fahmzy_profiles where owner_id = uid;
  if found then
    return to_jsonb(prof);
  end if;

  legacy := public.fahmzy_legacy_user_key(mail);
  if mail <> '' then
    update public.fahmzy_profiles
      set owner_id = uid, updated_at = now()
      where user_key = legacy and owner_id is null
      returning * into prof;
    if found then
      return to_jsonb(prof);
    end if;
  end if;

  fresh := public.fahmzy_uid_user_key();
  select raw_user_meta_data into meta from auth.users where id = uid;
  insert into public.fahmzy_profiles (user_key, owner_id, display_name, username, avatar, frame, bio, banner)
  values (
    fresh,
    uid,
    left(coalesce(meta ->> 'name', meta ->> 'full_name', split_part(mail, '@', 1), 'Pembaca'), 40),
    left(coalesce(meta ->> 'username', split_part(mail, '@', 1), 'pembaca'), 30),
    nullif(left(coalesce(meta ->> 'avatar_url', meta ->> 'picture', ''), 500), ''),
    'fr-none',
    '',
    null
  )
  on conflict (user_key) do update
    set owner_id = excluded.owner_id
    where public.fahmzy_profiles.owner_id is null
  returning * into prof;

  if prof.user_key is null then
    select * into prof from public.fahmzy_profiles where owner_id = uid;
  end if;
  return to_jsonb(prof);
end $$;

create or replace function public.fahmzy_lookup_friend(p_query text)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  q text := lower(trim(coalesce(p_query, '')));
  hit public.fahmzy_profiles%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception 'Masuk dulu.';
  end if;
  if q = '' then
    return null;
  end if;
  select * into hit
  from public.fahmzy_profiles
  where lower(user_key) = q
     or lower(username) = q
     or lower(display_name) = q
  order by case when lower(user_key) = q then 0 when lower(username) = q then 1 else 2 end
  limit 1;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'user_key', hit.user_key,
    'display_name', hit.display_name,
    'username', hit.username,
    'owner_id', hit.owner_id
  );
end $$;

create or replace function public.fahmzy_friend_profile(p_viewer text, p_target text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  prof public.fahmzy_profiles%rowtype;
  friends boolean;
begin
  if p_viewer is null or p_target is null or char_length(p_viewer) < 8 or char_length(p_target) < 8 then
    raise exception 'Profil tidak valid.';
  end if;
  select * into prof from public.fahmzy_profiles where user_key = p_target;
  if not found then
    return jsonb_build_object('user_key', p_target, 'allowed', false, 'display_name', 'Teman', 'bio', '');
  end if;
  select exists (
    select 1 from public.fahmzy_friend_requests r
    where r.status = 'accepted'
      and ((r.from_key = p_viewer and r.to_key = p_target) or (r.from_key = p_target and r.to_key = p_viewer))
  ) into friends;
  return jsonb_build_object(
    'user_key', prof.user_key,
    'display_name', prof.display_name,
    'username', prof.username,
    'avatar', prof.avatar,
    'frame', prof.frame,
    'bio', prof.bio,
    'banner', prof.banner,
    'allowed', friends or p_viewer = p_target,
    'reading', case when friends or p_viewer = p_target then prof.reading else '[]'::jsonb end,
    'bookmarks', case when friends or p_viewer = p_target then prof.bookmarks else '[]'::jsonb end
  );
end $$;

-- Isi to_owner dari profil tujuan supaya Terima/Tolak lolos RLS.
create or replace function public.fahmzy_friend_request_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.from_owner is null then
    new.from_owner := (select auth.uid());
  end if;
  if new.to_owner is null then
    select owner_id into new.to_owner from public.fahmzy_profiles where user_key = new.to_key;
  end if;
  return new;
end $$;

drop trigger if exists fahmzy_friend_request_owner on public.fahmzy_friend_requests;
create trigger fahmzy_friend_request_owner
  before insert on public.fahmzy_friend_requests
  for each row execute function public.fahmzy_friend_request_owner();

-- ---------- Admin dari email sesi Supabase Auth
insert into public.fahmzy_admin_emails (email)
values ('fahmiakbar097@gmail.com'), ('storefahmzy7@gmail.com')
on conflict (email) do nothing;

create or replace function public.fahmzy_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.fahmzy_admin_emails a
    where a.email = lower(trim(coalesce((select auth.jwt() ->> 'email'), '')))
  );
$$;

create or replace function public.fahmzy_admin_ok(p_token text)
returns boolean
language sql
security definer
stable
set search_path = public, extensions
as $$
  select public.fahmzy_is_admin()
    or exists (
      select 1 from public.fahmzy_admin_sessions
      where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
        and expires_at > now()
    );
$$;

create or replace function public.fahmzy_admin_check(p_token text)
returns boolean
language sql
security definer
stable
set search_path = public, extensions
as $$
  select public.fahmzy_admin_ok(p_token);
$$;

create or replace function public.fahmzy_admin_post(
  p_token text, p_room text, p_body text, p_image text default null,
  p_reply_to bigint default null, p_reply_name text default null, p_reply_snip text default null
) returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_id bigint;
begin
  if not public.fahmzy_admin_ok(p_token) then raise exception 'Sesi admin tidak valid.'; end if;
  perform set_config('fahmzy.admin_rpc', 'on', true);
  insert into public.fahmzy_chat_messages
    (room, user_key, owner_id, username, display_name, body, image_url, reply_to, reply_name, reply_snip, is_admin)
  values (left(p_room, 40), 'admin-fahmzy', (select auth.uid()), 'admin', 'Admin FAHMZY', left(coalesce(p_body, ''), 2400),
          p_image, p_reply_to, left(p_reply_name, 40), left(p_reply_snip, 120), true)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.fahmzy_admin_delete(p_token text, p_id bigint)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.fahmzy_admin_ok(p_token) then raise exception 'Sesi admin tidak valid.'; end if;
  update public.fahmzy_chat_messages set deleted = true where id = p_id;
end $$;

drop policy if exists chat_insert on public.fahmzy_chat_messages;
create policy chat_insert on public.fahmzy_chat_messages
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and deleted = false
    and (
      (is_admin = false and room not in ('pengumuman', 'info-komik', 'rules', 'bantuan', 'f_pengumuman', 'f_infokomik'))
      or (is_admin = true and public.fahmzy_is_admin())
    )
  );

revoke all on function public.fahmzy_legacy_user_key(text) from public, anon, authenticated;
revoke all on function public.fahmzy_uid_user_key() from public, anon, authenticated;
revoke all on function public.fahmzy_ensure_profile() from public, anon;
revoke all on function public.fahmzy_lookup_friend(text) from public, anon;
revoke all on function public.fahmzy_is_admin() from public;
revoke all on function public.fahmzy_friend_request_owner() from public, anon, authenticated;
revoke all on function public.fahmzy_admin_ok(text) from public, anon, authenticated;

grant execute on function public.fahmzy_ensure_profile() to authenticated;
grant execute on function public.fahmzy_lookup_friend(text) to authenticated;
grant execute on function public.fahmzy_is_admin() to anon, authenticated;
grant execute on function public.fahmzy_friend_profile(text, text) to anon, authenticated;
grant execute on function public.fahmzy_admin_check(text) to anon, authenticated;
grant execute on function public.fahmzy_admin_post(text, text, text, text, bigint, text, text) to anon, authenticated;
grant execute on function public.fahmzy_admin_delete(text, bigint) to anon, authenticated;
grant execute on function public.fahmzy_admin_ok(text) to service_role;
