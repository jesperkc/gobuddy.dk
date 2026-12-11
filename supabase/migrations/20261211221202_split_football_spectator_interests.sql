-- Issue 31: one spectator interest per competition instead of one "Fodboldkampe".
-- Step 1 of 2. Adds the new interests and moves every reference to them.
-- "Fodboldkampe" itself is deleted by the next migration, once the import
-- (edge function import-events) tags matches with the new interests.

insert into public.interests (interest_da, interest_en, slug, icon, category)
values
  ('Superligaen', 'Superliga', 'superligaen', 'football', 'oplevelser'),
  ('A-Ligaen', 'A-Liga (women''s football league)', 'a-ligaen', 'football', 'oplevelser'),
  ('Herre fodboldlandsholdet', 'Men''s national football team', 'herre-fodboldlandsholdet', 'football', 'oplevelser'),
  ('Kvinde fodboldlandsholdet', 'Women''s national football team', 'kvinde-fodboldlandsholdet', 'football', 'oplevelser')
on conflict (slug) do nothing;

-- Everyone who had Fodboldkampe gets the three that cover the matches they saw before.
-- A-Ligaen (women's league) is new, so it is left for them to pick (Jesper, 2026-12-11).
-- A "no thanks" to Fodboldkampe becomes a "no thanks" to the three.
insert into public.user_interests (profile_id, interest_id, description, is_non_interest)
select ui.profile_id, n.interest_id, ui.description, ui.is_non_interest
from public.user_interests ui
join public.interests old on old.interest_id = ui.interest_id and old.slug = 'fodboldkampe'
cross join public.interests n
where n.slug in ('superligaen', 'herre-fodboldlandsholdet', 'kvinde-fodboldlandsholdet')
  and not exists (
    select 1 from public.user_interests have
    where have.profile_id = ui.profile_id and have.interest_id = n.interest_id
  );

-- Matches: men's national team (Highlightly id 18655) and Superliga get their own
-- interest. Anything else tagged Fodboldkampe (made by hand) gets all four.
insert into public.event_interests (event_id, interest_id)
select ei.event_id, n.interest_id
from public.event_interests ei
join public.interests old on old.interest_id = ei.interest_id and old.slug = 'fodboldkampe'
join public.events e on e.event_id = ei.event_id
join public.interests n on n.slug = any (
  case
    when e.source = 'highlightly' and 18655 in (e.home_team_id, e.away_team_id) then array['herre-fodboldlandsholdet']
    when e.source = 'highlightly' and e.competition = 'Superliga' then array['superligaen']
    when e.source = 'highlightly' then array['herre-fodboldlandsholdet']
    else array['superligaen', 'a-ligaen', 'herre-fodboldlandsholdet', 'kvinde-fodboldlandsholdet']
  end
)
on conflict (event_id, interest_id) do nothing;

-- People who play football are still shown matches nearby (was Fodbold ↔ Fodboldkampe, 0.7).
insert into public.interest_relations (interest_id_a, interest_id_b, score, source)
select least(a.interest_id, b.interest_id), greatest(a.interest_id, b.interest_id), 0.7, 'manual'
from public.interests a, public.interests b
where a.slug = 'fodbold'
  and b.slug in ('superligaen', 'a-ligaen', 'herre-fodboldlandsholdet', 'kvinde-fodboldlandsholdet')
on conflict (interest_id_a, interest_id_b) do nothing;

-- A Superliga fan is shown national team matches as related, and so on (0.6).
-- A-Ligaen is only loosely related (0.4, below the 0.5 at which matches are shown):
-- following men's football says little about following the women's league.
insert into public.interest_relations (interest_id_a, interest_id_b, score, source)
select a.interest_id, b.interest_id, case when 'a-ligaen' in (a.slug, b.slug) then 0.4 else 0.6 end, 'manual'
from public.interests a, public.interests b
where a.slug in ('superligaen', 'a-ligaen', 'herre-fodboldlandsholdet', 'kvinde-fodboldlandsholdet')
  and b.slug in ('superligaen', 'a-ligaen', 'herre-fodboldlandsholdet', 'kvinde-fodboldlandsholdet')
  and a.interest_id < b.interest_id
on conflict (interest_id_a, interest_id_b) do nothing;
