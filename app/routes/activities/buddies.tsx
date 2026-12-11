import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { DefaultLayout } from "@/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import { ActivitiesEmpty, ActivitiesSkeleton, AllActivitiesLink, CreateActivityButton, MeetupGrid } from "@/components/ActivityLists";
import { useActivities } from "@/lib/useActivities";

function BuddyActivitiesPage(props: AuthedProps) {
  const activities = useActivities(props);
  const { loading, error, meetups } = activities;

  return (
    <DefaultLayout
      header={
        <>
          <AllActivitiesLink />
          <div className="flex items-center justify-between gap-4">
            <div>
              <PageTitle>Aktiviteter fra buddies</PageTitle>
              <p className="text-gray-500 mt-1">Find og deltag i aktiviteter med andre buddies</p>
            </div>
            <CreateActivityButton />
          </div>
        </>
      }
    >
      <div className="space-y-6">
        {loading && <ActivitiesSkeleton />}
        {error && <p className="text-red-600 text-sm">{error}</p>}
        {!loading && !error && meetups.length === 0 && (
          <ActivitiesEmpty title="Ingen aktiviteter fra buddies endnu" hint="Vær den første til at oprette en!" />
        )}
        {!loading && meetups.length > 0 && <MeetupGrid activities={activities} />}
      </div>
    </DefaultLayout>
  );
}

function ProtectedBuddyActivitiesPage() {
  return <ProtectedRoute redirectTo="/login">{(props) => <BuddyActivitiesPage {...props} />}</ProtectedRoute>;
}

export const Route = createFileRoute("/activities/buddies")({
  component: ProtectedBuddyActivitiesPage,
});
