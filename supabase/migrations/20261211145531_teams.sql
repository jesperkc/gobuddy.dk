-- The teams behind imported matches, so the app can draw a picture of each match:
-- two waving flags, or two cloths in the clubs' colours with their crests on top.
-- Filled in by the import-events function.
--
-- Apply before deploying import-events and before the client: both read and
-- write the new table and columns.

create table public.teams (
  -- Highlightly's team id
  id integer primary key,
  name text not null,
  kind text not null check (kind in ('club', 'national')),
  -- Clubs: main colour. Null shows GoBuddy's own colours.
  color text check (color ~ '^#[0-9a-f]{6}$'),
  -- National teams: ISO 3166-1, or 3166-2 for the British ones (GB-SCT), which have their own flags.
  country_code text check (country_code ~ '^[A-Z]{2}(-[A-Z]{3})?$'),
  -- Clubs: path in the event-images bucket
  crest_path text,
  -- Turns the crest off, so only the coloured cloth is shown. Set by hand, for
  -- example if a club asks us to stop. Takes effect at once and the import never
  -- changes it. All clubs: update public.teams set crest_hidden = true;
  crest_hidden boolean not null default false
);

alter table public.teams enable row level security;

-- No policies for writing, so only the service role can
create policy "Everyone can view teams"
  on public.teams for select
  to anon, authenticated
  using (true);
grant select on public.teams to anon, authenticated;
grant select, insert, update, delete on public.teams to service_role;

alter table public.events
  add column home_team_id integer references public.teams(id) on delete set null check (home_team_id is null or kind = 'official'),
  add column away_team_id integer references public.teams(id) on delete set null check (away_team_id is null or kind = 'official');

create index idx_events_home_team on public.events(home_team_id) where home_team_id is not null;
create index idx_events_away_team on public.events(away_team_id) where away_team_id is not null;
