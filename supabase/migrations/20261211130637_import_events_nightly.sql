-- Nightly import of big events. Deploy the import-events function first, since
-- the job starts calling it as soon as this has run.

-- What the source said last time. Lets the import tell "the source moved the
-- match" from "an admin corrected the time", which it must not overwrite.
alter table public.events
  add column source_starts_at timestamptz check (source_starts_at is null or kind = 'official');

-- Shown to everyone instead of only people nearby, e.g. national team matches.
alter table public.events
  add column nationwide boolean not null default false check (not nationwide or kind = 'official');

-- Outcome of the latest run per source, shown to admins. Written by the function.
create table public.event_imports (
  source text primary key,
  ran_at timestamptz not null default now(),
  added integer not null default 0,
  moved integer not null default 0,
  problem text
);
alter table public.event_imports enable row level security;
create policy "Admins can view event imports"
  on public.event_imports for select
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- The job proves who it is with a random secret that only exists in Vault.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'import_events_secret', 'Lets the nightly cron job call the import-events function');

create function public.is_import_secret(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'import_events_secret' and decrypted_secret = candidate
  );
$$;
revoke execute on function public.is_import_secret(text) from public, anon, authenticated;
grant execute on function public.is_import_secret(text) to service_role;

-- ---------------------------------------------------------------------------
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 04:17 UTC is early morning in Denmark all year. An odd minute avoids the rush on the hour.
select cron.schedule(
  'import-football',
  '17 4 * * *',
  $$
  select net.http_post(
    url := 'https://jmgdejprbfotrdtxymgz.supabase.co/functions/v1/import-events',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-import-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'import_events_secret')
    ),
    body := '{"source": "football"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
