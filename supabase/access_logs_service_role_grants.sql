-- FAHMZY MANGA: hak service_role untuk log akses.
-- Jalankan setelah supabase/access_logs.sql.
-- Aman dijalankan ulang.

grant select, insert on public.fahmzy_access_logs to service_role;
grant usage, select on sequence public.fahmzy_access_logs_id_seq to service_role;
grant select, insert, update on public.fahmzy_access_throttle to service_role;
grant select on public.fahmzy_admin_emails to service_role;
grant execute on function public.fahmzy_purge_access_logs() to service_role;
grant execute on function public.fahmzy_admin_ok(text) to service_role;

notify pgrst, 'reload schema';
