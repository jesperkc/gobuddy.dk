import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Frown, Plus } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { NEARBY_RADIUS_KM } from "@/lib/geo";
import type { Activities } from "@/lib/useActivities";

/** Big official events: the ones for me, with a button to show all of them. */
export function OfficialEventsSection({
  activities: { official, myOfficial, getDistance },
  linkToPage = false,
}: {
  activities: Activities;
  /** Link the heading to /activities/official. */
  linkToPage?: boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? official : myOfficial;

  return (
    <section className="pb-4">
      <SectionHeader
        title={showAll ? "Alle store begivenheder" : "Store begivenheder for dig"}
        to={linkToPage ? "/activities/official" : undefined}
      />
      {visible.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((event, i) => (
            <EventCard key={event.event_id} event={event} distanceKm={getDistance(event)} index={i} />
          ))}
        </div>
      ) : (
        <p className="text-gray-500">Der er ingen store begivenheder inden for {NEARBY_RADIUS_KM} km, der passer til dine interesser, lige nu.</p>
      )}
      {myOfficial.length < official.length && (
        <Button variant="outline" className="mt-4" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Vis kun dem for mig" : `Vis alle (${official.length})`}
        </Button>
      )}
    </section>
  );
}

/** Activities made by buddies. */
export function MeetupGrid({ activities: { official, meetups, getDistance } }: { activities: Activities }) {
  const titleById = new Map(official.map((e) => [e.event_id, e.title]));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {meetups.map((event, i) => (
        <EventCard
          key={event.event_id}
          event={event}
          distanceKm={getDistance(event)}
          index={i}
          parentTitle={event.parent_event_id ? titleById.get(event.parent_event_id) : undefined}
        />
      ))}
    </div>
  );
}

export function ActivitiesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-48 rounded-2xl" />
      ))}
    </div>
  );
}

export function ActivitiesEmpty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="text-center py-16 text-gray-400">
      <Frown className="h-12 w-12 mx-auto mb-3 opacity-50" />
      <p className="text-lg font-medium">{title}</p>
      <p className="text-sm mt-1">{hint}</p>
    </div>
  );
}

export function CreateActivityButton() {
  return (
    <Link to="/activities/opret">
      <Button>
        <Plus className="h-4 w-4 mr-1.5" />
        Opret
      </Button>
    </Link>
  );
}

export function AllActivitiesLink() {
  return (
    <Link to="/activities" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
      <ArrowLeft className="h-4 w-4" />
      Alle aktiviteter
    </Link>
  );
}
