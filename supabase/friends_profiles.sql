-- FAHMZY MANGA: kunci chat pribadi, profil teman, dan batas pesan terenkripsi.
-- Urutan menjalankan SQL di Supabase SQL Editor:
--   1. supabase/chat.sql
--   2. supabase/friends.sql
--   3. supabase/friends_profiles.sql
-- Aman dijalankan ulang.
--
-- Catatan keamanan:
-- Situs ini memakai anon key, bukan sesi Supabase Auth. user_key dikirim klien.
-- RLS di bawah membatasi bentuk data, tetapi tidak bisa membuktikan identitas
-- seperti auth.uid(). Isi chat pribadi tetap terenkripsi di perangkat.

create table if not exists public.fahmzy_chat_keys (
  user_key    text primary key check (char_length(user_key) between 8 and 64),
  public_key  text not null check (char_length(public_key) between 40 and 200),
  updated_at  timestamptz not null default now()
);
alter table public.fahmzy_chat_keys enable row level security;
drop policy if exists chat_keys_read on public.fahmzy_chat_keys;
create policy chat_keys_read on public.fahmzy_chat_keys
  for select to anon, authenticated using (true);
drop policy if exists chat_keys_insert on public.fahmzy_chat_keys;
create policy chat_keys_insert on public.fahmzy_chat_keys
  for insert to anon, authenticated with check (true);
drop policy if exists chat_keys_update on public.fahmzy_chat_keys;
create policy chat_keys_update on public.fahmzy_chat_keys
  for update to anon, authenticated using (true) with check (true);
revoke all on public.fahmzy_chat_keys from anon, authenticated;
grant select, insert on public.fahmzy_chat_keys to anon, authenticated;
grant update (public_key, updated_at) on public.fahmzy_chat_keys to anon, authenticated;

create table if not exists public.fahmzy_profiles (
  user_key      text primary key check (char_length(user_key) between 8 and 64),
  display_name  text not null check (char_length(display_name) between 1 and 40),
  username      text not null check (char_length(username) between 1 and 30),
  avatar        text check (avatar is null or (char_length(avatar) <= 300 and avatar ~ '^https://')),
  frame         text not null default 'fr-none' check (char_length(frame) between 1 and 40),
  bio           text not null default '' check (char_length(bio) <= 180),
  reading       jsonb not null default '[]'::jsonb,
  bookmarks     jsonb not null default '[]'::jsonb,
  updated_at    timestamptz not null default now()
);
create index if not exists fahmzy_profiles_username_idx on public.fahmzy_profiles (username);
alter table public.fahmzy_profiles enable row level security;
-- Kolom publik boleh dibaca untuk mencari teman. Daftar bacaan hanya keluar lewat RPC.
drop policy if exists profiles_read on public.fahmzy_profiles;
create policy profiles_read on public.fahmzy_profiles
  for select to anon, authenticated using (true);
drop policy if exists profiles_insert on public.fahmzy_profiles;
create policy profiles_insert on public.fahmzy_profiles
  for insert to anon, authenticated with check (true);
drop policy if exists profiles_update on public.fahmzy_profiles;
create policy profiles_update on public.fahmzy_profiles
  for update to anon, authenticated using (true) with check (true);
revoke all on public.fahmzy_profiles from anon, authenticated;
grant select (user_key, display_name, username, avatar, frame, bio, updated_at) on public.fahmzy_profiles to anon, authenticated;
grant insert (user_key, display_name, username, avatar, frame, bio, reading, bookmarks, updated_at) on public.fahmzy_profiles to anon, authenticated;
grant update (display_name, username, avatar, frame, bio, reading, bookmarks, updated_at) on public.fahmzy_profiles to anon, authenticated;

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
    'allowed', friends or p_viewer = p_target,
    'reading', case when friends or p_viewer = p_target then prof.reading else '[]'::jsonb end,
    'bookmarks', case when friends or p_viewer = p_target then prof.bookmarks else '[]'::jsonb end
  );
end $$;
revoke all on function public.fahmzy_friend_profile(text, text) from public;
grant execute on function public.fahmzy_friend_profile(text, text) to anon, authenticated;

-- Pesan DM terenkripsi lebih panjang dari teks biasa.
alter table public.fahmzy_chat_messages drop constraint if exists fahmzy_chat_messages_body_check;
alter table public.fahmzy_chat_messages drop constraint if exists fahmzy_chat_messages_reply_snip_check;
alter table public.fahmzy_chat_messages
  add constraint fahmzy_chat_messages_body_check check (char_length(body) <= 8000);
alter table public.fahmzy_chat_messages
  add constraint fahmzy_chat_messages_reply_snip_check check (reply_snip is null or char_length(reply_snip) <= 120);
