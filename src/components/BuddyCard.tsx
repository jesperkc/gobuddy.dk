import { MapPin, Users, Hand } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistance } from "@/lib/geo";
import { InterestBadge } from "@/components/InterestBadge";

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
  interests: {
    interest_id: string;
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
  user_interests: Array<{
    interest_id: string;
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
    interests: (row.user_interests || [])
      .filter((ui) => ui.interests && !ui.is_non_interest)
      .map((ui) => ({
        interest_id: ui.interest_id,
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

export function BuddyCard({ buddy, sharedInterestIds, relatedInterests = [], distanceKm, hi5Sent, index = 0 }: BuddyCardProps) {
  const initials = buddy.first_name
    ? buddy.first_name.slice(0, 2).toUpperCase()
    : "?";

  const sharedInterests = buddy.interests.filter((i) =>
    sharedInterestIds.has(i.interest_id)
  );
  const relatedIds = new Set(relatedInterests.map((r) => r.interest_id));
  const otherInterests = buddy.interests.filter(
    (i) => !sharedInterestIds.has(i.interest_id) && !relatedIds.has(i.interest_id)
  );

  const sharedCount = sharedInterests.length;
  const relatedCount = relatedInterests.length;

  return (
    <Link
      to="/buddy/$slug"
      params={{ slug: buddy.slug }}
      className="card-reveal group flex flex-col border-t border-ink pt-4 no-underline text-inherit"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-center gap-3">
      {/* Avatar */}
      <div className="relative shrink-0">
        <Avatar className="h-14 w-14 text-base">
          {buddy.avatar_url && (
            <AvatarImage src={buddy.avatar_url} alt={buddy.first_name || ""} />
          )}
          <AvatarFallback className="">
            {initials}
          </AvatarFallback>
        </Avatar>
        {hi5Sent && (
          <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-shelduck text-rifle flex items-center justify-center ring-2 ring-white">
            <Hand className="w-3 h-3 -rotate-12" />
          </div>
        )}
      </div>

      <div className="min-w-0">
      {/* Name + age */}
      <h3 className="text-xl leading-tight group-hover:underline underline-offset-4">
        {buddy.first_name || "Anonym"}
        {buddy.age && (
          <span className="text-ink-muted text-sm font-normal ml-1">{buddy.age}</span>
        )}
      </h3>

      {/* Location + distance */}
      <div className="flex items-center gap-2 mt-1 text-xs text-ink-muted">
        {buddy.city && (
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {buddy.city}
          </span>
        )}
        {distanceKm !== null && (
          <span>{formatDistance(distanceKm)}</span>
        )}
      </div>
      </div>
      </div>

      {/* Shared interests */}
      {(sharedCount > 0 || relatedCount > 0) && (
        <div className="mt-3">
          <p className="text-xs text-ink-muted mb-1.5 flex items-center gap-1">
            <Users className="w-3 h-3" />
            {sharedCount} fælles
            {relatedCount > 0 && (
              <span className="ml-1">· {relatedCount} relaterede</span>
            )}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sharedInterests.map((interest) => (
              <InterestBadge
                key={interest.interest_id}
                name={interest.interest_da}
                icon={interest.icon}
                variant="shared"
              />
            ))}
            {relatedInterests.map((interest) => (
              <InterestBadge key={interest.interest_id} name={interest.interest_da} icon={interest.icon} variant="related" />
            ))}
            {otherInterests.map((interest) => (
              <InterestBadge key={interest.interest_id} name={interest.interest_da} icon={interest.icon} />
            ))}
          </div>
        </div>
      )}
    </Link>
  );
}
