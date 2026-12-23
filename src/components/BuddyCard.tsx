import { Link } from "@tanstack/react-router";
import { BuddyPhoto } from "@/components/BuddyPhoto";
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
  const sharedInterests = buddy.interests.filter((i) =>
    sharedInterestIds.has(i.interest_id)
  );
  const relatedIds = new Set(relatedInterests.map((r) => r.interest_id));
  const otherInterests = buddy.interests.filter(
    (i) => !sharedInterestIds.has(i.interest_id) && !relatedIds.has(i.interest_id)
  );

  const sharedCount = sharedInterests.length;
  const relatedCount = relatedInterests.length;
  const place = [buddy.city, distanceKm !== null ? formatDistance(distanceKm) : null].filter(Boolean).join(" · ");
  const facts = [
    sharedCount > 0 || relatedCount > 0 ? `${sharedCount} fælles` : null,
    relatedCount > 0 ? `${relatedCount} relaterede` : null,
    hi5Sent ? "Highfive sendt" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      to="/buddy/$slug"
      params={{ slug: buddy.slug }}
      className="card-reveal group flex min-w-0 flex-col no-underline text-inherit"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <BuddyPhoto name={buddy.first_name} avatarUrl={buddy.avatar_url} className="aspect-[4/3] w-full transition-opacity group-hover:opacity-90" />

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-2xl leading-tight text-ink group-hover:underline underline-offset-4">
          {buddy.first_name || "Anonym"}
          {buddy.age ? `, ${buddy.age}` : ""}
        </h3>
        {place && <p className="text-sm text-ink-muted">{place}</p>}
      </div>
      {facts && <p className="mt-1 text-sm font-semibold text-ink">{facts}</p>}

      {(sharedCount > 0 || relatedCount > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {sharedInterests.map((interest) => (
            <InterestBadge key={interest.interest_id} name={interest.interest_da} icon={interest.icon} variant="shared" />
          ))}
          {relatedInterests.map((interest) => (
            <InterestBadge key={interest.interest_id} name={interest.interest_da} icon={interest.icon} variant="related" />
          ))}
          {otherInterests.map((interest) => (
            <InterestBadge key={interest.interest_id} name={interest.interest_da} icon={interest.icon} variant="other" />
          ))}
        </div>
      )}
    </Link>
  );
}
