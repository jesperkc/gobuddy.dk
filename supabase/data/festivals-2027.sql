-- The big Danish festivals of 2027 as official events (issue #101). Dates from each
-- festival's own site, checked 26 December 2026. Map positions are approximate.
-- Photos are generic Pexels pictures (free licence), not of the festival itself.
-- Run after migration 20261226080000_event_end_date and after the images are deployed.
-- Safe to run twice.
with rows (external_id, title, first_day, last_day, venue_name, place_name, latitude, longitude, event_url, description, image_url) as (values
  ('festival-2027-jelling', 'Jelling Musikfestival 2027', '2027-05-27'::date, '2027-05-30'::date, 'Jelling Festivalplads', 'Mølvangvej 66B, 7300 Jelling', 55.754, 9.414, 'https://jellingmusikfestival.dk/', 'Fire dage med musik i Jelling.', 'https://gobuddy.dk/images/festivals/jelling-2027.jpg'),
  ('festival-2027-heartland', 'Heartland 2027', '2027-06-10'::date, '2027-06-12'::date, 'Egeskov Slot', 'Egeskov Gade 22, 5772 Kværndrup', 55.176, 10.49, 'https://heartlandfestival.dk/', 'Musik, kunst og samtaler på Egeskov Slot.', 'https://gobuddy.dk/images/festivals/heartland-2027.jpg'),
  ('festival-2027-northside', 'NorthSide 2027', '2027-06-10'::date, '2027-06-12'::date, 'Eskelunden', 'Eskelunden, Aarhus', 56.149, 10.173, 'https://www.northside.dk/', 'Tre dage med musik midt i Aarhus.', 'https://gobuddy.dk/images/festivals/northside-2027.jpg'),
  ('festival-2027-copenhell', 'Copenhell 2027', '2027-06-23'::date, '2027-06-26'::date, 'Refshaleøen', 'Refshaleøen, København', 55.692, 12.614, 'https://copenhell.dk/', 'Rock og metal på Refshaleøen.', 'https://gobuddy.dk/images/festivals/copenhell-2027.jpg'),
  ('festival-2027-tinderbox', 'Tinderbox 2027', '2027-06-24'::date, '2027-06-26'::date, 'Tusindårsskoven', 'Tusindårsskoven, Odense', 55.37, 10.428, 'https://www.tinderbox.dk/', 'Tre dage med musik i skoven i Odense.', 'https://gobuddy.dk/images/festivals/tinderbox-2027.jpg'),
  ('festival-2027-roskilde', 'Roskilde Festival 2027', '2027-06-26'::date, '2027-07-03'::date, 'Festivalpladsen', 'Roskilde', 55.621, 12.078, 'https://www.roskilde-festival.dk/', 'Otte dage med musik, camping og fællesskab i Roskilde.', 'https://gobuddy.dk/images/festivals/roskilde-2027.jpg'),
  ('festival-2027-nibe', 'Nibe Festival 2027', '2027-06-30'::date, '2027-07-03'::date, 'Skalskoven', 'Skalskoven, Nibe', 56.978, 9.628, 'https://nibefestival.dk/', 'Fire dage med musik i Skalskoven ved Limfjorden.', 'https://gobuddy.dk/images/festivals/nibe-2027.jpg'),
  ('festival-2027-smukfest', 'Smukfest 2027', '2027-08-01'::date, '2027-08-08'::date, 'Bøgeskoven', 'Dyrehaven, Skanderborg', 56.033, 9.928, 'https://www.smukfest.dk/', 'Festival i bøgeskoven i Skanderborg.', 'https://gobuddy.dk/images/festivals/smukfest-2027.jpg'),
  ('festival-2027-toender', 'Tønder Festival 2027', '2027-08-25'::date, '2027-08-28'::date, 'Festivalpladsen', 'Tønder', 54.943, 8.877, 'https://tf.dk/', 'Folk, roots og americana i Tønder.', 'https://gobuddy.dk/images/festivals/toender-2027.jpg')
),
saved as (
  insert into public.events
    (kind, source, external_id, creator_id, title, description, venue_name, place_name, latitude, longitude, starts_at, end_date, event_url, image_url, nationwide)
  select 'official', 'manual', external_id,
    (select user_id from public.user_roles where role = 'admin' order by id limit 1),
    title, description, venue_name, place_name, latitude, longitude,
    (first_day + time '12:00') at time zone 'Europe/Copenhagen', last_day, event_url, image_url, true
  from rows
  on conflict (source, external_id) do nothing
  returning event_id
)
insert into public.event_interests (event_id, interest_id)
select event_id, (select interest_id from public.interests where interest_da = 'Koncerter') from saved;
