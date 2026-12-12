-- Favourite teams (issue 23): Superliga clubs and national teams, men's and
-- women's. Extra detail on top of the interests (Superligaen, Herre/Kvinde
-- fodboldlandsholdet): matches with a favourite team are marked "Dit hold" and
-- shown first, and the crests and flags are shown on the profile.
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

-- Men's or women's team. The teams table doesn't say: the women's teams are
-- named like the men's ("Danmark"), so the competitions they play in tell.
-- A computed column, so the client can select teams (id, name, gender).
create or replace function public.gender(t public.teams)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1 from public.events e
      where (e.home_team_id = t.id or e.away_team_id = t.id)
        and (e.competition like '% for kvinder' or e.competition = 'A-Liga')
    ) then 'women'
    else 'men'
  end;
$$;

revoke execute on function public.gender(public.teams) from public, anon;
grant execute on function public.gender(public.teams) to authenticated;

-- The teams to pick from: clubs with a Superliga match, every national team we
-- have a match for, and any the user has already picked, so a relegated club
-- stays on their list.
create or replace function public.favourite_team_options()
returns setof public.teams
language sql
stable
security definer
set search_path = ''
as $$
  select t.*
  from public.teams t
  where (
      t.kind = 'club' and exists (
        select 1 from public.events e
        where e.competition = 'Superliga'
          and (e.home_team_id = t.id or e.away_team_id = t.id)
      )
    )
    or (
      t.kind = 'national' and exists (
        select 1 from public.events e
        where e.home_team_id = t.id or e.away_team_id = t.id
      )
    )
    or exists (
      select 1 from public.user_favourite_teams f
      where f.team_id = t.id and f.profile_id = (select auth.uid())
    )
  order by t.name;
$$;

revoke execute on function public.favourite_team_options() from public, anon;
grant execute on function public.favourite_team_options() to authenticated;
