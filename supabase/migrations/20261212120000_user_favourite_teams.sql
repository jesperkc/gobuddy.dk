-- Favourite Superliga teams (issue 23). Extra detail on top of the "Superligaen"
-- interest: matches with a favourite team are marked "Dit hold" and shown first,
-- and the crests are shown on the profile.
--
-- Apply before deploying the client: it reads and writes the new table and calls
-- favourite_team_options().

create table public.user_favourite_teams (
  profile_id uuid not null references public.profiles(profile_id) on delete cascade,
  team_id integer not null references public.teams(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, team_id)
);

create index idx_user_favourite_teams_team on public.user_favourite_teams(team_id);

alter table public.user_favourite_teams enable row level security;

-- Public on the profile, as interests are
create policy "Signed-in users can view favourite teams"
  on public.user_favourite_teams for select
  to authenticated
  using (true);

create policy "Owner or admin can add favourite teams"
  on public.user_favourite_teams for insert
  to authenticated
  with check (profile_id = (select auth.uid()) or (select public.is_admin()));

create policy "Owner or admin can remove favourite teams"
  on public.user_favourite_teams for delete
  to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_admin()));

grant select, insert, delete on public.user_favourite_teams to authenticated;
grant select, insert, update, delete on public.user_favourite_teams to service_role;

-- The clubs to pick from: those with a Superliga match, plus any the user has
-- already picked, so a relegated club stays on their list.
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

revoke execute on function public.favourite_team_options() from public, anon;
grant execute on function public.favourite_team_options() to authenticated;
