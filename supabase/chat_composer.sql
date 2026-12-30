-- FAHMZY MANGA: spoiler dan kartu komik di pesan chat.
-- reply_to sudah ada di chat.sql. Jalankan setelah chat_admin_profile.sql.
-- Aman dijalankan ulang. RLS baca/tulis tidak diubah.

alter table public.fahmzy_chat_messages add column if not exists spoiler boolean not null default false;
alter table public.fahmzy_chat_messages add column if not exists comic_id text;
alter table public.fahmzy_chat_messages add column if not exists comic_title text;
alter table public.fahmzy_chat_messages add column if not exists comic_cover text;
alter table public.fahmzy_chat_messages add column if not exists comic_chapter text;

alter table public.fahmzy_chat_messages drop constraint if exists fahmzy_chat_messages_comic_id_check;
alter table public.fahmzy_chat_messages
  add constraint fahmzy_chat_messages_comic_id_check
  check (comic_id is null or char_length(comic_id) between 1 and 80);
alter table public.fahmzy_chat_messages drop constraint if exists fahmzy_chat_messages_comic_title_check;
alter table public.fahmzy_chat_messages
  add constraint fahmzy_chat_messages_comic_title_check
  check (comic_title is null or char_length(comic_title) between 1 and 120);
alter table public.fahmzy_chat_messages drop constraint if exists fahmzy_chat_messages_comic_cover_check;
alter table public.fahmzy_chat_messages
  add constraint fahmzy_chat_messages_comic_cover_check
  check (comic_cover is null or (char_length(comic_cover) <= 400 and comic_cover ~ '^https://'));
alter table public.fahmzy_chat_messages drop constraint if exists fahmzy_chat_messages_comic_chapter_check;
alter table public.fahmzy_chat_messages
  add constraint fahmzy_chat_messages_comic_chapter_check
  check (comic_chapter is null or char_length(comic_chapter) <= 40);

alter table public.fahmzy_chat_messages drop constraint if exists fahmzy_chat_messages_check;
alter table public.fahmzy_chat_messages
  add constraint fahmzy_chat_messages_check
  check (char_length(body) > 0 or image_url is not null or comic_id is not null);

grant select (spoiler, comic_id, comic_title, comic_cover, comic_chapter) on public.fahmzy_chat_messages to anon, authenticated;
grant insert (spoiler, comic_id, comic_title, comic_cover, comic_chapter) on public.fahmzy_chat_messages to authenticated;

create or replace function public.fahmzy_mention_search(p_q text)
returns table(user_key text, display_name text, username text, avatar text, frame text, is_admin boolean)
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
    ) as is_admin
  from public.fahmzy_profiles p
  where coalesce(p_q, '') = ''
     or p.username ilike '%' || p_q || '%'
     or p.display_name ilike '%' || p_q || '%'
  order by is_admin desc, p.display_name
  limit 20;
$$;
revoke all on function public.fahmzy_mention_search(text) from public;
grant execute on function public.fahmzy_mention_search(text) to anon, authenticated;
