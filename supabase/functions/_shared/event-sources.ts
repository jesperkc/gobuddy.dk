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
  /** Slugs of every interest this source tags events with. The sync keeps events' interests in step with these. */
  interests: string[];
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
// every match in Superligaen and A-Ligaen (women's top league, called Kvindeligaen until 2025), and every match of the men's and
// the women's national team, also abroad. Each query has its own interest, so
// people can follow only what they care about.
// Needs the HIGHLIGHTLY_KEY secret. The free plan allows 100 requests a day; a
// run takes about 8 (one or two per query), plus one per upcoming men's match
// abroad and one per upcoming women's national team match.

const SUPERLIGA_ID = 102053;
/** Highlightly still calls it "Kvindeliga". */
const A_LIGA_ID = 543722;
const DENMARK_ID = 18655;
const DENMARK_WOMEN_ID = 1514713;
/** World Cup and Euro finals: "home" team says nothing about where the match is played. */
const FINALS_LEAGUE_IDS = [1635, 4188, 7592, 633077];
/** Danish names by Highlightly league id. Others keep the name Highlightly uses. */
const COMPETITIONS: Record<number, string> = {
  [SUPERLIGA_ID]: "Superliga",
  [A_LIGA_ID]: "A-Liga",
  1635: "VM",
  4188: "EM",
  5039: "Nations League",
  9294: "Venskabskamp",
  28016: "VM-kvalifikation",
  817744: "EM-kvalifikation",
  // Women's national team. The teams are called the same as the men's, so the competition tells them apart.
  7592: "VM for kvinder",
  633077: "EM for kvinder",
  885824: "Nations League for kvinder",
  567550: "Venskabskamp for kvinder",
  749664: "VM-kvalifikation for kvinder",
  922417: "EM-kvalifikation for kvinder",
};
const PAGE_SIZE = 100;
const MAX_PAGES = 3;
/**
 * This many Superliga matches at the same moment is a placeholder, not a schedule.
 * Not used for A-Ligaen: its rounds often really are played at the same time.
 */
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

export interface MatchDetail {
  venue?: { name: string | null; city: string | null; country: string | null };
}

const PARKEN: Venue = { name: "Parken", place: "København", latitude: 55.7026, longitude: 12.5723 };

interface Club {
  name: string;
  /** null: we don't know it, and the app draws a neutral background. */
  color: string | null;
  /** null: we don't know where they play, so their home matches are reported to the admins. */
  stadium: Venue | null;
}

// Keyed by Highlightly team id. Positions from OpenStreetMap. A newly promoted
// club is missing here, and its home matches are reported to the admins until it is added.
// `color` is the main colour of the club's crest, used behind it in the app.
const CLUBS: Record<number, Club & { color: string; stadium: Venue }> = {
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

// A-Ligaen, keyed by Highlightly team id like CLUBS. The women's teams have
// their own ids, and many play at other grounds than the club's men's team.
// Grounds from DBU's team list for the 2025 Kvindeliga (Spillested), positions from OpenStreetMap.
// Highlightly has no crests for these teams.
const WOMEN_CLUBS: Record<number, Club> = {
  9262217: { name: "Brøndby IF", color: "#fff200", stadium: CLUBS[347141].stadium },
  9268174: { name: "Fortuna Hjørring", color: null, stadium: { name: "Nord Energi Arena", place: "Hjørring", latitude: 57.45771, longitude: 9.99847 } },
  11898615: { name: "Kolding Q", color: null, stadium: null },
  11899466: { name: "HB Køge", color: null, stadium: { name: "Capelli Sport Stadion", place: "Køge", latitude: 55.46819, longitude: 12.17835 } },
  11900317: { name: "FC Nordsjælland", color: "#da2128", stadium: CLUBS[339482].stadium },
  11901168: { name: "OB Q", color: "#17549a", stadium: CLUBS[345439].stadium },
  12121577: { name: "AGF", color: "#ffffff", stadium: { name: "Vejlby Risskov Idrætscenter", place: "Aarhus", latitude: 56.19162, longitude: 10.20879 } },
  22212735: { name: "FC Midtjylland", color: "#111111", stadium: null },
  23513914: { name: "ASA Aarhus", color: null, stadium: null },
  23515616: { name: "FC København", color: "#2e3192", stadium: null },
};

/** Every stadium we know the position of, for venues Highlightly names (women's national team at home). */
const STADIUMS: Venue[] = [
  PARKEN,
  ...[...Object.values(CLUBS), ...Object.values(WOMEN_CLUBS)].flatMap((c) => (c.stadium ? [c.stadium] : [])),
];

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

/** Highlightly marks women's teams in the name: "Denmark W", "Brøndby W". The match says it already. */
export const withoutWomenMark = (name: string) => name.replace(/\s+(W|Women)$/i, "");

/** `kind` is for teams where Highlightly leaves out the type. */
function importTeam(t: Team, kind: ImportTeam["kind"]): ImportTeam {
  if ((t.type ?? kind) === "national") {
    // Their logo is a flag too, but we draw flags ourselves
    const { name, code } = country(withoutWomenMark(t.name));
    return { id: t.id, name, kind: "national", color: null, country_code: code, crest_url: null };
  }
  const club = CLUBS[t.id] ?? WOMEN_CLUBS[t.id];
  return {
    id: t.id,
    name: club?.name ?? withoutWomenMark(t.name),
    kind: "club",
    color: club?.color ?? null,
    country_code: null,
    crest_url: t.logo ?? null,
  };
}

/** A Danish league: every match, played at the home team's stadium. */
interface LeagueQuery {
  leagueId: number;
  clubs: Record<number, Club>;
  interest: string;
  /** Whether many matches at the same moment means the time isn't set yet. See PLACEHOLDER_MATCHES. */
  placeholders: boolean;
}

/** A Danish national team: every match, also abroad. */
interface NationalQuery {
  teamId: number;
  /** Where home matches are played: always Parken, or ask Highlightly for each match. */
  home: "parken" | "ask";
  interest: string;
}

const LEAGUES: LeagueQuery[] = [
  { leagueId: SUPERLIGA_ID, clubs: CLUBS, interest: "superligaen", placeholders: true },
  { leagueId: A_LIGA_ID, clubs: WOMEN_CLUBS, interest: "a-ligaen", placeholders: false },
];

const NATIONAL_TEAMS: NationalQuery[] = [
  { teamId: DENMARK_ID, home: "parken", interest: "herre-fodboldlandsholdet" },
  // Plays at home in many towns, not only Parken
  { teamId: DENMARK_WOMEN_ID, home: "ask", interest: "kvinde-fodboldlandsholdet" },
];

/**
 * Requests to one of Highlightly's APIs. Each sport has its own host and its own
 * 100 requests a day, but the same key (the key must be subscribed to the sport).
 */
function highlightly<M extends { date: string }>(ctx: SourceContext, host: string, product: string) {
  const key = ctx.secret("HIGHLIGHTLY_KEY");
  if (!key) throw new SourceError("Nøglen til Highlightly mangler (HIGHLIGHTLY_KEY i Supabase).");

  const get = async <T>(path: string): Promise<T> => {
    const res = await ctx.fetch(`https://${host}${path}`, { headers: { "x-rapidapi-key": key } });
    if (res.status === 401 || res.status === 403) throw new SourceError(`Highlightly afviste vores nøgle til ${product} (HIGHLIGHTLY_KEY i Supabase).`);
    if (res.status === 429) throw new SourceError(`Vi har brugt dagens forespørgsler til ${product} hos Highlightly. Prøv igen i morgen.`);
    if (!res.ok) throw new SourceError(`Highlightly svarede med en fejl (${res.status}). Prøv igen senere.`);
    return await res.json();
  };

  // Newest first, so we can stop at the first page that reaches back to today
  const upcoming = async (filter: string): Promise<M[]> => {
    const matches: M[] = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const { data } = await get<{ data?: M[] }>(`/matches?${filter}&limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`);
      if (!Array.isArray(data)) throw new SourceError("Highlightly svarede med noget, vi ikke kan læse. Prøv igen senere.");
      matches.push(...data);
      if (data.length < PAGE_SIZE || data.some((m) => new Date(m.date) <= ctx.now)) break;
    }
    return matches.filter((m) => new Date(m.date) > ctx.now);
  };

  return { get, upcoming };
}

async function fetchFootball(ctx: SourceContext): Promise<ImportCandidate[]> {
  const { get, upcoming } = highlightly<Match>(ctx, "soccer.highlightly.net", "fodbold");

  const competition = (m: Match) => COMPETITIONS[m.league.id] ?? m.league.name ?? null;
  const teams = (m: Match, kind: ImportTeam["kind"]) => ({ home: importTeam(m.homeTeam, kind), away: importTeam(m.awayTeam, kind) });
  const title = ({ home, away }: { home: ImportTeam; away: ImportTeam }) => `${home.name} – ${away.name}`;
  const schedule = (m: Match, perMoment: Map<string, number>): ImportCandidate["schedule"] => {
    const state = m.state.description;
    if (state === "Postponed") return "postponed";
    if (state === "Cancelled") return "cancelled";
    return state === "To be announced" || (perMoment.get(m.date) ?? 0) >= PLACEHOLDER_MATCHES ? "tbd" : "fixed";
  };

  const candidates: ImportCandidate[] = [];

  for (const league of LEAGUES) {
    const matches = await upcoming(`leagueId=${league.leagueId}`);
    const perMoment = new Map<string, number>();
    if (league.placeholders) for (const m of matches) perMoment.set(m.date, (perMoment.get(m.date) ?? 0) + 1);
    for (const m of matches) {
      candidates.push({
        external_id: String(m.id),
        title: title(teams(m, "club")),
        starts_at: new Date(m.date).toISOString(),
        schedule: schedule(m, perMoment),
        venue: league.clubs[m.homeTeam.id]?.stadium ?? null,
        nationwide: false,
        interest_slug: league.interest,
        competition: competition(m),
        teams: teams(m, "club"),
      });
    }
  }

  for (const team of NATIONAL_TEAMS) {
    const matches = [...(await upcoming(`homeTeamId=${team.teamId}`)), ...(await upcoming(`awayTeamId=${team.teamId}`))];
    for (const m of matches) {
      const isFinals = FINALS_LEAGUE_IDS.includes(m.league.id);
      const atHome = m.homeTeam.id === team.teamId && !isFinals;
      const detail = async () => (await get<MatchDetail[]>(`/matches/${m.id}`))[0];
      let venue: Venue | null;
      if (atHome && team.home === "parken") venue = PARKEN;
      else if (atHome) venue = venueAtHome(await detail());
      else venue = venueAbroad(await detail(), isFinals ? null : withoutWomenMark(m.homeTeam.name));
      candidates.push({
        external_id: String(m.id),
        title: title(teams(m, "national")),
        starts_at: new Date(m.date).toISOString(),
        schedule: schedule(m, new Map()),
        venue,
        nationwide: true,
        interest_slug: team.interest,
        competition: competition(m),
        teams: teams(m, "national"),
      });
    }
  }
  return candidates;
}

/** A home match: the stadium once it is announced, with its position if we know it. */
export function venueAtHome(detail: MatchDetail | undefined): Venue {
  const { name, city } = detail?.venue ?? {};
  if (!name) return { name: VENUE_TBD, place: "Danmark", ...NO_POSITION };
  const known = STADIUMS.find((s) => plain(s.name) === plain(name));
  return known ?? { name, place: city ?? "Danmark", ...NO_POSITION };
}

/** The stadium once it is announced, until then just the host country. */
function venueAbroad(detail: MatchDetail | undefined, host: string | null): Venue | null {
  const { name, city, country: hostCountry } = detail?.venue ?? {};
  if (name) return { name, place: [city, hostCountry && country(hostCountry).name].filter(Boolean).join(", "), ...NO_POSITION };
  return host ? { name: VENUE_TBD, place: country(host).name, ...NO_POSITION } : null;
}

// ---------------------------------------------------------------------------
// Danish ice hockey via Highlightly's Hockey API (https://highlightly.net/hockey-api/documentation/):
// every match in Metal Ligaen at the home team's arena, and every match of the
// men's national team, also abroad. All tagged "Ishockeykampe".
// Same HIGHLIGHTLY_KEY, but the key must have the Hockey API plan (free: 100 requests
// a day, counted apart from football). A run takes about 4, plus one per upcoming
// national team match.

const HOCKEY_SOURCE_ID = "highlightly-hockey";
const HOCKEY_INTEREST = "ishockeykampe";
// TODO(#47): fill in from Highlightly once the Hockey API plan is active
const METAL_LIGAEN_ID = 0;
const DENMARK_HOCKEY_ID = 0;

/**
 * Hockey team ids are Highlightly's own and can be the same numbers as football
 * team ids, while `teams.id` is shared. Hockey teams are stored this much higher.
 */
export const HOCKEY_TEAM_ID_OFFSET = 1_000_000_000;
const MAX_TEAM_ID = 2_147_483_647;

/** Danish names, by Highlightly's league name. Others keep the name Highlightly uses. */
const HOCKEY_COMPETITIONS: Record<string, string> = {
  "Metal Ligaen": "Metal Ligaen",
  "World Championship": "VM i ishockey",
  "Olympic Games": "OL i ishockey",
  "Olympics": "OL i ishockey",
  "Friendly International": "Venskabskamp i ishockey",
  "Friendlies": "Venskabskamp i ishockey",
};

interface HockeyMatch extends Match {
  /** Where it is played. For tournaments it may be a region, such as "World" or "Europe". */
  country?: { code: string | null; name: string } | null;
}

// Arenas, keyed by Highlightly hockey team id (without the offset). Names from
// Danish Wikipedia's table for Superisligaen 2026-27, positions from OpenStreetMap
// and Wikipedia. A newly promoted club is missing, and its home matches are
// reported to the admins until it is added.
// TODO(#47): replace the names with ids once Highlightly's team list is known.
const HOCKEY_CLUBS_BY_NAME: Record<string, Club> = {
  "Aalborg Pirates": { name: "Aalborg Pirates", color: null, stadium: { name: "Sparekassen Danmark Isarena", place: "Aalborg", latitude: 57.01806, longitude: 9.9625 } },
  "Esbjerg Energy": { name: "Esbjerg Energy", color: null, stadium: { name: "Granly Hockey Arena", place: "Esbjerg", latitude: 55.48253, longitude: 8.43773 } },
  "Frederikshavn White Hawks": { name: "Frederikshavn White Hawks", color: null, stadium: { name: "Nordjyske Bank Arena", place: "Frederikshavn", latitude: 57.41657, longitude: 10.52095 } },
  "Herlev Eagles": { name: "Herlev Eagles", color: null, stadium: { name: "Spar Nord Arena", place: "Herlev", latitude: 55.7359, longitude: 12.42063 } },
  "Herning Blue Fox": { name: "Herning Blue Fox", color: null, stadium: { name: "KVIK Hockey Arena", place: "Herning", latitude: 56.1576, longitude: 8.9668 } },
  "Odense Bulldogs": { name: "Odense Bulldogs", color: null, stadium: { name: "Spar Nord Arena", place: "Odense", latitude: 55.39993, longitude: 10.35008 } },
  "Rungsted Seier Capital": { name: "Rungsted Seier Capital", color: null, stadium: { name: "HeatSave Arena", place: "Hørsholm", latitude: 55.8962, longitude: 12.517 } },
  "Rødovre Mighty Bulls": { name: "Rødovre Mighty Bulls", color: null, stadium: { name: "Holger Danske Arena", place: "Rødovre", latitude: 55.68031, longitude: 12.44166 } },
  "SønderjyskE": { name: "SønderjyskE", color: null, stadium: { name: "Sydjysk Sparekasse Arena", place: "Vojens", latitude: 55.25091, longitude: 9.31236 } },
};

/** Where the national team plays at home, besides the club arenas. */
const HOCKEY_ARENAS: Venue[] = [
  { name: "Jyske Bank Boxen", place: "Herning", latitude: 56.11845, longitude: 8.95184 },
  { name: "Royal Arena", place: "København", latitude: 55.62556, longitude: 12.57361 },
  ...Object.values(HOCKEY_CLUBS_BY_NAME).flatMap((c) => (c.stadium ? [c.stadium] : [])),
];

/** "SønderjyskE" matches "Sonderjyske", "Rødovre Mighty Bulls" matches "Rodovre". */
const plainName = (name: string) => plain(name).replace(/ø/g, "o").replace(/æ/g, "ae").replace(/[^a-z0-9]/g, "");

/** The club in Metal Ligaen with this name at Highlightly, whatever its spelling. */
function hockeyClub(name: string): Club | undefined {
  const wanted = plainName(name);
  return Object.entries(HOCKEY_CLUBS_BY_NAME).find(([n]) => plainName(n) === wanted)?.[1];
}

export function hockeyTeamId(id: number): number {
  const stored = id + HOCKEY_TEAM_ID_OFFSET;
  if (stored > MAX_TEAM_ID) throw new SourceError(`Highlightly har et ishockeyhold med et id, vi ikke kan gemme (${id}).`);
  return stored;
}

function importHockeyTeam(t: Team, kind: ImportTeam["kind"]): ImportTeam {
  const team = importTeam(t, kind);
  const club = kind === "club" ? hockeyClub(t.name) : undefined;
  return {
    ...team,
    id: hockeyTeamId(t.id),
    name: club?.name ?? team.name,
    // importTeam looks the colour up among the football clubs
    color: club?.color ?? null,
  };
}

/** A national team match: the arena once it is announced, else the country it is played in. */
export function hockeyNationalVenue(m: HockeyMatch, detail: MatchDetail | undefined, atHome: boolean): Venue {
  const { name, city, country: venueCountry } = detail?.venue ?? {};
  if (name) {
    const known = HOCKEY_ARENAS.find((a) => plain(a.name) === plain(name));
    if (known) return known;
    const place = [city, venueCountry && country(venueCountry).name].filter(Boolean).join(", ");
    return { name, place: place || (atHome ? "Danmark" : "Udlandet"), ...NO_POSITION };
  }
  if (atHome) return { name: VENUE_TBD, place: "Danmark", ...NO_POSITION };
  // For tournaments the country is the host. "World" and the like are no country.
  const host = m.country?.name ? country(m.country.name) : null;
  return { name: VENUE_TBD, place: host?.code ? host.name : "Udlandet", ...NO_POSITION };
}

async function fetchHockey(ctx: SourceContext): Promise<ImportCandidate[]> {
  if (!METAL_LIGAEN_ID || !DENMARK_HOCKEY_ID) throw new SourceError("Ishockey er ikke sat op endnu.");
  const { get, upcoming } = highlightly<HockeyMatch>(ctx, "hockey.highlightly.net", "ishockey");

  const competition = (m: Match) => HOCKEY_COMPETITIONS[m.league.name] ?? m.league.name ?? null;
  const teams = (m: Match, kind: ImportTeam["kind"]) => ({ home: importHockeyTeam(m.homeTeam, kind), away: importHockeyTeam(m.awayTeam, kind) });
  const title = ({ home, away }: { home: ImportTeam; away: ImportTeam }) => `${home.name} – ${away.name}`;
  const schedule = (m: Match): ImportCandidate["schedule"] => {
    const state = m.state.description;
    if (state === "Postponed") return "postponed";
    if (state === "Cancelled" || state === "Abandoned") return "cancelled";
    return state === "To be announced" ? "tbd" : "fixed";
  };

  const candidates: ImportCandidate[] = [];

  for (const m of await upcoming(`leagueId=${METAL_LIGAEN_ID}`)) {
    candidates.push({
      external_id: String(m.id),
      title: title(teams(m, "club")),
      starts_at: new Date(m.date).toISOString(),
      schedule: schedule(m),
      venue: hockeyClub(m.homeTeam.name)?.stadium ?? null,
      nationwide: false,
      interest_slug: HOCKEY_INTEREST,
      competition: competition(m),
      teams: teams(m, "club"),
    });
  }

  const national = [...(await upcoming(`homeTeamId=${DENMARK_HOCKEY_ID}`)), ...(await upcoming(`awayTeamId=${DENMARK_HOCKEY_ID}`))];
  for (const m of national) {
    const [detail] = await get<MatchDetail[]>(`/matches/${m.id}`);
    candidates.push({
      external_id: String(m.id),
      title: title(teams(m, "national")),
      starts_at: new Date(m.date).toISOString(),
      schedule: schedule(m),
      // In tournaments Denmark can be the "home" team abroad, so only a Danish country counts as home
      venue: hockeyNationalVenue(m, detail, m.homeTeam.id === DENMARK_HOCKEY_ID && m.country?.code === "DK"),
      nationwide: true,
      interest_slug: HOCKEY_INTEREST,
      competition: competition(m),
      teams: teams(m, "national"),
    });
  }
  return candidates;
}

// ---------------------------------------------------------------------------

export const SOURCES: Record<string, EventSource> = {
  football: {
    id: "highlightly",
    interests: [...LEAGUES.map((l) => l.interest), ...NATIONAL_TEAMS.map((t) => t.interest)],
    fetch: fetchFootball,
  },
  hockey: {
    id: HOCKEY_SOURCE_ID,
    interests: [HOCKEY_INTEREST],
    fetch: fetchHockey,
  },
};
