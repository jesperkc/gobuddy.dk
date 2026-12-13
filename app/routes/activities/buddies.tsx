import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { DefaultLayout } from "@/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import {
  ActivitiesEmpty,
  ActivitiesSkeleton,
  AllActivitiesLink,
  CreateActivityButton,
  type MeetupFilter,
  MeetupFilterChips,
  MeetupGrid,
  MeetupGroups,
} from "@/components/ActivityLists";
import { NEARBY_RADIUS_KM } from "@/lib/geo";
import { useActivities } from "@/lib/useActivities";

function BuddyActivitiesPage(props: AuthedProps) {
  const activities = useActivities(props);
  const { loading, error, officialReady, meetups, isMine, isMeetupForMe, groupByParent } = activities;
  const { vis } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setFilter = (v: MeetupFilter) => navigate({ search: { vis: v }, replace: true });

  const shown = vis === "mine" ? meetups.filter(isMine) : vis === "alle" ? meetups : meetups.filter(isMeetupForMe);
  // My own list stays one list; otherwise the ones for an official event go under that event
  const { standalone, groups } = vis === "mine" ? { standalone: shown, groups: [] } : groupByParent(shown);
  const ready = !loading && (vis !== undefined || officialReady);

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
        {!error && meetups.length > 0 && <MeetupFilterChips value={vis} onChange={setFilter} />}
        {!ready && <ActivitiesSkeleton />}
        {error && <p className="text-red-600 text-sm">{error}</p>}
        {ready && !error && meetups.length === 0 && (
          <ActivitiesEmpty title="Ingen aktiviteter fra buddies endnu" hint="Vær den første til at oprette en!" />
        )}
        {ready && meetups.length > 0 && shown.length === 0 && (
          <div className="py-8 text-center text-gray-500">
            {vis === "mine" ? (
              <p>Du har ikke oprettet eller tilmeldt dig nogen aktiviteter endnu.</p>
            ) : (
              <p>Der er ingen aktiviteter inden for {NEARBY_RADIUS_KM} km, der passer til dine interesser, lige nu.</p>
            )}
            <Button variant="outline" className="mt-4" onClick={() => setFilter("alle")}>
              Vis alle ({meetups.length})
            </Button>
          </div>
        )}
        {ready && standalone.length > 0 && <MeetupGrid activities={activities} events={standalone} />}
        {ready && groups.length > 0 && (
          <div className="pt-4">
            <MeetupGroups activities={activities} groups={groups} />
          </div>
        )}
      </div>
    </DefaultLayout>
  );
}

function ProtectedBuddyActivitiesPage() {
  return <ProtectedRoute redirectTo="/login">{(props) => <BuddyActivitiesPage {...props} />}</ProtectedRoute>;
}

export const Route = createFileRoute("/activities/buddies")({
  // ?vis=mine | alle. Without it: the ones for me.
  validateSearch: (search: Record<string, unknown>): { vis?: "mine" | "alle" } => ({
    vis: search.vis === "mine" || search.vis === "alle" ? search.vis : undefined,
  }),
  component: ProtectedBuddyActivitiesPage,
});
