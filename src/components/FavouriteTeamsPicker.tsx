import { useEffect, useState } from "react";
import { Toggle } from "@/components/ui/toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { TeamCrest } from "@/components/TeamCrest";
import type { FavouriteTeam } from "@/lib/favouriteTeams";
import { supabase } from "@/lib/supabase";

interface FavouriteTeamsPickerProps {
  selected: Set<number>;
  onToggle: (teamId: number) => void;
}

/** "Mine hold": the Superliga clubs as toggles with their crests. Any number can be picked. */
export function FavouriteTeamsPicker({ selected, onToggle }: FavouriteTeamsPickerProps) {
  const [teams, setTeams] = useState<FavouriteTeam[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stale = false;
    supabase.rpc("favourite_team_options").then(({ data, error }) => {
      if (stale) return;
      if (error) {
        console.error("Error loading teams:", error);
        setFailed(true);
      }
      setTeams(data ?? []);
    });
    return () => {
      stale = true;
    };
  }, []);

  if (!teams) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-11 rounded-md" />
        ))}
      </div>
    );
  }
  if (failed) return <p className="text-sm text-red-600">Kunne ikke hente holdene. Prøv igen senere.</p>;
  if (teams.length === 0) return <p className="text-sm text-gray-500">Der er ingen hold at vælge imellem endnu.</p>;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {teams.map((team) => (
        <Toggle
          key={team.id}
          variant="blue"
          size="lg"
          className="h-11 justify-start gap-2.5 px-3"
          pressed={selected.has(team.id)}
          onPressedChange={() => onToggle(team.id)}
        >
          <TeamCrest team={team} className="size-7" />
          <span className="truncate">{team.name}</span>
        </Toggle>
      ))}
    </div>
  );
}
