import { Link } from "@tanstack/react-router";
import { ArrowLeft, Frown, Plus, Ticket } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { NEARBY_RADIUS_KM } from "@/lib/geo";
import { cn } from "@/lib/utils";
import type { Activities, ActivityFilter, MeetupGroup } from "@/lib/useActivities";
import { type EventWithDetails, formatEventDate } from "@/store/events";

/** How many of each kind the landing page shows. */
const PREVIEW_MEETUPS = 4;
const PREVIEW_OFFICIAL = 3;

const NO_OFFICIAL_FOR_ME = `Der er ingen officielle begivenheder inden for ${NEARBY_RADIUS_KM} km, der passer til dine interesser, lige nu.`;

function OfficialEventGrid({ events, getDistance }: { events: EventWithDetails[]; getDistance: Activities["getDistance"] }) {
  if (events.length === 0) {
    return <p className="text-gray-500">{NO_OFFICIAL_FOR_ME}</p>;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event, i) => (
        <EventCard key={event.event_id} event={event} distanceKm={getDistance(event)} index={i} />
      ))}
    </div>
  );
}

/** Big official events: the ones for me, the ones I have joined, or all of them (issue 45). */
export function OfficialEventsSection({
  activities: { official, myOfficial, joinedOfficial, getDistance },
  filter,
  onFilterChange,
  missingPreferences,
}: {
  activities: Activities;
  filter: ActivityFilter;
  onFilterChange: (v: ActivityFilter) => void;
  /** No interests or no favourite teams yet, so "For dig" has less to go on. */
  missingPreferences: boolean;
}) {
  const shown = filter === "mine" ? joinedOfficial : filter === "alle" ? official : myOfficial;

  if (shown.length > 0) return <OfficialEventGrid events={shown} getDistance={getDistance} />;

  return (
    <div className="py-8 text-center text-gray-500">
      <p>{filter === "mine" ? "Du har ikke tilmeldt dig nogen officielle begivenheder endnu." : NO_OFFICIAL_FOR_ME}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button
          className="h-12 rounded-full bg-ink bg-none px-6 text-[15px] font-semibold text-white shadow-none hover:bg-ink hover:opacity-85"
          onClick={() => onFilterChange("alle")}
        >
          Vis alle ({official.length})
        </Button>
        {filter === undefined && missingPreferences && (
          <Button asChild variant="link" className="h-12 text-[15px] font-semibold text-ink underline underline-offset-4">
            <Link to="/profile-edit" search={{ tab: "interests" }}>
              Tilføj interesser eller favorithold
            </Link>
          </Button>
        )}
      </div>
    </div>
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

const FILTERS: { value: ActivityFilter; label: string }[] = [
  { value: undefined, label: "For dig" },
  { value: "mine", label: "Mine" },
  { value: "alle", label: "Alle" },
];

/** One tap between the ones for me, the ones I made or joined, and everything. */
export function ActivityFilterChips({
  value,
  onChange,
  label,
  variant = "blue",
}: {
  value: ActivityFilter;
  onChange: (v: ActivityFilter) => void;
  label: string;
  variant?: "blue" | "ink";
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap", variant === "ink" ? "gap-1.5" : "gap-2")}>
      {FILTERS.map((f) => (
        <Toggle
          key={f.label}
          variant={variant}
          pressed={value === f.value}
          onPressedChange={() => onChange(f.value)}
          className={cn("rounded-full px-4 py-1.5 h-auto", variant === "ink" && "min-h-11 px-[18px]")}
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
