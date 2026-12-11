import type { FunctionsHttpError } from "@supabase/supabase-js";
import type { Tables } from "database.types";
import type { ImportCandidate } from "../../supabase/functions/_shared/event-sources";
import { supabase } from "@/lib/supabase";

export type { ImportCandidate };

export type ImportedEvent = Pick<Tables<"events">, "event_id" | "external_id" | "starts_at" | "description">;

/** Shown to users until the organiser has settled the time. */
export const TIME_TBD_TEXT = "Den endelige dato og det endelige tidspunkt er ikke fastlagt endnu.";

/** Looks up events at an external source, through the admin-only `import-events` edge function. */
export async function fetchCandidates(source: string): Promise<ImportCandidate[]> {
  const { data, error } = await supabase.functions.invoke<{ candidates: ImportCandidate[] }>("import-events", { body: { source } });
  if (error) {
    // The function explains what went wrong in the body of its non-2xx response
    const body = await (error as FunctionsHttpError).context?.json?.().catch(() => null);
    throw new Error(body?.error ?? "Kunne ikke hente begivenheder. Prøv igen senere.");
  }
  return data?.candidates ?? [];
}

/** The ones we already have, by external id. */
export async function fetchImported(candidates: ImportCandidate[]): Promise<Map<string, ImportedEvent>> {
  if (candidates.length === 0) return new Map();
  const { data, error } = await supabase
    .from("events")
    .select("event_id, external_id, starts_at, description")
    .eq("source", candidates[0].source)
    .in(
      "external_id",
      candidates.map((c) => c.external_id),
    );
  if (error) throw new Error("Kunne ikke se, hvilke begivenheder der allerede er tilføjet.");
  return new Map(data.map((e) => [e.external_id!, e]));
}

const danishDate = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Copenhagen" });

/** True when the source has moved the event since we imported it. */
export function hasMoved(candidate: ImportCandidate, imported: ImportedEvent): boolean {
  if (!imported.starts_at) return false;
  // Until the time is settled only the date counts, so a time an admin has typed in is left alone
  if (candidate.time_tbd) return danishDate(candidate.starts_at) !== danishDate(imported.starts_at);
  return (
    new Date(candidate.starts_at).getTime() !== new Date(imported.starts_at).getTime() || imported.description === TIME_TBD_TEXT
  );
}

/** Moves an imported event to the source's current time. Everything else an admin may have edited is kept. */
export async function updateTime(candidate: ImportCandidate, imported: ImportedEvent): Promise<void> {
  const settled = !candidate.time_tbd && imported.description === TIME_TBD_TEXT;
  const { error } = await supabase
    .from("events")
    .update({ starts_at: candidate.starts_at, ...(settled && { description: null }) })
    .eq("event_id", imported.event_id)
    .select("event_id")
    .single();
  if (error) throw new Error("Kunne ikke opdatere tidspunktet.");
}

/** Adds the candidates as official events, visible right away. */
export async function importCandidates(candidates: ImportCandidate[], userId: string): Promise<void> {
  const slugs = [...new Set(candidates.map((c) => c.interest_slug))];
  const { data: interests, error: interestsError } = await supabase.from("interests").select("interest_id, slug").in("slug", slugs);
  if (interestsError || interests.length < slugs.length) throw new Error("Kunne ikke finde interessen til begivenhederne.");
  const interestId = new Map(interests.map((i) => [i.slug, i.interest_id]));

  const rows = candidates.flatMap((c) =>
    c.venue
      ? [
          {
            kind: "official",
            source: c.source,
            external_id: c.external_id,
            creator_id: userId,
            title: c.title,
            description: c.time_tbd ? TIME_TBD_TEXT : null,
            venue_name: c.venue.name,
            place_name: `${c.venue.name}, ${c.venue.place}`,
            latitude: c.venue.latitude,
            longitude: c.venue.longitude,
            starts_at: c.starts_at,
          },
        ]
      : [],
  );
  const { data: saved, error } = await supabase.from("events").insert(rows).select("event_id, external_id");
  if (error) throw new Error("Kunne ikke tilføje begivenhederne: " + error.message);

  const slugOf = new Map(candidates.map((c) => [c.external_id, c.interest_slug]));
  const { error: linkError } = await supabase
    .from("event_interests")
    .insert(saved.map((e) => ({ event_id: e.event_id, interest_id: interestId.get(slugOf.get(e.external_id!)!)! })));
  if (linkError) throw new Error("Begivenhederne er tilføjet, men uden interesse. Tilføj den under Rediger.");
}
