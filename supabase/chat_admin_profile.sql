-- FAHMZY MANGA: pesan admin memakai profil asli, dan pemilik boleh menghapus pesannya sendiri.
-- Jalankan setelah post_auth_fixes.sql. Aman dijalankan ulang.

create or replace function public.fahmzy_admin_post(
  p_token text, p_room text, p_body text, p_image text default null,
  p_reply_to bigint default null, p_reply_name text default null, p_reply_snip text default null
) returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id bigint;
  prof public.fahmzy_profiles%rowtype;
  v_key text := 'admin-fahmzy';
  v_user text := 'admin';
  v_name text := 'Admin FAHMZY';
  v_avatar text := null;
begin
  if not public.fahmzy_admin_ok(p_token) then raise exception 'Sesi admin tidak valid.'; end if;
  if (select auth.uid()) is not null then
    select * into prof from public.fahmzy_profiles where owner_id = (select auth.uid());
    if found then
      v_key := prof.user_key;
      v_user := left(coalesce(nullif(prof.username, ''), 'admin'), 30);
      v_name := left(coalesce(nullif(prof.display_name, ''), v_user), 40);
      v_avatar := case when prof.avatar ~ '^https://[a-z0-9.-]*googleusercontent\.com/' and char_length(prof.avatar) <= 300 then prof.avatar else null end;
    end if;
  end if;
  perform set_config('fahmzy.admin_rpc', 'on', true);
  insert into public.fahmzy_chat_messages
    (room, user_key, owner_id, username, display_name, avatar, body, image_url, reply_to, reply_name, reply_snip, is_admin)
  values (left(p_room, 40), v_key, (select auth.uid()), v_user, v_name, v_avatar, left(coalesce(p_body, ''), 2400),
          p_image, p_reply_to, left(p_reply_name, 40), left(p_reply_snip, 120), true)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.fahmzy_chat_profiles(p_keys text[], p_owners uuid[])
returns table(user_key text, owner_id uuid, display_name text, avatar text, frame text)
language sql
stable
security definer
set search_path = public
as $$
  select p.user_key, p.owner_id, p.display_name, p.avatar, p.frame
  from public.fahmzy_profiles p
  where (p_keys is not null and p.user_key = any (p_keys))
     or (p_owners is not null and p.owner_id = any (p_owners));
$$;

create or replace function public.fahmzy_delete_own_message(p_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Masuk dulu.';
  end if;
  update public.fahmzy_chat_messages
    set deleted = true
    where id = p_id
      and deleted = false
      and owner_id = (select auth.uid());
  if not found then
    raise exception 'Pesan ini bukan milik kamu.';
  end if;
end $$;

revoke all on function public.fahmzy_admin_post(text, text, text, text, bigint, text, text) from public;
revoke all on function public.fahmzy_chat_profiles(text[], uuid[]) from public;
revoke all on function public.fahmzy_delete_own_message(bigint) from public, anon;

grant execute on function public.fahmzy_admin_post(text, text, text, text, bigint, text, text) to anon, authenticated;
grant execute on function public.fahmzy_chat_profiles(text[], uuid[]) to anon, authenticated;
grant execute on function public.fahmzy_delete_own_message(bigint) to authenticated;
