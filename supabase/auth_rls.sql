-- FAHMZY MANGA: ikat tulis profil, chat, dan teman ke sesi Supabase Auth.
-- Jalankan setelah chat.sql, friends.sql, friends_profiles.sql, dan profile_media.sql.
-- Aman dijalankan ulang. Baca publik tetap terbuka. Tulis anonim ditutup.

alter table public.fahmzy_profiles add column if not exists owner_id uuid references auth.users (id) on delete set null;
alter table public.fahmzy_chat_keys add column if not exists owner_id uuid references auth.users (id) on delete set null;
alter table public.fahmzy_chat_messages add column if not exists owner_id uuid references auth.users (id) on delete set null;
alter table public.fahmzy_friend_requests add column if not exists from_owner uuid references auth.users (id) on delete set null;
alter table public.fahmzy_friend_requests add column if not exists to_owner uuid references auth.users (id) on delete set null;

create index if not exists fahmzy_profiles_owner_idx on public.fahmzy_profiles (owner_id);
create index if not exists fahmzy_chat_keys_owner_idx on public.fahmzy_chat_keys (owner_id);
create index if not exists fahmzy_chat_messages_owner_idx on public.fahmzy_chat_messages (owner_id);
create index if not exists fahmzy_friend_from_owner_idx on public.fahmzy_friend_requests (from_owner);
create index if not exists fahmzy_friend_to_owner_idx on public.fahmzy_friend_requests (to_owner);

drop policy if exists profiles_insert on public.fahmzy_profiles;
create policy profiles_insert on public.fahmzy_profiles
  for insert to authenticated
  with check (owner_id = (select auth.uid()));
drop policy if exists profiles_update on public.fahmzy_profiles;
create policy profiles_update on public.fahmzy_profiles
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists chat_keys_insert on public.fahmzy_chat_keys;
create policy chat_keys_insert on public.fahmzy_chat_keys
  for insert to authenticated
  with check (owner_id = (select auth.uid()));
drop policy if exists chat_keys_update on public.fahmzy_chat_keys;
create policy chat_keys_update on public.fahmzy_chat_keys
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists chat_insert on public.fahmzy_chat_messages;
create policy chat_insert on public.fahmzy_chat_messages
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and is_admin = false
    and deleted = false
  );

drop policy if exists friend_insert on public.fahmzy_friend_requests;
create policy friend_insert on public.fahmzy_friend_requests
  for insert to authenticated
  with check (from_owner = (select auth.uid()) and status = 'pending');
drop policy if exists friend_update on public.fahmzy_friend_requests;
create policy friend_update on public.fahmzy_friend_requests
  for update to authenticated
  using (
    status = 'pending'
    and (
      from_owner = (select auth.uid())
      or to_owner = (select auth.uid())
      or exists (
        select 1 from public.fahmzy_profiles p
        where p.owner_id = (select auth.uid())
          and p.user_key = fahmzy_friend_requests.to_key
      )
    )
  )
  with check (status in ('accepted', 'declined'));

revoke insert, update, delete on public.fahmzy_profiles from anon;
revoke insert, update, delete on public.fahmzy_chat_keys from anon;
revoke insert, update, delete on public.fahmzy_chat_messages from anon;
revoke insert, update, delete on public.fahmzy_friend_requests from anon;

grant insert (user_key, owner_id, display_name, username, avatar, frame, bio, banner, reading, bookmarks, updated_at)
  on public.fahmzy_profiles to authenticated;
grant update (display_name, username, avatar, frame, bio, banner, reading, bookmarks, updated_at)
  on public.fahmzy_profiles to authenticated;
grant insert (user_key, owner_id, public_key, updated_at) on public.fahmzy_chat_keys to authenticated;
grant update (public_key, updated_at) on public.fahmzy_chat_keys to authenticated;
grant insert (room, user_key, owner_id, username, display_name, avatar, body, image_url, reply_to, reply_name, reply_snip)
  on public.fahmzy_chat_messages to authenticated;
grant insert (from_key, to_key, from_owner, to_owner, from_name, to_name, status)
  on public.fahmzy_friend_requests to authenticated;
grant update (status) on public.fahmzy_friend_requests to authenticated;

-- Login lama menyimpan hash password di tabel publik. Tutup RPC itu.
revoke all on function public.fahmzy_login(text, text) from public, anon, authenticated;
revoke all on function public.fahmzy_register(text, text, text) from public, anon, authenticated;
