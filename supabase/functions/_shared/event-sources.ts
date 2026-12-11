// External sources of big events, each turned into the same ImportCandidate
// shape so the sync (sync-events.ts) and the database don't care where an event
// came from. Add a source here and to SOURCES.
//
// No Deno APIs in this file, so it can be run and tested in node as well.

export interface Venue {
  name: string;
  /** Town or country, shown next to the name. */
  place: string;
  latitude: number;
  longitude: number;
}

export interface ImportCandidate {
  external_id: string;
  title: string;
  starts_at: string;
  /** "tbd": date and time may still move. "postponed": starts_at no longer holds. */
  schedule: "fixed" | "tbd" | "postponed" | "cancelled";
  /** null when we can't place it on the map. Such events are skipped and reported. */
  venue: Venue | null;
  /** Shown to everyone, not only to people nearby. */
  nationwide: boolean;
  interest_slug: string;
}

export interface SourceContext {
  fetch: typeof fetch;
  now: Date;
  /** Reads a secret. */
  secret: (name: string) => string | undefined;
}

export interface EventSource {
  /** Stored in events.source */
  id: string;
  /** All upcoming events. Throws rather than returning half a list. */
  fetch: (ctx: SourceContext) => Promise<ImportCandidate[]>;
}

/** An expected failure with a message the admin can act on. */
export class SourceError extends Error {}

/** Venue name until the host announces the stadium. Also in src/store/events.ts. */
export const VENUE_TBD = "Stadion ikke offentliggjort";

// ---------------------------------------------------------------------------
// Danish football via Highlightly (https://highlightly.net/football-api/documentation/):
// every Superliga match, and every match of the men's national team, also abroad.
// Needs the HIGHLIGHTLY_KEY secret. The free plan allows 100 requests a day; a
// run takes about 4, plus one per upcoming national team match abroad.

const SUPERLIGA_ID = 102053;
const DENMARK_ID = 18655;
/** World Cup and Euro finals: "home" team says nothing about where the match is played. */
const FINALS_LEAGUE_IDS = [1635, 4188];
const PAGE_SIZE = 100;
const MAX_PAGES = 3;
/** This many Superliga matches at the same moment is a placeholder, not a schedule. */
const PLACEHOLDER_MATCHES = 4;

interface Team {
  id: number;
  name: string;
}

interface Match {
  id: number;
  date: string;
  homeTeam: Team;
  awayTeam: Team;
  league: { id: number };
  state: { description: string };
}

interface MatchDetail {
  venue?: { name: string | null; city: string | null; country: string | null };
}

const PARKEN: Venue = { name: "Parken", place: "København", latitude: 55.7026, longitude: 12.5723 };

// Keyed by Highlightly team id. Positions from OpenStreetMap. A newly promoted
// club is missing here, and its home matches are reported to the admins until it is added.
const CLUBS: Record<number, { name: string; stadium: Venue }> = {
  337780: { name: "Sønderjyske", stadium: { name: "Sydbank Park", place: "Haderslev", latitude: 55.26133, longitude: 9.48772 } },
  338631: { name: "FC Midtjylland", stadium: { name: "MCH Arena", place: "Herning", latitude: 56.11679, longitude: 8.95178 } },
  339482: { name: "FC Nordsjælland", stadium: { name: "Right to Dream Park", place: "Farum", latitude: 55.81619, longitude: 12.35303 } },
  341184: { name: "FC København", stadium: PARKEN },
  342035: { name: "Randers FC", stadium: { name: "Cepheus Park Randers", place: "Randers", latitude: 56.46607, longitude: 10.01015 } },
  344588: { name: "AC Horsens", stadium: { name: "CASA Arena Horsens", place: "Horsens", latitude: 55.87168, longitude: 9.85655 } },
  345439: { name: "OB", stadium: { name: "Nature Energy Park", place: "Odense", latitude: 55.39774, longitude: 10.35022 } },
  346290: { name: "AGF", stadium: { name: "Vejlby Stadion", place: "Aarhus", latitude: 56.19249, longitude: 10.21022 } },
  347141: { name: "Brøndby IF", stadium: { name: "Brøndby Stadion", place: "Brøndby", latitude: 55.64905, longitude: 12.41758 } },
  532659: { name: "Lyngby BK", stadium: { name: "Lyngby Stadion", place: "Kongens Lyngby", latitude: 55.7813, longitude: 12.50572 } },
  1762354: { name: "Viborg FF", stadium: { name: "Energi Viborg Arena", place: "Viborg", latitude: 56.4559, longitude: 9.40202 } },
  1764907: { name: "Silkeborg IF", stadium: { name: "JYSK Park", place: "Silkeborg", latitude: 56.18418, longitude: 9.57515 } },
};

// National teams whose name isn't simply the English country name
const COUNTRY_NAMES: Record<string, string> = {
  "Congo DR": "DR Congo",
  "Czech Republic": "Tjekkiet",
  "England": "England",
  "Ivory Coast": "Elfenbenskysten",
  "Northern Ireland": "Nordirland",
  "Republic of Ireland": "Irland",
  "Scotland": "Skotland",
  "Turkey": "Tyrkiet",
  "Türkiye": "Tyrkiet",
  "USA": "USA",
  "Wales": "Wales",
};

/** "Norway" → "Norge". Names we don't recognise are kept as they are. */
function danishCountry(name: string): string {
  if (COUNTRY_NAMES[name]) return COUNTRY_NAMES[name];
  const english = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
  const danish = new Intl.DisplayNames("da", { type: "region", fallback: "none" });
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  for (const a of letters) for (const b of letters) if (english.of(a + b) === name) return danish.of(a + b) ?? name;
  return name;
}

async function fetchFootball(ctx: SourceContext): Promise<ImportCandidate[]> {
  const key = ctx.secret("HIGHLIGHTLY_KEY");
  if (!key) throw new SourceError("Nøglen til Highlightly mangler (HIGHLIGHTLY_KEY i Supabase).");

  const get = async <T>(path: string): Promise<T> => {
    const res = await ctx.fetch(`https://soccer.highlightly.net${path}`, { headers: { "x-rapidapi-key": key } });
    if (res.status === 401 || res.status === 403) throw new SourceError("Highlightly afviste vores nøgle (HIGHLIGHTLY_KEY i Supabase).");
    if (res.status === 429) throw new SourceError("Vi har brugt dagens forespørgsler hos Highlightly. Prøv igen i morgen.");
    if (!res.ok) throw new SourceError(`Highlightly svarede med en fejl (${res.status}). Prøv igen senere.`);
    return await res.json();
  };

  // Newest first, so we can stop at the first page that reaches back to today
  const upcoming = async (filter: string): Promise<Match[]> => {
    const matches: Match[] = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const { data } = await get<{ data?: Match[] }>(`/matches?${filter}&limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`);
      if (!Array.isArray(data)) throw new SourceError("Highlightly svarede med noget, vi ikke kan læse. Prøv igen senere.");
      matches.push(...data);
      if (data.length < PAGE_SIZE || data.some((m) => new Date(m.date) <= ctx.now)) break;
    }
    return matches.filter((m) => new Date(m.date) > ctx.now);
  };

  const superliga = await upcoming(`leagueId=${SUPERLIGA_ID}`);
  const national = [...(await upcoming(`homeTeamId=${DENMARK_ID}`)), ...(await upcoming(`awayTeamId=${DENMARK_ID}`))];

  const perMoment = new Map<string, number>();
  for (const m of superliga) perMoment.set(m.date, (perMoment.get(m.date) ?? 0) + 1);

  const schedule = (m: Match): ImportCandidate["schedule"] => {
    const state = m.state.description;
    if (state === "Postponed") return "postponed";
    if (state === "Cancelled") return "cancelled";
    return state === "To be announced" || (perMoment.get(m.date) ?? 0) >= PLACEHOLDER_MATCHES ? "tbd" : "fixed";
  };
  const club = (t: Team) => CLUBS[t.id]?.name ?? t.name;

  const candidates: ImportCandidate[] = superliga.map((m) => ({
    external_id: String(m.id),
    title: `${club(m.homeTeam)} – ${club(m.awayTeam)}`,
    starts_at: new Date(m.date).toISOString(),
    schedule: schedule(m),
    venue: CLUBS[m.homeTeam.id]?.stadium ?? null,
    nationwide: false,
    interest_slug: "fodboldkampe",
  }));

  for (const m of national) {
    const isFinals = FINALS_LEAGUE_IDS.includes(m.league.id);
    const atHome = m.homeTeam.id === DENMARK_ID && !isFinals;
    candidates.push({
      external_id: String(m.id),
      title: `${danishCountry(m.homeTeam.name)} – ${danishCountry(m.awayTeam.name)}`,
      starts_at: new Date(m.date).toISOString(),
      schedule: schedule(m),
      venue: atHome
        ? PARKEN
        : await venueAbroad(ctx, (await get<MatchDetail[]>(`/matches/${m.id}`))[0], isFinals ? null : m.homeTeam.name),
      nationwide: true,
      interest_slug: "fodboldkampe",
    });
  }
  return candidates;
}

/** The stadium's town when it is announced, otherwise somewhere in the host country. */
async function venueAbroad(ctx: SourceContext, detail: MatchDetail | undefined, host: string | null): Promise<Venue | null> {
  const { name, city, country } = detail?.venue ?? {};
  if (name && city) {
    const spot = await geocode(ctx, [city, country ?? host].filter(Boolean).join(", "));
    if (spot) return { name, place: country ? `${city}, ${danishCountry(country)}` : city, ...spot };
  }
  if (!host) return null;
  const spot = await geocode(ctx, host);
  return spot && { name: VENUE_TBD, place: danishCountry(host), ...spot };
}

/** OpenStreetMap lookup. null when it fails, since a missing position shouldn't stop the import. */
async function geocode(ctx: SourceContext, query: string): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`;
    const res = await ctx.fetch(url, { headers: { "User-Agent": "event-import/1.0" } });
    if (!res.ok) return null;
    const hits: { lat: string; lon: string; addresstype: string }[] = await res.json();
    // "Georgia" is also a US state
    const hit = hits.find((h) => h.addresstype === "country") ?? hits[0];
    return hit ? { latitude: Number(hit.lat), longitude: Number(hit.lon) } : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------

export const SOURCES: Record<string, EventSource> = {
  football: { id: "highlightly", fetch: fetchFootball },
};
