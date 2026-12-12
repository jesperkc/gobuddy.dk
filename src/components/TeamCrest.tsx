import { Heart } from "lucide-react";
import { crestUrl, type FavouriteTeam } from "@/lib/favouriteTeams";
import { cn } from "@/lib/utils";

/** A club's crest. Without one: a round badge in the club's colour with its initials. */
export function TeamCrest({ team, className }: { team: FavouriteTeam; className?: string }) {
  const url = crestUrl(team);
  if (url) return <img src={url} alt="" className={cn("size-6 object-contain", className)} loading="lazy" />;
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

/** A favourite team on a profile: crest and name, green when the viewer holds with it too. */
export function TeamBadge({ team, shared = false }: { team: FavouriteTeam; shared?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-base font-medium",
        shared ? "bg-green-50 text-green-700 ring-1 ring-green-200" : "bg-blue-50 text-blue-700 border border-blue-200",
      )}
    >
      <TeamCrest team={team} />
      {team.name}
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
