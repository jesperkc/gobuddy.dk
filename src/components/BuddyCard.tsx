import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { activityColour } from "@/components/ActivityTile";
import { BuddyPhoto } from "@/components/BuddyPhoto";
import { formatDistance } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { InterestIcon } from "@/components/InterestIcon";
import { ProposalDialog } from "@/components/ProposalDialog";
import { Button } from "@/components/ui/button";
import { requireVerifiedEmail } from "@/store/emailVerification";

/** More than this and the card is all icons. */
const MAX_SHARED = 4;

export interface BuddyProfile {
  profile_id: string;
  slug: string;
  first_name: string | null;
  age: number | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  avatar_url?: string | null;
  created_at?: string | null;
  bio?: string | null;
  interests: {
    interest_id: string;
    /** Their own words about it. */
    description?: string | null;
    interest_da: string;
    icon: string;
    category?: string | null;
  }[];
}

export interface RawBuddyRow {
  profile_id: string;
  slug: string;
  first_name: string | null;
  age: number | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  avatar_url?: string | null;
  created_at?: string | null;
  bio?: string | null;
  user_interests: Array<{
    interest_id: string;
    description?: string | null;
    is_non_interest: boolean;
    interests: {
      interest_da: string;
      interest_en: string;
      icon: string;
      category: string | null;
    } | null;
  }>;
}

export function mapBuddyRow(row: RawBuddyRow): BuddyProfile {
  return {
    profile_id: row.profile_id,
    slug: row.slug,
    first_name: row.first_name,
    age: row.age,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    avatar_url: row.avatar_url,
    created_at: row.created_at,
    bio: row.bio,
    interests: (row.user_interests || [])
      .filter((ui) => ui.interests && !ui.is_non_interest)
      .map((ui) => ({
        interest_id: ui.interest_id,
        description: ui.description,
        interest_da: ui.interests!.interest_da,
        icon: ui.interests!.icon,
        category: ui.interests!.category,
      })),
  };
}

export interface RelatedInterestInfo {
  interest_id: string;
  interest_da: string;
  icon: string;
}

interface BuddyCardProps {
  buddy: BuddyProfile;
  sharedInterestIds: Set<string>;
  relatedInterests?: RelatedInterestInfo[];
  distanceKm: number | null;
  hi5Sent?: boolean;
  index?: number;
}

/** "gravel, svømning og 3 andre" */
function listNames(names: string[], max = 3): string {
  const shown = names.slice(0, names.length === max + 1 ? max + 1 : max).map((n) => n.toLowerCase());
  const rest = names.length - shown.length;
  const last = rest > 0 ? `${rest} andre` : shown.pop();
  return shown.length > 0 ? `${shown.join(", ")} og ${last}` : (last ?? "");
}

/** A person in a list: what we share in the activity colours, a line in their own words, and a way to suggest a trip. */
export function BuddyCard({ buddy, sharedInterestIds, relatedInterests = [], distanceKm, hi5Sent, index = 0 }: BuddyCardProps) {
  const [proposing, setProposing] = useState(false);
  const shared = buddy.interests.filter((i) => sharedInterestIds.has(i.interest_id));
  // The ones close to mine first
  const relatedIds = new Set(relatedInterests.map((r) => r.interest_id));
  const others = buddy.interests
    .filter((i) => !sharedInterestIds.has(i.interest_id))
    .sort((a, b) => Number(relatedIds.has(b.interest_id)) - Number(relatedIds.has(a.interest_id)));
  const quote = shared.find((i) => i.description?.trim())?.description?.trim() || buddy.bio?.trim();
  const place = [buddy.city, distanceKm !== null ? `${formatDistance(distanceKm)} fra dig` : null].filter(Boolean).join(", ");

  return (
    // The name link covers the whole card, so the button can sit on top of it
    <article className="card-reveal group relative flex min-w-0 flex-col" style={{ animationDelay: `${index * 60}ms` }}>
      <BuddyPhoto name={buddy.first_name} avatarUrl={buddy.avatar_url} className="aspect-square w-full transition-opacity group-hover:opacity-90" />

      <h3 className="mt-4 text-2xl leading-tight text-ink underline-offset-4 group-hover:underline sm:text-3xl">
        <Link to="/buddy/$slug" params={{ slug: buddy.slug }} className="text-ink no-underline after:absolute after:inset-0 hover:text-ink">
          {buddy.first_name || "Anonym"}
          {buddy.age ? `, ${buddy.age}` : ""}
        </Link>
      </h3>
      {place && <p className="text-ink-muted">{place}</p>}

      <div className="mt-4 flex flex-1 flex-col gap-4 border-t border-ink pt-3">
        {shared.length > 0 && (
          <div>
            <p className="text-[15px] text-ink-muted">Det har I til fælles</p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
              {shared.slice(0, MAX_SHARED).map((i) => (
                <li key={i.interest_id} className="flex min-w-0 items-center gap-2.5 font-semibold text-ink">
                  <span aria-hidden="true" className={cn("flex size-10 shrink-0 items-center justify-center", activityColour(i.icon))}>
                    <InterestIcon icon={i.icon} size={26} />
                  </span>
                  {i.interest_da}
                </li>
              ))}
            </ul>
            {shared.length > MAX_SHARED && <p className="mt-2 text-[15px] text-ink-muted">og {shared.length - MAX_SHARED} mere</p>}
          </div>
        )}
        {quote && <p className="line-clamp-2 break-words text-ink">”{quote}”</p>}
        {others.length > 0 && (
          <p className="text-[15px] text-ink-muted">
            {shared.length > 0 ? "Også" : "Kan lide"} {listNames(others.map((i) => i.interest_da))}
          </p>
        )}
        <div className="relative z-10 mt-auto w-fit">
          {hi5Sent ? (
            <p className="flex h-11 items-center gap-2 font-semibold text-ink">
              <Check className="size-4.5" aria-hidden="true" />
              Highfive sendt
            </p>
          ) : (
            <Button className="max-sm:px-4" onClick={() => requireVerifiedEmail() && setProposing(true)}>
              Foreslå en tur
              <span className="sr-only"> med {buddy.first_name || "denne buddy"}</span>
            </Button>
          )}
        </div>
      </div>
      {proposing && <ProposalDialog open onOpenChange={setProposing} buddyId={buddy.profile_id} buddyName={buddy.first_name} />}
    </article>
  );
}
