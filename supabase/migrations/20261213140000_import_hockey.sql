-- Issue 47: ice hockey matches (Metal Ligaen and the men's national team) as
-- official events, imported by import-events with { source: "hockey" }.
--
-- Deploy import-events first: the cron job below starts calling it the next night.
-- The HIGHLIGHTLY_KEY must have Highlightly's Hockey API plan (free, 100 requests a day).

-- Watching ice hockey, not playing it (that is "Hockey"). One interest for both
-- the league and the national team, since ice hockey is a small sport in Denmark.
insert into public.interests (interest_da, interest_en, slug, icon, category)
values ('Ishockeykampe', 'Ice hockey matches', 'ishockeykampe', 'hockey', 'oplevelser')
on conflict (slug) do nothing;

-- People who play hockey are shown matches nearby (as Fodbold ↔ Superligaen, 0.7).
insert into public.interest_relations (interest_id_a, interest_id_b, score, source)
select least(a.interest_id, b.interest_id), greatest(a.interest_id, b.interest_id), 0.7, 'manual'
from public.interests a, public.interests b
where a.slug = 'hockey' and b.slug = 'ishockeykampe'
on conflict (interest_id_a, interest_id_b) do nothing;

-- Its own job, since the Hockey API has its own 100 requests a day. Half an hour
-- after import-football, so the two runs don't overlap.
select cron.schedule(
  'import-hockey',
  '47 4 * * *',
  $$
  select net.http_post(
    url := 'https://jmgdejprbfotrdtxymgz.supabase.co/functions/v1/import-events',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-import-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'import_events_secret')
    ),
    body := '{"source": "hockey"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
