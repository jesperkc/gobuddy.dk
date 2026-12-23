import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { DefaultLayout } from "@/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import { ActivitiesEmpty, ActivitiesSkeleton, CreateActivityButton, MeetupsPreview, MyMeetupsPreview, OfficialEventsPreview } from "@/components/ActivityLists";
import { useActivities } from "@/lib/useActivities";

function EventsPage(props: AuthedProps) {
  const activities = useActivities(props);
  const { loading, error, officialReady, official, meetups } = activities;

  return (
    <DefaultLayout
      header={
        <div className="flex items-center justify-between gap-4">
          <div>
            <PageTitle>Aktiviteter</PageTitle>
            <p className="text-ink-muted mt-1">
              Se, hvad dine buddies laver, og find officielle begivenheder at tage til sammen
            </p>
          </div>
          <CreateActivityButton />
        </div>
      }
    >
      <div className="space-y-10">
        {loading && <ActivitiesSkeleton />}

        {error && <p className="text-chestnut text-sm">{error}</p>}

        {!loading && !error && official.length === 0 && meetups.length === 0 && (
          <ActivitiesEmpty title="Ingen aktiviteter endnu" hint="Vær den første til at oprette en!" />
        )}

        {!loading && <MyMeetupsPreview activities={activities} />}

        {!loading && officialReady && (meetups.length > 0 || official.length > 0) && <MeetupsPreview activities={activities} />}

        {!loading && officialReady && official.length > 0 && <OfficialEventsPreview activities={activities} />}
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
