-- In-app notifications, phase 1 (issue 15): people who joined an event are told
-- when its time or place changes, or it is cancelled, hidden or postponed.
--
-- Rows are written by a trigger on `events`, so every writer is covered: the
-- user's edit page, the admin page and the nightly import.

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(profile_id) on delete cascade,
  type text not null check (type in ('event_changed', 'event_cancelled', 'event_postponed')),
  -- Who did it. Null = the system (nightly import).
  actor_id uuid references public.profiles(profile_id) on delete set null,
  event_id uuid not null references public.events(event_id) on delete cascade,
  -- title and slug are copied here: a hidden event can no longer be read by the receiver.
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index idx_notifications_user on public.notifications(user_id, created_at desc);
create index idx_notifications_event on public.notifications(event_id);

alter table public.notifications enable row level security;

-- Read your own. No insert, update or delete from clients.
create policy "Users can view their notifications"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Mark some (or, without ids, all) of my notifications as read.
create or replace function public.mark_notifications_read(p_ids bigint[] default null)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
     set read_at = now()
   where user_id = (select auth.uid())
     and read_at is null
     and (p_ids is null or id = any (p_ids));
$$;

revoke execute on function public.mark_notifications_read(bigint[]) from public, anon;
grant execute on function public.mark_notifications_read(bigint[]) to authenticated;

create or replace function public.notify_event_participants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Must match POSTPONED_TEXT and TBD_TEXT in supabase/functions/_shared/sync-events.ts.
  postponed_text constant text := 'Kampen er udsat. Vi opdaterer datoen, når den nye er kendt.';
  tbd_text constant text := 'Den endelige dato og det endelige tidspunkt er ikke fastlagt endnu.';
  today constant date := (now() at time zone 'Europe/Copenhagen')::date;
  actor uuid := auth.uid();
  note_type text;
  note jsonb := '{}';
  time_changed boolean;
  place_changed boolean;
  old_time jsonb;
  new_time jsonb;
begin
  -- Gone already: nothing more to tell.
  if (old.cancelled_at is not null and new.cancelled_at is not null)
     or (old.hidden_at is not null and new.hidden_at is not null) then
    return null;
  end if;

  -- Over already (an old event being tidied up).
  if old.date_type = 'specific' and new.date_type = 'specific'
     and old.event_date < today and new.event_date < today then
    return null;
  end if;

  old_time := jsonb_build_object('date_type', old.date_type, 'event_date', old.event_date, 'event_time', old.event_time,
    'event_weekdays', old.event_weekdays, 'time_of_day', old.time_of_day);
  new_time := jsonb_build_object('date_type', new.date_type, 'event_date', new.event_date, 'event_time', new.event_time,
    'event_weekdays', new.event_weekdays, 'time_of_day', new.time_of_day);
  time_changed := old_time is distinct from new_time;
  -- A nudge of the map pin (under some 200 m) is not a new place.
  place_changed := old.place_name is distinct from new.place_name
    or old.venue_name is distinct from new.venue_name
    or abs(old.latitude - new.latitude) > 0.002
    or abs(old.longitude - new.longitude) > 0.003;

  if (old.cancelled_at is null and new.cancelled_at is not null)
     or (old.hidden_at is null and new.hidden_at is not null) then
    note_type := 'event_cancelled';
  elsif new.cancelled_at is not null or new.hidden_at is not null then
    return null;
  elsif new.description in (postponed_text, tbd_text) and new.description is distinct from old.description then
    note_type := 'event_postponed';
    if new.description = tbd_text then note := jsonb_build_object('tbd', true); end if;
  else
    -- Back on: un-cancelled, shown again, or no longer postponed.
    if old.cancelled_at is not null or old.hidden_at is not null
       or (old.description = postponed_text and new.description is distinct from old.description) then
      note := jsonb_build_object('restored', true);
    end if;
    if time_changed then
      note := note || jsonb_build_object('time', jsonb_build_object('from', old_time, 'to', new_time));
    end if;
    if place_changed then
      note := note || jsonb_build_object('place', jsonb_build_object(
        'from', coalesce(old.venue_name, old.place_name), 'to', coalesce(new.venue_name, new.place_name)));
    end if;
    -- Title, description, image and so on do not notify.
    if note = '{}' then
      return null;
    end if;
    note_type := 'event_changed';
  end if;

  note := note || jsonb_build_object('title', new.title, 'slug', new.slug);

  -- Several edits within a few minutes become one notification: fold this one
  -- into an unread one, keeping where it started from.
  with merged as (
    update public.notifications n
       set data = n.data || note
             || case when n.data ? 'time' and note ? 'time'
                  then jsonb_build_object('time', jsonb_build_object('from', n.data #> '{time,from}', 'to', note #> '{time,to}'))
                  else '{}' end
             || case when n.data ? 'place' and note ? 'place'
                  then jsonb_build_object('place', jsonb_build_object('from', n.data #> '{place,from}', 'to', note #> '{place,to}'))
                  else '{}' end,
           actor_id = actor,
           created_at = now()
     where n.event_id = new.event_id
       and note_type = 'event_changed'
       and n.type = 'event_changed'
       and n.read_at is null
       and n.created_at > now() - interval '10 minutes'
       and n.user_id is distinct from actor
    returning n.user_id
  )
  insert into public.notifications (user_id, type, actor_id, event_id, data)
  select p.profile_id, note_type, actor, new.event_id, note
    from public.event_participants p
   where p.event_id = new.event_id
     and p.profile_id is distinct from actor
     and p.profile_id not in (select user_id from merged);

  return null;
end;
$$;

create trigger events_notify
  after update on public.events
  for each row
  execute function public.notify_event_participants();

-- Live updates for the bell.
alter publication supabase_realtime add table public.notifications;
