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

/** One side of a match. Saved in `teams`, so the app can draw a picture of the match. */
export interface ImportTeam {
  id: number;
  name: string;
  kind: "club" | "national";
  /** Clubs: main colour as #rrggbb. */
  color: string | null;
  /** National teams: ISO code, e.g. "DK" or "GB-SCT". */
  country_code: string | null;
  /** Clubs: where to copy the crest from. Never shown to users directly. */
  crest_url: string | null;
}

export interface ImportCandidate {
  external_id: string;
  title: string;
  starts_at: string;
  /** "tbd": date and time may still move. "postponed": starts_at no longer holds. */
  schedule: "fixed" | "tbd" | "postponed" | "cancelled";
  /** null when we don't know where it is played. Such events are skipped and reported. */
  venue: Venue | null;
  /** Shown to everyone, not only to people nearby. */
  nationwide: boolean;
  interest_slug: string;
  /** League or tournament, shown to users. */
  competition: string | null;
  /** null when it isn't a match. */
  teams: { home: ImportTeam; away: ImportTeam } | null;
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

/** Stored when we don't know the position, so the site shows no map or distance. See hasPosition in src/store/events.ts. */
const NO_POSITION = { latitude: 0, longitude: 0 };

// ---------------------------------------------------------------------------
// Danish football via Highlightly (https://highlightly.net/football-api/documentation/):
// every Superliga match, and every match of the men's national team, also abroad.
// Needs the HIGHLIGHTLY_KEY secret. The free plan allows 100 requests a day; a
// run takes about 4, plus one per upcoming national team match abroad.

const SUPERLIGA_ID = 102053;
const DENMARK_ID = 18655;
/** World Cup and Euro finals: "home" team says nothing about where the match is played. */
const FINALS_LEAGUE_IDS = [1635, 4188];
/** Danish names by Highlightly league id. Others keep the name Highlightly uses. */
const COMPETITIONS: Record<number, string> = {
  [SUPERLIGA_ID]: "Superliga",
  1635: "VM",
  4188: "EM",
  5039: "Nations League",
  9294: "Venskabskamp",
  28016: "VM-kvalifikation",
  817744: "EM-kvalifikation",
};
const PAGE_SIZE = 100;
const MAX_PAGES = 3;
/** This many Superliga matches at the same moment is a placeholder, not a schedule. */
const PLACEHOLDER_MATCHES = 4;

interface Team {
  id: number;
  name: string;
  type?: string;
  logo?: string | null;
}

interface Match {
  id: number;
  date: string;
  homeTeam: Team;
  awayTeam: Team;
  league: { id: number; name: string };
  state: { description: string };
}

interface MatchDetail {
  venue?: { name: string | null; city: string | null; country: string | null };
}

const PARKEN: Venue = { name: "Parken", place: "København", latitude: 55.7026, longitude: 12.5723 };

// Keyed by Highlightly team id. Positions from OpenStreetMap. A newly promoted
// club is missing here, and its home matches are reported to the admins until it is added.
// `color` is the main colour of the club's crest, used behind it in the app.
const CLUBS: Record<number, { name: string; color: string; stadium: Venue }> = {
  337780: { name: "Sønderjyske", color: "#5aaee0", stadium: { name: "Sydbank Park", place: "Haderslev", latitude: 55.26133, longitude: 9.48772 } },
  338631: { name: "FC Midtjylland", color: "#111111", stadium: { name: "MCH Arena", place: "Herning", latitude: 56.11679, longitude: 8.95178 } },
  339482: { name: "FC Nordsjælland", color: "#da2128", stadium: { name: "Right to Dream Park", place: "Farum", latitude: 55.81619, longitude: 12.35303 } },
  341184: { name: "FC København", color: "#2e3192", stadium: PARKEN },
  342035: { name: "Randers FC", color: "#1b1b6f", stadium: { name: "Cepheus Park Randers", place: "Randers", latitude: 56.46607, longitude: 10.01015 } },
  344588: { name: "AC Horsens", color: "#ffdd00", stadium: { name: "CASA Arena Horsens", place: "Horsens", latitude: 55.87168, longitude: 9.85655 } },
  345439: { name: "OB", color: "#17549a", stadium: { name: "Nature Energy Park", place: "Odense", latitude: 55.39774, longitude: 10.35022 } },
  346290: { name: "AGF", color: "#ffffff", stadium: { name: "Vejlby Stadion", place: "Aarhus", latitude: 56.19249, longitude: 10.21022 } },
  347141: { name: "Brøndby IF", color: "#fff200", stadium: { name: "Brøndby Stadion", place: "Brøndby", latitude: 55.64905, longitude: 12.41758 } },
  532659: { name: "Lyngby BK", color: "#004a9c", stadium: { name: "Lyngby Stadion", place: "Kongens Lyngby", latitude: 55.7813, longitude: 12.50572 } },
  1762354: { name: "Viborg FF", color: "#0f6e62", stadium: { name: "Energi Viborg Arena", place: "Viborg", latitude: 56.4559, longitude: 9.40202 } },
  1764907: { name: "Silkeborg IF", color: "#00aae6", stadium: { name: "JYSK Park", place: "Silkeborg", latitude: 56.18418, longitude: 9.57515 } },
};

// Countries whose name at Highlightly isn't simply the English country name.
// The British teams have their own flags, so they get their own ISO 3166-2 codes.
const COUNTRIES: Record<string, { name: string; code: string }> = {
  "Congo DR": { name: "DR Congo", code: "CD" },
  "Czech Republic": { name: "Tjekkiet", code: "CZ" },
  "England": { name: "England", code: "GB-ENG" },
  "Ivory Coast": { name: "Elfenbenskysten", code: "CI" },
  "Northern Ireland": { name: "Nordirland", code: "GB-NIR" },
  "Republic of Ireland": { name: "Irland", code: "IE" },
  "Scotland": { name: "Skotland", code: "GB-SCT" },
  "Turkey": { name: "Tyrkiet", code: "TR" },
  "Türkiye": { name: "Tyrkiet", code: "TR" },
  "USA": { name: "USA", code: "US" },
  "Wales": { name: "Wales", code: "GB-WLS" },
};

/** So "Bosnia and Herzegovina" matches "Bosnia & Herzegovina", and "Curacao" matches "Curaçao". */
const plain = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").replace(/&/g, "and").toLowerCase();

/** "Norway" → "Norge" and "NO". Names we don't recognise are kept as they are, without a code. */
export function country(name: string): { name: string; code: string | null } {
  if (COUNTRIES[name]) return COUNTRIES[name];
  const english = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
  const danish = new Intl.DisplayNames("da", { type: "region", fallback: "none" });
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  for (const a of letters) {
    for (const b of letters) {
      const found = english.of(a + b);
      if (!found || plain(found) !== plain(name)) continue;
      // Old codes have names too (DD is also "Germany"). Locale turns them into the current one.
      const code = new Intl.Locale(`und-${a + b}`).region ?? a + b;
      return { name: danish.of(code) ?? name, code };
    }
  }
  return { name, code: null };
}

/** `kind` is for teams where Highlightly leaves out the type. */
function importTeam(t: Team, kind: ImportTeam["kind"]): ImportTeam {
  if ((t.type ?? kind) === "national") {
    // Their logo is a flag too, but we draw flags ourselves
    const { name, code } = country(t.name);
    return { id: t.id, name, kind: "national", color: null, country_code: code, crest_url: null };
  }
  const club = CLUBS[t.id];
  return { id: t.id, name: club?.name ?? t.name, kind: "club", color: club?.color ?? null, country_code: null, crest_url: t.logo ?? null };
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
  const competition = (m: Match) => COMPETITIONS[m.league.id] ?? m.league.name ?? null;
  const teams = (m: Match, kind: ImportTeam["kind"]) => ({ home: importTeam(m.homeTeam, kind), away: importTeam(m.awayTeam, kind) });
  const title = ({ home, away }: { home: ImportTeam; away: ImportTeam }) => `${home.name} – ${away.name}`;

  const candidates: ImportCandidate[] = superliga.map((m) => ({
    external_id: String(m.id),
    title: title(teams(m, "club")),
    starts_at: new Date(m.date).toISOString(),
    schedule: schedule(m),
    venue: CLUBS[m.homeTeam.id]?.stadium ?? null,
    nationwide: false,
    interest_slug: "fodboldkampe",
    competition: competition(m),
    teams: teams(m, "club"),
  }));

  for (const m of national) {
    const isFinals = FINALS_LEAGUE_IDS.includes(m.league.id);
    const atHome = m.homeTeam.id === DENMARK_ID && !isFinals;
    candidates.push({
      external_id: String(m.id),
      title: title(teams(m, "national")),
      starts_at: new Date(m.date).toISOString(),
      schedule: schedule(m),
      venue: atHome
        ? PARKEN
        : venueAbroad((await get<MatchDetail[]>(`/matches/${m.id}`))[0], isFinals ? null : m.homeTeam.name),
      nationwide: true,
      interest_slug: "fodboldkampe",
      competition: competition(m),
      teams: teams(m, "national"),
    });
  }
  return candidates;
}

/** The stadium once it is announced, until then just the host country. */
function venueAbroad(detail: MatchDetail | undefined, host: string | null): Venue | null {
  const { name, city, country: hostCountry } = detail?.venue ?? {};
  if (name) return { name, place: [city, hostCountry && country(hostCountry).name].filter(Boolean).join(", "), ...NO_POSITION };
  return host ? { name: VENUE_TBD, place: country(host).name, ...NO_POSITION } : null;
}

// ---------------------------------------------------------------------------

export const SOURCES: Record<string, EventSource> = {
  football: { id: "highlightly", fetch: fetchFootball },
};
