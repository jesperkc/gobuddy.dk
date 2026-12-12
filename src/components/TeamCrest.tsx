import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { crestUrl, type FavouriteTeam, teamLabel } from "@/lib/favouriteTeams";
import { cn } from "@/lib/utils";

/** A national team's flag URL. undefined while loading, null when we have none. */
function useFlagUrl(countryCode: string | null): string | null | undefined {
  const [flag, setFlag] = useState<{ code: string; url: string | null }>();
  useEffect(() => {
    if (!countryCode) return;
    let stale = false;
    // A list of some 270 files, so loaded on demand
    import("@/lib/flags")
      .then(({ flagUrl }) => flagUrl(countryCode))
      .catch(() => null)
      .then((url) => {
        if (!stale) setFlag({ code: countryCode, url });
      });
    return () => {
      stale = true;
    };
  }, [countryCode]);
  if (!countryCode) return null;
  return flag?.code === countryCode ? flag.url : undefined;
}

/** A club's crest or a national team's flag. Without either: a round badge in the team's colour with its initials. */
export function TeamCrest({ team, className }: { team: FavouriteTeam; className?: string }) {
  const flag = useFlagUrl(team.kind === "national" ? team.country_code : null);
  const crest = crestUrl(team);

  if (crest) return <img src={crest} alt="" className={cn("size-6 object-contain", className)} loading="lazy" />;
  if (flag) {
    return (
      <span className={cn("inline-flex size-6 items-center justify-center", className)}>
        <img src={flag} alt="" className="aspect-[4/3] w-full rounded-sm object-cover ring-1 ring-black/10" />
      </span>
    );
  }
  if (flag === undefined) return <span className={cn("inline-block size-6", className)} />;

  const initials = team.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex size-6 items-center justify-center rounded-full bg-gray-200 text-[0.6rem] font-bold text-gray-700", className)}
      // The club's own colour, from the teams table. No Tailwind class can hold it.
      style={team.color ? { backgroundColor: team.color, color: "white", textShadow: "0 0 2px rgb(0 0 0 / 0.6)" } : undefined}
    >
      {initials}
    </span>
  );
}

/** A favourite team on a profile: crest or flag and name, green when the viewer holds with it too. */
export function TeamBadge({ team, shared = false }: { team: FavouriteTeam; shared?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-base font-medium",
        shared ? "bg-green-50 text-green-700 ring-1 ring-green-200" : "bg-blue-50 text-blue-700 border border-blue-200",
      )}
    >
      <TeamCrest team={team} />
      {teamLabel(team)}
    </span>
  );
}

/** Marks a match where one of the teams is one of mine. */
export function MyTeamBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-green-500 px-2.5 py-1 text-xs font-medium text-white", className)}>
      <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      Dit hold
    </span>
  );
}
