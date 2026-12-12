import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { countryLabel, crestUrl, type FavouriteCountry, type FavouriteTeam } from "@/lib/favouriteTeams";
import { cn } from "@/lib/utils";

/** A country's flag URL. undefined while loading, null when we have none. */
function useFlagUrl(countryCode: string): string | null | undefined {
  const [flag, setFlag] = useState<{ code: string; url: string | null }>();
  useEffect(() => {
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
  return flag?.code === countryCode ? flag.url : undefined;
}

/** A country's flag, in a square box the size of a crest. */
export function CountryFlag({ code, className }: { code: string; className?: string }) {
  const flag = useFlagUrl(code);
  return (
    <span className={cn("inline-flex size-6 shrink-0 items-center justify-center", className)}>
      {flag && <img src={flag} alt="" className="aspect-[4/3] w-full rounded-sm object-cover ring-1 ring-black/10" />}
    </span>
  );
}

/** A club's crest. Without one: a round badge in the club's colour with its initials. */
export function TeamCrest({ team, className }: { team: FavouriteTeam; className?: string }) {
  const crest = crestUrl(team);
  if (crest) return <img src={crest} alt="" className={cn("size-6 shrink-0 object-contain", className)} loading="lazy" />;

  const initials = team.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[0.6rem] font-bold text-gray-700", className)}
      // The club's own colour, from the teams table. No Tailwind class can hold it.
      style={team.color ? { backgroundColor: team.color, color: "white", textShadow: "0 0 2px rgb(0 0 0 / 0.6)" } : undefined}
    >
      {initials}
    </span>
  );
}

function FavouriteBadge({ shared, children }: { shared: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-base font-medium",
        shared ? "bg-green-50 text-green-700 ring-1 ring-green-200" : "bg-blue-50 text-blue-700 border border-blue-200",
      )}
    >
      {children}
    </span>
  );
}

/** A favourite club on a profile, green when the viewer holds with it too. */
export function TeamBadge({ team, shared = false }: { team: FavouriteTeam; shared?: boolean }) {
  return (
    <FavouriteBadge shared={shared}>
      <TeamCrest team={team} />
      {team.name}
    </FavouriteBadge>
  );
}

/** A favourite national team on a profile, green when the viewer holds with it too. */
export function CountryBadge({ country, shared = false }: { country: FavouriteCountry; shared?: boolean }) {
  return (
    <FavouriteBadge shared={shared}>
      <CountryFlag code={country.country_code} />
      {countryLabel(country)}
    </FavouriteBadge>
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
