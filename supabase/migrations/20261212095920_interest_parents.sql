-- Issue 34: two levels for event interests. A broad interest (Fodboldkampe,
-- Koncerter) may have specific interests under it (Superligaen, the national
-- teams). Parents are ordinary interests, so user_interests, event_interests,
-- badges and icons keep working as before.

alter table public.interests
  add column parent_interest_id uuid references public.interests (interest_id) on delete restrict;

create index interests_parent_interest_id_idx on public.interests (parent_interest_id)
  where parent_interest_id is not null;

-- Only one level: a parent may not have a parent itself, and an interest that
-- has children may not be put under another one.
create or replace function public.check_interest_parent()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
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
$$;

create trigger interests_check_parent
  before insert or update of parent_interest_id on public.interests
  for each row execute function public.check_interest_parent();

-- Fodboldkampe is back, now as the parent of the football interests from issue 31.
-- Nobody is given it: people who had the old Fodboldkampe keep Superligaen and
-- both national teams, exactly as they got them (Jesper, 2026-12-12).
insert into public.interests (interest_da, interest_en, slug, icon, category)
values ('Fodboldkampe', 'Football matches', 'fodboldkampe', 'football', 'oplevelser')
on conflict (slug) do nothing;

update public.interests c
set parent_interest_id = p.interest_id
from public.interests p
where p.slug = 'fodboldkampe'
  and c.slug in ('superligaen', 'a-ligaen', 'herre-fodboldlandsholdet', 'kvinde-fodboldlandsholdet');

-- People who play football are shown matches nearby (as before issue 31). The
-- relation reaches the children through their parent (see get_related_interests),
-- so the direct Fodbold ↔ child relations are no longer needed.
insert into public.interest_relations (interest_id_a, interest_id_b, score, source)
select least(a.interest_id, b.interest_id), greatest(a.interest_id, b.interest_id), 0.7, 'manual'
from public.interests a, public.interests b
where a.slug = 'fodbold' and b.slug = 'fodboldkampe'
on conflict (interest_id_a, interest_id_b) do nothing;

delete from public.interest_relations ir
using public.interests a, public.interests b
where a.slug = 'fodbold'
  and b.slug in ('superligaen', 'a-ligaen', 'herre-fodboldlandsholdet', 'kvinde-fodboldlandsholdet')
  and ir.interest_id_a = least(a.interest_id, b.interest_id)
  and ir.interest_id_b = greatest(a.interest_id, b.interest_id);

-- Related interests now know about parents and children:
-- * a parent and each of its children are related at 0.8;
-- * a relation to a parent applies to each of its children too, and the other
--   way round (Fodbold ↔ Fodboldkampe 0.7 gives Fodbold ↔ Superligaen 0.7).
-- Two children of the same parent are only related as interest_relations says
-- (Superligaen ↔ A-Ligaen 0.4), not through their parent.
-- One row per (my_id, related_id), with the highest score.
create or replace function public.get_related_interests(
  my_ids uuid[],
  min_score real default 0.5
)
returns table (
  my_id uuid,
  related_id uuid,
  score real
)
language sql
stable
set search_path = public, extensions, pg_temp
as $$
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
$$;

grant execute on function public.get_related_interests(uuid[], real) to anon, authenticated;
