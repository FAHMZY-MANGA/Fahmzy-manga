-- FAHMZY MANGA: sertakan owner_id pada pencarian mention agar lencana bisa ditampilkan.
drop function if exists public.fahmzy_mention_search(text);
create function public.fahmzy_mention_search(p_q text)
returns table(user_key text, display_name text, username text, avatar text, frame text, is_admin boolean, owner_id uuid)
language sql
stable
security definer
set search_path = public
as $$
  select p.user_key, p.display_name, p.username, p.avatar, p.frame,
    exists (
      select 1 from auth.users u
      join public.fahmzy_admin_emails a on a.email = lower(u.email)
      where u.id = p.owner_id
    ) as is_admin,
    p.owner_id
  from public.fahmzy_profiles p
  where coalesce(p_q, '') = ''
     or p.username ilike '%' || p_q || '%'
     or p.display_name ilike '%' || p_q || '%'
  order by is_admin desc, p.display_name
  limit 20;
$$;
revoke all on function public.fahmzy_mention_search(text) from public;
grant execute on function public.fahmzy_mention_search(text) to anon, authenticated;
