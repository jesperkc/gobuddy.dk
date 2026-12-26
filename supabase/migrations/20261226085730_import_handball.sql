-- Issue 103: handball matches (Herreligaen, Kvindeligaen and the two national
-- teams) as official events, imported by import-events with { source: "handball" }.
--
-- Deploy import-events first: the cron job below starts calling it the next night.
-- The HIGHLIGHTLY_KEY must have Highlightly's Handball API plan (free, 100 requests a day).

-- Watching handball, not playing it (that is "Håndbold").
insert into public.interests (interest_da, interest_en, slug, icon, category)
values ('Håndboldkampe', 'Handball matches', 'haandboldkampe', 'handball', 'oplevelser')
on conflict (slug) do nothing;

-- People who play handball are shown matches nearby (as Hockey ↔ Ishockeykampe, 0.7).
insert into public.interest_relations (interest_id_a, interest_id_b, score, source)
select least(a.interest_id, b.interest_id), greatest(a.interest_id, b.interest_id), 0.7, 'manual'
from public.interests a, public.interests b
where a.slug = 'haandbold' and b.slug = 'haandboldkampe'
on conflict (interest_id_a, interest_id_b) do nothing;

-- Half an hour after import-hockey, so the runs don't overlap.
select cron.schedule(
  'import-handball',
  '17 5 * * *',
  $$
  select net.http_post(
    url := 'https://jmgdejprbfotrdtxymgz.supabase.co/functions/v1/import-events',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-import-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'import_events_secret')
    ),
    body := '{"source": "handball"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
