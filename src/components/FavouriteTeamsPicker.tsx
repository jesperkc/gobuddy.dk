import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { CountryFlag, TeamCrest } from "@/components/TeamCrest";
import { allCountries, countryName } from "@/lib/countries";
import {
  countryKey,
  DENMARK,
  FAVOURITE_TEAM_FIELDS,
  type FavouriteCountry,
  type FavouriteTeam,
  type TeamGender,
} from "@/lib/favouriteTeams";
import { supabase } from "@/lib/supabase";

interface FavouriteTeamsPickerProps {
  selectedTeams: Set<number>;
  onToggleTeam: (team: FavouriteTeam) => void;
  /** By countryKey. */
  selectedCountries: Set<string>;
  onToggleCountry: (country: FavouriteCountry) => void;
}

const toggleClass = "h-11 justify-start gap-2.5 px-3";

/** "Mine hold": Superliga clubs, and men's and women's national teams of any country. Any number can be picked. */
export function FavouriteTeamsPicker({ selectedTeams, onToggleTeam, selectedCountries, onToggleCountry }: FavouriteTeamsPickerProps) {
  return (
    <div className="space-y-6">
      <ClubsGroup selected={selectedTeams} onToggle={onToggleTeam} />
      <CountriesGroup title="Herrelandshold" gender="men" selected={selectedCountries} onToggle={onToggleCountry} />
      <CountriesGroup title="Kvindelandshold" gender="women" selected={selectedCountries} onToggle={onToggleCountry} />
    </div>
  );
}

function ClubsGroup({ selected, onToggle }: { selected: Set<number>; onToggle: (team: FavouriteTeam) => void }) {
  const [teams, setTeams] = useState<FavouriteTeam[] | null>(null);
  const [failed, setFailed] = useState(false);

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
        setTeams((data ?? []) as FavouriteTeam[]);
      });
    return () => {
      stale = true;
    };
  }, []);

  return (
    <div>
      <h3 className="mb-2 text-base font-semibold text-gray-700">Superligaen</h3>
      {!teams ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-11 rounded-md" />
          ))}
        </div>
      ) : failed ? (
        <p className="text-sm text-red-600">Kunne ikke hente holdene. Prøv igen senere.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {teams.map((team) => (
            <Toggle
              key={team.id}
              variant="blue"
              size="lg"
              className={toggleClass}
              pressed={selected.has(team.id)}
              onPressedChange={() => onToggle(team)}
            >
              <TeamCrest team={team} className="size-7" />
              <span className="truncate">{team.name}</span>
            </Toggle>
          ))}
        </div>
      )}
    </div>
  );
}

interface CountriesGroupProps {
  title: string;
  gender: TeamGender;
  selected: Set<string>;
  onToggle: (country: FavouriteCountry) => void;
}

/** Danmark and the countries already picked as toggles. "Tilføj et andet land" adds any other. */
function CountriesGroup({ title, gender, selected, onToggle }: CountriesGroupProps) {
  // Countries picked here, kept on screen when unpicked again
  const [added, setAdded] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const picked = allCountries()
      .filter((c) => c.code !== DENMARK && (selected.has(countryKey({ country_code: c.code, gender })) || added.includes(c.code)))
      .map((c) => c.code);
    return [DENMARK, ...picked];
  }, [selected, added, gender]);

  const q = query.trim().toLocaleLowerCase("da");
  const choices = allCountries().filter((c) => !shown.includes(c.code) && (!q || c.name.toLocaleLowerCase("da").includes(q)));

  const pick = (code: string) => {
    setAdded((prev) => [...prev, code]);
    onToggle({ country_code: code, gender });
    setOpen(false);
    setQuery("");
  };

  return (
    <div>
      <h3 className="mb-2 text-base font-semibold text-gray-700">{title}</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {shown.map((code) => (
          <Toggle
            key={code}
            variant="blue"
            size="lg"
            className={toggleClass}
            pressed={selected.has(countryKey({ country_code: code, gender }))}
            onPressedChange={() => onToggle({ country_code: code, gender })}
          >
            <CountryFlag code={code} className="size-7" />
            <span className="truncate">{countryName(code)}</span>
          </Toggle>
        ))}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="h-11 justify-start gap-2 px-3 text-gray-600">
              <Plus className="h-4 w-4" />
              Tilføj et andet land
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-0">
            <div className="relative border-b border-gray-100 p-2">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Søg efter land"
                aria-label={`Søg efter land til ${title.toLowerCase()}`}
                className="pl-8"
              />
            </div>
            <ul className="max-h-72 overflow-y-auto p-1">
              {choices.length === 0 ? (
                <li className="px-3 py-2 text-sm text-gray-500">Intet land passer til søgningen</li>
              ) : (
                choices.map((c) => (
                  <li key={c.code}>
                    <Button variant="ghost" onClick={() => pick(c.code)} className="w-full justify-start gap-2 px-3 font-normal">
                      <CountryFlag code={c.code} className="size-5" />
                      {c.name}
                    </Button>
                  </li>
                ))
              )}
            </ul>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
