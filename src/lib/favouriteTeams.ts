import type { Tables } from "database.types";
import { useMemo } from "react";
import { countryName } from "@/lib/countries";
import { supabase } from "@/lib/supabase";
import { useUserProfileStore } from "@/store/userProfile";

// Favourites (issue 23): Superliga clubs by team, national teams by country and
// gender, so any country can be picked.

export type TeamGender = "men" | "women";

/** A club a user holds with. */
export type FavouriteTeam = Pick<Tables<"teams">, "id" | "name" | "kind" | "color" | "crest_path" | "crest_hidden">;

/** A national team a user holds with. */
export interface FavouriteCountry {
  country_code: string;
  gender: TeamGender;
}

export const FAVOURITE_TEAM_FIELDS = "id, name, kind, color, crest_path, crest_hidden";

/** For embedding a profile's favourites: `profiles (..., ${FAVOURITES_SELECT})`. */
export const FAVOURITES_SELECT = `user_favourite_teams (team_id, teams (${FAVOURITE_TEAM_FIELDS})), user_favourite_countries (country_code, gender)`;

export type FavouriteTeamRows = { team_id: number; teams: FavouriteTeam | null }[] | null | undefined;
export type FavouriteCountryRows = FavouriteCountry[] | null | undefined;

/** "DK:women": a country and gender as one string, for sets. */
export const countryKey = (c: FavouriteCountry) => `${c.country_code}:${c.gender}`;

export const DENMARK = "DK";

/** The interest a favourite belongs to, by slug. Picking it adds the interest. Other countries than Danmark have none. */
export const CLUB_INTEREST_SLUG = "superligaen";
export function countryInterestSlug(c: FavouriteCountry): string | null {
  if (c.country_code !== DENMARK) return null;
  return c.gender === "women" ? "kvinde-fodboldlandsholdet" : "herre-fodboldlandsholdet";
}

export const FAVOURITE_INTEREST_SLUGS = ["superligaen", "herre-fodboldlandsholdet", "kvinde-fodboldlandsholdet"];

/** "Danmark, kvinder": the men's and women's teams have the same name. */
export function countryLabel(c: FavouriteCountry): string {
  return `${countryName(c.country_code)}, ${c.gender === "women" ? "kvinder" : "herrer"}`;
}

/** The clubs of an embedded user_favourite_teams list, by name. */
export function favouriteTeamsOf(rows: FavouriteTeamRows): FavouriteTeam[] {
  return (rows ?? []).flatMap((r) => (r.teams ? [r.teams] : [])).sort((a, b) => a.name.localeCompare(b.name, "da"));
}

/** Men before women, Danmark first, then by name. */
export function favouriteCountriesOf(rows: FavouriteCountryRows): FavouriteCountry[] {
  const dk = (c: FavouriteCountry) => (c.country_code === DENMARK ? 0 : 1);
  return [...(rows ?? [])].sort(
    (a, b) =>
      Number(a.gender === "women") - Number(b.gender === "women") ||
      dk(a) - dk(b) ||
      countryName(a.country_code).localeCompare(countryName(b.country_code), "da"),
  );
}

/** Public URL of a club's crest, or null when there is none to show. */
export function crestUrl(team: Pick<FavouriteTeam, "kind" | "crest_path" | "crest_hidden">): string | null {
  if (team.kind !== "club" || !team.crest_path || team.crest_hidden) return null;
  return supabase.storage.from("event-images").getPublicUrl(team.crest_path).data.publicUrl;
}

export interface MyFavourites {
  teamIds: Set<number>;
  /** By countryKey. */
  countries: Set<string>;
}

/** My favourite clubs and countries. */
export function useMyFavourites(): MyFavourites {
  const teams = useUserProfileStore((s) => s.profile?.user_favourite_teams);
  const countries = useUserProfileStore((s) => s.profile?.user_favourite_countries);
  const teamKey = (teams ?? [])
    .map((r) => r.team_id)
    .sort((a, b) => a - b)
    .join(",");
  const countryKeys = (countries ?? []).map(countryKey).sort().join(",");
  return useMemo(
    () => ({
      teamIds: new Set(teamKey ? teamKey.split(",").map(Number) : []),
      countries: new Set(countryKeys ? countryKeys.split(",") : []),
    }),
    [teamKey, countryKeys],
  );
}

type MatchSide = { kind: string; country_code: string | null } | null;

interface MatchLike {
  /** events.source: "highlightly" for football, "highlightly-hockey" for ice hockey, "highlightly-handball" for handball, null when made by hand. */
  source?: string | null;
  home_team_id?: number | null;
  away_team_id?: number | null;
  competition?: string | null;
  home_team?: MatchSide;
  away_team?: MatchSide;
}

/** Women's national team matches: "Nations League for kvinder". Also in the user_favourite_countries migration. */
const isWomensMatch = (event: MatchLike) => !!event.competition?.endsWith("for kvinder");

/** True when one of the teams in the match is one of mine. */
export function isFavouriteMatch(event: MatchLike, mine: MyFavourites): boolean {
  if (event.home_team_id != null && mine.teamIds.has(event.home_team_id)) return true;
  if (event.away_team_id != null && mine.teamIds.has(event.away_team_id)) return true;
  // Favourite countries are picked as football teams, so Denmark's other teams don't count
  if (mine.countries.size === 0 || event.source === "highlightly-hockey" || event.source === "highlightly-handball") return false;
  const gender: TeamGender = isWomensMatch(event) ? "women" : "men";
  return [event.home_team, event.away_team].some(
    (t) => t?.kind === "national" && !!t.country_code && mine.countries.has(countryKey({ country_code: t.country_code, gender })),
  );
}
