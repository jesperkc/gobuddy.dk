-- Let logged-out visitors read upcoming official events (matches, concerts), so the
-- front page can list them. Meetups, hidden and cancelled events stay private, and
-- participants and event_interests are still only readable when logged in.
create policy "Anyone can view official events"
  on public.events
  for select
  to anon
  using (kind = 'official' and hidden_at is null and cancelled_at is null);
