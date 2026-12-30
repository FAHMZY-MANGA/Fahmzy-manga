-- Perbaiki syarat Pendiri dan Anggota Awal: pakai waktu daftar akun, bukan waktu ubah profil.
create or replace function public.fahmzy_eval_badges(p_owner uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  reads int := 0;
  comments int := 0;
  marks int := 0;
  series_n int := 0;
  posts int := 0;
  teori_n int := 0;
  ups int := 0;
  chats int := 0;
  rank_n int := 0;
  is_adm boolean := false;
begin
  if p_owner is null then return; end if;

  select count(distinct chapter_id) into reads
    from public.fahmzy_access_logs
    where user_id = p_owner and event = 'chapter_open' and chapter_id is not null;

  select count(*) into comments from (
    select id from public.fahmzy_forum_comments where owner_id = p_owner and not deleted
    union all
    select id from public.fahmzy_series_comments where owner_id = p_owner and not deleted
  ) c;

  select coalesce(jsonb_array_length(bookmarks), 0) into marks
    from public.fahmzy_profiles where owner_id = p_owner;
  select greatest(coalesce(marks, 0), count(*)) into marks
    from public.fahmzy_series_bookmarks where owner_id = p_owner;

  select count(distinct series_id) into series_n
    from public.fahmzy_series_comments where owner_id = p_owner and not deleted;

  select count(*) into posts from public.fahmzy_forum_posts where owner_id = p_owner and not deleted;
  select count(*) into teori_n
    from public.fahmzy_forum_posts p
    where p.owner_id = p_owner and p.category = 'teori' and not p.deleted
      and exists (select 1 from public.fahmzy_forum_likes l where l.post_id = p.id);

  select count(*) into ups
    from public.fahmzy_forum_comment_votes v
    join public.fahmzy_forum_comments c on c.id = v.comment_id
    where c.owner_id = p_owner and v.value = 1 and v.owner_id <> p_owner;

  select count(*) into chats from public.fahmzy_chat_messages where owner_id = p_owner and not deleted;

  select count(*) into rank_n from auth.users u
    where u.created_at <= (select created_at from auth.users where id = p_owner);

  select exists (
    select 1 from auth.users u
    join public.fahmzy_admin_emails a on a.email = lower(u.email)
    where u.id = p_owner
  ) into is_adm;

  if is_adm then perform public.fahmzy_grant_badge(p_owner, 'dewa'); end if;
  if exists (select 1 from public.fahmzy_moderators where owner_id = p_owner) then
    perform public.fahmzy_grant_badge(p_owner, 'moderator');
  end if;
  if rank_n = 1 then perform public.fahmzy_grant_badge(p_owner, 'founder'); end if;
  if rank_n > 0 and rank_n <= 50 then perform public.fahmzy_grant_badge(p_owner, 'early'); end if;

  if reads >= 5 then perform public.fahmzy_grant_badge(p_owner, 'read_v'); end if;
  if reads >= 20 then perform public.fahmzy_grant_badge(p_owner, 'read_iv'); end if;
  if reads >= 50 then perform public.fahmzy_grant_badge(p_owner, 'read_iii'); end if;
  if reads >= 120 then perform public.fahmzy_grant_badge(p_owner, 'read_ii'); end if;
  if reads >= 300 then perform public.fahmzy_grant_badge(p_owner, 'read_i'); end if;

  if comments >= 5 then perform public.fahmzy_grant_badge(p_owner, 'kom_v'); end if;
  if comments >= 20 then perform public.fahmzy_grant_badge(p_owner, 'kom_iv'); end if;
  if comments >= 60 then perform public.fahmzy_grant_badge(p_owner, 'kom_iii'); end if;
  if comments >= 150 then perform public.fahmzy_grant_badge(p_owner, 'kom_ii'); end if;
  if comments >= 400 then perform public.fahmzy_grant_badge(p_owner, 'kom_i'); end if;

  if marks >= 3 then perform public.fahmzy_grant_badge(p_owner, 'kol_v'); end if;
  if marks >= 10 then perform public.fahmzy_grant_badge(p_owner, 'kol_iv'); end if;
  if marks >= 25 then perform public.fahmzy_grant_badge(p_owner, 'kol_iii'); end if;
  if marks >= 50 then perform public.fahmzy_grant_badge(p_owner, 'kol_ii'); end if;

  if series_n >= 3 then perform public.fahmzy_grant_badge(p_owner, 'jel_v'); end if;
  if series_n >= 8 then perform public.fahmzy_grant_badge(p_owner, 'jel_iv'); end if;
  if series_n >= 20 then perform public.fahmzy_grant_badge(p_owner, 'jel_iii'); end if;

  if posts >= 1 then perform public.fahmzy_grant_badge(p_owner, 'first_post'); end if;
  if ups >= 1 then perform public.fahmzy_grant_badge(p_owner, 'first_up'); end if;
  if chats >= 1 then perform public.fahmzy_grant_badge(p_owner, 'first_chat'); end if;
  if teori_n >= 3 then perform public.fahmzy_grant_badge(p_owner, 'teori'); end if;
end $$;

delete from public.fahmzy_user_badges where badge_id in ('founder', 'early');
do $$
declare r record;
begin
  for r in select id from auth.users loop
    perform public.fahmzy_eval_badges(r.id);
  end loop;
end $$;
