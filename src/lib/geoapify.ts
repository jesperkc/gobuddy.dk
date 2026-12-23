/**
 * Geocoding through Geoapify (https://apidocs.geoapify.com). The key is public
 * by design (it ships in the bundle) and is limited to our own domains in
 * Geoapify's dashboard. The free plan requires the <GeoapifyCredit /> next to
 * the results.
 */

/** The fields we read from a `format=json` result. All but the position may be missing. */
export interface GeoapifyResult {
  lat: number;
  lon: number;
  result_type?: string;
  name?: string;
  formatted?: string;
  street?: string;
  housenumber?: string;
  suburb?: string;
  quarter?: string;
  district?: string;
  hamlet?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  postcode?: string;
  country?: string;
  country_code?: string;
}

async function request(endpoint: "autocomplete" | "reverse", params: Record<string, string>): Promise<GeoapifyResult[]> {
  const query = new URLSearchParams({ ...params, format: "json", lang: "da", apiKey: import.meta.env.VITE_GEOAPIFY_API_KEY });
  const response = await fetch(`https://api.geoapify.com/v1/geocode/${endpoint}?${query}`);
  if (!response.ok) throw new Error(`Geoapify ${endpoint} failed: ${response.status}`);
  const data: { results?: GeoapifyResult[] } = await response.json();
  return data.results ?? [];
}

export function autocomplete(text: string, params: Record<string, string> = {}): Promise<GeoapifyResult[]> {
  return request("autocomplete", { ...params, text });
}

export async function reverseGeocode(lat: number, lon: number): Promise<GeoapifyResult | undefined> {
  const [result] = await request("reverse", { lat: String(lat), lon: String(lon) });
  return result;
}
