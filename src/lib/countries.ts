// Countries a user can pick as favourite national teams (issue 23). The codes
// match teams.country_code and the flag files in flag-icons: ISO 3166-1, and
// ISO 3166-2 for the four British football nations, which play on their own.

const CODES = (
  "AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK " +
  "CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GD GE GF GH GI GL GM GN GP GQ GR " +
  "GT GU GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT " +
  "LU LV LY MA MC MD ME MG MH MK ML MM MN MO MQ MR MS MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NZ OM PA PE PF PG " +
  "PH PK PL PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TL " +
  "TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE ZA ZM ZW GB-ENG GB-SCT GB-WLS GB-NIR"
).split(" ");

/** Names Intl doesn't have in Danish, or has as something else than the football team is called. */
const NAMES: Record<string, string> = {
  "GB-ENG": "England",
  "GB-SCT": "Skotland",
  "GB-WLS": "Wales",
  "GB-NIR": "Nordirland",
  XK: "Kosovo",
  US: "USA",
  NL: "Holland",
};

let displayNames: Intl.DisplayNames | null | undefined;

/** The country's name in Danish, e.g. "Tyskland" for "DE". */
export function countryName(code: string): string {
  if (NAMES[code]) return NAMES[code];
  if (displayNames === undefined) {
    try {
      displayNames = new Intl.DisplayNames(["da"], { type: "region" });
    } catch {
      displayNames = null;
    }
  }
  return displayNames?.of(code) ?? code;
}

export interface Country {
  code: string;
  name: string;
}

let all: Country[] | undefined;

/** Every country, by Danish name. */
export function allCountries(): Country[] {
  all ??= CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, "da"));
  return all;
}
