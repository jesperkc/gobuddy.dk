-- Structure of the live database, used to build the dev project from scratch.
-- Snapshot 2027-01-01. Later changes go in supabase/migrations and are applied to both.

-- SCHEMA-BEGIN
set check_function_bodies = off;

create extension if not exists postgis with schema extensions;

create extension if not exists pg_net;

create extension if not exists pg_cron;

create type public.app_permission as enum ('channels.delete', 'messages.delete');

create type public.app_role as enum ('admin', 'moderator');

create table public.activity_post_comments (
  id uuid default gen_random_uuid() not null,
  post_id uuid not null,
  profile_id uuid not null,
  body text not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.activity_post_likes (
  post_id uuid not null,
  profile_id uuid not null,
  created_at timestamp with time zone default now() not null
);

create table public.activity_post_media (
  id uuid default gen_random_uuid() not null,
  post_id uuid not null,
  url text not null,
  media_type text default 'image'::text not null,
  source text default 'upload'::text not null,
  sort_order integer default 0,
  created_at timestamp with time zone default now()
);

create table public.activity_posts (
  id uuid default gen_random_uuid() not null,
  profile_id uuid not null,
  interest_id uuid,
  title text not null,
  description text,
  source text default 'manual'::text not null,
  source_id text,
  source_url text,
  source_data jsonb default '{}'::jsonb,
  activity_date timestamp with time zone,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  private boolean default false not null,
  distance_m double precision,
  duration_s integer,
  elevation_m double precision
);

create table public.bio_suggestion_log (
  id bigint generated always as identity not null,
  user_id uuid not null,
  created_at timestamp with time zone default now() not null
);

create table public.blocks (
  blocker_id uuid not null,
  blocked_id uuid not null,
  created_at timestamp with time zone default now() not null
);

create table public.email_verifications (
  user_id uuid not null,
  verified_at timestamp with time zone default now() not null
);

create table public.event_imports (
  source text not null,
  ran_at timestamp with time zone default now() not null,
  added integer default 0 not null,
  moved integer default 0 not null,
  problem text
);

create table public.event_interests (
  event_id uuid not null,
  interest_id uuid not null
);

create table public.event_participants (
  event_id uuid not null,
  profile_id uuid not null,
  joined_at timestamp with time zone default now() not null
);

create table public.events (
  event_id uuid default gen_random_uuid() not null,
  creator_id uuid not null,
  title text not null,
  description text,
  place_name text not null,
  latitude double precision not null,
  longitude double precision not null,
  date_type text default 'any'::text not null,
  event_date date,
  event_weekdays smallint[],
  event_time time without time zone,
  max_participants integer,
  slug text default ''::text not null,
  cancelled_at timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  time_of_day text[],
  kind text default 'meetup'::text not null,
  source text,
  external_id text,
  event_url text,
  external_url text,
  image_url text,
  venue_name text,
  starts_at timestamp with time zone,
  hidden_at timestamp with time zone,
  parent_event_id uuid,
  source_starts_at timestamp with time zone,
  nationwide boolean default false not null,
  competition text,
  home_team_id integer,
  away_team_id integer,
  end_date date
);

create table public.follows (
  follower_id uuid not null,
  following_id uuid not null,
  created_at timestamp with time zone default now() not null
);

create table public.funnel_events (
  id bigint generated always as identity not null,
  created_at timestamp with time zone default now() not null,
  session_id text,
  user_id uuid default auth.uid(),
  event text not null,
  props jsonb
);

create table public.hi5s (
  sender_id uuid not null,
  receiver_id uuid not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.interest_relations (
  interest_id_a uuid not null,
  interest_id_b uuid not null,
  score real not null,
  created_at timestamp with time zone default now() not null,
  source text default 'manual'::text not null,
  updated_at timestamp with time zone default now() not null
);

create table public.interest_tags (
  interest_id uuid not null,
  tag text not null
);

create table public.interests (
  created_at timestamp with time zone default now() not null,
  interest_en text default ''::text not null,
  interest_da text default ''::text not null,
  icon text default ''::text not null,
  custom boolean default false not null,
  custom_added_by uuid,
  interest_id uuid default gen_random_uuid() not null,
  onboarding boolean default false not null,
  category text default ''::text not null,
  slug text default ''::text not null,
  parent_interest_id uuid
);

create table public.messages (
  id bigint generated always as identity not null,
  sender_id uuid not null,
  receiver_id uuid not null,
  content text not null,
  created_at timestamp with time zone default now() not null,
  unsent_at timestamp with time zone,
  read_at timestamp with time zone
);

create table public.notifications (
  id bigint generated always as identity not null,
  user_id uuid not null,
  type text not null,
  actor_id uuid,
  event_id uuid not null,
  data jsonb default '{}'::jsonb not null,
  created_at timestamp with time zone default now() not null,
  read_at timestamp with time zone
);

create table public.profiles (
  profile_id uuid default auth.uid() not null,
  first_name text,
  last_name text,
  bio text,
  age integer,
  coordinates geography,
  house_number text,
  road text,
  postcode text,
  city text,
  country text,
  country_code text,
  longitude double precision generated always as (st_y((coordinates)::geometry)) stored,
  latitude double precision generated always as (st_x((coordinates)::geometry)) stored,
  newsletter boolean default false not null,
  created_at timestamp without time zone default (now() AT TIME ZONE 'utc'::text),
  email text default ''::text,
  email_verified boolean default false not null,
  slug text default ''::text not null,
  avatar_url text,
  approx_latitude double precision generated always as ((round((st_x((coordinates)::geometry))::numeric, 2))::double precision) stored,
  approx_longitude double precision generated always as ((round((st_y((coordinates)::geometry))::numeric, 2))::double precision) stored
);

create table public.reports (
  id bigint generated always as identity not null,
  reporter_id uuid,
  reported_id uuid not null,
  reason text not null,
  details text,
  created_at timestamp with time zone default now() not null,
  handled_at timestamp with time zone
);

create table public.role_permissions (
  id bigint generated by default as identity not null,
  role app_role not null,
  permission app_permission not null
);

create table public.strava_connections (
  id uuid default gen_random_uuid() not null,
  profile_id uuid not null,
  strava_athlete_id bigint not null,
  access_token text not null,
  refresh_token text not null,
  token_expires_at timestamp with time zone not null,
  athlete_data jsonb default '{}'::jsonb,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table public.teams (
  id integer not null,
  name text not null,
  kind text not null,
  color text,
  country_code text,
  crest_path text,
  crest_hidden boolean default false not null
);

create table public.user_favourite_countries (
  profile_id uuid not null,
  country_code text not null,
  gender text not null,
  created_at timestamp with time zone default now() not null
);

create table public.user_favourite_teams (
  profile_id uuid not null,
  team_id integer not null,
  created_at timestamp with time zone default now() not null
);

create table public.user_interests (
  id bigint generated by default as identity not null,
  created_at timestamp with time zone default now() not null,
  profile_id uuid default auth.uid() not null,
  description text default ''::text not null,
  interest_id uuid default gen_random_uuid() not null,
  is_non_interest boolean default false not null
);

create table public.user_roles (
  id bigint generated by default as identity not null,
  user_id uuid not null,
  role app_role not null
);

CREATE OR REPLACE FUNCTION public.admin_list_profiles()
 RETURNS SETOF profiles
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select * from public.profiles where (select public.is_admin());
$function$
;

CREATE OR REPLACE FUNCTION public.check_interest_parent()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if new.parent_interest_id is null then
    return new;
  end if;
  if new.parent_interest_id = new.interest_id then
    raise exception 'An interest cannot be its own parent';
  end if;
  if exists (select 1 from public.interests where interest_id = new.parent_interest_id and parent_interest_id is not null) then
    raise exception 'Interests only go one level deep: % has a parent itself', new.parent_interest_id;
  end if;
  if exists (select 1 from public.interests where parent_interest_id = new.interest_id) then
    raise exception 'Interests only go one level deep: % has children', new.interest_id;
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.create_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$DECLARE
    interests uuid[];
BEGIN INSERT INTO public.profiles (
  profile_id, 
  first_name, 
  age,
  email,
  postcode,
  city,
  country,
  country_code,
  coordinates
  ) 
VALUES 
  (
    NEW.id,
    NEW.raw_user_meta_data ->> 'first_name',
    (NEW.raw_user_meta_data ->> 'age')::int4,
    NEW.email,
    (NEW.raw_user_meta_data ->> 'postcode'),
    (NEW.raw_user_meta_data ->> 'city'),
    (NEW.raw_user_meta_data ->> 'country'),
    (NEW.raw_user_meta_data ->> 'country_code'),
    extensions.ST_GeomFromText(NEW.raw_user_meta_data ->> 'coordinates')
  );


    RAISE LOG 'User ID: %', NEW.id;
    -- Extract interests from raw_user_meta_data
    -- interests := ARRAY(SELECT (value::uuid) FROM jsonb_array_elements_text(NEW.raw_user_meta_data -> 'interests') AS value);
    -- SELECT array_agg(value.interest_id::uuid) as interest_id INTO interests FROM jsonb_array_elements_text(NEW.raw_user_meta_data -> 'interests') AS value;
    


    -- SELECT array_agg(value::uuid) INTO interests FROM jsonb_array_elements_text('["6e8f0476-6524-4f07-9992-d3b5e64aa936"]'::jsonb) AS value;


    -- Insert the extracted interests for the new user
    --INSERT INTO public.user_interests (profile_id, interest_id, description) SELECT NEW.id, unnest(interests);
    INSERT INTO public.user_interests (profile_id, interest_id, description)
    SELECT
    NEW.id AS profile_id,
    (value->>'interest_id')::uuid          AS interest_id,
    (value->>'description')::text          AS description
    FROM jsonb_array_elements(NEW.raw_user_meta_data -> 'interests') AS arr(value);

    RETURN NEW;
END;$function$
;

CREATE OR REPLACE FUNCTION public.delete_unused_custom_interests_delete()
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$delete
from
   interests
where
   custom = true
   and interest_id not in (
     select
       interest_id
     from
       user_interests
   )$function$
;

CREATE OR REPLACE FUNCTION public.favourite_team_options()
 RETURNS SETOF teams
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select t.*
  from public.teams t
  where t.kind = 'club'
    and (
      exists (
        select 1 from public.events e
        where e.competition = 'Superliga'
          and (e.home_team_id = t.id or e.away_team_id = t.id)
      )
      or exists (
        select 1 from public.user_favourite_teams f
        where f.team_id = t.id and f.profile_id = (select auth.uid())
      )
    )
  order by t.name;
$function$
;

CREATE OR REPLACE FUNCTION public.generate_event_slug()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  base_slug text;
  final_slug text;
  suffix text;
begin
  if NEW.slug is null or NEW.slug = '' then
    base_slug := lower(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(NEW.title, '[æÆ]', 'ae', 'g'),
            '[øØ]', 'oe', 'g'
          ),
          '[åÅ]', 'aa', 'g'
        ),
        '[^a-z0-9]+', '-', 'gi'
      )
    );
    base_slug := regexp_replace(base_slug, '^-+|-+$', '', 'g');
    base_slug := left(base_slug, 60);
    suffix := substr(md5(NEW.event_id::text), 1, 6);
    final_slug := base_slug || '-' || suffix;
    NEW.slug := final_slug;
  end if;
  return NEW;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.generate_profile_slug()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  base_slug text;
  final_slug text;
  suffix text;
BEGIN
  -- Only generate if slug is empty or null
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    base_slug := lower(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(COALESCE(NEW.first_name, 'buddy'), '[æÆ]', 'ae', 'g'),
            '[øØ]', 'oe', 'g'
          ),
          '[åÅ]', 'aa', 'g'
        ),
        '[^a-z0-9]+', '-', 'gi'
      )
    );
    base_slug := regexp_replace(base_slug, '^-+|-+$', '', 'g');
    suffix := substr(md5(NEW.profile_id::text), 1, 4);
    final_slug := base_slug || '-' || suffix;
    NEW.slug := final_slug;
  END IF;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_full_profile(p_id uuid)
 RETURNS SETOF profiles
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select * from public.profiles
  where profile_id = p_id
    and (p_id = (select auth.uid()) or (select public.is_admin()));
$function$
;

CREATE OR REPLACE FUNCTION public.get_related_interests(my_ids uuid[], min_score real DEFAULT 0.5)
 RETURNS TABLE(my_id uuid, related_id uuid, score real)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  with pairs as (
    select ir.interest_id_a as a, ir.interest_id_b as b, ir.score from public.interest_relations ir
    union all
    select ir.interest_id_b, ir.interest_id_a, ir.score from public.interest_relations ir
  ),
  inherited as (
    select p.a, c.interest_id as b, p.score
    from pairs p join public.interests c on c.parent_interest_id = p.b
    union all
    select c.interest_id as a, p.b, p.score
    from pairs p join public.interests c on c.parent_interest_id = p.a
  ),
  family as (
    select i.parent_interest_id as a, i.interest_id as b, 0.8::real as score
    from public.interests i where i.parent_interest_id is not null
    union all
    select i.interest_id, i.parent_interest_id, 0.8::real
    from public.interests i where i.parent_interest_id is not null
  ),
  all_pairs as (
    select * from pairs
    union all select * from inherited
    union all select * from family
  )
  select a as my_id, b as related_id, max(all_pairs.score) as score
  from all_pairs
  where a = any(my_ids) and a <> b
  group by a, b
  having max(all_pairs.score) >= min_score;
$function$
;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_blocked_with(p_other uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.blocks
     where (blocker_id = (select auth.uid()) and blocked_id = p_other)
        or (blocker_id = p_other and blocked_id = (select auth.uid()))
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_email_verified()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from public.email_verifications where user_id = (select auth.uid()));
$function$
;

CREATE OR REPLACE FUNCTION public.is_import_secret(candidate text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'import_events_secret' and decrypted_secret = candidate
  );
$function$
;

CREATE OR REPLACE FUNCTION public.mark_chat_read(p_buddy_id uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.messages
     set read_at = now()
   where sender_id = p_buddy_id
     and receiver_id = (select auth.uid())
     and read_at is null;
$function$
;

CREATE OR REPLACE FUNCTION public.mark_email_verified()
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  uid uuid := (select auth.uid());
  proven boolean;
  ts timestamptz;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select exists (
    select 1
    from jsonb_array_elements(coalesce((select auth.jwt()) -> 'amr', '[]'::jsonb)) as a
    where a ->> 'method' in ('otp', 'email/signup', 'magiclink')
      and to_timestamp((a ->> 'timestamp')::double precision) > now() - interval '10 minutes'
  ) into proven;

  if not proven then
    raise exception 'email not verified in this session' using errcode = '42501';
  end if;

  insert into public.email_verifications (user_id) values (uid)
  on conflict (user_id) do update set user_id = excluded.user_id
  returning verified_at into ts;

  return ts;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.mark_notifications_read(p_ids bigint[] DEFAULT NULL::bigint[])
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.notifications
     set read_at = now()
   where user_id = (select auth.uid())
     and read_at is null
     and (p_ids is null or id = any (p_ids));
$function$
;

CREATE OR REPLACE FUNCTION public.my_blocked_profiles()
 RETURNS TABLE(profile_id uuid, first_name text, city text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p.profile_id, p.first_name::text, p.city::text
    from public.blocks b
    join public.profiles p on p.profile_id = b.blocked_id
   where b.blocker_id = (select auth.uid())
   order by b.created_at desc;
$function$
;

CREATE OR REPLACE FUNCTION public.notify_event_participants()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.prepare_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.set_interest_relations_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
begin
  new.updated_at := now();
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.unsend_message(p_message_id bigint)
 RETURNS messages
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  msg public.messages;
begin
  update public.messages
     set unsent_at = now(),
         content = case when content = '👋' then content else '' end
   where id = p_message_id
     and sender_id = (select auth.uid())
     and unsent_at is null
     and (
       content = '👋'
       or (read_at is null and content !~ '(^|\n)/activities/[a-z0-9-]+\s*$')
     )
  returning * into msg;

  if msg.id is null then
    raise exception 'Message can not be unsent' using errcode = 'P0002';
  end if;

  -- The hi5 record means "sent"; drop it once no highfive to this buddy is left.
  if msg.content = '👋' and not exists (
    select 1 from public.messages
     where sender_id = msg.sender_id
       and receiver_id = msg.receiver_id
       and content = '👋'
       and unsent_at is null
  ) then
    delete from public.hi5s where sender_id = msg.sender_id and receiver_id = msg.receiver_id;
  end if;

  return msg;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_activity_post_comments_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_activity_posts_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_strava_connections_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$
;

alter table activity_post_comments add constraint activity_post_comments_body_check CHECK (((length(TRIM(BOTH FROM body)) > 0) AND (length(body) <= 2000)));

alter table activity_post_comments add constraint activity_post_comments_pkey PRIMARY KEY (id);

alter table activity_post_likes add constraint activity_post_likes_pkey PRIMARY KEY (post_id, profile_id);

alter table activity_post_media add constraint activity_post_media_pkey PRIMARY KEY (id);

alter table activity_posts add constraint activity_posts_distance_m_check CHECK (((distance_m IS NULL) OR (distance_m >= (0)::double precision)));

alter table activity_posts add constraint activity_posts_duration_s_check CHECK (((duration_s IS NULL) OR (duration_s >= 0)));

alter table activity_posts add constraint activity_posts_elevation_m_check CHECK (((elevation_m IS NULL) OR (elevation_m >= (0)::double precision)));

alter table activity_posts add constraint activity_posts_pkey PRIMARY KEY (id);

alter table activity_posts add constraint uq_activity_posts_source UNIQUE (source, source_id);

alter table bio_suggestion_log add constraint bio_suggestion_log_pkey PRIMARY KEY (id);

alter table blocks add constraint blocks_check CHECK ((blocker_id <> blocked_id));

alter table blocks add constraint blocks_pkey PRIMARY KEY (blocker_id, blocked_id);

alter table email_verifications add constraint email_verifications_pkey PRIMARY KEY (user_id);

alter table event_imports add constraint event_imports_pkey PRIMARY KEY (source);

alter table event_interests add constraint event_interests_pkey PRIMARY KEY (event_id, interest_id);

alter table event_participants add constraint event_participants_pkey PRIMARY KEY (event_id, profile_id);

alter table events add constraint events_check CHECK (((source_starts_at IS NULL) OR (kind = 'official'::text)));

alter table events add constraint events_check1 CHECK (((NOT nationwide) OR (kind = 'official'::text)));

alter table events add constraint events_check2 CHECK (((competition IS NULL) OR (kind = 'official'::text)));

alter table events add constraint events_check3 CHECK (((home_team_id IS NULL) OR (kind = 'official'::text)));

alter table events add constraint events_check4 CHECK (((away_team_id IS NULL) OR (kind = 'official'::text)));

alter table events add constraint events_date_type_check CHECK ((date_type = ANY (ARRAY['specific'::text, 'any'::text, 'weekday'::text, 'weekend'::text, 'weekdays_custom'::text])));

alter table events add constraint events_end_date CHECK (((end_date IS NULL) OR ((kind = 'official'::text) AND (end_date >= event_date))));

alter table events add constraint events_event_url_check CHECK ((event_url ~* '^https?://'::text));

alter table events add constraint events_external_url_check CHECK ((external_url ~* '^https?://'::text));

alter table events add constraint events_image_url_check CHECK ((image_url ~* '^https://'::text));

alter table events add constraint events_kind_check CHECK ((kind = ANY (ARRAY['meetup'::text, 'official'::text])));

alter table events add constraint events_kind_fields CHECK (
CASE kind
    WHEN 'official'::text THEN ((starts_at IS NOT NULL) AND (source IS NOT NULL) AND (venue_name IS NOT NULL) AND (parent_event_id IS NULL))
    ELSE ((source IS NULL) AND (external_id IS NULL) AND (event_url IS NULL) AND (external_url IS NULL) AND (image_url IS NULL) AND (venue_name IS NULL) AND (starts_at IS NULL) AND (hidden_at IS NULL))
END);

alter table events add constraint events_pkey PRIMARY KEY (event_id);

alter table events add constraint events_slug_unique UNIQUE (slug);

alter table events add constraint events_source_external_id_unique UNIQUE (source, external_id);

alter table follows add constraint follows_check CHECK ((follower_id <> following_id));

alter table follows add constraint follows_pkey PRIMARY KEY (follower_id, following_id);

alter table funnel_events add constraint funnel_events_event_check CHECK (((char_length(event) >= 1) AND (char_length(event) <= 64)));

alter table funnel_events add constraint funnel_events_pkey PRIMARY KEY (id);

alter table funnel_events add constraint funnel_events_props_check CHECK (((props IS NULL) OR (pg_column_size(props) < 1024)));

alter table hi5s add constraint hi5s_pkey PRIMARY KEY (sender_id, receiver_id);

alter table interest_relations add constraint interest_relations_pkey PRIMARY KEY (interest_id_a, interest_id_b);

alter table interest_relations add constraint interest_relations_score_check CHECK (((score >= (0)::double precision) AND (score <= (1)::double precision)));

alter table interest_relations add constraint interest_relations_source_check CHECK ((source = ANY (ARRAY['manual'::text, 'taxonomy'::text, 'ai'::text])));

alter table interest_relations add constraint ordered_pair CHECK ((interest_id_a < interest_id_b));

alter table interest_tags add constraint interest_tags_pkey PRIMARY KEY (interest_id, tag);

alter table interests add constraint interests_interest_key UNIQUE (interest_en);

alter table interests add constraint interests_pkey PRIMARY KEY (interest_id);

alter table interests add constraint interests_slug_unique UNIQUE (slug);

alter table messages add constraint messages_pkey PRIMARY KEY (id);

alter table notifications add constraint notifications_pkey PRIMARY KEY (id);

alter table notifications add constraint notifications_type_check CHECK ((type = ANY (ARRAY['event_changed'::text, 'event_cancelled'::text, 'event_postponed'::text])));

alter table profiles add constraint profiles_age_range CHECK (((age IS NULL) OR ((age >= 18) AND (age <= 120)))) NOT VALID;

alter table profiles add constraint profiles_pkey PRIMARY KEY (profile_id);

alter table profiles add constraint profiles_slug_unique UNIQUE (slug);

alter table reports add constraint reports_details_check CHECK ((char_length(details) <= 1000));

alter table reports add constraint reports_pkey PRIMARY KEY (id);

alter table reports add constraint reports_reason_check CHECK ((reason = ANY (ARRAY['harassment'::text, 'inappropriate'::text, 'fake'::text, 'spam'::text, 'other'::text])));

alter table role_permissions add constraint role_permissions_pkey PRIMARY KEY (id);

alter table role_permissions add constraint role_permissions_role_permission_key UNIQUE (role, permission);

alter table strava_connections add constraint strava_connections_pkey PRIMARY KEY (id);

alter table strava_connections add constraint strava_connections_profile_id_key UNIQUE (profile_id);

alter table teams add constraint teams_color_check CHECK ((color ~ '^#[0-9a-f]{6}$'::text));

alter table teams add constraint teams_country_code_check CHECK ((country_code ~ '^[A-Z]{2}(-[A-Z]{3})?$'::text));

alter table teams add constraint teams_kind_check CHECK ((kind = ANY (ARRAY['club'::text, 'national'::text])));

alter table teams add constraint teams_pkey PRIMARY KEY (id);

alter table user_favourite_countries add constraint user_favourite_countries_country_code_check CHECK ((country_code ~ '^[A-Z]{2}(-[A-Z]{3})?$'::text));

alter table user_favourite_countries add constraint user_favourite_countries_gender_check CHECK ((gender = ANY (ARRAY['men'::text, 'women'::text])));

alter table user_favourite_countries add constraint user_favourite_countries_pkey PRIMARY KEY (profile_id, country_code, gender);

alter table user_favourite_teams add constraint user_favourite_teams_pkey PRIMARY KEY (profile_id, team_id);

alter table user_interests add constraint profile_interest_constraint UNIQUE (profile_id, interest_id);

alter table user_interests add constraint user_interests_pkey PRIMARY KEY (id);

alter table user_roles add constraint user_roles_pkey PRIMARY KEY (id);

alter table user_roles add constraint user_roles_user_id_role_key UNIQUE (user_id, role);

alter table activity_post_comments add constraint activity_post_comments_post_id_fkey FOREIGN KEY (post_id) REFERENCES activity_posts(id) ON DELETE CASCADE;

alter table activity_post_comments add constraint activity_post_comments_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table activity_post_likes add constraint activity_post_likes_post_id_fkey FOREIGN KEY (post_id) REFERENCES activity_posts(id) ON DELETE CASCADE;

alter table activity_post_likes add constraint activity_post_likes_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table activity_post_media add constraint activity_post_media_post_id_fkey FOREIGN KEY (post_id) REFERENCES activity_posts(id) ON DELETE CASCADE;

alter table activity_posts add constraint activity_posts_interest_id_fkey FOREIGN KEY (interest_id) REFERENCES interests(interest_id) ON DELETE SET NULL;

alter table activity_posts add constraint activity_posts_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table bio_suggestion_log add constraint bio_suggestion_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table blocks add constraint blocks_blocked_id_fkey FOREIGN KEY (blocked_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table blocks add constraint blocks_blocker_id_fkey FOREIGN KEY (blocker_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table email_verifications add constraint email_verifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table event_interests add constraint event_interests_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE;

alter table event_interests add constraint event_interests_interest_id_fkey FOREIGN KEY (interest_id) REFERENCES interests(interest_id) ON DELETE CASCADE;

alter table event_participants add constraint event_participants_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE;

alter table event_participants add constraint event_participants_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table events add constraint events_away_team_id_fkey FOREIGN KEY (away_team_id) REFERENCES teams(id) ON DELETE SET NULL;

alter table events add constraint events_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table events add constraint events_home_team_id_fkey FOREIGN KEY (home_team_id) REFERENCES teams(id) ON DELETE SET NULL;

alter table events add constraint events_parent_event_id_fkey FOREIGN KEY (parent_event_id) REFERENCES events(event_id) ON DELETE SET NULL;

alter table follows add constraint follows_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table follows add constraint follows_following_id_fkey FOREIGN KEY (following_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table funnel_events add constraint funnel_events_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table hi5s add constraint hi5s_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table hi5s add constraint hi5s_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table interest_relations add constraint interest_relations_interest_id_a_fkey FOREIGN KEY (interest_id_a) REFERENCES interests(interest_id) ON DELETE CASCADE;

alter table interest_relations add constraint interest_relations_interest_id_b_fkey FOREIGN KEY (interest_id_b) REFERENCES interests(interest_id) ON DELETE CASCADE;

alter table interest_tags add constraint interest_tags_interest_id_fkey FOREIGN KEY (interest_id) REFERENCES interests(interest_id) ON DELETE CASCADE;

alter table interests add constraint interests_custom_added_by_fkey FOREIGN KEY (custom_added_by) REFERENCES profiles(profile_id);

alter table interests add constraint interests_parent_interest_id_fkey FOREIGN KEY (parent_interest_id) REFERENCES interests(interest_id) ON DELETE RESTRICT;

alter table messages add constraint messages_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES profiles(profile_id);

alter table messages add constraint messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES profiles(profile_id);

alter table notifications add constraint notifications_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES profiles(profile_id) ON DELETE SET NULL;

alter table notifications add constraint notifications_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE;

alter table notifications add constraint notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table reports add constraint reports_reported_id_fkey FOREIGN KEY (reported_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table reports add constraint reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES profiles(profile_id) ON DELETE SET NULL;

alter table strava_connections add constraint strava_connections_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table user_favourite_countries add constraint user_favourite_countries_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table user_favourite_teams add constraint user_favourite_teams_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(profile_id) ON DELETE CASCADE;

alter table user_favourite_teams add constraint user_favourite_teams_team_id_fkey FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;

alter table user_interests add constraint user_interests_interest_id_fkey FOREIGN KEY (interest_id) REFERENCES interests(interest_id);

alter table user_interests add constraint user_interests_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(profile_id);

alter table user_roles add constraint user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table user_roles add constraint user_roles_user_id_fkey1 FOREIGN KEY (user_id) REFERENCES profiles(profile_id);

CREATE INDEX idx_activity_post_comments_post_id ON public.activity_post_comments USING btree (post_id, created_at);

CREATE INDEX idx_activity_post_comments_profile_id ON public.activity_post_comments USING btree (profile_id);

CREATE INDEX idx_activity_post_likes_post_id ON public.activity_post_likes USING btree (post_id);

CREATE INDEX idx_activity_post_likes_profile_id ON public.activity_post_likes USING btree (profile_id);

CREATE INDEX idx_activity_post_media_post_id ON public.activity_post_media USING btree (post_id);

CREATE INDEX idx_activity_posts_created_at ON public.activity_posts USING btree (created_at DESC);

CREATE INDEX idx_activity_posts_private ON public.activity_posts USING btree (private);

CREATE INDEX idx_activity_posts_profile_id ON public.activity_posts USING btree (profile_id);

CREATE INDEX idx_activity_posts_source ON public.activity_posts USING btree (source);

CREATE INDEX idx_bio_suggestion_log_user_created ON public.bio_suggestion_log USING btree (user_id, created_at);

CREATE INDEX idx_blocks_blocked ON public.blocks USING btree (blocked_id);

CREATE INDEX idx_event_interests_interest ON public.event_interests USING btree (interest_id);

CREATE INDEX idx_event_participants_profile ON public.event_participants USING btree (profile_id);

CREATE INDEX idx_events_away_team ON public.events USING btree (away_team_id) WHERE (away_team_id IS NOT NULL);

CREATE INDEX idx_events_creator ON public.events USING btree (creator_id);

CREATE INDEX idx_events_date ON public.events USING btree (event_date);

CREATE INDEX idx_events_home_team ON public.events USING btree (home_team_id) WHERE (home_team_id IS NOT NULL);

CREATE INDEX idx_events_parent ON public.events USING btree (parent_event_id) WHERE (parent_event_id IS NOT NULL);

CREATE INDEX idx_events_slug ON public.events USING btree (slug);

CREATE INDEX idx_follows_following_id ON public.follows USING btree (following_id);

CREATE INDEX idx_funnel_events_event_created ON public.funnel_events USING btree (event, created_at);

CREATE INDEX idx_funnel_events_user_id ON public.funnel_events USING btree (user_id);

CREATE INDEX idx_interest_relations_b ON public.interest_relations USING btree (interest_id_b);

CREATE INDEX idx_messages_created ON public.messages USING btree (created_at DESC);

CREATE INDEX idx_messages_receiver ON public.messages USING btree (receiver_id);

CREATE INDEX idx_messages_sender ON public.messages USING btree (sender_id);

CREATE INDEX idx_notifications_event ON public.notifications USING btree (event_id);

CREATE INDEX idx_notifications_user ON public.notifications USING btree (user_id, created_at DESC);

CREATE INDEX idx_reports_open ON public.reports USING btree (created_at DESC) WHERE (handled_at IS NULL);

CREATE INDEX idx_strava_connections_profile_id ON public.strava_connections USING btree (profile_id);

CREATE INDEX idx_user_favourite_teams_team ON public.user_favourite_teams USING btree (team_id);

CREATE INDEX interest_tags_tag_idx ON public.interest_tags USING btree (tag);

CREATE INDEX interests_parent_interest_id_idx ON public.interests USING btree (parent_interest_id) WHERE (parent_interest_id IS NOT NULL);

CREATE TRIGGER profiles_auto_slug BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION generate_profile_slug();

CREATE TRIGGER events_auto_slug BEFORE INSERT OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION generate_event_slug();

CREATE TRIGGER trg_strava_connections_updated_at BEFORE UPDATE ON public.strava_connections FOR EACH ROW EXECUTE FUNCTION update_strava_connections_updated_at();

CREATE TRIGGER trg_activity_posts_updated_at BEFORE UPDATE ON public.activity_posts FOR EACH ROW EXECUTE FUNCTION update_activity_posts_updated_at();

CREATE TRIGGER trg_interest_relations_updated_at BEFORE UPDATE ON public.interest_relations FOR EACH ROW EXECUTE FUNCTION set_interest_relations_updated_at();

CREATE TRIGGER trg_activity_post_comments_updated_at BEFORE UPDATE ON public.activity_post_comments FOR EACH ROW EXECUTE FUNCTION update_activity_post_comments_updated_at();

CREATE TRIGGER events_prepare BEFORE INSERT OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION prepare_event();

CREATE TRIGGER interests_check_parent BEFORE INSERT OR UPDATE OF parent_interest_id ON public.interests FOR EACH ROW EXECUTE FUNCTION check_interest_parent();

CREATE TRIGGER events_notify AFTER UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION notify_event_participants();

CREATE TRIGGER create_profile_trigger AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION create_profile();

alter table public.activity_post_comments enable row level security;

alter table public.activity_post_likes enable row level security;

alter table public.activity_post_media enable row level security;

alter table public.activity_posts enable row level security;

alter table public.bio_suggestion_log enable row level security;

alter table public.blocks enable row level security;

alter table public.email_verifications enable row level security;

alter table public.event_imports enable row level security;

alter table public.event_interests enable row level security;

alter table public.event_participants enable row level security;

alter table public.events enable row level security;

alter table public.follows enable row level security;

alter table public.funnel_events enable row level security;

alter table public.hi5s enable row level security;

alter table public.interest_relations enable row level security;

alter table public.interest_tags enable row level security;

alter table public.interests enable row level security;

alter table public.messages enable row level security;

alter table public.notifications enable row level security;

alter table public.profiles enable row level security;

alter table public.reports enable row level security;

alter table public.role_permissions enable row level security;

alter table public.strava_connections enable row level security;

alter table public.teams enable row level security;

alter table public.user_favourite_countries enable row level security;

alter table public.user_favourite_teams enable row level security;

alter table public.user_interests enable row level security;

alter table public.user_roles enable row level security;

create policy "Anyone can view comments on visible posts" on public.activity_post_comments as permissive for select to public using ((EXISTS ( SELECT 1
   FROM activity_posts p
  WHERE ((p.id = activity_post_comments.post_id) AND ((p.private = false) OR (p.profile_id = auth.uid()))))));

create policy "Blocked: comments" on public.activity_post_comments as restrictive for select to authenticated using ((NOT is_blocked_with(profile_id)));

create policy "Service role can manage all comments" on public.activity_post_comments as permissive for all to public using ((auth.role() = 'service_role'::text));

create policy "Users can comment on visible posts" on public.activity_post_comments as permissive for insert to public with check (((auth.uid() = profile_id) AND (EXISTS ( SELECT 1
   FROM activity_posts p
  WHERE ((p.id = activity_post_comments.post_id) AND ((p.private = false) OR (p.profile_id = auth.uid())))))));

create policy "Users can delete own comments or comments on own posts" on public.activity_post_comments as permissive for delete to public using (((auth.uid() = profile_id) OR (EXISTS ( SELECT 1
   FROM activity_posts p
  WHERE ((p.id = activity_post_comments.post_id) AND (p.profile_id = auth.uid()))))));

create policy "Users can edit their own comments" on public.activity_post_comments as permissive for update to public using ((auth.uid() = profile_id));

create policy "Anyone can view likes on visible posts" on public.activity_post_likes as permissive for select to public using ((EXISTS ( SELECT 1
   FROM activity_posts p
  WHERE ((p.id = activity_post_likes.post_id) AND ((p.private = false) OR (p.profile_id = auth.uid()))))));

create policy "Blocked: likes" on public.activity_post_likes as restrictive for select to authenticated using ((NOT is_blocked_with(profile_id)));

create policy "Service role can manage all likes" on public.activity_post_likes as permissive for all to public using ((auth.role() = 'service_role'::text));

create policy "Users can like visible posts" on public.activity_post_likes as permissive for insert to public with check (((auth.uid() = profile_id) AND (EXISTS ( SELECT 1
   FROM activity_posts p
  WHERE ((p.id = activity_post_likes.post_id) AND ((p.private = false) OR (p.profile_id = auth.uid())))))));

create policy "Users can remove their own likes" on public.activity_post_likes as permissive for delete to public using ((auth.uid() = profile_id));

create policy "Media follows post visibility" on public.activity_post_media as permissive for select to public using ((EXISTS ( SELECT 1
   FROM activity_posts p
  WHERE (p.id = activity_post_media.post_id))));

create policy "Post owners can delete media" on public.activity_post_media as permissive for delete to public using ((EXISTS ( SELECT 1
   FROM activity_posts
  WHERE ((activity_posts.id = activity_post_media.post_id) AND (activity_posts.profile_id = auth.uid())))));

create policy "Post owners can insert media" on public.activity_post_media as permissive for insert to public with check ((EXISTS ( SELECT 1
   FROM activity_posts
  WHERE ((activity_posts.id = activity_post_media.post_id) AND (activity_posts.profile_id = auth.uid())))));

create policy "Service role can manage all activity post media" on public.activity_post_media as permissive for all to public using ((auth.role() = 'service_role'::text));

create policy "Blocked: posts" on public.activity_posts as restrictive for select to authenticated using ((NOT is_blocked_with(profile_id)));

create policy "Own posts, or non-private posts for verified users" on public.activity_posts as permissive for select to authenticated using (((profile_id = ( SELECT auth.uid() AS uid)) OR ((private = false) AND ( SELECT is_email_verified() AS is_email_verified))));

create policy "Public can view non-private activity posts" on public.activity_posts as permissive for select to anon using ((private = false));

create policy "Service role can manage all activity posts" on public.activity_posts as permissive for all to public using ((auth.role() = 'service_role'::text));

create policy "Users can delete their own activity posts" on public.activity_posts as permissive for delete to public using ((auth.uid() = profile_id));

create policy "Users can update their own activity posts" on public.activity_posts as permissive for update to public using ((auth.uid() = profile_id));

create policy "Verified users can insert their own activity posts" on public.activity_posts as permissive for insert to authenticated with check (((profile_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_email_verified() AS is_email_verified)));

create policy "Users can block" on public.blocks as permissive for insert to authenticated with check ((blocker_id = ( SELECT auth.uid() AS uid)));

create policy "Users can unblock" on public.blocks as permissive for delete to authenticated using ((blocker_id = ( SELECT auth.uid() AS uid)));

create policy "Users can view their own blocks" on public.blocks as permissive for select to authenticated using ((blocker_id = ( SELECT auth.uid() AS uid)));

create policy "Read own verification" on public.email_verifications as permissive for select to authenticated using ((user_id = ( SELECT auth.uid() AS uid)));

create policy "Admins can view event imports" on public.event_imports as permissive for select to authenticated using (( SELECT is_admin() AS is_admin));

create policy "Authenticated users can view event interests" on public.event_interests as permissive for select to public using ((auth.uid() IS NOT NULL));

create policy "Event creators can add event interests" on public.event_interests as permissive for insert to authenticated with check ((EXISTS ( SELECT 1
   FROM events e
  WHERE ((e.event_id = event_interests.event_id) AND (((e.kind = 'meetup'::text) AND (e.creator_id = ( SELECT auth.uid() AS uid))) OR ((e.kind = 'official'::text) AND ( SELECT is_admin() AS is_admin)))))));

create policy "Event creators can remove event interests" on public.event_interests as permissive for delete to authenticated using ((EXISTS ( SELECT 1
   FROM events e
  WHERE ((e.event_id = event_interests.event_id) AND (((e.kind = 'meetup'::text) AND (e.creator_id = ( SELECT auth.uid() AS uid))) OR ((e.kind = 'official'::text) AND ( SELECT is_admin() AS is_admin)))))));

create policy "Authenticated users can view participants" on public.event_participants as permissive for select to public using ((auth.uid() IS NOT NULL));

create policy "Blocked: participants" on public.event_participants as restrictive for select to authenticated using ((NOT is_blocked_with(profile_id)));

create policy "Users can leave events" on public.event_participants as permissive for delete to public using ((auth.uid() = profile_id));

create policy "Verified users can join events" on public.event_participants as permissive for insert to authenticated with check (((profile_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_email_verified() AS is_email_verified)));

create policy "Admins can create official events" on public.events as permissive for insert to authenticated with check (((kind = 'official'::text) AND (creator_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_admin() AS is_admin)));

create policy "Admins can delete official events" on public.events as permissive for delete to authenticated using (((kind = 'official'::text) AND ( SELECT is_admin() AS is_admin)));

create policy "Admins can update official events" on public.events as permissive for update to authenticated using (((kind = 'official'::text) AND ( SELECT is_admin() AS is_admin))) with check (((kind = 'official'::text) AND ( SELECT is_admin() AS is_admin)));

create policy "Anyone can view official events" on public.events as permissive for select to anon using (((kind = 'official'::text) AND (hidden_at IS NULL) AND (cancelled_at IS NULL)));

create policy "Authenticated users can view events" on public.events as permissive for select to authenticated using (((kind = 'meetup'::text) OR (hidden_at IS NULL) OR ( SELECT is_admin() AS is_admin)));

create policy "Blocked: meetups" on public.events as restrictive for select to authenticated using (((kind <> 'meetup'::text) OR (NOT is_blocked_with(creator_id))));

create policy "Creators can delete their events" on public.events as permissive for delete to authenticated using (((kind = 'meetup'::text) AND (creator_id = ( SELECT auth.uid() AS uid))));

create policy "Creators can update their events" on public.events as permissive for update to authenticated using (((kind = 'meetup'::text) AND (creator_id = ( SELECT auth.uid() AS uid)))) with check (((kind = 'meetup'::text) AND (creator_id = ( SELECT auth.uid() AS uid))));

create policy "Verified users can create events" on public.events as permissive for insert to authenticated with check (((kind = 'meetup'::text) AND (creator_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_email_verified() AS is_email_verified)));

create policy "Anyone authenticated can read follows" on public.follows as permissive for select to authenticated using (true);

create policy "Blocked: follow" on public.follows as restrictive for insert to authenticated with check ((NOT is_blocked_with(following_id)));

create policy "Blocked: follows" on public.follows as restrictive for select to authenticated using (((NOT is_blocked_with(follower_id)) AND (NOT is_blocked_with(following_id))));

create policy "Users can follow as themselves" on public.follows as permissive for insert to public with check ((auth.uid() = follower_id));

create policy "Users can unfollow their own follows" on public.follows as permissive for delete to public using ((auth.uid() = follower_id));

create policy "Anyone can record a funnel event" on public.funnel_events as permissive for insert to anon, authenticated with check (((user_id IS NULL) OR (user_id = auth.uid())));

create policy "Blocked: hi5s read" on public.hi5s as restrictive for select to authenticated using ((NOT is_blocked_with(
CASE
    WHEN (sender_id = ( SELECT auth.uid() AS uid)) THEN receiver_id
    ELSE sender_id
END)));

create policy "Blocked: send hi5" on public.hi5s as restrictive for insert to authenticated with check ((NOT is_blocked_with(receiver_id)));

create policy "Blocked: update hi5" on public.hi5s as restrictive for update to authenticated using ((NOT is_blocked_with(receiver_id)));

create policy "Users can read own hi5s" on public.hi5s as permissive for select to public using (((auth.uid() = sender_id) OR (auth.uid() = receiver_id)));

create policy "Verified users can insert own hi5s" on public.hi5s as permissive for insert to authenticated with check (((sender_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_email_verified() AS is_email_verified)));

create policy "Verified users can update own hi5s" on public.hi5s as permissive for update to authenticated using (((sender_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_email_verified() AS is_email_verified)));

create policy "Admins can delete interest relations" on public.interest_relations as permissive for delete to public using ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND (ur.role = 'admin'::app_role)))));

create policy "Admins can insert interest relations" on public.interest_relations as permissive for insert to public with check ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND (ur.role = 'admin'::app_role)))));

create policy "Admins can update interest relations" on public.interest_relations as permissive for update to public using ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND (ur.role = 'admin'::app_role))))) with check ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND (ur.role = 'admin'::app_role)))));

create policy "Anyone can read interest relations" on public.interest_relations as permissive for select to public using (true);

create policy interest_tags_select_all on public.interest_tags as permissive for select to public using (true);

create policy interest_tags_service_role_all on public.interest_tags as permissive for all to public using ((auth.role() = 'service_role'::text)) with check ((auth.role() = 'service_role'::text));

create policy "Authenticated can insert" on public.interests as permissive for insert to authenticated with check (true);

create policy "Enable read access for all users" on public.interests as permissive for select to public using (true);

create policy "Blocked: messages" on public.messages as restrictive for select to authenticated using ((NOT is_blocked_with(
CASE
    WHEN (sender_id = ( SELECT auth.uid() AS uid)) THEN receiver_id
    ELSE sender_id
END)));

create policy "Blocked: send message" on public.messages as restrictive for insert to authenticated with check ((NOT is_blocked_with(receiver_id)));

create policy "Users can read their own messages" on public.messages as permissive for select to public using (((sender_id = auth.uid()) OR (receiver_id = auth.uid())));

create policy "Verified users can send messages" on public.messages as permissive for insert to authenticated with check (((sender_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_email_verified() AS is_email_verified)));

create policy "Users can view their notifications" on public.notifications as permissive for select to authenticated using ((user_id = ( SELECT auth.uid() AS uid)));

create policy "Blocked: profiles" on public.profiles as restrictive for select to authenticated using ((NOT is_blocked_with(profile_id)));

create policy "Own profile, verified users, or admins can read profiles" on public.profiles as permissive for select to authenticated using (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_email_verified() AS is_email_verified) OR ( SELECT is_admin() AS is_admin)));

create policy "Owner or admin can insert profile" on public.profiles as permissive for insert to authenticated with check (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Owner or admin can update profile" on public.profiles as permissive for update to authenticated using (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin))) with check (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Public can read profiles" on public.profiles as permissive for select to anon using (true);

create policy "Admins can handle reports" on public.reports as permissive for update to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));

create policy "Admins can read reports" on public.reports as permissive for select to authenticated using (( SELECT is_admin() AS is_admin));

create policy "Users can file reports" on public.reports as permissive for insert to authenticated with check (((reporter_id = ( SELECT auth.uid() AS uid)) AND (reported_id <> ( SELECT auth.uid() AS uid)) AND (handled_at IS NULL)));

create policy "Users can delete their own strava connection" on public.strava_connections as permissive for delete to public using ((auth.uid() = profile_id));

create policy "Users can insert their own strava connection" on public.strava_connections as permissive for insert to public with check ((auth.uid() = profile_id));

create policy "Users can update their own strava connection" on public.strava_connections as permissive for update to public using ((auth.uid() = profile_id));

create policy "Users can view their own strava connection" on public.strava_connections as permissive for select to public using ((auth.uid() = profile_id));

create policy "Everyone can view teams" on public.teams as permissive for select to anon, authenticated using (true);

create policy "Owner or admin can add favourite countries" on public.user_favourite_countries as permissive for insert to authenticated with check (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Owner or admin can remove favourite countries" on public.user_favourite_countries as permissive for delete to authenticated using (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Signed-in users can view favourite countries" on public.user_favourite_countries as permissive for select to authenticated using (true);

create policy "Owner or admin can add favourite teams" on public.user_favourite_teams as permissive for insert to authenticated with check (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Owner or admin can remove favourite teams" on public.user_favourite_teams as permissive for delete to authenticated using (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Signed-in users can view favourite teams" on public.user_favourite_teams as permissive for select to authenticated using (true);

create policy "Enable read access for all users" on public.user_interests as permissive for select to public using (true);

create policy "Owner or admin can delete interests" on public.user_interests as permissive for delete to authenticated using (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Owner or admin can insert interests" on public.user_interests as permissive for insert to authenticated with check (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Owner or admin can update interests" on public.user_interests as permissive for update to authenticated using (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin))) with check (((profile_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Own roles or admin" on public.user_roles as permissive for select to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

create policy "Admins can delete event images" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'event-images'::text) AND ( SELECT is_admin() AS is_admin)));

create policy "Admins can list event images" on storage.objects as permissive for select to authenticated using (((bucket_id = 'event-images'::text) AND ( SELECT is_admin() AS is_admin)));

create policy "Admins can upload event images" on storage.objects as permissive for insert to authenticated with check (((bucket_id = 'event-images'::text) AND ( SELECT is_admin() AS is_admin)));

create policy "Avatars are publicly readable" on storage.objects as permissive for select to public using ((bucket_id = 'avatars'::text));

create policy "Users can delete own avatar" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "Users can update own avatar" on storage.objects as permissive for update to authenticated using (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "Users can upload own avatar" on storage.objects as permissive for insert to authenticated with check (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));

revoke all on public.activity_post_comments from anon, authenticated, service_role;

revoke all on public.activity_post_likes from anon, authenticated, service_role;

revoke all on public.activity_post_media from anon, authenticated, service_role;

revoke all on public.activity_posts from anon, authenticated, service_role;

revoke all on function admin_list_profiles() from public, anon, authenticated, service_role;

revoke all on public.bio_suggestion_log from anon, authenticated, service_role;

revoke all on public.bio_suggestion_log_id_seq from anon, authenticated, service_role;

revoke all on public.blocks from anon, authenticated, service_role;

revoke all on function check_interest_parent() from public, anon, authenticated, service_role;

revoke all on function create_profile() from public, anon, authenticated, service_role;

revoke all on function delete_unused_custom_interests_delete() from public, anon, authenticated, service_role;

revoke all on public.email_verifications from anon, authenticated, service_role;

revoke all on public.event_imports from anon, authenticated, service_role;

revoke all on public.event_interests from anon, authenticated, service_role;

revoke all on public.event_participants from anon, authenticated, service_role;

revoke all on public.events from anon, authenticated, service_role;

revoke all on function favourite_team_options() from public, anon, authenticated, service_role;

revoke all on public.follows from anon, authenticated, service_role;

revoke all on public.funnel_events from anon, authenticated, service_role;

revoke all on public.funnel_events_id_seq from anon, authenticated, service_role;

revoke all on function generate_event_slug() from public, anon, authenticated, service_role;

revoke all on function generate_profile_slug() from public, anon, authenticated, service_role;

revoke all on function get_full_profile(uuid) from public, anon, authenticated, service_role;

revoke all on function get_related_interests(uuid[],real) from public, anon, authenticated, service_role;

revoke all on public.hi5s from anon, authenticated, service_role;

revoke all on public.interest_relations from anon, authenticated, service_role;

revoke all on public.interest_tags from anon, authenticated, service_role;

revoke all on public.interests from anon, authenticated, service_role;

revoke all on function is_admin() from public, anon, authenticated, service_role;

revoke all on function is_blocked_with(uuid) from public, anon, authenticated, service_role;

revoke all on function is_email_verified() from public, anon, authenticated, service_role;

revoke all on function is_import_secret(text) from public, anon, authenticated, service_role;

revoke all on function mark_chat_read(uuid) from public, anon, authenticated, service_role;

revoke all on function mark_email_verified() from public, anon, authenticated, service_role;

revoke all on function mark_notifications_read(bigint[]) from public, anon, authenticated, service_role;

revoke all on public.messages from anon, authenticated, service_role;

revoke all on public.messages_id_seq from anon, authenticated, service_role;

revoke all on function my_blocked_profiles() from public, anon, authenticated, service_role;

revoke all on public.notifications from anon, authenticated, service_role;

revoke all on public.notifications_id_seq from anon, authenticated, service_role;

revoke all on function notify_event_participants() from public, anon, authenticated, service_role;

revoke all on function prepare_event() from public, anon, authenticated, service_role;

revoke all on public.profiles from anon, authenticated, service_role;

revoke all on public.reports from anon, authenticated, service_role;

revoke all on public.reports_id_seq from anon, authenticated, service_role;

revoke all on public.role_permissions from anon, authenticated, service_role;

revoke all on public.role_permissions_id_seq from anon, authenticated, service_role;

revoke all on function set_interest_relations_updated_at() from public, anon, authenticated, service_role;

revoke all on public.strava_connections from anon, authenticated, service_role;

revoke all on public.teams from anon, authenticated, service_role;

revoke all on function unsend_message(bigint) from public, anon, authenticated, service_role;

revoke all on function update_activity_post_comments_updated_at() from public, anon, authenticated, service_role;

revoke all on function update_activity_posts_updated_at() from public, anon, authenticated, service_role;

revoke all on function update_strava_connections_updated_at() from public, anon, authenticated, service_role;

revoke all on public.user_favourite_countries from anon, authenticated, service_role;

revoke all on public.user_favourite_teams from anon, authenticated, service_role;

revoke all on public.user_interests from anon, authenticated, service_role;

revoke all on public.user_interests_id_seq from anon, authenticated, service_role;

revoke all on public.user_roles from anon, authenticated, service_role;

revoke all on public.user_roles_id_seq from anon, authenticated, service_role;

grant DELETE on public.activity_post_comments to anon;

grant INSERT on public.activity_post_comments to anon;

grant REFERENCES on public.activity_post_comments to anon;

grant SELECT on public.activity_post_comments to anon;

grant TRIGGER on public.activity_post_comments to anon;

grant TRUNCATE on public.activity_post_comments to anon;

grant UPDATE on public.activity_post_comments to anon;

grant DELETE on public.activity_post_comments to authenticated;

grant INSERT on public.activity_post_comments to authenticated;

grant REFERENCES on public.activity_post_comments to authenticated;

grant SELECT on public.activity_post_comments to authenticated;

grant TRIGGER on public.activity_post_comments to authenticated;

grant TRUNCATE on public.activity_post_comments to authenticated;

grant UPDATE on public.activity_post_comments to authenticated;

grant DELETE on public.activity_post_comments to service_role;

grant INSERT on public.activity_post_comments to service_role;

grant REFERENCES on public.activity_post_comments to service_role;

grant SELECT on public.activity_post_comments to service_role;

grant TRIGGER on public.activity_post_comments to service_role;

grant TRUNCATE on public.activity_post_comments to service_role;

grant UPDATE on public.activity_post_comments to service_role;

grant DELETE on public.activity_post_likes to anon;

grant INSERT on public.activity_post_likes to anon;

grant REFERENCES on public.activity_post_likes to anon;

grant SELECT on public.activity_post_likes to anon;

grant TRIGGER on public.activity_post_likes to anon;

grant TRUNCATE on public.activity_post_likes to anon;

grant UPDATE on public.activity_post_likes to anon;

grant DELETE on public.activity_post_likes to authenticated;

grant INSERT on public.activity_post_likes to authenticated;

grant REFERENCES on public.activity_post_likes to authenticated;

grant SELECT on public.activity_post_likes to authenticated;

grant TRIGGER on public.activity_post_likes to authenticated;

grant TRUNCATE on public.activity_post_likes to authenticated;

grant UPDATE on public.activity_post_likes to authenticated;

grant DELETE on public.activity_post_likes to service_role;

grant INSERT on public.activity_post_likes to service_role;

grant REFERENCES on public.activity_post_likes to service_role;

grant SELECT on public.activity_post_likes to service_role;

grant TRIGGER on public.activity_post_likes to service_role;

grant TRUNCATE on public.activity_post_likes to service_role;

grant UPDATE on public.activity_post_likes to service_role;

grant DELETE on public.activity_post_media to anon;

grant INSERT on public.activity_post_media to anon;

grant REFERENCES on public.activity_post_media to anon;

grant SELECT on public.activity_post_media to anon;

grant TRIGGER on public.activity_post_media to anon;

grant TRUNCATE on public.activity_post_media to anon;

grant UPDATE on public.activity_post_media to anon;

grant DELETE on public.activity_post_media to authenticated;

grant INSERT on public.activity_post_media to authenticated;

grant REFERENCES on public.activity_post_media to authenticated;

grant SELECT on public.activity_post_media to authenticated;

grant TRIGGER on public.activity_post_media to authenticated;

grant TRUNCATE on public.activity_post_media to authenticated;

grant UPDATE on public.activity_post_media to authenticated;

grant DELETE on public.activity_post_media to service_role;

grant INSERT on public.activity_post_media to service_role;

grant REFERENCES on public.activity_post_media to service_role;

grant SELECT on public.activity_post_media to service_role;

grant TRIGGER on public.activity_post_media to service_role;

grant TRUNCATE on public.activity_post_media to service_role;

grant UPDATE on public.activity_post_media to service_role;

grant DELETE on public.activity_posts to anon;

grant INSERT on public.activity_posts to anon;

grant REFERENCES on public.activity_posts to anon;

grant SELECT on public.activity_posts to anon;

grant TRIGGER on public.activity_posts to anon;

grant TRUNCATE on public.activity_posts to anon;

grant UPDATE on public.activity_posts to anon;

grant DELETE on public.activity_posts to authenticated;

grant INSERT on public.activity_posts to authenticated;

grant REFERENCES on public.activity_posts to authenticated;

grant SELECT on public.activity_posts to authenticated;

grant TRIGGER on public.activity_posts to authenticated;

grant TRUNCATE on public.activity_posts to authenticated;

grant UPDATE on public.activity_posts to authenticated;

grant DELETE on public.activity_posts to service_role;

grant INSERT on public.activity_posts to service_role;

grant REFERENCES on public.activity_posts to service_role;

grant SELECT on public.activity_posts to service_role;

grant TRIGGER on public.activity_posts to service_role;

grant TRUNCATE on public.activity_posts to service_role;

grant UPDATE on public.activity_posts to service_role;

grant execute on function admin_list_profiles() to authenticated;

grant execute on function admin_list_profiles() to service_role;

grant DELETE on public.bio_suggestion_log to service_role;

grant INSERT on public.bio_suggestion_log to service_role;

grant REFERENCES on public.bio_suggestion_log to service_role;

grant SELECT on public.bio_suggestion_log to service_role;

grant TRIGGER on public.bio_suggestion_log to service_role;

grant TRUNCATE on public.bio_suggestion_log to service_role;

grant UPDATE on public.bio_suggestion_log to service_role;

grant SELECT on public.bio_suggestion_log_id_seq to anon;

grant UPDATE on public.bio_suggestion_log_id_seq to anon;

grant USAGE on public.bio_suggestion_log_id_seq to anon;

grant SELECT on public.bio_suggestion_log_id_seq to authenticated;

grant UPDATE on public.bio_suggestion_log_id_seq to authenticated;

grant USAGE on public.bio_suggestion_log_id_seq to authenticated;

grant SELECT on public.bio_suggestion_log_id_seq to service_role;

grant UPDATE on public.bio_suggestion_log_id_seq to service_role;

grant USAGE on public.bio_suggestion_log_id_seq to service_role;

grant DELETE on public.blocks to anon;

grant INSERT on public.blocks to anon;

grant REFERENCES on public.blocks to anon;

grant SELECT on public.blocks to anon;

grant TRIGGER on public.blocks to anon;

grant TRUNCATE on public.blocks to anon;

grant UPDATE on public.blocks to anon;

grant DELETE on public.blocks to authenticated;

grant INSERT on public.blocks to authenticated;

grant REFERENCES on public.blocks to authenticated;

grant SELECT on public.blocks to authenticated;

grant TRIGGER on public.blocks to authenticated;

grant TRUNCATE on public.blocks to authenticated;

grant UPDATE on public.blocks to authenticated;

grant DELETE on public.blocks to service_role;

grant INSERT on public.blocks to service_role;

grant REFERENCES on public.blocks to service_role;

grant SELECT on public.blocks to service_role;

grant TRIGGER on public.blocks to service_role;

grant TRUNCATE on public.blocks to service_role;

grant UPDATE on public.blocks to service_role;

grant execute on function check_interest_parent() to public;

grant execute on function check_interest_parent() to anon;

grant execute on function check_interest_parent() to authenticated;

grant execute on function check_interest_parent() to service_role;

grant execute on function create_profile() to service_role;

grant execute on function delete_unused_custom_interests_delete() to public;

grant execute on function delete_unused_custom_interests_delete() to anon;

grant execute on function delete_unused_custom_interests_delete() to authenticated;

grant execute on function delete_unused_custom_interests_delete() to service_role;

grant SELECT on public.email_verifications to authenticated;

grant DELETE on public.email_verifications to service_role;

grant INSERT on public.email_verifications to service_role;

grant REFERENCES on public.email_verifications to service_role;

grant SELECT on public.email_verifications to service_role;

grant TRIGGER on public.email_verifications to service_role;

grant TRUNCATE on public.email_verifications to service_role;

grant UPDATE on public.email_verifications to service_role;

grant DELETE on public.event_imports to anon;

grant INSERT on public.event_imports to anon;

grant REFERENCES on public.event_imports to anon;

grant SELECT on public.event_imports to anon;

grant TRIGGER on public.event_imports to anon;

grant TRUNCATE on public.event_imports to anon;

grant UPDATE on public.event_imports to anon;

grant DELETE on public.event_imports to authenticated;

grant INSERT on public.event_imports to authenticated;

grant REFERENCES on public.event_imports to authenticated;

grant SELECT on public.event_imports to authenticated;

grant TRIGGER on public.event_imports to authenticated;

grant TRUNCATE on public.event_imports to authenticated;

grant UPDATE on public.event_imports to authenticated;

grant DELETE on public.event_imports to service_role;

grant INSERT on public.event_imports to service_role;

grant REFERENCES on public.event_imports to service_role;

grant SELECT on public.event_imports to service_role;

grant TRIGGER on public.event_imports to service_role;

grant TRUNCATE on public.event_imports to service_role;

grant UPDATE on public.event_imports to service_role;

grant DELETE on public.event_interests to anon;

grant INSERT on public.event_interests to anon;

grant REFERENCES on public.event_interests to anon;

grant SELECT on public.event_interests to anon;

grant TRIGGER on public.event_interests to anon;

grant TRUNCATE on public.event_interests to anon;

grant UPDATE on public.event_interests to anon;

grant DELETE on public.event_interests to authenticated;

grant INSERT on public.event_interests to authenticated;

grant REFERENCES on public.event_interests to authenticated;

grant SELECT on public.event_interests to authenticated;

grant TRIGGER on public.event_interests to authenticated;

grant TRUNCATE on public.event_interests to authenticated;

grant UPDATE on public.event_interests to authenticated;

grant DELETE on public.event_interests to service_role;

grant INSERT on public.event_interests to service_role;

grant REFERENCES on public.event_interests to service_role;

grant SELECT on public.event_interests to service_role;

grant TRIGGER on public.event_interests to service_role;

grant TRUNCATE on public.event_interests to service_role;

grant UPDATE on public.event_interests to service_role;

grant DELETE on public.event_participants to anon;

grant INSERT on public.event_participants to anon;

grant REFERENCES on public.event_participants to anon;

grant SELECT on public.event_participants to anon;

grant TRIGGER on public.event_participants to anon;

grant TRUNCATE on public.event_participants to anon;

grant UPDATE on public.event_participants to anon;

grant DELETE on public.event_participants to authenticated;

grant INSERT on public.event_participants to authenticated;

grant REFERENCES on public.event_participants to authenticated;

grant SELECT on public.event_participants to authenticated;

grant TRIGGER on public.event_participants to authenticated;

grant TRUNCATE on public.event_participants to authenticated;

grant UPDATE on public.event_participants to authenticated;

grant DELETE on public.event_participants to service_role;

grant INSERT on public.event_participants to service_role;

grant REFERENCES on public.event_participants to service_role;

grant SELECT on public.event_participants to service_role;

grant TRIGGER on public.event_participants to service_role;

grant TRUNCATE on public.event_participants to service_role;

grant UPDATE on public.event_participants to service_role;

grant DELETE on public.events to anon;

grant INSERT on public.events to anon;

grant REFERENCES on public.events to anon;

grant SELECT on public.events to anon;

grant TRIGGER on public.events to anon;

grant TRUNCATE on public.events to anon;

grant UPDATE on public.events to anon;

grant DELETE on public.events to authenticated;

grant INSERT on public.events to authenticated;

grant REFERENCES on public.events to authenticated;

grant SELECT on public.events to authenticated;

grant TRIGGER on public.events to authenticated;

grant TRUNCATE on public.events to authenticated;

grant UPDATE on public.events to authenticated;

grant DELETE on public.events to service_role;

grant INSERT on public.events to service_role;

grant REFERENCES on public.events to service_role;

grant SELECT on public.events to service_role;

grant TRIGGER on public.events to service_role;

grant TRUNCATE on public.events to service_role;

grant UPDATE on public.events to service_role;

grant execute on function favourite_team_options() to authenticated;

grant execute on function favourite_team_options() to service_role;

grant DELETE on public.follows to anon;

grant INSERT on public.follows to anon;

grant REFERENCES on public.follows to anon;

grant SELECT on public.follows to anon;

grant TRIGGER on public.follows to anon;

grant TRUNCATE on public.follows to anon;

grant UPDATE on public.follows to anon;

grant DELETE on public.follows to authenticated;

grant INSERT on public.follows to authenticated;

grant REFERENCES on public.follows to authenticated;

grant SELECT on public.follows to authenticated;

grant TRIGGER on public.follows to authenticated;

grant TRUNCATE on public.follows to authenticated;

grant UPDATE on public.follows to authenticated;

grant DELETE on public.follows to service_role;

grant INSERT on public.follows to service_role;

grant REFERENCES on public.follows to service_role;

grant SELECT on public.follows to service_role;

grant TRIGGER on public.follows to service_role;

grant TRUNCATE on public.follows to service_role;

grant UPDATE on public.follows to service_role;

grant INSERT on public.funnel_events to anon;

grant INSERT on public.funnel_events to authenticated;

grant DELETE on public.funnel_events to service_role;

grant INSERT on public.funnel_events to service_role;

grant REFERENCES on public.funnel_events to service_role;

grant SELECT on public.funnel_events to service_role;

grant TRIGGER on public.funnel_events to service_role;

grant TRUNCATE on public.funnel_events to service_role;

grant UPDATE on public.funnel_events to service_role;

grant SELECT on public.funnel_events_id_seq to anon;

grant UPDATE on public.funnel_events_id_seq to anon;

grant USAGE on public.funnel_events_id_seq to anon;

grant SELECT on public.funnel_events_id_seq to authenticated;

grant UPDATE on public.funnel_events_id_seq to authenticated;

grant USAGE on public.funnel_events_id_seq to authenticated;

grant SELECT on public.funnel_events_id_seq to service_role;

grant UPDATE on public.funnel_events_id_seq to service_role;

grant USAGE on public.funnel_events_id_seq to service_role;

grant execute on function generate_event_slug() to public;

grant execute on function generate_event_slug() to anon;

grant execute on function generate_event_slug() to authenticated;

grant execute on function generate_event_slug() to service_role;

grant execute on function generate_profile_slug() to public;

grant execute on function generate_profile_slug() to anon;

grant execute on function generate_profile_slug() to authenticated;

grant execute on function generate_profile_slug() to service_role;

grant execute on function get_full_profile(uuid) to authenticated;

grant execute on function get_full_profile(uuid) to service_role;

grant execute on function get_related_interests(uuid[],real) to public;

grant execute on function get_related_interests(uuid[],real) to anon;

grant execute on function get_related_interests(uuid[],real) to authenticated;

grant execute on function get_related_interests(uuid[],real) to service_role;

grant DELETE on public.hi5s to anon;

grant INSERT on public.hi5s to anon;

grant REFERENCES on public.hi5s to anon;

grant SELECT on public.hi5s to anon;

grant TRIGGER on public.hi5s to anon;

grant TRUNCATE on public.hi5s to anon;

grant UPDATE on public.hi5s to anon;

grant DELETE on public.hi5s to authenticated;

grant INSERT on public.hi5s to authenticated;

grant REFERENCES on public.hi5s to authenticated;

grant SELECT on public.hi5s to authenticated;

grant TRIGGER on public.hi5s to authenticated;

grant TRUNCATE on public.hi5s to authenticated;

grant UPDATE on public.hi5s to authenticated;

grant DELETE on public.hi5s to service_role;

grant INSERT on public.hi5s to service_role;

grant REFERENCES on public.hi5s to service_role;

grant SELECT on public.hi5s to service_role;

grant TRIGGER on public.hi5s to service_role;

grant TRUNCATE on public.hi5s to service_role;

grant UPDATE on public.hi5s to service_role;

grant DELETE on public.interest_relations to anon;

grant INSERT on public.interest_relations to anon;

grant REFERENCES on public.interest_relations to anon;

grant SELECT on public.interest_relations to anon;

grant TRIGGER on public.interest_relations to anon;

grant TRUNCATE on public.interest_relations to anon;

grant UPDATE on public.interest_relations to anon;

grant DELETE on public.interest_relations to authenticated;

grant INSERT on public.interest_relations to authenticated;

grant REFERENCES on public.interest_relations to authenticated;

grant SELECT on public.interest_relations to authenticated;

grant TRIGGER on public.interest_relations to authenticated;

grant TRUNCATE on public.interest_relations to authenticated;

grant UPDATE on public.interest_relations to authenticated;

grant DELETE on public.interest_relations to service_role;

grant INSERT on public.interest_relations to service_role;

grant REFERENCES on public.interest_relations to service_role;

grant SELECT on public.interest_relations to service_role;

grant TRIGGER on public.interest_relations to service_role;

grant TRUNCATE on public.interest_relations to service_role;

grant UPDATE on public.interest_relations to service_role;

grant DELETE on public.interest_tags to anon;

grant INSERT on public.interest_tags to anon;

grant REFERENCES on public.interest_tags to anon;

grant SELECT on public.interest_tags to anon;

grant TRIGGER on public.interest_tags to anon;

grant TRUNCATE on public.interest_tags to anon;

grant UPDATE on public.interest_tags to anon;

grant DELETE on public.interest_tags to authenticated;

grant INSERT on public.interest_tags to authenticated;

grant REFERENCES on public.interest_tags to authenticated;

grant SELECT on public.interest_tags to authenticated;

grant TRIGGER on public.interest_tags to authenticated;

grant TRUNCATE on public.interest_tags to authenticated;

grant UPDATE on public.interest_tags to authenticated;

grant DELETE on public.interest_tags to service_role;

grant INSERT on public.interest_tags to service_role;

grant REFERENCES on public.interest_tags to service_role;

grant SELECT on public.interest_tags to service_role;

grant TRIGGER on public.interest_tags to service_role;

grant TRUNCATE on public.interest_tags to service_role;

grant UPDATE on public.interest_tags to service_role;

grant DELETE on public.interests to anon;

grant INSERT on public.interests to anon;

grant REFERENCES on public.interests to anon;

grant SELECT on public.interests to anon;

grant TRIGGER on public.interests to anon;

grant TRUNCATE on public.interests to anon;

grant UPDATE on public.interests to anon;

grant DELETE on public.interests to authenticated;

grant INSERT on public.interests to authenticated;

grant REFERENCES on public.interests to authenticated;

grant SELECT on public.interests to authenticated;

grant TRIGGER on public.interests to authenticated;

grant TRUNCATE on public.interests to authenticated;

grant UPDATE on public.interests to authenticated;

grant DELETE on public.interests to service_role;

grant INSERT on public.interests to service_role;

grant REFERENCES on public.interests to service_role;

grant SELECT on public.interests to service_role;

grant TRIGGER on public.interests to service_role;

grant TRUNCATE on public.interests to service_role;

grant UPDATE on public.interests to service_role;

grant execute on function is_admin() to authenticated;

grant execute on function is_admin() to service_role;

grant execute on function is_blocked_with(uuid) to authenticated;

grant execute on function is_blocked_with(uuid) to service_role;

grant execute on function is_email_verified() to authenticated;

grant execute on function is_email_verified() to service_role;

grant execute on function is_import_secret(text) to service_role;

grant execute on function mark_chat_read(uuid) to authenticated;

grant execute on function mark_chat_read(uuid) to service_role;

grant execute on function mark_email_verified() to authenticated;

grant execute on function mark_email_verified() to service_role;

grant execute on function mark_notifications_read(bigint[]) to authenticated;

grant execute on function mark_notifications_read(bigint[]) to service_role;

grant DELETE on public.messages to anon;

grant INSERT on public.messages to anon;

grant REFERENCES on public.messages to anon;

grant SELECT on public.messages to anon;

grant TRIGGER on public.messages to anon;

grant TRUNCATE on public.messages to anon;

grant UPDATE on public.messages to anon;

grant DELETE on public.messages to authenticated;

grant INSERT on public.messages to authenticated;

grant REFERENCES on public.messages to authenticated;

grant SELECT on public.messages to authenticated;

grant TRIGGER on public.messages to authenticated;

grant TRUNCATE on public.messages to authenticated;

grant UPDATE on public.messages to authenticated;

grant DELETE on public.messages to service_role;

grant INSERT on public.messages to service_role;

grant REFERENCES on public.messages to service_role;

grant SELECT on public.messages to service_role;

grant TRIGGER on public.messages to service_role;

grant TRUNCATE on public.messages to service_role;

grant UPDATE on public.messages to service_role;

grant SELECT on public.messages_id_seq to anon;

grant UPDATE on public.messages_id_seq to anon;

grant USAGE on public.messages_id_seq to anon;

grant SELECT on public.messages_id_seq to authenticated;

grant UPDATE on public.messages_id_seq to authenticated;

grant USAGE on public.messages_id_seq to authenticated;

grant SELECT on public.messages_id_seq to service_role;

grant UPDATE on public.messages_id_seq to service_role;

grant USAGE on public.messages_id_seq to service_role;

grant execute on function my_blocked_profiles() to authenticated;

grant execute on function my_blocked_profiles() to service_role;

grant DELETE on public.notifications to anon;

grant INSERT on public.notifications to anon;

grant REFERENCES on public.notifications to anon;

grant SELECT on public.notifications to anon;

grant TRIGGER on public.notifications to anon;

grant TRUNCATE on public.notifications to anon;

grant UPDATE on public.notifications to anon;

grant DELETE on public.notifications to authenticated;

grant INSERT on public.notifications to authenticated;

grant REFERENCES on public.notifications to authenticated;

grant SELECT on public.notifications to authenticated;

grant TRIGGER on public.notifications to authenticated;

grant TRUNCATE on public.notifications to authenticated;

grant UPDATE on public.notifications to authenticated;

grant DELETE on public.notifications to service_role;

grant INSERT on public.notifications to service_role;

grant REFERENCES on public.notifications to service_role;

grant SELECT on public.notifications to service_role;

grant TRIGGER on public.notifications to service_role;

grant TRUNCATE on public.notifications to service_role;

grant UPDATE on public.notifications to service_role;

grant SELECT on public.notifications_id_seq to anon;

grant UPDATE on public.notifications_id_seq to anon;

grant USAGE on public.notifications_id_seq to anon;

grant SELECT on public.notifications_id_seq to authenticated;

grant UPDATE on public.notifications_id_seq to authenticated;

grant USAGE on public.notifications_id_seq to authenticated;

grant SELECT on public.notifications_id_seq to service_role;

grant UPDATE on public.notifications_id_seq to service_role;

grant USAGE on public.notifications_id_seq to service_role;

grant execute on function notify_event_participants() to public;

grant execute on function notify_event_participants() to anon;

grant execute on function notify_event_participants() to authenticated;

grant execute on function notify_event_participants() to service_role;

grant execute on function prepare_event() to public;

grant execute on function prepare_event() to anon;

grant execute on function prepare_event() to authenticated;

grant execute on function prepare_event() to service_role;

grant DELETE on public.profiles to anon;

grant INSERT on public.profiles to anon;

grant REFERENCES on public.profiles to anon;

grant TRIGGER on public.profiles to anon;

grant TRUNCATE on public.profiles to anon;

grant UPDATE on public.profiles to anon;

grant DELETE on public.profiles to authenticated;

grant INSERT on public.profiles to authenticated;

grant REFERENCES on public.profiles to authenticated;

grant TRIGGER on public.profiles to authenticated;

grant TRUNCATE on public.profiles to authenticated;

grant UPDATE on public.profiles to authenticated;

grant DELETE on public.profiles to service_role;

grant INSERT on public.profiles to service_role;

grant REFERENCES on public.profiles to service_role;

grant SELECT on public.profiles to service_role;

grant TRIGGER on public.profiles to service_role;

grant TRUNCATE on public.profiles to service_role;

grant UPDATE on public.profiles to service_role;

grant SELECT (age) on public.profiles to authenticated;

grant SELECT (approx_latitude) on public.profiles to authenticated;

grant SELECT (approx_longitude) on public.profiles to authenticated;

grant SELECT (avatar_url) on public.profiles to authenticated;

grant SELECT (bio) on public.profiles to authenticated;

grant SELECT (city) on public.profiles to anon;

grant SELECT (city) on public.profiles to authenticated;

grant SELECT (country) on public.profiles to authenticated;

grant SELECT (country_code) on public.profiles to authenticated;

grant SELECT (created_at) on public.profiles to authenticated;

grant SELECT (first_name) on public.profiles to anon;

grant SELECT (first_name) on public.profiles to authenticated;

grant SELECT (profile_id) on public.profiles to anon;

grant SELECT (profile_id) on public.profiles to authenticated;

grant SELECT (slug) on public.profiles to anon;

grant SELECT (slug) on public.profiles to authenticated;

grant DELETE on public.reports to anon;

grant INSERT on public.reports to anon;

grant REFERENCES on public.reports to anon;

grant SELECT on public.reports to anon;

grant TRIGGER on public.reports to anon;

grant TRUNCATE on public.reports to anon;

grant UPDATE on public.reports to anon;

grant DELETE on public.reports to authenticated;

grant INSERT on public.reports to authenticated;

grant REFERENCES on public.reports to authenticated;

grant SELECT on public.reports to authenticated;

grant TRIGGER on public.reports to authenticated;

grant TRUNCATE on public.reports to authenticated;

grant UPDATE on public.reports to authenticated;

grant DELETE on public.reports to service_role;

grant INSERT on public.reports to service_role;

grant REFERENCES on public.reports to service_role;

grant SELECT on public.reports to service_role;

grant TRIGGER on public.reports to service_role;

grant TRUNCATE on public.reports to service_role;

grant UPDATE on public.reports to service_role;

grant SELECT on public.reports_id_seq to anon;

grant UPDATE on public.reports_id_seq to anon;

grant USAGE on public.reports_id_seq to anon;

grant SELECT on public.reports_id_seq to authenticated;

grant UPDATE on public.reports_id_seq to authenticated;

grant USAGE on public.reports_id_seq to authenticated;

grant SELECT on public.reports_id_seq to service_role;

grant UPDATE on public.reports_id_seq to service_role;

grant USAGE on public.reports_id_seq to service_role;

grant DELETE on public.role_permissions to anon;

grant INSERT on public.role_permissions to anon;

grant REFERENCES on public.role_permissions to anon;

grant SELECT on public.role_permissions to anon;

grant TRIGGER on public.role_permissions to anon;

grant TRUNCATE on public.role_permissions to anon;

grant UPDATE on public.role_permissions to anon;

grant DELETE on public.role_permissions to authenticated;

grant INSERT on public.role_permissions to authenticated;

grant REFERENCES on public.role_permissions to authenticated;

grant SELECT on public.role_permissions to authenticated;

grant TRIGGER on public.role_permissions to authenticated;

grant TRUNCATE on public.role_permissions to authenticated;

grant UPDATE on public.role_permissions to authenticated;

grant DELETE on public.role_permissions to service_role;

grant INSERT on public.role_permissions to service_role;

grant REFERENCES on public.role_permissions to service_role;

grant SELECT on public.role_permissions to service_role;

grant TRIGGER on public.role_permissions to service_role;

grant TRUNCATE on public.role_permissions to service_role;

grant UPDATE on public.role_permissions to service_role;

grant SELECT on public.role_permissions_id_seq to anon;

grant UPDATE on public.role_permissions_id_seq to anon;

grant USAGE on public.role_permissions_id_seq to anon;

grant SELECT on public.role_permissions_id_seq to authenticated;

grant UPDATE on public.role_permissions_id_seq to authenticated;

grant USAGE on public.role_permissions_id_seq to authenticated;

grant SELECT on public.role_permissions_id_seq to service_role;

grant UPDATE on public.role_permissions_id_seq to service_role;

grant USAGE on public.role_permissions_id_seq to service_role;

grant execute on function set_interest_relations_updated_at() to public;

grant execute on function set_interest_relations_updated_at() to anon;

grant execute on function set_interest_relations_updated_at() to authenticated;

grant execute on function set_interest_relations_updated_at() to service_role;

grant DELETE on public.strava_connections to anon;

grant INSERT on public.strava_connections to anon;

grant REFERENCES on public.strava_connections to anon;

grant SELECT on public.strava_connections to anon;

grant TRIGGER on public.strava_connections to anon;

grant TRUNCATE on public.strava_connections to anon;

grant UPDATE on public.strava_connections to anon;

grant DELETE on public.strava_connections to authenticated;

grant INSERT on public.strava_connections to authenticated;

grant REFERENCES on public.strava_connections to authenticated;

grant SELECT on public.strava_connections to authenticated;

grant TRIGGER on public.strava_connections to authenticated;

grant TRUNCATE on public.strava_connections to authenticated;

grant UPDATE on public.strava_connections to authenticated;

grant DELETE on public.strava_connections to service_role;

grant INSERT on public.strava_connections to service_role;

grant REFERENCES on public.strava_connections to service_role;

grant SELECT on public.strava_connections to service_role;

grant TRIGGER on public.strava_connections to service_role;

grant TRUNCATE on public.strava_connections to service_role;

grant UPDATE on public.strava_connections to service_role;

grant DELETE on public.teams to anon;

grant INSERT on public.teams to anon;

grant REFERENCES on public.teams to anon;

grant SELECT on public.teams to anon;

grant TRIGGER on public.teams to anon;

grant TRUNCATE on public.teams to anon;

grant UPDATE on public.teams to anon;

grant DELETE on public.teams to authenticated;

grant INSERT on public.teams to authenticated;

grant REFERENCES on public.teams to authenticated;

grant SELECT on public.teams to authenticated;

grant TRIGGER on public.teams to authenticated;

grant TRUNCATE on public.teams to authenticated;

grant UPDATE on public.teams to authenticated;

grant DELETE on public.teams to service_role;

grant INSERT on public.teams to service_role;

grant REFERENCES on public.teams to service_role;

grant SELECT on public.teams to service_role;

grant TRIGGER on public.teams to service_role;

grant TRUNCATE on public.teams to service_role;

grant UPDATE on public.teams to service_role;

grant execute on function unsend_message(bigint) to authenticated;

grant execute on function unsend_message(bigint) to service_role;

grant execute on function update_activity_post_comments_updated_at() to public;

grant execute on function update_activity_post_comments_updated_at() to anon;

grant execute on function update_activity_post_comments_updated_at() to authenticated;

grant execute on function update_activity_post_comments_updated_at() to service_role;

grant execute on function update_activity_posts_updated_at() to public;

grant execute on function update_activity_posts_updated_at() to anon;

grant execute on function update_activity_posts_updated_at() to authenticated;

grant execute on function update_activity_posts_updated_at() to service_role;

grant execute on function update_strava_connections_updated_at() to public;

grant execute on function update_strava_connections_updated_at() to anon;

grant execute on function update_strava_connections_updated_at() to authenticated;

grant execute on function update_strava_connections_updated_at() to service_role;

grant DELETE on public.user_favourite_countries to anon;

grant INSERT on public.user_favourite_countries to anon;

grant REFERENCES on public.user_favourite_countries to anon;

grant SELECT on public.user_favourite_countries to anon;

grant TRIGGER on public.user_favourite_countries to anon;

grant TRUNCATE on public.user_favourite_countries to anon;

grant UPDATE on public.user_favourite_countries to anon;

grant DELETE on public.user_favourite_countries to authenticated;

grant INSERT on public.user_favourite_countries to authenticated;

grant REFERENCES on public.user_favourite_countries to authenticated;

grant SELECT on public.user_favourite_countries to authenticated;

grant TRIGGER on public.user_favourite_countries to authenticated;

grant TRUNCATE on public.user_favourite_countries to authenticated;

grant UPDATE on public.user_favourite_countries to authenticated;

grant DELETE on public.user_favourite_countries to service_role;

grant INSERT on public.user_favourite_countries to service_role;

grant REFERENCES on public.user_favourite_countries to service_role;

grant SELECT on public.user_favourite_countries to service_role;

grant TRIGGER on public.user_favourite_countries to service_role;

grant TRUNCATE on public.user_favourite_countries to service_role;

grant UPDATE on public.user_favourite_countries to service_role;

grant DELETE on public.user_favourite_teams to anon;

grant INSERT on public.user_favourite_teams to anon;

grant REFERENCES on public.user_favourite_teams to anon;

grant SELECT on public.user_favourite_teams to anon;

grant TRIGGER on public.user_favourite_teams to anon;

grant TRUNCATE on public.user_favourite_teams to anon;

grant UPDATE on public.user_favourite_teams to anon;

grant DELETE on public.user_favourite_teams to authenticated;

grant INSERT on public.user_favourite_teams to authenticated;

grant REFERENCES on public.user_favourite_teams to authenticated;

grant SELECT on public.user_favourite_teams to authenticated;

grant TRIGGER on public.user_favourite_teams to authenticated;

grant TRUNCATE on public.user_favourite_teams to authenticated;

grant UPDATE on public.user_favourite_teams to authenticated;

grant DELETE on public.user_favourite_teams to service_role;

grant INSERT on public.user_favourite_teams to service_role;

grant REFERENCES on public.user_favourite_teams to service_role;

grant SELECT on public.user_favourite_teams to service_role;

grant TRIGGER on public.user_favourite_teams to service_role;

grant TRUNCATE on public.user_favourite_teams to service_role;

grant UPDATE on public.user_favourite_teams to service_role;

grant DELETE on public.user_interests to anon;

grant INSERT on public.user_interests to anon;

grant REFERENCES on public.user_interests to anon;

grant SELECT on public.user_interests to anon;

grant TRIGGER on public.user_interests to anon;

grant TRUNCATE on public.user_interests to anon;

grant UPDATE on public.user_interests to anon;

grant DELETE on public.user_interests to authenticated;

grant INSERT on public.user_interests to authenticated;

grant REFERENCES on public.user_interests to authenticated;

grant SELECT on public.user_interests to authenticated;

grant TRIGGER on public.user_interests to authenticated;

grant TRUNCATE on public.user_interests to authenticated;

grant UPDATE on public.user_interests to authenticated;

grant DELETE on public.user_interests to service_role;

grant INSERT on public.user_interests to service_role;

grant REFERENCES on public.user_interests to service_role;

grant SELECT on public.user_interests to service_role;

grant TRIGGER on public.user_interests to service_role;

grant TRUNCATE on public.user_interests to service_role;

grant UPDATE on public.user_interests to service_role;

grant SELECT on public.user_interests_id_seq to anon;

grant UPDATE on public.user_interests_id_seq to anon;

grant USAGE on public.user_interests_id_seq to anon;

grant SELECT on public.user_interests_id_seq to authenticated;

grant UPDATE on public.user_interests_id_seq to authenticated;

grant USAGE on public.user_interests_id_seq to authenticated;

grant SELECT on public.user_interests_id_seq to service_role;

grant UPDATE on public.user_interests_id_seq to service_role;

grant USAGE on public.user_interests_id_seq to service_role;

grant DELETE on public.user_roles to anon;

grant INSERT on public.user_roles to anon;

grant REFERENCES on public.user_roles to anon;

grant SELECT on public.user_roles to anon;

grant TRIGGER on public.user_roles to anon;

grant TRUNCATE on public.user_roles to anon;

grant UPDATE on public.user_roles to anon;

grant DELETE on public.user_roles to authenticated;

grant INSERT on public.user_roles to authenticated;

grant REFERENCES on public.user_roles to authenticated;

grant SELECT on public.user_roles to authenticated;

grant TRIGGER on public.user_roles to authenticated;

grant TRUNCATE on public.user_roles to authenticated;

grant UPDATE on public.user_roles to authenticated;

grant DELETE on public.user_roles to service_role;

grant INSERT on public.user_roles to service_role;

grant REFERENCES on public.user_roles to service_role;

grant SELECT on public.user_roles to service_role;

grant TRIGGER on public.user_roles to service_role;

grant TRUNCATE on public.user_roles to service_role;

grant UPDATE on public.user_roles to service_role;

grant SELECT on public.user_roles_id_seq to anon;

grant UPDATE on public.user_roles_id_seq to anon;

grant USAGE on public.user_roles_id_seq to anon;

grant SELECT on public.user_roles_id_seq to authenticated;

grant UPDATE on public.user_roles_id_seq to authenticated;

grant USAGE on public.user_roles_id_seq to authenticated;

grant SELECT on public.user_roles_id_seq to service_role;

grant UPDATE on public.user_roles_id_seq to service_role;

grant USAGE on public.user_roles_id_seq to service_role;

alter publication supabase_realtime add table public.messages;

alter publication supabase_realtime add table public.notifications;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('avatars', 'avatars', 't', NULL, NULL);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('event-images', 'event-images', 't', '5242880', '{image/jpeg,image/png,image/webp}');

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'import_events_secret', 'Lets a cron job call the import-events function');
-- SCHEMA-END
