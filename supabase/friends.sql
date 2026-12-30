-- FAHMZY MANGA: permintaan teman dan daftar teman.
-- Urutan: 1) supabase/chat.sql  2) supabase/friends.sql  3) supabase/friends_profiles.sql
-- Aman dijalankan ulang.

create table if not exists public.fahmzy_friend_requests (
  id          bigint generated always as identity primary key,
  from_key    text not null check (char_length(from_key) between 8 and 64),
  to_key      text not null check (char_length(to_key) between 8 and 64),
  from_name   text not null check (char_length(from_name) between 1 and 40),
  to_name     text not null check (char_length(to_name) between 1 and 40),
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at  timestamptz not null default now(),
  check (from_key <> to_key)
);
create index if not exists fahmzy_friend_to_idx on public.fahmzy_friend_requests (to_key, status);
create index if not exists fahmzy_friend_from_idx on public.fahmzy_friend_requests (from_key, status);

alter table public.fahmzy_friend_requests enable row level security;
drop policy if exists friend_read on public.fahmzy_friend_requests;
create policy friend_read on public.fahmzy_friend_requests
  for select to anon, authenticated using (true);
drop policy if exists friend_insert on public.fahmzy_friend_requests;
create policy friend_insert on public.fahmzy_friend_requests
  for insert to anon, authenticated
  with check (status = 'pending');
drop policy if exists friend_update on public.fahmzy_friend_requests;
create policy friend_update on public.fahmzy_friend_requests
  for update to anon, authenticated
  using (status = 'pending')
  with check (status in ('accepted', 'declined'));

revoke all on public.fahmzy_friend_requests from anon, authenticated;
grant select, insert on public.fahmzy_friend_requests to anon, authenticated;
grant update (status) on public.fahmzy_friend_requests to anon, authenticated;

-- Izinkan ruang chat pribadi antar teman: dm_<hex>
create or replace function public.fahmzy_chat_guard() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if coalesce(current_setting('fahmzy.admin_rpc', true), '') = 'on' then
    return new;
  end if;
  if new.room in ('pengumuman', 'info-komik', 'rules', 'bantuan') then
    raise exception 'Kanal ini hanya bisa diisi admin.';
  end if;
  if new.room not in ('umum','rekomendasi','teori-spoiler','fanart','off-topic','bt-bt-bt-bt','respon-aduan')
     and new.room !~ '^f_[a-z]{3,20}$'
     and new.room !~ '^dm_[a-f0-9]{16,40}$' then
    raise exception 'Kanal tidak dikenal.';
  end if;
  if new.username ~* '(admin|fahmzy|moderator)' or new.display_name ~* '(admin|fahmzy|moderator)' then
    raise exception 'Nama yang memakai kata admin/fahmzy/moderator dilindungi.';
  end if;
  if exists (select 1 from public.fahmzy_chat_messages m
             where m.user_key = new.user_key and m.created_at > now() - interval '2 seconds') then
    raise exception 'Terlalu cepat, tunggu sebentar.';
  end if;
  new.is_admin := false;
  new.deleted := false;
  return new;
end $$;
