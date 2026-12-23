import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { DefaultLayout } from "@/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import {
  ActivitiesEmpty,
  ActivitiesSkeleton,
  ActivityFilterChips,
  AllActivitiesLink,
  OfficialEventsSection,
} from "@/components/ActivityLists";
import { useMyFavourites } from "@/lib/favouriteTeams";
import { type ActivityFilter, useActivities, validateActivityFilter } from "@/lib/useActivities";

function OfficialEventsPage(props: AuthedProps) {
  const activities = useActivities(props);
  const { error, officialReady, official } = activities;
  const { vis } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setFilter = (v: ActivityFilter) => navigate({ search: { vis: v }, replace: true });
  // Only "For dig" needs to know which events are for me
  const loading = activities.loading || (vis === undefined && !officialReady);
  const favourites = useMyFavourites();
  const missingPreferences =
    !props.profile?.user_interests?.some((i) => !i.is_non_interest) ||
    (favourites.teamIds.size === 0 && favourites.countries.size === 0);

  return (
    <DefaultLayout
      header={
        <>
          <AllActivitiesLink />
          <PageTitle>Officielle begivenheder</PageTitle>
          <p className="text-ink-muted mt-1">Kampe, koncerter og andre begivenheder, du kan tage til med en buddy</p>
        </>
      }
    >
      <div className="space-y-6">
        {!error && official.length > 0 && <ActivityFilterChips variant="ink" label="Vis begivenheder" value={vis} onChange={setFilter} />}
        {loading && <ActivitiesSkeleton />}
        {error && <p className="text-chestnut text-sm">{error}</p>}
        {!loading && !error && official.length === 0 && (
          <ActivitiesEmpty title="Ingen officielle begivenheder lige nu" hint="Kig forbi igen senere." />
        )}
        {!loading && official.length > 0 && (
          <OfficialEventsSection
            activities={activities}
            filter={vis}
            onFilterChange={setFilter}
            missingPreferences={missingPreferences}
          />
        )}
      </div>
    </DefaultLayout>
  );
}

function ProtectedOfficialEventsPage() {
  return <ProtectedRoute redirectTo="/login">{(props) => <OfficialEventsPage {...props} />}</ProtectedRoute>;
}

export const Route = createFileRoute("/activities/official")({
  validateSearch: validateActivityFilter,
  component: ProtectedOfficialEventsPage,
});
