-- Issue #108. Run only after Jesper's OK, after #105 is merged and the images are deployed.
-- end_date is set where no start time is published (the time is then hidden).
with rows (external_id, title, first_day, last_day, start_time, no_time, venue_name, place_name, latitude, longitude, event_url, description, image_url, interest, nationwide) as (values
  ('distortion-2027', 'Distortion 2027', '2027-06-02'::date, '2027-06-06'::date, '12:00'::time, true, 'København', 'København', 55.676, 12.568, 'https://www.cphdistortion.dk/', 'Gadefest og musik rundt i København.', 'https://gobuddy.dk/images/events/distortion-2027.jpg', 'Koncerter', false),
  ('cph-jazz-2027', 'Copenhagen Jazz Festival 2027', '2027-07-02'::date, '2027-07-11'::date, '12:00'::time, true, 'København', 'København', 55.676, 12.568, 'https://jazz.dk/', 'Ti dage med jazz i hele byen.', 'https://gobuddy.dk/images/events/cph-jazz-2027.jpg', 'Koncerter', false),
  ('aarhus-festuge-2027', 'Aarhus Festuge 2027', '2027-08-27'::date, '2027-09-05'::date, '12:00'::time, true, 'Aarhus', 'Aarhus', 56.157, 10.21, 'https://www.aarhusfestuge.dk/', 'Kultur og byliv i hele Aarhus.', 'https://gobuddy.dk/images/events/aarhus-festuge-2027.jpg', null, false)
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
