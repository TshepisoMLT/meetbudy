begin;

alter table public.profiles
  drop constraint if exists profiles_username_check,
  drop constraint if exists profiles_country_code_check,
  drop constraint if exists profiles_complete_onboarding_fields;

alter table public.profiles
  add constraint profiles_username_check
    check (username is null or username ~ '^[a-z0-9_]{3,30}$') not valid,
  add constraint profiles_country_code_check
    check (country_code is null or country_code ~ '^[A-Z]{2}$') not valid,
  add constraint profiles_complete_onboarding_fields check (
    not onboarding_complete or (
      nullif(btrim(username), '') is not null
      and nullif(btrim(full_name), '') is not null
      and nullif(btrim(headline), '') is not null
      and nullif(btrim(city), '') is not null
      and country_code is not null
      and experience_level is not null
      and cardinality(skills) > 0
      and cardinality(looking_for) > 0
    )
  ) not valid;

alter table public.profiles enable row level security;

drop policy if exists "Signed-in users can read profiles" on public.profiles;
create policy "Signed-in users can read profiles"
  on public.profiles for select to authenticated
  using (
    id = (select auth.jwt() ->> 'sub')
    or (
      (select auth.jwt() ->> 'sub') is not null
      and onboarding_complete
    )
  );

revoke all on public.profiles from anon, authenticated;
grant select (
  id,
  username,
  full_name,
  avatar_url,
  headline,
  bio,
  city,
  country_code,
  experience_level,
  skills,
  looking_for,
  github_username,
  currently_building,
  onboarding_complete,
  created_at
) on public.profiles to authenticated;
grant insert (
  id,
  username,
  full_name,
  avatar_url,
  headline,
  bio,
  city,
  country_code,
  experience_level,
  skills,
  looking_for,
  github_username,
  currently_building,
  onboarding_complete
) on public.profiles to authenticated;
grant update (
  id,
  username,
  full_name,
  avatar_url,
  headline,
  bio,
  city,
  country_code,
  experience_level,
  skills,
  looking_for,
  github_username,
  currently_building,
  onboarding_complete
) on public.profiles to authenticated;

create or replace function public.discover_profiles(
  p_search text default null,
  p_city_only boolean default false,
  p_goal text default null,
  p_skill text default null,
  p_experience_level text default null
)
returns table (
  id text,
  username text,
  full_name text,
  avatar_url text,
  headline text,
  bio text,
  city text,
  country_code text,
  experience_level text,
  skills text[],
  looking_for text[],
  github_username text,
  currently_building text,
  match_score integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with viewer as (
    select p.id, p.skills, p.looking_for, p.city, p.country_code
    from public.profiles as p
    where p.id = (select auth.jwt() ->> 'sub')
  )
  select
    candidate.id,
    candidate.username,
    candidate.full_name,
    candidate.avatar_url,
    candidate.headline,
    candidate.bio,
    candidate.city,
    candidate.country_code,
    candidate.experience_level,
    candidate.skills,
    candidate.looking_for,
    candidate.github_username,
    candidate.currently_building,
    (
      (select count(*)::integer
       from unnest(candidate.skills) as candidate_skill(skill)
       where candidate_skill.skill = any(viewer.skills)) * 3
      + case when candidate.looking_for && viewer.looking_for then 2 else 0 end
      + case when (
          (viewer.looking_for @> array['mentor']::text[] and candidate.looking_for @> array['mentee']::text[])
          or (viewer.looking_for @> array['mentee']::text[] and candidate.looking_for @> array['mentor']::text[])
        ) then 3 else 0 end
      + case when candidate.city = viewer.city and candidate.country_code = viewer.country_code then 2 else 0 end
    )::integer as match_score
  from public.profiles as candidate
  cross join viewer
  where candidate.id <> viewer.id
    and candidate.onboarding_complete
    and (
      p_search is null or p_search = '' or
      candidate.username ilike '%' || trim(both '@' from p_search) || '%' or
      candidate.full_name ilike '%' || p_search || '%' or
      candidate.headline ilike '%' || p_search || '%' or
      exists (
        select 1 from unnest(candidate.skills) as candidate_skill(skill)
        where candidate_skill.skill ilike '%' || p_search || '%'
      )
    )
    and (not p_city_only or (candidate.city = viewer.city and candidate.country_code = viewer.country_code))
    and (p_goal is null or candidate.looking_for @> array[p_goal]::text[])
    and (p_skill is null or candidate.skills @> array[p_skill]::text[])
    and (p_experience_level is null or candidate.experience_level = p_experience_level)
  order by match_score desc, candidate.created_at desc
  limit 100;
$$;

revoke all on function public.discover_profiles(text, boolean, text, text, text) from public, anon;
grant execute on function public.discover_profiles(text, boolean, text, text, text) to authenticated;

commit;
