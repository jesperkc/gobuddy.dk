-- Block and report.
--
-- A block hides two people from each other. It is enforced here, in row level
-- security, so it holds on every page without the app having to filter. The
-- policies are "restrictive": they narrow what the existing policies allow.
--
-- Not covered: logged-out visitors can still see what is public to everyone.

create table public.blocks (
  blocker_id uuid not null references public.profiles(profile_id) on delete cascade,
  blocked_id uuid not null references public.profiles(profile_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index idx_blocks_blocked on public.blocks(blocked_id);
alter table public.blocks enable row level security;

-- You see and change only your own blocks, never who has blocked you.
create policy "Users can view their own blocks" on public.blocks
  for select to authenticated using (blocker_id = (select auth.uid()));
create policy "Users can block" on public.blocks
  for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "Users can unblock" on public.blocks
  for delete to authenticated using (blocker_id = (select auth.uid()));

-- Is there a block between me and this person, in either direction? Only ever
-- answers about the caller.
create or replace function public.is_blocked_with(p_other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
     where (blocker_id = (select auth.uid()) and blocked_id = p_other)
        or (blocker_id = p_other and blocked_id = (select auth.uid()))
  );
$$;
revoke execute on function public.is_blocked_with(uuid) from public, anon;
grant execute on function public.is_blocked_with(uuid) to authenticated;

-- The list to unblock from. Needed because a blocked profile is hidden.
create or replace function public.my_blocked_profiles()
returns table (profile_id uuid, first_name text, city text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.profile_id, p.first_name::text, p.city::text
    from public.blocks b
    join public.profiles p on p.profile_id = b.blocked_id
   where b.blocker_id = (select auth.uid())
   order by b.created_at desc;
$$;
revoke execute on function public.my_blocked_profiles() from public, anon;
grant execute on function public.my_blocked_profiles() to authenticated;

-- Hidden from each other
create policy "Blocked: profiles" on public.profiles as restrictive
  for select to authenticated using (not public.is_blocked_with(profile_id));
create policy "Blocked: messages" on public.messages as restrictive
  for select to authenticated using (not public.is_blocked_with(case when sender_id = (select auth.uid()) then receiver_id else sender_id end));
create policy "Blocked: meetups" on public.events as restrictive
  for select to authenticated using (kind <> 'meetup' or not public.is_blocked_with(creator_id));
create policy "Blocked: participants" on public.event_participants as restrictive
  for select to authenticated using (not public.is_blocked_with(profile_id));
create policy "Blocked: posts" on public.activity_posts as restrictive
  for select to authenticated using (not public.is_blocked_with(profile_id));
create policy "Blocked: comments" on public.activity_post_comments as restrictive
  for select to authenticated using (not public.is_blocked_with(profile_id));
create policy "Blocked: likes" on public.activity_post_likes as restrictive
  for select to authenticated using (not public.is_blocked_with(profile_id));
create policy "Blocked: follows" on public.follows as restrictive
  for select to authenticated using (not public.is_blocked_with(follower_id) and not public.is_blocked_with(following_id));
create policy "Blocked: hi5s read" on public.hi5s as restrictive
  for select to authenticated using (not public.is_blocked_with(case when sender_id = (select auth.uid()) then receiver_id else sender_id end));

-- No new contact
create policy "Blocked: send message" on public.messages as restrictive
  for insert to authenticated with check (not public.is_blocked_with(receiver_id));
create policy "Blocked: send hi5" on public.hi5s as restrictive
  for insert to authenticated with check (not public.is_blocked_with(receiver_id));
create policy "Blocked: update hi5" on public.hi5s as restrictive
  for update to authenticated using (not public.is_blocked_with(receiver_id));
create policy "Blocked: follow" on public.follows as restrictive
  for insert to authenticated with check (not public.is_blocked_with(following_id));

-- Reports. Anyone signed in can file one; only admins read them.
create table public.reports (
  id bigint generated always as identity primary key,
  -- Kept when the reporter deletes their account.
  reporter_id uuid references public.profiles(profile_id) on delete set null,
  reported_id uuid not null references public.profiles(profile_id) on delete cascade,
  reason text not null check (reason in ('harassment', 'inappropriate', 'fake', 'spam', 'other')),
  details text check (char_length(details) <= 1000),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index idx_reports_open on public.reports(created_at desc) where handled_at is null;
alter table public.reports enable row level security;

create policy "Users can file reports" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and reported_id <> (select auth.uid()) and handled_at is null);
create policy "Admins can read reports" on public.reports
  for select to authenticated using ((select public.is_admin()));
create policy "Admins can handle reports" on public.reports
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
