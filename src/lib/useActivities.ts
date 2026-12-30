import { useEffect, useMemo } from "react";
import type { AuthedProps } from "@/components/ProtectedRoute";
import { haversineDistance, isWithinReach } from "@/lib/geo";
import { useEventInterests } from "@/lib/useEventInterests";
import { isFavouriteMatch, useMyFavourites } from "@/lib/favouriteTeams";
import { type EventWithDetails, isOfficial, useEventsStore } from "@/store/events";
import { useMyProposals } from "@/store/proposals";

/** Meetups arranged around one official event (issue 33). */
export interface MeetupGroup {
  parent: EventWithDetails;
  meetups: EventWithDetails[];
}

/** A specific date (and time) sorts by when it is; fluid ones ("Weekender") have no date to sort by. */
const whenKey = (e: EventWithDetails) =>
  e.date_type === "specific" && e.event_date ? `${e.event_date} ${e.event_time ?? "99"}` : null;

/** The chips on the list pages: my own, everything, or (undefined) the ones for me. */
export type ActivityFilter = "mine" | "alle" | undefined;

/** `?vis=mine | alle` on the list pages. Without it: the ones for me. */
export function validateActivityFilter(search: Record<string, unknown>): { vis?: ActivityFilter } {
  return { vis: search.vis === "mine" || search.vis === "alle" ? search.vis : undefined };
}

/** Loads all activities and splits them into big official events and meetups made by buddies. */
export function useActivities({ user, profile }: AuthedProps) {
  const { events, loading, error, fetchEvents } = useEventsStore();
  const { ready, matchesMyInterests } = useEventInterests(profile?.user_interests);
  const myFavourites = useMyFavourites();
  const { isWaiting, isTurnedDown } = useMyProposals(user?.id);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const myLat = profile?.latitude;
  const myLng = profile?.longitude;

  const getDistance = (event: Pick<EventWithDetails, "latitude" | "longitude">): number | null => {
    if (myLat == null || myLng == null) return null;
    return haversineDistance(myLat, myLng, event.latitude, event.longitude);
  };

  /** Created or joined by me, or waiting for my answer. */
  const isMine = (e: EventWithDetails) =>
    isWaiting(e) || e.creator_id === user?.id || e.event_participants.some((p) => p.profile_id === user?.id);

  // Soonest first. Without a position we can't tell what is near, so show everything.
  const official = useMemo(
    () => events.filter(isOfficial).sort((a, b) => (a.event_date ?? "").localeCompare(b.event_date ?? "")),
    [events],
  );
  const isMyTeam = (e: EventWithDetails) => isFavouriteMatch(e, myFavourites);
  const hasJoined = (e: EventWithDetails) => e.event_participants.some((p) => p.profile_id === user?.id);
  /** Nearby and something I'm into. One without interests could be for anyone. */
  const isNearAndRelevant = (e: EventWithDetails) =>
    isWithinReach(e, getDistance(e)) && (e.event_interests.length === 0 || matchesMyInterests(e));
  // My team's matches wherever they play, and those first (issue 23).
  const isOfficialForMe = (e: EventWithDetails) => isMyTeam(e) || hasJoined(e) || isNearAndRelevant(e);
  const myOfficial = official.filter(isOfficialForMe).sort((a, b) => Number(isMyTeam(b)) - Number(isMyTeam(a)));
  const joinedOfficial = official.filter(hasJoined);

  // The ones waiting for my answer, then soonest first, then the standing invitations, nearest first (issue 33).
  const meetups = events
    .filter((e) => !isOfficial(e) && !isTurnedDown(e))
    .sort((a, b) => {
      if (isWaiting(a) !== isWaiting(b)) return isWaiting(a) ? -1 : 1;
      const ka = whenKey(a);
      const kb = whenKey(b);
      if (ka && kb) return ka.localeCompare(kb);
      if (ka || kb) return ka ? -1 : 1;
      return (getDistance(a) ?? 0) - (getDistance(b) ?? 0);
    });

  /** Like official events, without the teams: mine, or nearby and something I'm into. */
  const isMeetupForMe = (e: EventWithDetails) => isMine(e) || isNearAndRelevant(e);

  const parentById = new Map(official.map((e) => [e.event_id, e]));
  const parentOf = (e: EventWithDetails) => (e.parent_event_id ? parentById.get(e.parent_event_id) : undefined);

  /** Meetups around an official event, under that event, in the order of the events. A gone parent leaves it standalone. */
  const groupByParent = (list: EventWithDetails[]): { standalone: EventWithDetails[]; groups: MeetupGroup[] } => {
    const byParent = new Map<string, EventWithDetails[]>();
    const standalone: EventWithDetails[] = [];
    for (const e of list) {
      const parent = parentOf(e);
      if (parent) byParent.set(parent.event_id, [...(byParent.get(parent.event_id) ?? []), e]);
      else standalone.push(e);
    }
    const groups = official.flatMap((parent) => {
      const m = byParent.get(parent.event_id);
      return m ? [{ parent, meetups: m }] : [];
    });
    return { standalone, groups };
  };

  return {
    loading,
    error,
    /** False until we know which events are for me. */
    officialReady: ready,
    official,
    myOfficial,
    joinedOfficial,
    meetups,
    isMine,
    isMeetupForMe,
    parentOf,
    groupByParent,
    getDistance,
  };
}

export type Activities = ReturnType<typeof useActivities>;
