// External sources of big events, each turned into the same ImportCandidate
// shape so the admin import page and the database don't care where an event
// came from. Add a source here and to SOURCES.
//
// No Deno APIs in this file, so it can be run and tested in node as well.

export interface ImportCandidate {
  source: string;
  external_id: string;
  title: string;
  /** Heading the import page groups by, e.g. "Runde 18". */
  group: string;
  /** ISO timestamp. With time_tbd only the date means something, and it may still move. */
  starts_at: string;
  time_tbd: boolean;
  /** null when we don't know where the venue is; the admin then adds the event by hand. */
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

async function fetchSuperliga(ctx: SourceContext): Promise<ImportCandidate[]> {
  const key = ctx.secret("THESPORTSDB_KEY") || "123";
  const get = async (path: string): Promise<SportsDbEvent[]> => {
    const res = await ctx.fetch(`https://www.thesportsdb.com/api/v1/json/${key}/${path}`);
    if (res.status === 429) throw new SourceError("TheSportsDB har fået for mange forespørgsler. Prøv igen om et par minutter.");
    if (!res.ok) throw new SourceError(`TheSportsDB svarede med en fejl (${res.status}). Prøv igen senere.`);
    const body = await res.json().catch(() => null);
    return body?.events ?? [];
  };

  const [next] = await get(`eventsnextleague.php?id=${SUPERLIGA_ID}`);
  if (!next) return [];

  const candidates: ImportCandidate[] = [];
  const firstRound = Number(next.intRound);
  for (let round = firstRound; round < firstRound + MAX_ROUNDS; round++) {
    await ctx.sleep(PAUSE_MS);
    const matches = await get(`eventsround.php?id=${SUPERLIGA_ID}&r=${round}&s=${encodeURIComponent(next.strSeason)}`);
    if (matches.length === 0) break; // not drawn yet

    const perMoment = new Map<string, number>();
    for (const m of matches) if (m.strTimestamp) perMoment.set(m.strTimestamp, (perMoment.get(m.strTimestamp) ?? 0) + 1);

    for (const m of matches) {
      if (!m.strTimestamp || m.strPostponed === "yes") continue;
      // Timestamps are UTC without a zone
      const startsAt = new Date(m.strTimestamp.replace(/(Z|\+00:00)?$/, "Z"));
      if (Number.isNaN(startsAt.getTime()) || startsAt <= ctx.now) continue;
      candidates.push({
        source: "thesportsdb",
        external_id: m.idEvent,
        title: `${teamName(m.strHomeTeam)} – ${teamName(m.strAwayTeam)}`,
        group: `Runde ${round}`,
        starts_at: startsAt.toISOString(),
        time_tbd: perMoment.get(m.strTimestamp)! >= PLACEHOLDER_MATCHES,
        venue: STADIUMS[m.idVenue ?? ""] ?? null,
        venue_label: STADIUMS[m.idVenue ?? ""]?.name ?? m.strVenue ?? "Ukendt stadion",
        interest_slug: "fodboldkampe",
      });
    }
  }
  return candidates;
}

// ---------------------------------------------------------------------------

export const SOURCES: Record<string, (ctx: SourceContext) => Promise<ImportCandidate[]>> = {
  superliga: fetchSuperliga,
};
