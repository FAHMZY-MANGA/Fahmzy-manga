-- FAHMZY MANGA: tolak teks judi di username, bio, chat, komentar, dan profil.
-- Jalankan setelah supabase/access_logs.sql.
-- Aman dijalankan ulang.

create or replace function public.fahmzy_judol_hit(p_text text)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  t text;
begin
  if p_text is null or btrim(p_text) = '' then
    return false;
  end if;
  t := lower(p_text);
  t := translate(t, '013457@$!', 'oieastasi');
  t := regexp_replace(t, '[^a-z0-9]+', ' ', 'g');
  if t ~ '(slot|gacor|maxwin|max win|togel|toto|judi|judol|casino|sbobet|deposit pulsa|rtp|scatter|zeus|pragmatic|situs bet|link alternatif|\mwd\M|wede)' then
    return true;
  end if;
  if lower(p_text) ~ '(https?://)?[a-z0-9.-]+\.(xyz|top|icu|bond|cfd|sbs|cyou|click|monster|quest)(/|\M)' then
    return true;
  end if;
  if lower(p_text) ~ '(slot|gacor|maxwin|togel|judi)[0-9\W_]{0,6}(gacor|slot|maxwin|resmi|online)' then
    return true;
  end if;
  return false;
end;
$$;

create or replace function public.fahmzy_reject_judol()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  blob text := '';
begin
  if tg_table_name = 'fahmzy_chat_messages' then
    blob := coalesce(new.body, '') || ' ' || coalesce(new.username, '') || ' ' || coalesce(new.display_name, '');
  elsif tg_table_name = 'fahmzy_profiles' then
    blob := coalesce(new.username, '') || ' ' || coalesce(new.display_name, '') || ' ' || coalesce(new.bio, '');
  elsif tg_table_name = 'fahmzy_friend_requests' then
    blob := coalesce(new.from_name, '') || ' ' || coalesce(new.to_name, '');
  end if;
  if public.fahmzy_judol_hit(blob) then
    begin
      insert into public.fahmzy_access_logs (user_id, event, suspicious, user_agent)
      values (auth.uid(), 'suspicious', true, left(blob, 400));
    exception when undefined_table then
      null;
    end;
    raise exception 'Teks ini tidak diizinkan. Hapus kata atau tautan judi, lalu kirim lagi.';
  end if;
  return new;
end;
$$;

drop trigger if exists fahmzy_judol_chat_t on public.fahmzy_chat_messages;
create trigger fahmzy_judol_chat_t
  before insert or update on public.fahmzy_chat_messages
  for each row execute function public.fahmzy_reject_judol();

drop trigger if exists fahmzy_judol_profile_t on public.fahmzy_profiles;
create trigger fahmzy_judol_profile_t
  before insert or update on public.fahmzy_profiles
  for each row execute function public.fahmzy_reject_judol();

drop trigger if exists fahmzy_judol_friend_t on public.fahmzy_friend_requests;
create trigger fahmzy_judol_friend_t
  before insert or update on public.fahmzy_friend_requests
  for each row execute function public.fahmzy_reject_judol();

revoke all on function public.fahmzy_judol_hit(text) from public, anon, authenticated;
revoke all on function public.fahmzy_reject_judol() from public, anon, authenticated;
