-- The league or tournament a match belongs to, e.g. "Superliga". Empty for concerts.
-- Apply before deploying import-events, which reads and writes it.
alter table public.events
  add column competition text check (competition is null or kind = 'official');
