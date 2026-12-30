-- =====================================================================
-- FAHMZY MANGA: chat Komunitas + akun admin (jalankan SEKALI di Supabase)
-- Supabase Dashboard -> SQL Editor -> New query -> tempel semua -> Run
-- Aman dijalankan ulang.
-- Setelah itu jalankan baris terakhir (ganti PASSWORD_ADMIN_KAMU).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Admin (hanya bisa dibaca fungsi di bawah, tidak bisa lewat API biasa)
create table if not exists public.fahmzy_admin (
  email      text primary key,
  pw_hash    text not null,
  updated_at timestamptz not null default now()
);
alter table public.fahmzy_admin enable row level security;
revoke all on public.fahmzy_admin from anon, authenticated;

create table if not exists public.fahmzy_admin_sessions (
  token_hash text primary key,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
alter table public.fahmzy_admin_sessions enable row level security;
revoke all on public.fahmzy_admin_sessions from anon, authenticated;

-- ---------- Pesan chat
create table if not exists public.fahmzy_chat_messages (
  id           bigint generated always as identity primary key,
  room         text not null check (char_length(room) between 1 and 40),
  user_key     text not null check (char_length(user_key) between 8 and 64),
  username     text not null check (char_length(username) between 1 and 30),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar       text check (avatar is null or (char_length(avatar) <= 300 and avatar ~ '^https://[a-z0-9.-]*googleusercontent\.com/')),
  body         text not null default '' check (char_length(body) <= 2400),
  image_url    text check (image_url is null or (char_length(image_url) <= 400 and image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/fahmzy-chat/')),
  reply_to     bigint,
  reply_name   text check (reply_name is null or char_length(reply_name) <= 40),
  reply_snip   text check (reply_snip is null or char_length(reply_snip) <= 120),
  is_admin     boolean not null default false,
  deleted      boolean not null default false,
  created_at   timestamptz not null default now(),
  check (char_length(body) > 0 or image_url is not null)
);
create index if not exists fahmzy_chat_room_id_idx on public.fahmzy_chat_messages (room, id desc);
create index if not exists fahmzy_chat_user_time_idx on public.fahmzy_chat_messages (user_key, created_at desc);

alter table public.fahmzy_chat_messages enable row level security;
drop policy if exists chat_read on public.fahmzy_chat_messages;
create policy chat_read on public.fahmzy_chat_messages
  for select to anon, authenticated using (not deleted);
drop policy if exists chat_insert on public.fahmzy_chat_messages;
create policy chat_insert on public.fahmzy_chat_messages
  for insert to anon, authenticated with check (is_admin = false and deleted = false);

revoke all on public.fahmzy_chat_messages from anon, authenticated;
grant select on public.fahmzy_chat_messages to anon, authenticated;
-- anon hanya boleh mengisi kolom ini (is_admin, deleted, id, waktu tidak bisa dipalsukan)
grant insert (room, user_key, username, display_name, avatar, body, image_url, reply_to, reply_name, reply_snip)
  on public.fahmzy_chat_messages to anon, authenticated;

-- ---------- Aturan di sisi server: kanal baca-saja, nama admin dilindungi, anti-spam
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
     and new.room !~ '^f_[a-z]{3,20}$' then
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
drop trigger if exists fahmzy_chat_guard_t on public.fahmzy_chat_messages;
create trigger fahmzy_chat_guard_t before insert on public.fahmzy_chat_messages
  for each row execute function public.fahmzy_chat_guard();
revoke all on function public.fahmzy_chat_guard() from public, anon, authenticated;

-- ---------- Fungsi admin
create or replace function public.fahmzy_admin_set(p_email text, p_pass text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if char_length(coalesce(p_pass, '')) < 8 then raise exception 'Password admin minimal 8 karakter.'; end if;
  insert into public.fahmzy_admin (email, pw_hash)
    values (lower(p_email), crypt(p_pass, gen_salt('bf', 10)))
  on conflict (email) do update set pw_hash = excluded.pw_hash, updated_at = now();
  delete from public.fahmzy_admin_sessions;
  -- email admin tidak boleh dipakai sebagai akun biasa
  if to_regclass('public.fahmzy_users') is not null then
    execute format('delete from public.fahmzy_users where lower(email) = %L', lower(p_email));
    execute 'create or replace function public.fahmzy_block_admin_email() returns trigger language plpgsql security definer set search_path = public as $f$
      begin
        if exists (select 1 from public.fahmzy_admin a where a.email = lower(new.email)) then
          raise exception ''Email ini khusus admin.'';
        end if;
        return new;
      end $f$';
    execute 'drop trigger if exists fahmzy_block_admin_email_t on public.fahmzy_users';
    execute 'create trigger fahmzy_block_admin_email_t before insert or update on public.fahmzy_users
             for each row execute function public.fahmzy_block_admin_email()';
  end if;
end $$;
revoke all on function public.fahmzy_admin_set(text, text) from public, anon, authenticated;

create or replace function public.fahmzy_admin_login(p_email text, p_pass text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_hash text; v_token text;
begin
  select pw_hash into v_hash from public.fahmzy_admin where email = lower(p_email);
  if v_hash is null or crypt(p_pass, v_hash) <> v_hash then
    perform pg_sleep(1.5);              -- memperlambat tebak password
    return null;
  end if;
  delete from public.fahmzy_admin_sessions where expires_at < now();
  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.fahmzy_admin_sessions (token_hash, expires_at)
    values (encode(digest(v_token, 'sha256'), 'hex'), now() + interval '30 days');
  return v_token;
end $$;

create or replace function public.fahmzy_admin_ok(p_token text) returns boolean
language sql security definer stable set search_path = public, extensions as $$
  select exists (select 1 from public.fahmzy_admin_sessions
                 where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
                   and expires_at > now());
$$;

create or replace function public.fahmzy_admin_check(p_token text) returns boolean
language sql security definer stable set search_path = public, extensions as $$
  select public.fahmzy_admin_ok(p_token);
$$;

create or replace function public.fahmzy_admin_logout(p_token text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from public.fahmzy_admin_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

create or replace function public.fahmzy_admin_post(
  p_token text, p_room text, p_body text, p_image text default null,
  p_reply_to bigint default null, p_reply_name text default null, p_reply_snip text default null
) returns bigint
language plpgsql security definer set search_path = public, extensions as $$
declare v_id bigint;
begin
  if not public.fahmzy_admin_ok(p_token) then raise exception 'Sesi admin tidak valid.'; end if;
  perform set_config('fahmzy.admin_rpc', 'on', true);
  insert into public.fahmzy_chat_messages
    (room, user_key, username, display_name, body, image_url, reply_to, reply_name, reply_snip, is_admin)
  values (left(p_room, 40), 'admin-fahmzy', 'admin', 'Admin FAHMZY', left(coalesce(p_body, ''), 2400),
          p_image, p_reply_to, left(p_reply_name, 40), left(p_reply_snip, 120), true)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.fahmzy_admin_delete(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.fahmzy_admin_ok(p_token) then raise exception 'Sesi admin tidak valid.'; end if;
  update public.fahmzy_chat_messages set deleted = true where id = p_id;
end $$;

revoke all on function public.fahmzy_admin_login(text, text) from public;
revoke all on function public.fahmzy_admin_ok(text) from public, anon, authenticated;
revoke all on function public.fahmzy_admin_check(text) from public;
revoke all on function public.fahmzy_admin_logout(text) from public;
revoke all on function public.fahmzy_admin_post(text, text, text, text, bigint, text, text) from public;
revoke all on function public.fahmzy_admin_delete(text, bigint) from public;
revoke all on function public.fahmzy_admin_login(text, text) from anon, authenticated;
grant execute on function public.fahmzy_admin_check(text) to anon, authenticated;
revoke all on function public.fahmzy_admin_logout(text) from anon, authenticated;
grant execute on function public.fahmzy_admin_post(text, text, text, text, bigint, text, text) to anon, authenticated;
grant execute on function public.fahmzy_admin_delete(text, bigint) to anon, authenticated;

-- ---------- Penyimpanan gambar chat (maks 1,5 MB, hanya gambar)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fahmzy-chat', 'fahmzy-chat', true, 1572864, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 1572864,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "fahmzy chat upload" on storage.objects;
create policy "fahmzy chat upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'fahmzy-chat' and (storage.foldername(name))[1] = 'u');

-- ---------- TERAKHIR: tetapkan password admin (jalankan sebagai query terpisah)
-- select public.fahmzy_admin_set('fahmiakbar097@gmail.com', 'PASSWORD_ADMIN_KAMU');
