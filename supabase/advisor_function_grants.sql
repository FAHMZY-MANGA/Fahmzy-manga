-- FAHMZY MANGA: rapikan search_path dan cabut EXECUTE yang tidak dipakai frontend.
-- Jalankan setelah chat.sql, friends_profiles.sql, access_logs.sql, dan anti_judol.sql.
-- Aman dijalankan ulang.
-- Frontend masih memanggil:
--   fahmzy_admin_check, fahmzy_admin_post, fahmzy_admin_delete, fahmzy_friend_profile

alter function public.fahmzy_block_admin_email() set search_path = public;
alter function public.fahmzy_judol_hit(text) set search_path = public;

revoke all on function public.fahmzy_block_admin_email() from public, anon, authenticated;
revoke all on function public.fahmzy_chat_guard() from public, anon, authenticated;
revoke all on function public.fahmzy_admin_login(text, text) from public, anon, authenticated;
revoke all on function public.fahmzy_admin_logout(text) from public, anon, authenticated;
revoke all on function public.fahmzy_judol_hit(text) from public, anon, authenticated;
revoke all on function public.fahmzy_reject_judol() from public, anon, authenticated;
revoke all on function public.fahmzy_purge_access_logs() from public, anon, authenticated;
revoke all on function public.fahmzy_admin_ok(text) from public, anon, authenticated;

grant execute on function public.fahmzy_admin_check(text) to anon, authenticated;
grant execute on function public.fahmzy_admin_post(text, text, text, text, bigint, text, text) to anon, authenticated;
grant execute on function public.fahmzy_admin_delete(text, bigint) to anon, authenticated;
grant execute on function public.fahmzy_friend_profile(text, text) to anon, authenticated;
grant execute on function public.fahmzy_purge_access_logs() to service_role;
grant execute on function public.fahmzy_admin_ok(text) to service_role;
