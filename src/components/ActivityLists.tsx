import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Frown, Plus } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { NEARBY_RADIUS_KM } from "@/lib/geo";
import type { Activities } from "@/lib/useActivities";
import type { EventWithDetails } from "@/store/events";

/** How many of each kind the landing page shows. */
const PREVIEW_MEETUPS = 4;
const PREVIEW_OFFICIAL = 3;

function OfficialEventGrid({ events, getDistance }: { events: EventWithDetails[]; getDistance: Activities["getDistance"] }) {
  if (events.length === 0) {
    return <p className="text-gray-500">Der er ingen officielle begivenheder inden for {NEARBY_RADIUS_KM} km, der passer til dine interesser, lige nu.</p>;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event, i) => (
        <EventCard key={event.event_id} event={event} distanceKm={getDistance(event)} index={i} />
      ))}
    </div>
  );
}

/** Big official events: the ones for me, with a button to show all of them. */
export function OfficialEventsSection({ activities: { official, myOfficial, getDistance } }: { activities: Activities }) {
  const [showAll, setShowAll] = useState(false);

  return (
    <section>
      <SectionHeader title={showAll ? "Alle officielle begivenheder" : "Officielle begivenheder for dig"} />
      <OfficialEventGrid events={showAll ? official : myOfficial} getDistance={getDistance} />
      {myOfficial.length < official.length && (
        <Button variant="outline" className="mt-4" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Vis kun dem for mig" : `Vis alle (${official.length})`}
        </Button>
      )}
    </section>
  );
}

/** The next few big events for me, with a link to the rest. */
export function OfficialEventsPreview({ activities: { myOfficial, getDistance } }: { activities: Activities }) {
  return (
    <section>
      <SectionHeader title="Officielle begivenheder for dig" to="/activities/official" />
      <OfficialEventGrid events={myOfficial.slice(0, PREVIEW_OFFICIAL)} getDistance={getDistance} />
    </section>
  );
}

/** Activities made by buddies. */
export function MeetupGrid({ activities: { official, meetups, getDistance }, events = meetups }: { activities: Activities; events?: EventWithDetails[] }) {
  const titleById = new Map(official.map((e) => [e.event_id, e.title]));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {events.map((event, i) => (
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

/** The buddy activities closest to me, with a link to the rest. */
export function MeetupsPreview({ activities }: { activities: Activities }) {
  const { meetups, getDistance } = activities;
  // Without a position every distance is 0, which keeps the newest first.
  const nearest = [...meetups].sort((a, b) => (getDistance(a) ?? 0) - (getDistance(b) ?? 0)).slice(0, PREVIEW_MEETUPS);

  return (
    <section>
      <SectionHeader title="Aktiviteter fra buddies" to="/activities/buddies" />
      {nearest.length > 0 ? (
        <MeetupGrid activities={activities} events={nearest} />
      ) : (
        <p className="text-gray-500">Ingen aktiviteter fra buddies endnu. Vær den første til at oprette en!</p>
      )}
    </section>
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
