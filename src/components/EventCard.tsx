import { Link } from "@tanstack/react-router";
import { MapPin, Ticket, Users } from "lucide-react";
import { type EventWithDetails, formatEventDate, isOfficial } from "@/store/events";
import { OfficialEventCard } from "@/components/OfficialEventCard";
import { formatDistance } from "@/lib/geo";
import { ActivityTile } from "@/components/ActivityTile";
import { InterestBadge } from "@/components/InterestBadge";

interface EventCardProps {
  event: EventWithDetails;
  distanceKm: number | null;
  index?: number;
  /** Title of the official event this activity is arranged around. */
  parentTitle?: string;
}

export function EventCard({ event, distanceKm, index = 0, parentTitle }: EventCardProps) {
  if (isOfficial(event)) return <OfficialEventCard event={event} distanceKm={distanceKm} index={index} />;

  const participantCount = event.event_participants.length;
  const interests = event.event_interests.map((ei) => ei.interests);

  return (
    <Link
      to="/activities/$slug"
      params={{ slug: event.slug }}
      className="card-reveal group block border-t border-ink pt-4 no-underline text-inherit"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="mb-3 flex items-center gap-4">
        <ActivityTile icon={interests[0]?.icon} />
        <div className="min-w-0">
          <p className="font-serif text-lg leading-tight text-ink-muted first-letter:uppercase">{formatEventDate(event)}</p>
          <h3 className="text-2xl leading-tight text-ink group-hover:underline underline-offset-4">{event.title}</h3>
        </div>
      </div>
      {parentTitle && (
        <p className="flex items-center gap-1.5 text-sm text-ink mb-2">
          <Ticket className="h-4 w-4 shrink-0" />
          Til {parentTitle}
        </p>
      )}

      <div className="flex flex-col gap-1.5 text-sm text-ink-muted mb-3">
        <span className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4 shrink-0" />
          {event.place_name.split(",")[0].trim()}
          {distanceKm != null && (
            <span className="text-ink-muted">· {formatDistance(distanceKm)}</span>
          )}
        </span>
        <span className="flex items-center gap-1.5">
          <Users className="h-4 w-4 shrink-0" />
          {participantCount} deltager{participantCount !== 1 ? "e" : ""}
          {event.max_participants && ` / ${event.max_participants}`}
        </span>
      </div>

      {interests.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {interests.map((interest) => (
            <InterestBadge
              key={interest.interest_id}
              name={interest.interest_da}
              icon={interest.icon}
            />
          ))}
        </div>
      )}

      {event.creator && (
        <p className="text-xs text-ink-muted mt-3">
          Oprettet af {event.creator.first_name ?? "Ukendt"}
        </p>
      )}
    </Link>
  );
}
