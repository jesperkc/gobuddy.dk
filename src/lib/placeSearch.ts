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

/** Danish towns and districts only, so no roads or shops. One row per name. */
export async function searchPlaces(query: string): Promise<SearchResult[]> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=10&countrycodes=dk&accept-language=da&featureType=settlement`,
  );
  const results: SearchResult[] = await response.json();
  const seen = new Set<string>();
  return results
    .filter((result) => {
      const label = placeName(result.address, result.name);
      if (!label || seen.has(label)) return false;
      seen.add(label);
      return true;
    })
    .slice(0, 5);
}
