-- FAHMZY MANGA: pengaturan baca per akun. Tamu memakai localStorage.

create table if not exists public.fahmzy_reader_prefs (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  read_mode text not null default 'auto' check (read_mode in ('auto', 'scroll', 'book')),
  auto_speed numeric not null default 2 check (auto_speed >= 0.5 and auto_speed <= 6),
  page_width text not null default 'fit' check (page_width in ('fit', 'wide')),
  reader_bg text not null default 'black' check (reader_bg in ('black', 'gray', 'white')),
  data_saver boolean not null default false,
  preload_next boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.fahmzy_reader_prefs enable row level security;
drop policy if exists reader_prefs_own on public.fahmzy_reader_prefs;
create policy reader_prefs_own on public.fahmzy_reader_prefs
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

revoke all on public.fahmzy_reader_prefs from anon, authenticated;
grant select, insert, update on public.fahmzy_reader_prefs to authenticated;
