-- Official events: big public events (concerts, matches, festivals) created by
-- admins that users can join. They are rows in `events` with kind = 'official',
-- so joining, interests and participants work exactly like for meetups.
--
-- Backward compatible: every existing row becomes kind = 'meetup', and clients
-- that don't know the new columns keep working. Deploy before the client.

-- ---------------------------------------------------------------------------
-- Columns
alter table public.events
  add column kind text not null default 'meetup' check (kind in ('meetup', 'official')),
  -- Where an official event came from ('manual', later 'ticketmaster', ...).
  add column source text,
  add column external_id text,
  -- The event's own page, and where to buy tickets. Only http(s), since they are rendered as links.
  add column event_url text check (event_url ~* '^https?://'),
  add column external_url text check (external_url ~* '^https?://'),
  add column image_url text check (image_url ~* '^https://'),
  add column venue_name text,
  -- Exact start. event_date/event_time are derived from it (Danish time).
  add column starts_at timestamptz,
  -- Set = hidden from users by an admin. Events are visible by default.
  add column hidden_at timestamptz,
  -- A meetup arranged around an official event ("pre-drinks before the match").
  add column parent_event_id uuid references public.events(event_id) on delete set null;

-- Re-imports update the same row instead of duplicating it.
alter table public.events
  add constraint events_source_external_id_unique unique (source, external_id);

-- Each kind only carries its own fields.
alter table public.events
  add constraint events_kind_fields check (
    case kind
      when 'official' then
        starts_at is not null and source is not null and venue_name is not null and parent_event_id is null
      else
        source is null and external_id is null and event_url is null and external_url is null and image_url is null
        and venue_name is null and starts_at is null and hidden_at is null
    end
  );

create index idx_events_parent on public.events(parent_event_id) where parent_event_id is not null;

-- ---------------------------------------------------------------------------
-- Keep derived fields in step, and only let meetups attach to official events.
create or replace function public.prepare_event()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind = 'official' then
    new.date_type := 'specific';
    new.event_date := (new.starts_at at time zone 'Europe/Copenhagen')::date;
    new.event_time := (new.starts_at at time zone 'Europe/Copenhagen')::time;
    new.event_weekdays := null;
    new.time_of_day := null;
    -- No cap: people buy their own tickets.
    new.max_participants := null;
  end if;

  if new.parent_event_id is not null
     and (tg_op = 'INSERT' or new.parent_event_id is distinct from old.parent_event_id)
     and not exists (
       select 1 from public.events p
       where p.event_id = new.parent_event_id and p.kind = 'official'
     ) then
    raise exception 'parent_event_id must be an official event' using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger events_prepare
  before insert or update on public.events
  for each row
  execute function public.prepare_event();

-- ---------------------------------------------------------------------------
-- RLS: events. Meetups belong to their creator, official events to the admins.
-- The kind check on both sides of update stops a user from turning their own
-- meetup into an official event.
drop policy if exists "Authenticated users can view events" on public.events;
create policy "Authenticated users can view events"
  on public.events for select
  to authenticated
  using (kind = 'meetup' or hidden_at is null or (select public.is_admin()));

drop policy if exists "Verified users can create events" on public.events;
create policy "Verified users can create events"
  on public.events for insert
  to authenticated
  with check (
    kind = 'meetup'
    and creator_id = (select auth.uid())
    and (select public.is_email_verified())
  );

drop policy if exists "Creators can update their events" on public.events;
create policy "Creators can update their events"
  on public.events for update
  to authenticated
  using (kind = 'meetup' and creator_id = (select auth.uid()))
  with check (kind = 'meetup' and creator_id = (select auth.uid()));

drop policy if exists "Creators can delete their events" on public.events;
create policy "Creators can delete their events"
  on public.events for delete
  to authenticated
  using (kind = 'meetup' and creator_id = (select auth.uid()));

create policy "Admins can create official events"
  on public.events for insert
  to authenticated
  with check (kind = 'official' and creator_id = (select auth.uid()) and (select public.is_admin()));

create policy "Admins can update official events"
  on public.events for update
  to authenticated
  using (kind = 'official' and (select public.is_admin()))
  with check (kind = 'official' and (select public.is_admin()));

create policy "Admins can delete official events"
  on public.events for delete
  to authenticated
  using (kind = 'official' and (select public.is_admin()));

-- RLS: event_interests. Same split.
drop policy if exists "Event creators can add event interests" on public.event_interests;
create policy "Event creators can add event interests"
  on public.event_interests for insert
  to authenticated
  with check (
    exists (
      select 1 from public.events e
      where e.event_id = event_interests.event_id
        and (
          (e.kind = 'meetup' and e.creator_id = (select auth.uid()))
          or (e.kind = 'official' and (select public.is_admin()))
        )
    )
  );

drop policy if exists "Event creators can remove event interests" on public.event_interests;
create policy "Event creators can remove event interests"
  on public.event_interests for delete
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.event_id = event_interests.event_id
        and (
          (e.kind = 'meetup' and e.creator_id = (select auth.uid()))
          or (e.kind = 'official' and (select public.is_admin()))
        )
    )
  );

-- ---------------------------------------------------------------------------
-- Event images live in our own storage, so no third party sees who looks at them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-images', 'event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Admins can upload event images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'event-images' and (select public.is_admin()));

create policy "Admins can delete event images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'event-images' and (select public.is_admin()));

-- Deleting through the Storage API needs select too. Public reads go through the CDN URL.
create policy "Admins can list event images"
  on storage.objects for select to authenticated
  using (bucket_id = 'event-images' and (select public.is_admin()));
