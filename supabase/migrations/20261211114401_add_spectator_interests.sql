-- Going to see something is a different interest from doing it: "Fodbold" means
-- playing football. Big events (official events) need interests for the audience.
insert into public.interests (interest_da, interest_en, slug, icon, category)
values
  ('Fodboldkampe', 'Football matches', 'fodboldkampe', 'football', 'oplevelser'),
  ('Koncerter', 'Concerts', 'koncerter', 'concert', 'oplevelser')
on conflict (slug) do nothing;

-- Nobody has picked "Fodboldkampe" yet. Relating it to "Fodbold" means players
-- are still shown matches nearby, without saying it is the same interest.
insert into public.interest_relations (interest_id_a, interest_id_b, score, source)
select least(a.interest_id, b.interest_id), greatest(a.interest_id, b.interest_id), 0.7, 'manual'
from public.interests a, public.interests b
where a.slug = 'fodbold' and b.slug = 'fodboldkampe'
on conflict (interest_id_a, interest_id_b) do nothing;
