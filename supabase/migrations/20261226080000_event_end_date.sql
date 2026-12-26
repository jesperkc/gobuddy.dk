-- Festivals and other events that run over several days. Empty for everything else.
-- event_date (derived from starts_at) is the first day. Apply before deploying the client.
alter table public.events
  add column end_date date,
  add constraint events_end_date check (end_date is null or (kind = 'official' and end_date >= event_date));
