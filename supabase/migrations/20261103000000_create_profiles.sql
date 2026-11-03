create table if not exists public.profiles (
  id text primary key,
  username text,
  full_name text,
  avatar_url text,
  headline text,
  bio text,
  city text,
  country_code text,
  city_lat double precision,
  city_lng double precision,
  experience_level text check (
    experience_level is null or experience_level in ('student', 'junior', 'mid', 'senior', 'lead')
  ),
  skills text[] not null default '{}',
  looking_for text[] not null default '{}',
  github_username text,
  currently_building text,
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  constraint profiles_looking_for_allowed check (
    looking_for <@ array[
      'collaborator', 'mentor', 'mentee', 'co-founder', 'study buddy', 'job', 'just networking'
    ]::text[]
  )
);

create unique index if not exists profiles_username_ci_unique
  on public.profiles (lower(username))
  where username is not null;

alter table public.profiles enable row level security;

drop policy if exists "Signed-in users can read profiles" on public.profiles;
create policy "Signed-in users can read profiles"
  on public.profiles for select to authenticated
  using ((select auth.jwt() ->> 'sub') is not null);

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.jwt() ->> 'sub'));

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.jwt() ->> 'sub'))
  with check (id = (select auth.jwt() ->> 'sub'));

grant select, insert, update on public.profiles to authenticated;
