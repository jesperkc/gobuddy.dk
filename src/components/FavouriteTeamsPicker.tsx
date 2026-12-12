import { useEffect, useState } from "react";
import { Toggle } from "@/components/ui/toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TeamCrest } from "@/components/TeamCrest";
import { compareTeams, FAVOURITE_TEAM_FIELDS, type FavouriteTeam } from "@/lib/favouriteTeams";
import { supabase } from "@/lib/supabase";

interface FavouriteTeamsPickerProps {
  selected: Set<number>;
  onToggle: (team: FavouriteTeam) => void;
}

const GROUPS: { title: string; national: boolean; test: (t: FavouriteTeam) => boolean }[] = [
  { title: "Superligaen", national: false, test: (t) => t.kind === "club" },
  { title: "Herrelandshold", national: true, test: (t) => t.kind === "national" && t.gender === "men" },
  { title: "Kvindelandshold", national: true, test: (t) => t.kind === "national" && t.gender === "women" },
];

const isDenmark = (t: FavouriteTeam) => t.country_code === "DK";

/**
 * "Mine hold": Superliga clubs and national teams as toggles with crests and flags. Any number can be picked.
 * Of the national teams only Danmark is shown, plus those already picked; "Tilføj et andet land" adds others.
 */
export function FavouriteTeamsPicker({ selected, onToggle }: FavouriteTeamsPickerProps) {
  const [teams, setTeams] = useState<FavouriteTeam[] | null>(null);
  const [failed, setFailed] = useState(false);
  // Other countries picked here, kept on screen when unpicked again
  const [added, setAdded] = useState<Set<number>>(new Set());

  useEffect(() => {
    let stale = false;
    supabase
      .rpc("favourite_team_options")
      .select(FAVOURITE_TEAM_FIELDS)
      .then(({ data, error }) => {
        if (stale) return;
        if (error) {
          console.error("Error loading teams:", error);
          setFailed(true);
        }
        setTeams(((data ?? []) as unknown as FavouriteTeam[]).sort(compareTeams));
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
    <div className="space-y-6">
      {GROUPS.map(({ title, national, test }) => {
        const all = teams.filter(test);
        const group = national ? all.filter((t) => isDenmark(t) || selected.has(t.id) || added.has(t.id)) : all;
        const others = national ? all.filter((t) => !group.includes(t)) : [];
        if (all.length === 0) return null;
        return (
          <div key={title}>
            <h3 className="mb-2 text-base font-semibold text-gray-700">{title}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {group.map((team) => (
                <Toggle
                  key={team.id}
                  variant="blue"
                  size="lg"
                  className="h-11 justify-start gap-2.5 px-3"
                  pressed={selected.has(team.id)}
                  onPressedChange={() => onToggle(team)}
                >
                  <TeamCrest team={team} className="size-7" />
                  <span className="truncate">{team.name}</span>
                </Toggle>
              ))}
            </div>
            {others.length > 0 && (
              <Select
                // Reset after each pick, so the same placeholder shows again
                value=""
                onValueChange={(id) => {
                  const team = others.find((t) => String(t.id) === id);
                  if (!team) return;
                  setAdded((prev) => new Set(prev).add(team.id));
                  onToggle(team);
                }}
              >
                <SelectTrigger className="mt-2 w-full sm:w-64" aria-label={`Tilføj et andet land til ${title.toLowerCase()}`}>
                  <SelectValue placeholder="Tilføj et andet land" />
                </SelectTrigger>
                <SelectContent>
                  {others.map((team) => (
                    <SelectItem key={team.id} value={String(team.id)}>
                      <span className="flex items-center gap-2">
                        <TeamCrest team={team} className="size-5" />
                        {team.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        );
      })}
    </div>
  );
}
