// Brings the official events from one external source up to date: adds new ones
// and moves the ones the source has moved. Runs unattended, so it never undoes
// an admin's edits: hidden and cancelled events stay that way, and title, time
// and description are only touched as described below.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import type { EventSource, ImportCandidate, SourceContext } from "./event-sources.ts";

export const TBD_TEXT = "Den endelige dato og det endelige tidspunkt er ikke fastlagt endnu.";
export const POSTPONED_TEXT = "Kampen er udsat. Vi opdaterer datoen, når den nye er kendt.";
const NOTICES: (string | null)[] = [TBD_TEXT, POSTPONED_TEXT];

export interface SyncResult {
  added: number;
  moved: number;
  /** Titles we could not add because the venue's position is unknown. */
  skipped: string[];
}

interface ExistingEvent {
  event_id: string;
  external_id: string;
  source_starts_at: string | null;
  description: string | null;
}

const noticeFor = (c: ImportCandidate) =>
  c.schedule === "tbd" ? TBD_TEXT : c.schedule === "postponed" ? POSTPONED_TEXT : null;

/** What to change on an event we already have. Empty when it is up to date. */
export function changesFor(c: ImportCandidate, existing: ExistingEvent): Record<string, string | null> {
  const changes: Record<string, string | null> = {};
  // Compare with what the source said last time, not with starts_at: an admin may have corrected that
  const moved = !existing.source_starts_at || new Date(c.starts_at).getTime() !== new Date(existing.source_starts_at).getTime();
  if (moved && c.schedule !== "postponed") {
    changes.starts_at = c.starts_at;
    changes.source_starts_at = c.starts_at;
  }
  // Only replace our own notices, never a description an admin has written
  const stillTbd = c.schedule === "unknown" && !moved && existing.description === TBD_TEXT;
  const notice = stillTbd ? TBD_TEXT : noticeFor(c);
  const ours = NOTICES.includes(existing.description) || (existing.description === null && c.schedule === "postponed");
  if (ours && existing.description !== notice) changes.description = notice;
  return changes;
}

export async function syncEvents(db: SupabaseClient, source: EventSource, ctx: SourceContext): Promise<SyncResult> {
  const { data, error } = await db
    .from("events")
    .select("event_id, external_id, source_starts_at, description, starts_at")
    .eq("source", source.id);
  if (error) throw error;
  const existing = new Map((data as (ExistingEvent & { starts_at: string })[]).map((e) => [e.external_id, e]));
  const current = [...existing.values()].filter((e) => new Date(e.starts_at) > ctx.now || e.description === POSTPONED_TEXT);

  const candidates = await source.fetch(ctx, current.map((e) => e.external_id));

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

  const fresh = candidates.filter((c) => !existing.has(c.external_id) && c.schedule !== "postponed");
  const added = fresh.filter((c) => c.venue);
  if (added.length > 0) await addEvents(db, added);

  return { added: added.length, moved, skipped: fresh.filter((c) => !c.venue).map((c) => `${c.title} (${c.venue_label})`) };
}

async function addEvents(db: SupabaseClient, candidates: ImportCandidate[]): Promise<void> {
  const slugs = [...new Set(candidates.map((c) => c.interest_slug))];
  const { data: interests, error: interestsError } = await db.from("interests").select("interest_id, slug").in("slug", slugs);
  if (interestsError) throw interestsError;
  const interestId = new Map(interests.map((i) => [i.slug, i.interest_id]));
  for (const slug of slugs) if (!interestId.has(slug)) throw new Error(`Interest ${slug} not found`);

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
        source: c.source,
        external_id: c.external_id,
        creator_id: admin.user_id,
        title: c.title,
        description: noticeFor(c),
        venue_name: c.venue!.name,
        place_name: `${c.venue!.name}, ${c.venue!.place}`,
        latitude: c.venue!.latitude,
        longitude: c.venue!.longitude,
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
