// Brings the official events from one external source up to date: adds new ones
// and moves the ones the source has moved. Runs unattended, so it never undoes
// an admin's edits: hidden and cancelled events stay that way, and time, venue
// and description are only touched as described in changesFor.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { type EventSource, type ImportCandidate, type ImportTeam, type SourceContext, type Venue, VENUE_TBD } from "./event-sources.ts";

export const TBD_TEXT = "Den endelige dato og det endelige tidspunkt er ikke fastlagt endnu.";
export const POSTPONED_TEXT = "Kampen er udsat. Vi opdaterer datoen, når den nye er kendt.";
const NOTICES: (string | null)[] = [TBD_TEXT, POSTPONED_TEXT];

export interface SyncResult {
  added: number;
  moved: number;
  /** Titles we could not add because we don't know where they are played. */
  skipped: string[];
}

interface ExistingEvent {
  event_id: string;
  external_id: string;
  source_starts_at: string | null;
  description: string | null;
  venue_name: string | null;
  cancelled_at: string | null;
  competition: string | null;
  home_team_id: number | null;
  away_team_id: number | null;
  event_interests: { interest_id: string }[];
}

const venueFields = (v: Venue) => ({
  venue_name: v.name,
  // Until the stadium is known the country says it all
  place_name: v.name === VENUE_TBD ? v.place : [v.name, v.place].filter(Boolean).join(", "),
  latitude: v.latitude,
  longitude: v.longitude,
});

const noticeFor = (c: ImportCandidate) =>
  c.schedule === "tbd" ? TBD_TEXT : c.schedule === "postponed" ? POSTPONED_TEXT : null;

/** What to change on an event we already have. Empty when it is up to date. */
export function changesFor(c: ImportCandidate, existing: ExistingEvent): Record<string, string | number | null> {
  if (c.schedule === "cancelled") return existing.cancelled_at ? {} : { cancelled_at: new Date().toISOString() };

  const changes: Record<string, string | number | null> = {};
  // Compare with what the source said last time, not with starts_at: an admin may have corrected that
  const moved = !existing.source_starts_at || new Date(c.starts_at).getTime() !== new Date(existing.source_starts_at).getTime();
  if (moved && c.schedule !== "postponed") {
    changes.starts_at = c.starts_at;
    changes.source_starts_at = c.starts_at;
  }
  // Only replace our own notices, never a description an admin has written
  const notice = noticeFor(c);
  const ours = NOTICES.includes(existing.description) || (existing.description === null && c.schedule === "postponed");
  if (ours && existing.description !== notice) changes.description = notice;
  // The stadium has been announced since last time
  if (existing.venue_name === VENUE_TBD && c.venue && c.venue.name !== VENUE_TBD) Object.assign(changes, venueFields(c.venue));
  // Only fill it in, so an admin can call it something else
  if (!existing.competition && c.competition) changes.competition = c.competition;
  // Admins don't edit these. They change when a placeholder opponent becomes a real one.
  if (c.teams && c.teams.home.id !== existing.home_team_id) changes.home_team_id = c.teams.home.id;
  if (c.teams && c.teams.away.id !== existing.away_team_id) changes.away_team_id = c.teams.away.id;
  return changes;
}

export async function syncEvents(db: SupabaseClient, source: EventSource, ctx: SourceContext): Promise<SyncResult> {
  const { data, error } = await db
    .from("events")
    .select("event_id, external_id, source_starts_at, description, venue_name, cancelled_at, competition, home_team_id, away_team_id, event_interests(interest_id)")
    .eq("source", source.id);
  if (error) throw error;
  const existing = new Map((data as ExistingEvent[]).map((e) => [e.external_id, e]));

  const candidates = await source.fetch(ctx);
  const unknown = candidates.find((c) => !source.interests.includes(c.interest_slug));
  if (unknown) throw new Error(`${source.id} tagged ${unknown.title} with ${unknown.interest_slug}, which is not in its interests`);
  const interestIds = await interestIdsBySlug(db, source.interests);
  await saveTeams(db, ctx, candidates.flatMap((c) => (c.teams ? [c.teams.home, c.teams.away] : [])));
  await fixInterests(db, candidates, existing, interestIds);

  let moved = 0;
  for (const c of candidates) {
    const event = existing.get(c.external_id);
    if (!event) continue;
    const changes = changesFor(c, event);
    if (Object.keys(changes).length === 0) continue;
    const { error: updateError } = await db.from("events").update(changes).eq("event_id", event.event_id);
    if (updateError) throw updateError;
    if (changes.starts_at) moved++;
  }

  const fresh = candidates.filter((c) => !existing.has(c.external_id) && (c.schedule === "fixed" || c.schedule === "tbd"));
  const added = fresh.filter((c) => c.venue);
  if (added.length > 0) await addEvents(db, source.id, added, interestIds);

  return { added: added.length, moved, skipped: fresh.filter((c) => !c.venue).map((c) => c.title) };
}

const CREST_BUCKET = "event-images";

/** Must run before the events are saved, since they refer to the teams. */
async function saveTeams(db: SupabaseClient, ctx: SourceContext, all: ImportTeam[]): Promise<void> {
  const teams = [...new Map(all.map((t) => [t.id, t])).values()];
  if (teams.length === 0) return;

  // Leaves crest_path and crest_hidden alone
  const { data, error } = await db
    .from("teams")
    .upsert(teams.map(({ id, name, kind, color, country_code }) => ({ id, name, kind, color, country_code })))
    .select("id, crest_path, crest_hidden");
  if (error) throw error;

  const needsCrest = new Set(data.filter((t) => !t.crest_path && !t.crest_hidden).map((t) => t.id));
  for (const team of teams) {
    if (!team.crest_url || !needsCrest.has(team.id)) continue;
    try {
      await copyCrest(db, ctx, team.id, team.crest_url);
    } catch (err) {
      // The match is fine without a crest, and the next run tries again
      console.error(`Could not copy the crest of ${team.name}:`, err);
    }
  }
}

/** Copies a crest, unchanged, into our own storage, so users' browsers never contact the source. */
async function copyCrest(db: SupabaseClient, ctx: SourceContext, teamId: number, url: string): Promise<void> {
  const res = await ctx.fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  const type = res.headers.get("content-type")?.split(";")[0];
  if (type !== "image/png") throw new Error(`${url} is ${type}, not a PNG`);

  const path = `crests/${teamId}.png`;
  const { error: uploadError } = await db.storage
    .from(CREST_BUCKET)
    .upload(path, await res.arrayBuffer(), { contentType: type, cacheControl: "31536000", upsert: true });
  if (uploadError) throw uploadError;
  const { error } = await db.from("teams").update({ crest_path: path }).eq("id", teamId);
  if (error) throw error;
}

/** Ids of the interests a source tags its events with. Throws if one is missing, before anything is written. */
async function interestIdsBySlug(db: SupabaseClient, slugs: string[]): Promise<Map<string, string>> {
  const { data, error } = await db.from("interests").select("interest_id, slug").in("slug", slugs);
  if (error) throw error;
  const ids = new Map((data as { interest_id: string; slug: string }[]).map((i) => [i.slug, i.interest_id]));
  for (const slug of slugs) if (!ids.has(slug)) throw new Error(`Interest ${slug} not found`);
  return ids;
}

/**
 * Which interests to add to and remove from an event we already have, so a change
 * of mapping repairs itself. Only the source's own interests are removed: one an
 * admin added by hand stays.
 */
export function interestChanges(
  wanted: string,
  current: string[],
  managed: string[],
): { add: string | null; remove: string[] } {
  return {
    add: current.includes(wanted) ? null : wanted,
    remove: current.filter((id) => id !== wanted && managed.includes(id)),
  };
}

async function fixInterests(
  db: SupabaseClient,
  candidates: ImportCandidate[],
  existing: Map<string, ExistingEvent>,
  interestIds: Map<string, string>,
): Promise<void> {
  const managed = [...interestIds.values()];
  for (const c of candidates) {
    const event = existing.get(c.external_id);
    if (!event) continue;
    const current = event.event_interests.map((i) => i.interest_id);
    const { add, remove } = interestChanges(interestIds.get(c.interest_slug)!, current, managed);
    // Add first, so the event is never without an interest
    if (add) {
      const { error } = await db.from("event_interests").insert({ event_id: event.event_id, interest_id: add });
      if (error) throw error;
    }
    if (remove.length > 0) {
      const { error } = await db.from("event_interests").delete().eq("event_id", event.event_id).in("interest_id", remove);
      if (error) throw error;
    }
  }
}

async function addEvents(
  db: SupabaseClient,
  sourceId: string,
  candidates: ImportCandidate[],
  interestId: Map<string, string>,
): Promise<void> {
  // Every event needs a creator, and for official events that is an admin
  const { data: admin, error: adminError } = await db
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin")
    .order("id")
    .limit(1)
    .single();
  if (adminError) throw adminError;

  const { data: saved, error } = await db
    .from("events")
    .insert(
      candidates.map((c) => ({
        kind: "official",
        source: sourceId,
        external_id: c.external_id,
        creator_id: admin.user_id,
        title: c.title,
        description: noticeFor(c),
        ...venueFields(c.venue!),
        nationwide: c.nationwide,
        competition: c.competition,
        home_team_id: c.teams?.home.id ?? null,
        away_team_id: c.teams?.away.id ?? null,
        starts_at: c.starts_at,
        source_starts_at: c.starts_at,
      })),
    )
    .select("event_id, external_id");
  if (error) throw error;

  const slugOf = new Map(candidates.map((c) => [c.external_id, c.interest_slug]));
  const { error: linkError } = await db
    .from("event_interests")
    .insert(saved.map((e) => ({ event_id: e.event_id, interest_id: interestId.get(slugOf.get(e.external_id)!) })));
  if (linkError) {
    // Without an interest nobody is shown the event, and the next run would not repair it
    await db.from("events").delete().in("event_id", saved.map((e) => e.event_id));
    throw linkError;
  }
}
