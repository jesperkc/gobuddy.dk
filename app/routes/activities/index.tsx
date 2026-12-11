import { createFileRoute, Link } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { useEffect, useMemo, useState } from "react";
import { Plus, Frown } from "lucide-react";
import { DefaultLayout } from "../../../src/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "../../../src/components/ProtectedRoute";
import { isOfficial, useEventsStore } from "../../../src/store/events";
import { EventCard } from "../../../src/components/EventCard";
import { Button } from "../../../src/components/ui/button";
import { useEventInterests } from "../../../src/lib/useEventInterests";
import { haversineDistance, isWithinReach, NEARBY_RADIUS_KM } from "../../../src/lib/geo";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { Skeleton } from "../../../src/components/ui/skeleton";

function EventsPage({ user, profile }: AuthedProps) {
  const { events, loading, error, fetchEvents } = useEventsStore();
  const { ready, matchesMyInterests } = useEventInterests(profile?.user_interests);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const myLat = profile?.latitude;
  const myLng = profile?.longitude;

  const getDistance = (lat: number, lng: number): number | null => {
    if (myLat == null || myLng == null) return null;
    return haversineDistance(myLat, myLng, lat, lng);
  };

  const [showAllOfficial, setShowAllOfficial] = useState(false);

  // Soonest first. Without a position we can't tell what is near, so show everything.
  const official = useMemo(
    () => events.filter(isOfficial).sort((a, b) => (a.event_date ?? "").localeCompare(b.event_date ?? "")),
    [events],
  );
  // Nearby and something I'm into, plus the ones I have joined. One without interests could be for anyone.
  const myOfficial = official.filter(
    (e) =>
      e.event_participants.some((p) => p.profile_id === user?.id) ||
      (isWithinReach(e, getDistance(e.latitude, e.longitude)) && (e.event_interests.length === 0 || matchesMyInterests(e))),
  );
  const visibleOfficial = showAllOfficial ? official : myOfficial;
  const meetups = events.filter((e) => !isOfficial(e));
  const titleById = new Map(official.map((e) => [e.event_id, e.title]));

  return (
    <DefaultLayout
      header={
        <div className="flex items-center justify-between">
          <div>
            <PageTitle>Aktiviteter</PageTitle>
            <p className="text-gray-500 mt-1">
              Find og deltag i aktiviteter med andre buddies
            </p>
          </div>
          <Link to="/activities/opret">
            <Button>
              <Plus className="h-4 w-4 mr-1.5" />
              Opret
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Content */}
        {loading && (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-2xl" />
            ))}
          </div>
        )}

        {error && (
          <p className="text-red-600 text-sm">{error}</p>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <Frown className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="text-lg font-medium">Ingen aktiviteter endnu</p>
            <p className="text-sm mt-1">Vær den første til at oprette en!</p>
          </div>
        )}

        {!loading && ready && official.length > 0 && (
          <section className="pb-4">
            <SectionHeader title={showAllOfficial ? "Alle store begivenheder" : "Store begivenheder for dig"} />
            {visibleOfficial.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleOfficial.map((event, i) => (
                  <EventCard
                    key={event.event_id}
                    event={event}
                    distanceKm={getDistance(event.latitude, event.longitude)}
                    index={i}
                  />
                ))}
              </div>
            ) : (
              <p className="text-gray-500">Der er ingen store begivenheder inden for {NEARBY_RADIUS_KM} km, der passer til dine interesser, lige nu.</p>
            )}
            {myOfficial.length < official.length && (
              <Button variant="outline" className="mt-4" onClick={() => setShowAllOfficial((v) => !v)}>
                {showAllOfficial ? "Vis kun dem for mig" : `Vis alle (${official.length})`}
              </Button>
            )}
          </section>
        )}

        {!loading && meetups.length > 0 && (
          <section>
            {official.length > 0 && <SectionHeader title="Aktiviteter fra buddies" />}
            <div className="grid gap-4 sm:grid-cols-2">
              {meetups.map((event, i) => (
                <EventCard
                  key={event.event_id}
                  event={event}
                  distanceKm={getDistance(event.latitude, event.longitude)}
                  index={i}
                  parentTitle={event.parent_event_id ? titleById.get(event.parent_event_id) : undefined}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </DefaultLayout>
  );
}

function ProtectedEventsPage() {
  return (
    <ProtectedRoute redirectTo="/login">
      {(props) => <EventsPage {...props} />}
    </ProtectedRoute>
  );
}

export const Route = createFileRoute("/activities/")({
  component: ProtectedEventsPage,
});
