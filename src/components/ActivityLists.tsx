import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Frown, Plus, Ticket } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { NEARBY_RADIUS_KM } from "@/lib/geo";
import type { Activities, MeetupGroup } from "@/lib/useActivities";
import { type EventWithDetails, formatEventDate } from "@/store/events";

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

/** Activities made by buddies. "Til <event>" shows which official event one is for, unless they sit under it already. */
export function MeetupGrid({
  activities: { meetups, getDistance, parentOf },
  events = meetups,
  showParent = true,
}: {
  activities: Activities;
  events?: EventWithDetails[];
  showParent?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {events.map((event, i) => (
        <EventCard
          key={event.event_id}
          event={event}
          distanceKm={getDistance(event)}
          index={i}
          parentTitle={showParent ? parentOf(event)?.title : undefined}
        />
      ))}
    </div>
  );
}

/** Buddy activities arranged around an official event, each under a link to that event. */
export function MeetupGroups({ activities, groups }: { activities: Activities; groups: MeetupGroup[] }) {
  return (
    <section aria-labelledby="meetup-groups-title">
      <SectionHeader id="meetup-groups-title" title="Følges til officielle begivenheder" />
      <div className="space-y-8">
        {groups.map(({ parent, meetups }) => (
          <div key={parent.event_id}>
            <Link
              to="/activities/$slug"
              params={{ slug: parent.slug }}
              className="mb-3 flex items-start gap-2 no-underline text-inherit group"
            >
              <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <span>
                <span className="font-medium text-gray-900 group-hover:underline">{parent.title}</span>
                <span className="block text-sm capitalize text-gray-500">{formatEventDate(parent)}</span>
              </span>
            </Link>
            <MeetupGrid activities={activities} events={meetups} showParent={false} />
          </div>
        ))}
      </div>
    </section>
  );
}

export type MeetupFilter = "mine" | "alle" | undefined;

const FILTERS: { value: MeetupFilter; label: string }[] = [
  { value: undefined, label: "For dig" },
  { value: "mine", label: "Mine" },
  { value: "alle", label: "Alle" },
];

/** One tap between the ones for me, the ones I made or joined, and everything. */
export function MeetupFilterChips({ value, onChange }: { value: MeetupFilter; onChange: (v: MeetupFilter) => void }) {
  return (
    <div role="group" aria-label="Vis aktiviteter" className="flex flex-wrap gap-2">
      {FILTERS.map((f) => (
        <Toggle
          key={f.label}
          variant="blue"
          pressed={value === f.value}
          onPressedChange={() => onChange(f.value)}
          className="rounded-full px-4 py-1.5 h-auto"
        >
          {f.label}
        </Toggle>
      ))}
    </div>
  );
}

/** My own upcoming buddy activities, made or joined, so they are easy to get back to. */
export function MyMeetupsPreview({ activities }: { activities: Activities }) {
  const mine = activities.meetups.filter(activities.isMine);
  if (mine.length === 0) return null;

  return (
    <section>
      <SectionHeader title="Dine aktiviteter" to="/activities/buddies" search={{ vis: "mine" }} />
      <MeetupGrid activities={activities} events={mine.slice(0, PREVIEW_MEETUPS)} />
    </section>
  );
}

/** The next buddy activities for me, with a link to the rest. Mine are shown above, the ones for an event on its page. */
export function MeetupsPreview({ activities }: { activities: Activities }) {
  const { meetups, isMine, isMeetupForMe, parentOf } = activities;
  const others = meetups.filter((e) => !isMine(e) && !parentOf(e));
  const forMe = others.filter(isMeetupForMe);
  // Rather something further away than an empty section
  const next = (forMe.length > 0 ? forMe : others).slice(0, PREVIEW_MEETUPS);

  return (
    <section>
      <SectionHeader title="Aktiviteter fra buddies" to="/activities/buddies" />
      {next.length > 0 ? (
        <MeetupGrid activities={activities} events={next} />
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
