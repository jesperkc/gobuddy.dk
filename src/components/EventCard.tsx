import { type EventWithDetails, isOfficial } from "@/store/events";
import { MeetupRow } from "@/components/MeetupRow";
import { OfficialEventCard } from "@/components/OfficialEventCard";

interface EventCardProps {
  event: EventWithDetails;
  distanceKm: number | null;
  index?: number;
  /** Title of the official event this activity is arranged around. */
  parentTitle?: string;
}

/** A big event as a card with a picture, or an activity made by a buddy as a row. */
export function EventCard({ event, distanceKm, index = 0, parentTitle }: EventCardProps) {
  if (isOfficial(event)) return <OfficialEventCard event={event} distanceKm={distanceKm} index={index} />;
  return <MeetupRow event={event} distanceKm={distanceKm} index={index} parentTitle={parentTitle} />;
}
