-- profiles: 1:1 with auth.users
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null,
  last_initial text,
  dob date not null,
  goal text,
  level text,
  schedule_pref text,
  looking_for_types text[] default '{}',
  looking_for_text text,
  about text,
  discoverable boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- A user can read any discoverable profile, and always their own.
create policy profiles_select on public.profiles
  for select using (discoverable = true or id = auth.uid());

-- A user can insert only their own row.
create policy profiles_insert on public.profiles
  for insert with check (id = auth.uid());

-- A user can update only their own row.
create policy profiles_update on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
