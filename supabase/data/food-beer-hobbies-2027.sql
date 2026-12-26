-- Issue #107. Run only after Jesper's OK, after #105 is merged and the images are deployed.
-- end_date is set where no start time is published (the time is then hidden).
with rows (external_id, title, first_day, last_day, start_time, no_time, venue_name, place_name, latitude, longitude, event_url, description, image_url, interest, nationwide) as (values
  ('motorshow-2027', 'Motorshow Herning 2027', '2027-02-12'::date, '2027-02-14'::date, '12:00'::time, true, 'MCH Messecenter Herning', 'Vardevej 1, 7400 Herning', 56.119, 8.953, 'https://motorshow.dk/', 'Messe for biler og motorcykler.', 'https://gobuddy.dk/images/events/motorshow-2027.jpg', null, true),
  ('fastaval-2027', 'Fastaval 2027', '2027-03-24'::date, '2027-03-29'::date, '12:00'::time, true, 'Mariagerfjord Gymnasium', 'Hobro', 56.643, 9.79, 'https://fastaval.dk/', 'Brætspil og rollespil hele påsken.', 'https://gobuddy.dk/images/events/fastaval-2027.jpg', null, true),
  ('beerfestival-2027', 'Copenhagen Beer Festival 2027', '2027-05-21'::date, '2027-05-22'::date, '12:00'::time, true, 'Lokomotivværkstedet', 'Otto Busses Vej 5A, 2450 København SV', 55.66, 12.542, 'https://xn--lfestival-k8a.dk/', 'Ølfestival med smagning.', 'https://gobuddy.dk/images/events/beerfestival-2027.jpg', null, false)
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
