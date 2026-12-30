-- FAHMZY MANGA: foto profil, banner, dan penyimpanan gambar akun.
-- Urutan:
--   1. supabase/chat.sql
--   2. supabase/friends.sql
--   3. supabase/friends_profiles.sql
--   4. supabase/profile_media.sql
-- Aman dijalankan ulang.

alter table public.fahmzy_profiles drop constraint if exists fahmzy_profiles_avatar_check;
alter table public.fahmzy_profiles
  add constraint fahmzy_profiles_avatar_check
  check (avatar is null or (char_length(avatar) <= 500 and avatar ~ '^https://'));

alter table public.fahmzy_profiles add column if not exists banner text;
alter table public.fahmzy_profiles drop constraint if exists fahmzy_profiles_banner_check;
alter table public.fahmzy_profiles
  add constraint fahmzy_profiles_banner_check
  check (banner is null or (char_length(banner) <= 500 and banner ~ '^https://'));

grant select (banner) on public.fahmzy_profiles to anon, authenticated;
grant insert (banner) on public.fahmzy_profiles to anon, authenticated;
grant update (banner) on public.fahmzy_profiles to anon, authenticated;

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
    'banner', prof.banner,
    'bio', prof.bio,
    'allowed', friends or p_viewer = p_target,
    'reading', case when friends or p_viewer = p_target then prof.reading else '[]'::jsonb end,
    'bookmarks', case when friends or p_viewer = p_target then prof.bookmarks else '[]'::jsonb end
  );
end $$;
revoke all on function public.fahmzy_friend_profile(text, text) from public;
grant execute on function public.fahmzy_friend_profile(text, text) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fahmzy-profile', 'fahmzy-profile', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "fahmzy profile read" on storage.objects;
create policy "fahmzy profile read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'fahmzy-profile');

drop policy if exists "fahmzy profile upload" on storage.objects;
create policy "fahmzy profile upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'fahmzy-profile' and (storage.foldername(name))[1] = 'u');
