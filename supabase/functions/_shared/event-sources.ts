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
const MAX_PAGES_ANY_ORDER = 20;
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
  const page = async (filter: string, offset: number): Promise<M[]> => {
    const { data } = await get<{ data?: M[] }>(`/matches?${filter}&limit=${PAGE_SIZE}&offset=${offset}`);
    if (!Array.isArray(data)) throw new SourceError("Highlightly svarede med noget, vi ikke kan læse. Prøv igen senere.");
    return data;
  };

  const upcoming = async (filter: string): Promise<M[]> => {
    const matches: M[] = [];
    for (let i = 0; i < MAX_PAGES; i++) {
      const data = await page(filter, i * PAGE_SIZE);
      matches.push(...data);
      if (data.length < PAGE_SIZE || data.some((m) => new Date(m.date) <= ctx.now)) break;
    }
    return matches.filter((m) => new Date(m.date) > ctx.now);
  };

  /**
   * Like upcoming, for an API whose order we haven't seen: stops early only on a
   * page that runs newest to oldest, and otherwise reads them all.
   */
  const upcomingAnyOrder = async (filter: string): Promise<M[]> => {
    const matches: M[] = [];
    for (let i = 0; i < MAX_PAGES_ANY_ORDER; i++) {
      const data = await page(filter, i * PAGE_SIZE);
      matches.push(...data);
      const newestFirst = data.every((m, n) => n === 0 || new Date(m.date) <= new Date(data[n - 1].date));
      if (data.length < PAGE_SIZE || (newestFirst && data.some((m) => new Date(m.date) <= ctx.now))) {
        return matches.filter((m) => new Date(m.date) > ctx.now);
      }
    }
    throw new SourceError(`Highlightly har flere kampe i ${product}, end vi kan læse.`);
  };

  return { get, upcoming, upcomingAnyOrder };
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
// Same HIGHLIGHTLY_KEY, with the Hockey API plan added (free: 100 requests a day,
// counted apart from football). A run takes about 3.
//
// Checked with the real API 2026-12-13: kickoff times are real (18:00, 18:30,
// 14:00 at weekends) and the fixture list runs about a month ahead. The API gives
// no venues for hockey, not even in /matches/{id}, so we never ask for them.
// National team matches are only in the list once the tournament has a schedule
// (World Championship, Olympics, spring friendlies, Germany Cup).

const HOCKEY_SOURCE_ID = "highlightly-hockey";
const HOCKEY_INTEREST = "ishockeykampe";
const METAL_LIGAEN_ID = 10996;
const DENMARK_HOCKEY_ID = 1126657;

/**
 * Hockey team ids are Highlightly's own and can be the same numbers as football
 * team ids, while `teams.id` is shared. Hockey teams are stored this much higher.
 */
export const HOCKEY_TEAM_ID_OFFSET = 1_000_000_000;
const MAX_TEAM_ID = 2_147_483_647;

/** Danish names by Highlightly hockey league id. Others keep the name Highlightly uses. */
const HOCKEY_COMPETITIONS: Record<number, string> = {
  [METAL_LIGAEN_ID]: "Metal Ligaen",
  95245: "VM i ishockey",
  112265: "OL i ishockey",
  128434: "Venskabskamp i ishockey",
};

/**
 * Where the national team's tournaments are played: one country, or one per year.
 * Highlightly says "World" for every national team match, and its season numbers
 * don't always match the year. A year missing here says "Udlandet". Leagues
 * not listed are friendlies, played at the home team's.
 */
const HOCKEY_TOURNAMENTS: Record<number, string | Record<number, string>> = {
  // World Championship. Add the next host when it is decided.
  95245: { 2027: "DE" },
  // Olympics
  112265: {},
  // Germany Cup
  152262: "DE",
};

// Keyed by Highlightly hockey team id (without the offset). Arenas from Danish
// Wikipedia's table for Superisligaen 2026-27, positions from OpenStreetMap and
// Wikipedia. A newly promoted club is missing, and its home matches are reported
// to the admins until it is added. Highlightly has crests but often short names
// ("Esbjerg"), so the name is ours.
const HOCKEY_CLUBS: Record<number, Club & { stadium: Venue }> = {
  131838: { name: "Aalborg Pirates", color: null, stadium: { name: "Sparekassen Danmark Isarena", place: "Aalborg", latitude: 57.01806, longitude: 9.9625 } },
  132689: { name: "Esbjerg Energy", color: null, stadium: { name: "Granly Hockey Arena", place: "Esbjerg", latitude: 55.48253, longitude: 8.43773 } },
  133540: { name: "Frederikshavn White Hawks", color: null, stadium: { name: "Nordjyske Bank Arena", place: "Frederikshavn", latitude: 57.41657, longitude: 10.52095 } },
  134391: { name: "Herlev Eagles", color: null, stadium: { name: "Spar Nord Arena", place: "Herlev", latitude: 55.7359, longitude: 12.42063 } },
  135242: { name: "Herning Blue Fox", color: null, stadium: { name: "KVIK Hockey Arena", place: "Herning", latitude: 56.1576, longitude: 8.9668 } },
  136093: { name: "Odense Bulldogs", color: null, stadium: { name: "Spar Nord Arena", place: "Odense", latitude: 55.39993, longitude: 10.35008 } },
  136944: { name: "Rødovre Mighty Bulls", color: null, stadium: { name: "Holger Danske Arena", place: "Rødovre", latitude: 55.68031, longitude: 12.44166 } },
  137795: { name: "Rungsted Seier Capital", color: null, stadium: { name: "HeatSave Arena", place: "Hørsholm", latitude: 55.8962, longitude: 12.517 } },
  138646: { name: "Sønderjyske", color: null, stadium: { name: "Sydjysk Sparekasse Arena", place: "Vojens", latitude: 55.25091, longitude: 9.31236 } },
};

export function hockeyTeamId(id: number): number {
  const stored = id + HOCKEY_TEAM_ID_OFFSET;
  if (stored > MAX_TEAM_ID) throw new SourceError(`Highlightly har et ishockeyhold med et id, vi ikke kan gemme (${id}).`);
  return stored;
}

function importHockeyTeam(t: Team, kind: ImportTeam["kind"]): ImportTeam {
  const team = importTeam(t, kind);
  const club = kind === "club" ? HOCKEY_CLUBS[t.id] : undefined;
  return {
    ...team,
    id: hockeyTeamId(t.id),
    name: club?.name ?? team.name,
    // importTeam looks the colour up among the football clubs
    color: club?.color ?? null,
  };
}

/** A national team match. Highlightly gives no venue, so only the country, as far as we know it. */
export function hockeyNationalVenue(m: Match): Venue {
  let place: string;
  if (m.league.id in HOCKEY_TOURNAMENTS) {
    const hosts = HOCKEY_TOURNAMENTS[m.league.id];
    const host = typeof hosts === "string" ? hosts : hosts[new Date(m.date).getUTCFullYear()];
    place = (host && new Intl.DisplayNames("da", { type: "region" }).of(host)) || "Udlandet";
  } else {
    // Friendlies: at the home team's, as in football
    place = m.homeTeam.id === DENMARK_HOCKEY_ID ? "Danmark" : country(m.homeTeam.name).name;
  }
  return { name: VENUE_TBD, place, ...NO_POSITION };
}

async function fetchHockey(ctx: SourceContext): Promise<ImportCandidate[]> {
  const { upcoming } = highlightly<Match>(ctx, "hockey.highlightly.net", "ishockey");

  const competition = (m: Match) => HOCKEY_COMPETITIONS[m.league.id] ?? m.league.name ?? null;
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
      venue: HOCKEY_CLUBS[m.homeTeam.id]?.stadium ?? null,
      nationwide: false,
      interest_slug: HOCKEY_INTEREST,
      competition: competition(m),
      teams: teams(m, "club"),
    });
  }

  const national = [...(await upcoming(`homeTeamId=${DENMARK_HOCKEY_ID}`)), ...(await upcoming(`awayTeamId=${DENMARK_HOCKEY_ID}`))];
  for (const m of national) {
    candidates.push({
      external_id: String(m.id),
      title: title(teams(m, "national")),
      starts_at: new Date(m.date).toISOString(),
      schedule: schedule(m),
      venue: hockeyNationalVenue(m),
      nationwide: true,
      interest_slug: HOCKEY_INTEREST,
      competition: competition(m),
      teams: teams(m, "national"),
    });
  }
  return candidates;
}

// ---------------------------------------------------------------------------
// Danish handball via Highlightly's Handball API (https://highlightly.net/handball-api/documentation/):
// every match in Herreligaen and Kvindeligaen at the home team's hall, and every
// match of the men's and the women's national team, also abroad. All tagged
// "Håndboldkampe". Same HIGHLIGHTLY_KEY, with the Handball API plan added (free:
// 100 requests a day, counted apart from the other sports).
//
// Written from the documentation, before we had seen the API's answers. So
// leagues and clubs are found by name, not by id.

const HANDBALL_SOURCE_ID = "highlightly-handball";
const HANDBALL_INTEREST = "haandboldkampe";

/** Handball team ids are stored this much higher, like the hockey ones. See HOCKEY_TEAM_ID_OFFSET. */
export const HANDBALL_TEAM_ID_OFFSET = 2_000_000_000;

type HandballGender = "men" | "women";

interface HandballClub extends Club {
  /** Matches the club's name at Highlightly, after `spelledPlain`. */
  match: RegExp;
}

/** Lower case without accents, and æ ø å spelled out, so "Sønderjyske" and "SonderjyskE" are the same. */
const spelledPlain = (name: string) => plain(name.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "aa"));

// Halls 2026-27, positions from OpenStreetMap. Sponsor names change, so a hall
// may be called something else at its own door.
const HALL_POSITIONS: Record<string, [number, number]> = {
  "Gigantium": [57.01808, 9.96289],
  "Jysk Arena": [56.18427, 9.57279],
  "Fredericia Idrætscenter": [55.5772, 9.72865],
  "Gudmehallerne": [55.1483, 10.71038],
  "Sydbank Arena": [55.4642, 9.4766],
  "Jyske Bank Mors Arena": [56.78239, 8.83936],
  "Royal Stage": [55.92152, 12.29952],
  "Blue Water Dokken": [55.48305, 8.43896],
  "Fælledhallen": [56.0495, 9.96311],
  "Kulturcenter Limfjord": [56.54541, 9.02708],
  "Skjern Bank Arena": [55.95404, 8.5019],
  "Skansen": [54.91124, 9.76977],
  "Poul Christensen Arena": [55.44746, 11.80016],
  "Gråkjær Arena": [56.37197, 8.62289],
  "Nørresundby Idrætscenter": [57.0637, 9.9345],
  "Ølstykkehallen": [55.78369, 12.14659],
  "Forum Horsens": [55.87168, 9.85585],
  "IBF Arena": [56.14473, 9.14487],
  "Frederiksberghallerne": [55.67612, 12.49739],
  "Spar Nord Arena": [54.77117, 11.87475],
  "Odense Idrætshal": [55.39848, 10.34874],
  "ROFI-Centret": [56.09722, 8.26503],
  "Arena Aabenraa": [55.03884, 9.41047],
  "Viborg Stadionhal": [56.45667, 9.40221],
};

const hall = (name: keyof typeof HALL_POSITIONS, place: string): Venue => {
  const [latitude, longitude] = HALL_POSITIONS[name];
  return { name, place, latitude, longitude };
};

// The top leagues 2026-27. A newly promoted club is missing, and its home matches
// are reported to the admins until it is added.
const HANDBALL_CLUBS: Record<HandballGender, HandballClub[]> = {
  men: [
    { match: /aalborg/, name: "Aalborg Håndbold", color: null, stadium: hall("Gigantium", "Aalborg") },
    { match: /bjerringbro/, name: "Bjerringbro-Silkeborg", color: null, stadium: hall("Jysk Arena", "Silkeborg") },
    { match: /fredericia/, name: "Fredericia HK", color: null, stadium: hall("Fredericia Idrætscenter", "Fredericia") },
    { match: /\bgog\b/, name: "GOG", color: null, stadium: hall("Gudmehallerne", "Gudme") },
    { match: /kolding/, name: "KIF Kolding", color: null, stadium: hall("Sydbank Arena", "Kolding") },
    { match: /mors/, name: "Mors-Thy Håndbold", color: null, stadium: hall("Jyske Bank Mors Arena", "Nykøbing Mors") },
    { match: /nordsjaelland/, name: "Nordsjælland Håndbold", color: null, stadium: hall("Royal Stage", "Hillerød") },
    { match: /ribe/, name: "Ribe-Esbjerg HH", color: null, stadium: hall("Blue Water Dokken", "Esbjerg") },
    { match: /skanderborg|aarhus/, name: "Skanderborg AGF", color: null, stadium: hall("Fælledhallen", "Skanderborg") },
    { match: /skive/, name: "Skive fH", color: null, stadium: hall("Kulturcenter Limfjord", "Skive") },
    { match: /skjern/, name: "Skjern Håndbold", color: null, stadium: hall("Skjern Bank Arena", "Skjern") },
    { match: /sonderjyske/, name: "Sønderjyske", color: null, stadium: hall("Skansen", "Sønderborg") },
    { match: /ringsted/, name: "TMS Ringsted", color: null, stadium: hall("Poul Christensen Arena", "Ringsted") },
    { match: /holstebro|tth/, name: "TTH Holstebro", color: null, stadium: hall("Gråkjær Arena", "Holstebro") },
  ],
  women: [
    { match: /aalborg/, name: "EH Aalborg", color: null, stadium: hall("Nørresundby Idrætscenter", "Nørresundby") },
    { match: /\bhoj\b/, name: "HØJ Elite", color: null, stadium: hall("Ølstykkehallen", "Ølstykke") },
    { match: /horsens/, name: "HH Elite", color: null, stadium: hall("Forum Horsens", "Horsens") },
    { match: /ikast/, name: "Ikast Håndbold", color: null, stadium: hall("IBF Arena", "Ikast") },
    { match: /kobenhavn|copenhagen/, name: "København Håndbold", color: null, stadium: hall("Frederiksberghallerne", "Frederiksberg") },
    { match: /nordvest/, name: "Nordvestjysk Elite", color: null, stadium: hall("Gråkjær Arena", "Holstebro") },
    { match: /nykobing|\bnfh\b/, name: "Nykøbing Falster Håndboldklub", color: null, stadium: hall("Spar Nord Arena", "Nykøbing Falster") },
    { match: /odense/, name: "Odense Håndbold", color: null, stadium: hall("Odense Idrætshal", "Odense") },
    { match: /ringkobing/, name: "Ringkøbing Håndbold", color: null, stadium: hall("ROFI-Centret", "Ringkøbing") },
    { match: /silkeborg|voel/, name: "Silkeborg-Voel KFUM", color: null, stadium: hall("Jysk Arena", "Silkeborg") },
    { match: /skanderborg/, name: "Skanderborg Håndbold", color: null, stadium: hall("Fælledhallen", "Skanderborg") },
    { match: /sonderjyske/, name: "SønderjyskE", color: null, stadium: hall("Arena Aabenraa", "Aabenraa") },
    { match: /esbjerg/, name: "Team Esbjerg", color: null, stadium: hall("Blue Water Dokken", "Esbjerg") },
    { match: /viborg/, name: "Viborg HK", color: null, stadium: hall("Viborg Stadionhal", "Viborg") },
  ],
};

interface HandballLeague {
  id: number;
  name: string;
}

/** The two top leagues. Their names change with the sponsor ("Bambuni Herreligaen"). */
const HANDBALL_LEAGUES: { gender: HandballGender; competition: string; match: RegExp }[] = [
  { gender: "men", competition: "Herreligaen", match: /herre.*liga/i },
  { gender: "women", competition: "Kvindeligaen", match: /(kvinde|dame|women).*liga|liga.*women/i },
];

/** Youth teams ("Denmark U19") are left out. */
const HANDBALL_NATIONAL_NAMES = ["Denmark", "Denmark W", "Denmark Women"];

/** Tournaments, by the league name. Friendlies and cups between nations don't match. */
const HANDBALL_FINALS = /world|europ|olympic|championship/i;
const HANDBALL_QUALIFIER = /qualif/i;

/** Where a tournament is played, by kind and year. Missing: "Udlandet". */
const HANDBALL_HOSTS: Record<HandballGender, Record<number, string>> = {
  // World Championships 2027
  men: { 2027: "DE" },
  women: { 2027: "HU" },
};

const isWomens = (m: Match) =>
  [m.homeTeam.name, m.awayTeam.name].some((n) => withoutWomenMark(n) !== n) || /women|kvinde/i.test(m.league.name);

/** "VM i håndbold", "EM i håndbold for kvinder". The ending tells the app it's the women's team. */
export function handballCompetition(leagueName: string, women: boolean): string {
  const qualifier = HANDBALL_QUALIFIER.test(leagueName);
  let name = leagueName.replace(/\s+(W|Women)$/i, "");
  if (/world.*champ/i.test(leagueName)) name = qualifier ? "VM-kvalifikation i håndbold" : "VM i håndbold";
  else if (/euro.*champ|ehf euro(?!.*cup)/i.test(leagueName)) name = qualifier ? "EM-kvalifikation i håndbold" : "EM i håndbold";
  else if (/olympic/i.test(leagueName)) name = "OL i håndbold";
  else if (/friendl/i.test(leagueName)) name = "Venskabskamp i håndbold";
  return women ? `${name} for kvinder` : name;
}

export function handballTeamId(id: number): number {
  const stored = id + HANDBALL_TEAM_ID_OFFSET;
  if (stored > MAX_TEAM_ID) throw new SourceError(`Highlightly har et håndboldhold med et id, vi ikke kan gemme (${id}).`);
  return stored;
}

const handballClub = (gender: HandballGender, name: string) =>
  HANDBALL_CLUBS[gender].find((c) => c.match.test(spelledPlain(name)));

function importHandballTeam(t: Team, kind: ImportTeam["kind"], gender: HandballGender): ImportTeam {
  const team = importTeam(t, kind);
  const club = kind === "club" ? handballClub(gender, t.name) : undefined;
  // importTeam looks the name and colour up among the football clubs, by id
  const name = kind === "club" ? (club?.name ?? withoutWomenMark(t.name)) : team.name;
  return { ...team, id: handballTeamId(t.id), name, color: club?.color ?? null };
}

/** A national team match Highlightly names no hall for: only the country, as far as we know it. */
function handballNationalCountry(m: Match, gender: HandballGender): string {
  if (HANDBALL_FINALS.test(m.league.name) && !HANDBALL_QUALIFIER.test(m.league.name)) {
    const host = HANDBALL_HOSTS[gender][new Date(m.date).getUTCFullYear()];
    return (host && new Intl.DisplayNames("da", { type: "region" }).of(host)) || "Udlandet";
  }
  return country(withoutWomenMark(m.homeTeam.name)).name;
}

async function fetchHandball(ctx: SourceContext): Promise<ImportCandidate[]> {
  const { get, upcomingAnyOrder } = highlightly<Match>(ctx, "handball.highlightly.net", "håndbold");

  const teams = (m: Match, kind: ImportTeam["kind"], gender: HandballGender) => ({
    home: importHandballTeam(m.homeTeam, kind, gender),
    away: importHandballTeam(m.awayTeam, kind, gender),
  });
  const candidate = (
    m: Match,
    sides: { home: ImportTeam; away: ImportTeam },
    rest: Pick<ImportCandidate, "venue" | "nationwide" | "competition">,
  ): ImportCandidate => {
    const state = m.state.description;
    return {
      external_id: String(m.id),
      title: `${sides.home.name} – ${sides.away.name}`,
      starts_at: new Date(m.date).toISOString(),
      schedule:
        state === "Postponed" ? "postponed"
        : state === "Cancelled" || state === "Abandoned" ? "cancelled"
        : state === "To be announced" ? "tbd"
        : "fixed",
      interest_slug: HANDBALL_INTEREST,
      teams: sides,
      ...rest,
    };
  };

  const candidates: ImportCandidate[] = [];

  const { data: leagues } = await get<{ data?: HandballLeague[] }>("/leagues?countryCode=DK&limit=100");
  if (!Array.isArray(leagues)) throw new SourceError("Highlightly svarede med noget, vi ikke kan læse. Prøv igen senere.");
  for (const { gender, competition, match } of HANDBALL_LEAGUES) {
    const found = leagues.filter((l) => match.test(l.name));
    if (found.length === 0) {
      throw new SourceError(`Vi kan ikke finde ${competition} hos Highlightly. Danske ligaer dér: ${leagues.map((l) => l.name).join(", ") || "ingen"}.`);
    }
    for (const league of found) {
      for (const m of await upcomingAnyOrder(`leagueId=${league.id}`)) {
        candidates.push(candidate(m, teams(m, "club", gender), {
          venue: handballClub(gender, m.homeTeam.name)?.stadium ?? null,
          nationwide: false,
          competition,
        }));
      }
    }
  }

  const national = new Map<number, Match>();
  for (const name of HANDBALL_NATIONAL_NAMES) {
    for (const side of ["homeTeamName", "awayTeamName"]) {
      for (const m of await upcomingAnyOrder(`${side}=${encodeURIComponent(name)}`)) {
        if ([m.homeTeam.name, m.awayTeam.name].some((n) => HANDBALL_NATIONAL_NAMES.includes(n))) national.set(m.id, m);
      }
    }
  }
  for (const m of national.values()) {
    const gender: HandballGender = isWomens(m) ? "women" : "men";
    const hall = (await get<MatchDetail[]>(`/matches/${m.id}`))[0]?.venue;
    const place = hall?.country ? country(hall.country).name : handballNationalCountry(m, gender);
    candidates.push(candidate(m, teams(m, "national", gender), {
      venue: hall?.name
        ? { name: hall.name, place: [hall.city, place].filter(Boolean).join(", "), ...NO_POSITION }
        : { name: VENUE_TBD, place, ...NO_POSITION },
      nationwide: true,
      competition: handballCompetition(m.league.name, gender === "women"),
    }));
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
  handball: {
    id: HANDBALL_SOURCE_ID,
    interests: [HANDBALL_INTEREST],
    fetch: fetchHandball,
  },
};
