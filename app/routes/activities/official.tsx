import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { DefaultLayout } from "@/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import { ActivitiesEmpty, ActivitiesSkeleton, AllActivitiesLink, OfficialEventsSection } from "@/components/ActivityLists";
import { useActivities } from "@/lib/useActivities";

function OfficialEventsPage(props: AuthedProps) {
  const activities = useActivities(props);
  const { error, officialReady, official } = activities;
  const loading = activities.loading || !officialReady;

  return (
    <DefaultLayout
      header={
        <>
          <AllActivitiesLink />
          <PageTitle>Officielle begivenheder</PageTitle>
          <p className="text-gray-500 mt-1">Kampe, koncerter og andre begivenheder, du kan tage til med en buddy</p>
        </>
      }
    >
      <div className="space-y-6">
        {loading && <ActivitiesSkeleton />}
        {error && <p className="text-red-600 text-sm">{error}</p>}
        {!loading && !error && official.length === 0 && (
          <ActivitiesEmpty title="Ingen officielle begivenheder lige nu" hint="Kig forbi igen senere." />
        )}
        {!loading && official.length > 0 && <OfficialEventsSection activities={activities} />}
      </div>
    </DefaultLayout>
  );
}

function ProtectedOfficialEventsPage() {
  return <ProtectedRoute redirectTo="/login">{(props) => <OfficialEventsPage {...props} />}</ProtectedRoute>;
}

export const Route = createFileRoute("/activities/official")({
  component: ProtectedOfficialEventsPage,
});
