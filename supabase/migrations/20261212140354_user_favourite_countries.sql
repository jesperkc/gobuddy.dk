-- Favourite national teams by country (issue 23). Any country can be picked,
-- not only those in `teams`, which only holds Denmark's opponents so far.
-- A match is "Dit hold" when one side is a national team of a favourite country
-- and gender: women's matches have a competition ending in "for kvinder".
--
-- user_favourite_teams is for clubs from now on, so favourite_team_options()
-- returns clubs only and the computed column teams.gender goes away.
--
-- Apply before deploying the client: it reads and writes the new table.

create table public.user_favourite_countries (
  profile_id uuid not null references public.profiles(profile_id) on delete cascade,
  -- ISO 3166-1, or 3166-2 for the British teams (GB-SCT), as teams.country_code
  country_code text not null check (country_code ~ '^[A-Z]{2}(-[A-Z]{3})?$'),
  gender text not null check (gender in ('men', 'women')),
  created_at timestamptz not null default now(),
  primary key (profile_id, country_code, gender)
);

alter table public.user_favourite_countries enable row level security;

-- Public on the profile, as interests are
create policy "Signed-in users can view favourite countries"
  on public.user_favourite_countries for select
  to authenticated
  using (true);

create policy "Owner or admin can add favourite countries"
  on public.user_favourite_countries for insert
  to authenticated
  with check (profile_id = (select auth.uid()) or (select public.is_admin()));

create policy "Owner or admin can remove favourite countries"
  on public.user_favourite_countries for delete
  to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_admin()));

grant select, insert, delete on public.user_favourite_countries to authenticated;
grant select, insert, update, delete on public.user_favourite_countries to service_role;

-- National teams picked as teams before this change become countries
insert into public.user_favourite_countries (profile_id, country_code, gender)
select f.profile_id, t.country_code, public.gender(t)
from public.user_favourite_teams f
join public.teams t on t.id = f.team_id
where t.kind = 'national' and t.country_code is not null
on conflict do nothing;

delete from public.user_favourite_teams f
using public.teams t
where t.id = f.team_id and t.kind = 'national';

-- Clubs only: those with a Superliga match, plus any the user has already
-- picked, so a relegated club stays on their list.
create or replace function public.favourite_team_options()
returns setof public.teams
language sql
stable
security definer
set search_path = ''
as $$
  select t.*
  from public.teams t
  where t.kind = 'club'
    and (
      exists (
        select 1 from public.events e
        where e.competition = 'Superliga'
          and (e.home_team_id = t.id or e.away_team_id = t.id)
      )
      or exists (
        select 1 from public.user_favourite_teams f
        where f.team_id = t.id and f.profile_id = (select auth.uid())
      )
    )
  order by t.name;
$$;

drop function public.gender(public.teams);
