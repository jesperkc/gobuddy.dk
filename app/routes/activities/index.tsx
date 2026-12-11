import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { DefaultLayout } from "@/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import { ActivitiesEmpty, ActivitiesSkeleton, CreateActivityButton, MeetupGrid, OfficialEventsSection } from "@/components/ActivityLists";
import { SectionHeader } from "@/components/SectionHeader";
import { useActivities } from "@/lib/useActivities";

function EventsPage(props: AuthedProps) {
  const activities = useActivities(props);
  const { loading, error, officialReady, official, meetups } = activities;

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
          <CreateActivityButton />
        </div>
      }
    >
      <div className="space-y-6">
        {loading && <ActivitiesSkeleton />}

        {error && <p className="text-red-600 text-sm">{error}</p>}

        {!loading && !error && official.length === 0 && meetups.length === 0 && (
          <ActivitiesEmpty title="Ingen aktiviteter endnu" hint="Vær den første til at oprette en!" />
        )}

        {!loading && officialReady && official.length > 0 && <OfficialEventsSection activities={activities} linkToPage />}

        {!loading && meetups.length > 0 && (
          <section>
            <SectionHeader title="Aktiviteter fra buddies" to="/activities/buddies" />
            <MeetupGrid activities={activities} />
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
