import { useEffect, useMemo } from "react";
import type { AuthedProps } from "@/components/ProtectedRoute";
import { haversineDistance, isWithinReach } from "@/lib/geo";
import { useEventInterests } from "@/lib/useEventInterests";
import { isFavouriteMatch, useMyFavouriteTeamIds } from "@/lib/favouriteTeams";
import { type EventWithDetails, isOfficial, useEventsStore } from "@/store/events";

/** Loads all activities and splits them into big official events and meetups made by buddies. */
export function useActivities({ user, profile }: AuthedProps) {
  const { events, loading, error, fetchEvents } = useEventsStore();
  const { ready, matchesMyInterests } = useEventInterests(profile?.user_interests);
  const myTeamIds = useMyFavouriteTeamIds();

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const myLat = profile?.latitude;
  const myLng = profile?.longitude;

  const getDistance = (event: Pick<EventWithDetails, "latitude" | "longitude">): number | null => {
    if (myLat == null || myLng == null) return null;
    return haversineDistance(myLat, myLng, event.latitude, event.longitude);
  };

  // Soonest first. Without a position we can't tell what is near, so show everything.
  const official = useMemo(
    () => events.filter(isOfficial).sort((a, b) => (a.event_date ?? "").localeCompare(b.event_date ?? "")),
    [events],
  );
  const isMyTeam = (e: EventWithDetails) => isFavouriteMatch(e, myTeamIds);
  // Nearby and something I'm into, plus the ones I have joined. One without interests could be for anyone.
  // My team's matches wherever they play, and those first (issue 23).
  const myOfficial = official
    .filter(
      (e) =>
        isMyTeam(e) ||
        e.event_participants.some((p) => p.profile_id === user?.id) ||
        (isWithinReach(e, getDistance(e)) && (e.event_interests.length === 0 || matchesMyInterests(e))),
    )
    .sort((a, b) => Number(isMyTeam(b)) - Number(isMyTeam(a)));
  const meetups = useMemo(() => events.filter((e) => !isOfficial(e)), [events]);

  return {
    loading,
    error,
    /** False until we know which official events are for me. */
    officialReady: ready,
    official,
    myOfficial,
    meetups,
    getDistance,
  };
}

export type Activities = ReturnType<typeof useActivities>;
