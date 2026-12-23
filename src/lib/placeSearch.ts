/** Town search for signup and the profile, on OpenStreetMap's Nominatim. */

export interface SearchResult {
  lat: string;
  lon: string;
  address: {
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
  };
}

/** The most local name, so a search for "Valby" answers Valby and not København. */
export function placeName({ address: a }: SearchResult): string {
  return a.suburb || a.quarter || a.hamlet || a.village || a.town || a.city || "";
}

/** Adds the larger town, to tell places with the same name apart. */
export function placeLabel(result: SearchResult): string {
  const { city, town, municipality } = result.address;
  const name = placeName(result);
  const parent = city || town || municipality;
  return parent && parent !== name ? `${name}, ${parent}` : name;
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
      const label = placeLabel(result);
      if (!placeName(result) || seen.has(label)) return false;
      seen.add(label);
      return true;
    })
    .slice(0, 5);
}
