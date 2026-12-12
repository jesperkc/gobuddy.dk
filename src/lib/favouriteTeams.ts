import type { Tables } from "database.types";
import { useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useUserProfileStore } from "@/store/userProfile";

/** A club a user holds with (issue 23). */
export type FavouriteTeam = Pick<Tables<"teams">, "id" | "name" | "kind" | "color" | "crest_path" | "crest_hidden">;

/** For embedding a profile's favourite teams: `profiles (..., ${FAVOURITE_TEAMS_SELECT})`. */
export const FAVOURITE_TEAMS_SELECT = "user_favourite_teams (team_id, teams (id, name, kind, color, crest_path, crest_hidden))";

/** The slug of the interest a favourite team belongs to. Picking a team adds it. */
export const SUPERLIGA_INTEREST_SLUG = "superligaen";

type FavouriteRows = { team_id: number; teams: FavouriteTeam | null }[] | null | undefined;

/** The teams of an embedded user_favourite_teams list, by name. */
export function favouriteTeamsOf(rows: FavouriteRows): FavouriteTeam[] {
  return (rows ?? [])
    .flatMap((r) => (r.teams ? [r.teams] : []))
    .sort((a, b) => a.name.localeCompare(b.name, "da"));
}

/** Public URL of a club's crest, or null when there is none to show. */
export function crestUrl(team: Pick<FavouriteTeam, "crest_path" | "crest_hidden">): string | null {
  if (!team.crest_path || team.crest_hidden) return null;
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
