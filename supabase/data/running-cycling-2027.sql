-- Issue #106. Run only after Jesper's OK, after #105 is merged and the images are deployed.
-- end_date is set where no start time is published (the time is then hidden).
with rows (external_id, title, first_day, last_day, start_time, no_time, venue_name, place_name, latitude, longitude, event_url, description, image_url, interest, nationwide) as (values
  ('royal-run-thisted-2027', 'Royal Run 2027 Thisted', '2027-05-17'::date, '2027-05-17'::date, '12:00'::time, true, 'Thisted', 'Thisted', 56.956, 8.694, 'https://royalrun.dk/', 'Motionsløb og gåtur 2. pinsedag.', 'https://gobuddy.dk/images/events/royal-run-thisted-2027.jpg', 'Løb', false),
  ('royal-run-silkeborg-2027', 'Royal Run 2027 Silkeborg', '2027-05-17'::date, '2027-05-17'::date, '12:00'::time, true, 'Silkeborg', 'Silkeborg', 56.17, 9.545, 'https://royalrun.dk/', 'Motionsløb og gåtur 2. pinsedag.', 'https://gobuddy.dk/images/events/royal-run-silkeborg-2027.jpg', 'Løb', false),
  ('royal-run-haderslev-2027', 'Royal Run 2027 Haderslev', '2027-05-17'::date, '2027-05-17'::date, '12:00'::time, true, 'Haderslev', 'Haderslev', 55.253, 9.489, 'https://royalrun.dk/', 'Motionsløb og gåtur 2. pinsedag.', 'https://gobuddy.dk/images/events/royal-run-haderslev-2027.jpg', 'Løb', false),
  ('royal-run-vordingborg-2027', 'Royal Run 2027 Vordingborg', '2027-05-17'::date, '2027-05-17'::date, '12:00'::time, true, 'Vordingborg', 'Vordingborg', 55.008, 11.911, 'https://royalrun.dk/', 'Motionsløb og gåtur 2. pinsedag.', 'https://gobuddy.dk/images/events/royal-run-vordingborg-2027.jpg', 'Løb', false),
  ('royal-run-koebenhavn-2027', 'Royal Run 2027 København/Frederiksberg', '2027-05-17'::date, '2027-05-17'::date, '12:00'::time, true, 'København/Frederiksberg', 'København/Frederiksberg', 55.678, 12.57, 'https://royalrun.dk/', 'Motionsløb og gåtur 2. pinsedag.', 'https://gobuddy.dk/images/events/royal-run-koebenhavn-2027.jpg', 'Løb', false),
  ('cph-marathon-2027', 'Copenhagen Marathon 2027', '2027-05-09'::date, '2027-05-09'::date, '09:30'::time, false, 'København', 'København', 55.676, 12.568, 'https://copenhagenmarathon.dk/', 'Maraton gennem København.', 'https://gobuddy.dk/images/events/cph-marathon-2027.jpg', 'Løb', false),
  ('grejsdalsloebet-2027', 'Grejsdalsløbet 2027', '2027-05-09'::date, '2027-05-09'::date, '12:00'::time, true, 'Vejle', 'Vejle', 55.709, 9.536, 'https://www.grejsdalsloebet.dk/', 'Motionscykelløb i bakkerne omkring Vejle.', 'https://gobuddy.dk/images/events/grejsdalsloebet-2027.jpg', 'Cykling', false),
  ('fyen-rundt-2027', 'Fyen Rundt 2027', '2027-05-22'::date, '2027-05-23'::date, '12:00'::time, true, 'Odense', 'Odense', 55.396, 10.388, 'https://fyenrundt.com/', 'Motionscykelløb på Fyn.', 'https://gobuddy.dk/images/events/fyen-rundt-2027.jpg', 'Cykling', false),
  ('dhl-kbh-2027', 'DHL Stafetten København 2027', '2027-08-30'::date, '2027-09-03'::date, '12:00'::time, true, 'Fælledparken', 'Øster Allé, København', 55.701, 12.573, 'https://dhlstafettenkbh.dk/', 'Stafet for hold, fem aftener i Fælledparken.', 'https://gobuddy.dk/images/events/dhl-kbh-2027.jpg', 'Løb', false),
  ('cph-half-2027', 'CPH Half Marathon 2027', '2027-09-19'::date, '2027-09-19'::date, '09:30'::time, false, 'København', 'København', 55.676, 12.568, 'https://cphhalf.dk/', 'Halvmaraton i København og på Frederiksberg.', 'https://gobuddy.dk/images/events/cph-half-2027.jpg', 'Løb', false)
),
saved as (
  insert into public.events
    (kind, source, external_id, creator_id, title, description, venue_name, place_name, latitude, longitude, starts_at, end_date, event_url, image_url, nationwide)
  select 'official', 'manual', external_id,
    (select user_id from public.user_roles where role = 'admin' order by id limit 1),
    title, description, venue_name, place_name, latitude, longitude,
    (first_day + start_time) at time zone 'Europe/Copenhagen',
    case when no_time or last_day > first_day then last_day end,
    event_url, image_url, nationwide
  from rows
  on conflict (source, external_id) do nothing
  returning event_id, external_id
)
insert into public.event_interests (event_id, interest_id)
select s.event_id, i.interest_id from saved s join rows r using (external_id) join public.interests i on i.interest_da = r.interest;
