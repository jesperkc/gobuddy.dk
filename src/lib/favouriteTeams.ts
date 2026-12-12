import type { Tables } from "database.types";
import { useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useUserProfileStore } from "@/store/userProfile";

export type TeamGender = "men" | "women";

/** A club or national team a user holds with (issue 23). */
export type FavouriteTeam = Pick<Tables<"teams">, "id" | "name" | "kind" | "color" | "country_code" | "crest_path" | "crest_hidden"> & {
  /** Computed from the competitions the team plays in (see the user_favourite_teams migration). */
  gender: TeamGender;
};

/** Columns of a team to select, `gender` being a computed column. */
export const FAVOURITE_TEAM_FIELDS = "id, name, kind, color, country_code, crest_path, crest_hidden, gender";

/** For embedding a profile's favourite teams: `profiles (..., ${FAVOURITE_TEAMS_SELECT})`. */
export const FAVOURITE_TEAMS_SELECT = `user_favourite_teams (team_id, teams (${FAVOURITE_TEAM_FIELDS}))`;

/** The interest a favourite team belongs to, by slug. Picking a team adds it. */
export function interestSlugOf(team: Pick<FavouriteTeam, "kind" | "gender">): string {
  if (team.kind === "club") return "superligaen";
  return team.gender === "women" ? "kvinde-fodboldlandsholdet" : "herre-fodboldlandsholdet";
}

export const FAVOURITE_TEAM_INTEREST_SLUGS = ["superligaen", "herre-fodboldlandsholdet", "kvinde-fodboldlandsholdet"];

/** "FC København", or "Danmark, kvinder": the men's and women's national teams have the same name. */
export function teamLabel(team: Pick<FavouriteTeam, "name" | "kind" | "gender">): string {
  if (team.kind !== "national") return team.name;
  return `${team.name}, ${team.gender === "women" ? "kvinder" : "herrer"}`;
}

/** Clubs first, then men's and women's national teams; Danmark first among those. */
export function compareTeams(a: FavouriteTeam, b: FavouriteTeam): number {
  const rank = (t: FavouriteTeam) => (t.kind === "club" ? 0 : t.gender === "men" ? 1 : 2);
  const dk = (t: FavouriteTeam) => (t.kind === "national" && t.country_code === "DK" ? 0 : 1);
  return rank(a) - rank(b) || dk(a) - dk(b) || a.name.localeCompare(b.name, "da");
}

type FavouriteRows = { team_id: number; teams: FavouriteTeam | null }[] | null | undefined;

/** The teams of an embedded user_favourite_teams list, in display order. */
export function favouriteTeamsOf(rows: FavouriteRows): FavouriteTeam[] {
  return (rows ?? []).flatMap((r) => (r.teams ? [r.teams] : [])).sort(compareTeams);
}

/** Public URL of a club's crest, or null when there is none to show. */
export function crestUrl(team: Pick<FavouriteTeam, "kind" | "crest_path" | "crest_hidden">): string | null {
  if (team.kind !== "club" || !team.crest_path || team.crest_hidden) return null;
  return supabase.storage.from("event-images").getPublicUrl(team.crest_path).data.publicUrl;
}

/** The ids of my favourite teams. */
export function useMyFavouriteTeamIds(): Set<number> {
  const rows = useUserProfileStore((s) => s.profile?.user_favourite_teams);
  const key = (rows ?? [])
    .map((r) => r.team_id)
    .sort((a, b) => a - b)
    .join(",");
  return useMemo(() => new Set(key ? key.split(",").map(Number) : []), [key]);
}

/** True when one of the teams in the match is one of mine. */
export function isFavouriteMatch(event: { home_team_id?: number | null; away_team_id?: number | null }, ids: Set<number>): boolean {
  return (event.home_team_id != null && ids.has(event.home_team_id)) || (event.away_team_id != null && ids.has(event.away_team_id));
}
