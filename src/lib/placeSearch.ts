/** Town search for signup and the profile, on OpenStreetMap's Nominatim. */

export interface PlaceAddress {
  suburb?: string;
  quarter?: string;
  city?: string;
  town?: string;
  village?: string;
  hamlet?: string;
  municipality?: string;
  postcode?: string;
  country: string;
  country_code: string;
}

export interface SearchResult {
  /** The place that matched the search. */
  name?: string;
  lat: string;
  lon: string;
  address: PlaceAddress;
}

/**
 * What we save and show as a member's town: "Gug (Aalborg)" when we know the
 * district, otherwise just the town. For a search result pass its own name as
 * `found`: the address of "Sydhavnen" also lists Vesterbro, which is not it.
 */
export function placeName(a: PlaceAddress, found?: string): string {
  const name = found || a.suburb || a.quarter || a.hamlet || a.village || a.town || a.city;
  if (!name) return a.municipality || "";
  // A hamlet or quarter may only have a village around it.
  const parent = a.city || a.town || (name === a.hamlet || name === a.quarter ? a.village : undefined);
  return parent && parent !== name ? `${name} (${parent})` : name;
}

/** Well-known areas the lookup does not have as places of their own. */
const KNOWN_AREAS: { aliases: string[]; result: SearchResult }[] = [
  {
    aliases: ["amager"],
    result: {
      name: "Amager",
      lat: "55.6560",
      lon: "12.6060",
      address: { city: "København", country: "Danmark", country_code: "dk" },
    },
  },
  {
    aliases: ["nordvest", "københavn nv"],
    result: {
      name: "Nordvest",
      lat: "55.7070",
      lon: "12.5300",
      address: { city: "København", country: "Danmark", country_code: "dk" },
    },
  },
];

function knownAreas(query: string): SearchResult[] {
  const typed = query.trim().toLowerCase();
  if (typed.length < 3) return [];
  return KNOWN_AREAS.filter(({ aliases }) => aliases.some((alias) => alias.startsWith(typed))).map(({ result }) => result);
}

/** Danish towns and districts only, so no roads or shops. One row per name. */
export async function searchPlaces(query: string): Promise<SearchResult[]> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=10&countrycodes=dk&accept-language=da&featureType=settlement`,
  );
  const results: SearchResult[] = await response.json();
  const seen = new Set<string>();
  return [...knownAreas(query), ...results]
    .filter((result) => {
      const label = placeName(result.address, result.name);
      if (!label || seen.has(label)) return false;
      seen.add(label);
      return true;
    })
    .slice(0, 5);
}
