// External sources of big events, each turned into the same ImportCandidate
// shape so the sync (sync-events.ts) and the database don't care where an event
// came from. Add a source here and to SOURCES.
//
// No Deno APIs in this file, so it can be run and tested in node as well.

export interface ImportCandidate {
  source: string;
  external_id: string;
  title: string;
  starts_at: string;
  /** "tbd": date and time may still move. "postponed": starts_at no longer holds. "unknown": the source can't say. */
  schedule: "fixed" | "tbd" | "postponed" | "unknown";
  /** null when we don't know where the venue is. Such events are skipped and reported. */
  venue: { name: string; place: string; latitude: number; longitude: number } | null;
  venue_label: string;
  interest_slug: string;
}

export interface SourceContext {
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  now: Date;
  /** Reads an optional secret. */
  secret: (name: string) => string | undefined;
}

/**
 * Returns the source's upcoming events. `knownIds` are events we already have
 * and still care about: the source must report on those too, wherever they moved.
 */
export interface EventSource {
  /** Stored in events.source */
  id: string;
  fetch: (ctx: SourceContext, knownIds: string[]) => Promise<ImportCandidate[]>;
}

/** An expected failure with a message the admin can act on. */
export class SourceError extends Error {}

// ---------------------------------------------------------------------------
// Superliga, via TheSportsDB (https://www.thesportsdb.com/docs_api_guide).
// "123" is their shared free key, meant for development: 30 requests a minute
// and few results per call, so we ask round by round and pause in between.
// Set THESPORTSDB_KEY to use a paid key. We don't use their artwork, because
// its licence varies per image.

const SUPERLIGA_ID = "4340";
const MAX_ROUNDS = 6;
const MAX_LOOKUPS = 10;
const PAUSE_MS = 2000;
/** This many matches of a round at the same moment is a placeholder, not a schedule. */
const PLACEHOLDER_MATCHES = 4;

interface SportsDbEvent {
  idEvent: string;
  strHomeTeam: string;
  strAwayTeam: string;
  strTimestamp: string | null;
  strSeason: string;
  intRound: string;
  idVenue: string | null;
  strVenue: string | null;
  strPostponed?: string | null;
}

const TEAM_NAMES: Record<string, string> = {
  "AGF Aarhus": "AGF",
  "Brøndby": "Brøndby IF",
  "FC Copenhagen": "FC København",
  "Lyngby": "Lyngby BK",
  "Odense BK": "OB",
  "Viborg": "Viborg FF",
};
const teamName = (name: string) => TEAM_NAMES[name] ?? name;

// The API has no coordinates. Keyed by TheSportsDB venue id; positions from OpenStreetMap.
const STADIUMS: Record<string, { name: string; place: string; latitude: number; longitude: number }> = {
  "15960": { name: "Brøndby Stadion", place: "Brøndby", latitude: 55.64905, longitude: 12.41758 },
  "15963": { name: "MCH Arena", place: "Herning", latitude: 56.11679, longitude: 8.95178 },
  "15964": { name: "Right to Dream Park", place: "Farum", latitude: 55.81619, longitude: 12.35303 },
  "15972": { name: "Cepheus Park Randers", place: "Randers", latitude: 56.46607, longitude: 10.01015 },
  "17422": { name: "Parken", place: "København", latitude: 55.70255, longitude: 12.57223 },
  "17861": { name: "Sydbank Park", place: "Haderslev", latitude: 55.26133, longitude: 9.48772 },
  "17862": { name: "CASA Arena Horsens", place: "Horsens", latitude: 55.87168, longitude: 9.85655 },
  "17863": { name: "Lyngby Stadion", place: "Kongens Lyngby", latitude: 55.7813, longitude: 12.50572 },
  "17864": { name: "Nature Energy Park", place: "Odense", latitude: 55.39774, longitude: 10.35022 },
  "17996": { name: "Energi Viborg Arena", place: "Viborg", latitude: 56.4559, longitude: 9.40202 },
  "17997": { name: "JYSK Park", place: "Silkeborg", latitude: 56.18418, longitude: 9.57515 },
  "24120": { name: "Vejlby Stadion", place: "Aarhus", latitude: 56.19249, longitude: 10.21022 },
};

async function fetchSuperliga(ctx: SourceContext, knownIds: string[]): Promise<ImportCandidate[]> {
  const key = ctx.secret("THESPORTSDB_KEY") || "123";
  const get = async (path: string): Promise<SportsDbEvent[]> => {
    const res = await ctx.fetch(`https://www.thesportsdb.com/api/v1/json/${key}/${path}`);
    if (res.status === 429) throw new SourceError("TheSportsDB har fået for mange forespørgsler. Prøv igen om et par minutter.");
    if (!res.ok) throw new SourceError(`TheSportsDB svarede med en fejl (${res.status}). Prøv igen senere.`);
    const body = await res.json().catch(() => null);
    if (!body) throw new SourceError("TheSportsDB svarede med noget, vi ikke kan læse. Prøv igen senere.");
    return body.events ?? [];
  };

  const candidates = new Map<string, ImportCandidate>();
  const add = (m: SportsDbEvent, schedule: ImportCandidate["schedule"]) => {
    if (!m.strTimestamp) return;
    // Timestamps are UTC without a zone
    const startsAt = new Date(m.strTimestamp.replace(/(Z|\+00:00)?$/, "Z"));
    if (Number.isNaN(startsAt.getTime()) || startsAt <= ctx.now) return;
    const venue = STADIUMS[m.idVenue ?? ""] ?? null;
    candidates.set(m.idEvent, {
      source: "thesportsdb",
      external_id: m.idEvent,
      title: `${teamName(m.strHomeTeam)} – ${teamName(m.strAwayTeam)}`,
      starts_at: startsAt.toISOString(),
      schedule: m.strPostponed === "yes" ? "postponed" : schedule,
      venue,
      venue_label: venue?.name ?? m.strVenue ?? "ukendt stadion",
      interest_slug: "fodboldkampe",
    });
  };

  const [next] = await get(`eventsnextleague.php?id=${SUPERLIGA_ID}`);
  if (next) {
    const firstRound = Number(next.intRound);
    for (let round = firstRound; round < firstRound + MAX_ROUNDS; round++) {
      await ctx.sleep(PAUSE_MS);
      const matches = await get(`eventsround.php?id=${SUPERLIGA_ID}&r=${round}&s=${encodeURIComponent(next.strSeason)}`);
      if (matches.length === 0) break; // not drawn yet

      const perMoment = new Map<string | null, number>();
      for (const m of matches) perMoment.set(m.strTimestamp, (perMoment.get(m.strTimestamp) ?? 0) + 1);
      for (const m of matches) add(m, perMoment.get(m.strTimestamp)! >= PLACEHOLDER_MATCHES ? "tbd" : "fixed");
    }
  }

  // Matches moved away from their round, e.g. a postponed one that got a new date
  for (const id of knownIds.filter((id) => !candidates.has(id)).slice(0, MAX_LOOKUPS)) {
    await ctx.sleep(PAUSE_MS);
    const [match] = await get(`lookupevent.php?id=${encodeURIComponent(id)}`);
    if (match) add(match, "unknown");
  }
  return [...candidates.values()];
}

// ---------------------------------------------------------------------------

export const SOURCES: Record<string, EventSource> = {
  superliga: { id: "thesportsdb", fetch: fetchSuperliga },
};
