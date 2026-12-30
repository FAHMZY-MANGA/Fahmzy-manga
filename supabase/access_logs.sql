-- FAHMZY MANGA: log akses chapter dan login.
-- Jalankan setelah supabase/auth_rls.sql.
-- Aman dijalankan ulang.
-- Log hanya ditulis Edge Function dengan service role. Klien tidak bisa membaca tabel ini.

create table if not exists public.fahmzy_access_logs (
  id             bigint generated always as identity primary key,
  user_id        uuid references auth.users (id) on delete set null,
  event          text not null check (event in ('login', 'chapter_open', 'suspicious')),
  manga_id       text check (manga_id is null or char_length(manga_id) <= 180),
  chapter_id     text check (chapter_id is null or char_length(chapter_id) <= 180),
  ip             text check (ip is null or char_length(ip) <= 64),
  user_agent     text check (user_agent is null or char_length(user_agent) <= 400),
  device_brand   text check (device_brand is null or char_length(device_brand) <= 40),
  device_model   text check (device_model is null or char_length(device_model) <= 80),
  os             text check (os is null or char_length(os) <= 40),
  os_version     text check (os_version is null or char_length(os_version) <= 40),
  browser        text check (browser is null or char_length(browser) <= 40),
  approx_country_code text check (approx_country_code is null or char_length(approx_country_code) <= 8),
  approx_country text check (approx_country is null or char_length(approx_country) <= 80),
  approx_region  text check (approx_region is null or char_length(approx_region) <= 80),
  approx_city    text check (approx_city is null or char_length(approx_city) <= 80),
  rate_key       text check (rate_key is null or char_length(rate_key) <= 80),
  suspicious     boolean not null default false,
  created_at     timestamptz not null default now()
);

alter table public.fahmzy_access_logs add column if not exists device_brand text;
alter table public.fahmzy_access_logs add column if not exists device_model text;
alter table public.fahmzy_access_logs add column if not exists os text;
alter table public.fahmzy_access_logs add column if not exists os_version text;
alter table public.fahmzy_access_logs add column if not exists browser text;
alter table public.fahmzy_access_logs add column if not exists approx_country_code text;

-- Laporan terjadwal membaca baris baru menurut waktu.
create index if not exists fahmzy_access_logs_created_idx
  on public.fahmzy_access_logs (created_at desc);
create index if not exists fahmzy_access_logs_created_at_idx
  on public.fahmzy_access_logs (created_at);
create index if not exists fahmzy_access_logs_user_idx
  on public.fahmzy_access_logs (user_id, created_at desc);
create index if not exists fahmzy_access_logs_rate_idx
  on public.fahmzy_access_logs (rate_key, created_at desc);
create index if not exists fahmzy_access_logs_ip_idx
  on public.fahmzy_access_logs (ip, created_at desc);

alter table public.fahmzy_access_logs enable row level security;
alter table public.fahmzy_access_logs force row level security;
revoke all on public.fahmzy_access_logs from anon, authenticated, public;

create table if not exists public.fahmzy_access_throttle (
  rate_key   text primary key check (char_length(rate_key) between 3 and 80),
  until_at   timestamptz not null,
  reason     text not null default 'rate',
  updated_at timestamptz not null default now()
);
alter table public.fahmzy_access_throttle enable row level security;
alter table public.fahmzy_access_throttle force row level security;
revoke all on public.fahmzy_access_throttle from anon, authenticated, public;

create table if not exists public.fahmzy_admin_emails (
  email text primary key
);
alter table public.fahmzy_admin_emails enable row level security;
alter table public.fahmzy_admin_emails force row level security;
revoke all on public.fahmzy_admin_emails from anon, authenticated, public;
insert into public.fahmzy_admin_emails (email)
values ('fahmiakbar097@gmail.com')
on conflict (email) do nothing;

create or replace function public.fahmzy_purge_access_logs()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed integer;
begin
  delete from public.fahmzy_access_logs
  where created_at < now() - interval '90 days';
  get diagnostics removed = row_count;
  delete from public.fahmzy_access_throttle
  where until_at < now() - interval '1 day';
  return removed;
end;
$$;
revoke all on function public.fahmzy_purge_access_logs() from public, anon, authenticated;

-- Retensi 90 hari. Aktifkan ekstensi pg_cron di Dashboard jika perintah ini gagal.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'fahmzy-access-log-retention',
  '20 3 * * *',
  $$ select public.fahmzy_purge_access_logs(); $$
);
