import type { Tables } from "database.types";
import { create } from "zustand";
import { supabase } from "../lib/supabase";
import { dateLocal } from "../lib/localDate";

export type DateType = "specific" | "any" | "weekday" | "weekend" | "weekdays_custom";
export type TimeOfDay = "morgen" | "formiddag" | "eftermiddag" | "aften";

/** "meetup" = arranged by a user. "official" = a big public event (concert, match) added by an admin. */
export type EventKind = "meetup" | "official";

/** One side of an imported match. Drawn by MatchHero. */
export type MatchTeam = Pick<Tables<"teams">, "kind" | "color" | "country_code" | "crest_path" | "crest_hidden">;

export interface MatchTeams {
  home: MatchTeam;
  away: MatchTeam;
}

export interface EventWithDetails {
  event_id: string;
  kind: EventKind;
  /** The official event this meetup is arranged around, if any. */
  parent_event_id: string | null;
  // Official events only:
  venue_name: string | null;
  /** The event's own page. */
  event_url: string | null;
  /** Where to buy tickets. */
  external_url: string | null;
  image_url: string | null;
  /** Set when an admin has hidden the event from users. */
  hidden_at: string | null;
  /** Shown to everyone, not only to people nearby. */
  nationwide: boolean;
  /** League or tournament. Only matches have one. */
  competition: string | null;
  /** Both set for imported matches, otherwise null. */
  home_team_id: number | null;
  away_team_id: number | null;
  home_team: MatchTeam | null;
  away_team: MatchTeam | null;
  creator_id: string;
  slug: string;
  title: string;
  description: string | null;
  place_name: string;
  latitude: number;
  longitude: number;
  date_type: DateType;
  event_date: string | null;
  /** Last day of an official event. Also set on a one-day event with no published start time. */
  end_date: string | null;
  event_weekdays: number[] | null;
  event_time: string | null;
  time_of_day: TimeOfDay[] | null;
  max_participants: number | null;
  cancelled_at: string | null;
  created_at: string;
  /** null when the viewer may not see profiles (unverified email). */
  creator: {
    profile_id: string;
    first_name: string | null;
    slug: string;
  } | null;
  event_interests: {
    interests: {
      interest_id: string;
      interest_da: string;
      icon: string;
    };
  }[];
  event_participants: {
    profile_id: string;
    profiles: {
      profile_id: string;
      first_name: string | null;
      slug: string;
      avatar_url?: string | null;
      /** Only loaded for a single event (see fetchEvent). */
      user_interests?: { interest_id: string; is_non_interest: boolean }[];
    } | null;
  }[];
}

const TEAM_FIELDS = "kind, color, country_code, crest_path, crest_hidden";

/** Both teams of a match, for MatchHero. */
export const TEAMS_SELECT = `home_team:teams!home_team_id (${TEAM_FIELDS}), away_team:teams!away_team_id (${TEAM_FIELDS})`;

const EVENT_SELECT = `
  *,
  ${TEAMS_SELECT},
  creator:profiles!creator_id (profile_id, first_name, slug),
  event_interests (
    interests (interest_id, interest_da, icon)
  ),
  event_participants (
    profile_id,
    profiles (profile_id, first_name, slug, avatar_url)
  )
`;

/** The single-event page also shows photos and what people have in common. */
const EVENT_DETAIL_SELECT = EVENT_SELECT.replace(
  "profiles (profile_id, first_name, slug, avatar_url)",
  "profiles (profile_id, first_name, slug, avatar_url, user_interests (interest_id, is_non_interest))",
);

interface EventsState {
  events: EventWithDetails[];
  loading: boolean;
  error: string | null;
  fetchEvents: () => Promise<void>;
  fetchEvent: (slug: string) => Promise<EventWithDetails | null>;
  fetchEventById: (eventId: string) => Promise<EventWithDetails | null>;
  /** Upcoming meetups arranged around an official event. */
  fetchAttachedMeetups: (parentEventId: string) => Promise<EventWithDetails[]>;
  joinEvent: (eventId: string, profileId: string) => Promise<boolean>;
  leaveEvent: (eventId: string, profileId: string) => Promise<boolean>;
  cancelEvent: (eventId: string) => Promise<boolean>;
  /** Turn a fluid event into a specific-time one in place (same slug, attendees, links). Creator only (RLS). */
  lockEventTime: (eventId: string, date: string, time?: string | null) => Promise<boolean>;
}

/** Only specific-date events expire. Fluid ones ("Weekender", "Når som helst") are standing invitations. */
export function isEventExpired(event: EventWithDetails, today: string): boolean {
  const lastDay = event.end_date ?? event.event_date;
  return event.date_type === "specific" && !!lastDay && lastDay < today;
}

/** Venue name of imported events until the stadium is announced. Also in supabase/functions/_shared/event-sources.ts. */
export const VENUE_TBD = "Stadion ikke offentliggjort";

/** Imported matches abroad have no position and are stored at 0, 0. */
export const hasPosition = (event: Pick<EventWithDetails, "latitude" | "longitude">) => event.latitude !== 0 || event.longitude !== 0;

export const isOfficial = (event: Pick<EventWithDetails, "kind">) => event.kind === "official";

/** The teams to draw a picture of. Null when it isn't a match, or when an admin has picked an image. */
export function matchArtTeams(event: Pick<EventWithDetails, "image_url" | "home_team" | "away_team">): MatchTeams | null {
  return !event.image_url && event.home_team && event.away_team ? { home: event.home_team, away: event.away_team } : null;
}

/** Admins can read hidden events too, but those only belong in /godaddy/events. */
export const isHidden = (event: Pick<EventWithDetails, "hidden_at">) => !!event.hidden_at;

export const useEventsStore = create<EventsState>((set, get) => ({
  events: [],
  loading: false,
  error: null,

  fetchEvents: async () => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from("events")
        .select(EVENT_SELECT)
        .is("cancelled_at", null)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const today = new Date().toISOString().split("T")[0];
      const filtered = (data as EventWithDetails[]).filter((e) => !isEventExpired(e, today) && !isHidden(e));

      set({ events: filtered, loading: false });
    } catch (err: any) {
      set({ error: err.message, loading: false });
    }
  },

  fetchEvent: async (slug: string) => {
    const { data, error } = await supabase
      .from("events")
      .select(EVENT_DETAIL_SELECT)
      .eq("slug", slug)
      .single();

    if (error) return null;
    return data as unknown as EventWithDetails;
  },

  fetchEventById: async (eventId: string) => {
    const { data, error } = await supabase.from("events").select(EVENT_SELECT).eq("event_id", eventId).maybeSingle();
    if (error) return null;
    return data as EventWithDetails | null;
  },

  fetchAttachedMeetups: async (parentEventId: string) => {
    const { data, error } = await supabase
      .from("events")
      .select(EVENT_SELECT)
      .eq("parent_event_id", parentEventId)
      .is("cancelled_at", null)
      .order("event_date", { ascending: true });
    if (error) return [];
    const today = dateLocal();
    return (data as EventWithDetails[]).filter((e) => !isEventExpired(e, today));
  },

  joinEvent: async (eventId: string, profileId: string) => {
    const { error } = await supabase
      .from("event_participants")
      .insert({ event_id: eventId, profile_id: profileId });

    if (error) return false;

    // Refresh events list
    get().fetchEvents();
    return true;
  },

  leaveEvent: async (eventId: string, profileId: string) => {
    const { error } = await supabase
      .from("event_participants")
      .delete()
      .eq("event_id", eventId)
      .eq("profile_id", profileId);

    if (error) return false;

    get().fetchEvents();
    return true;
  },

  cancelEvent: async (eventId: string) => {
    const { error } = await supabase
      .from("events")
      .update({ cancelled_at: new Date().toISOString() })
      .eq("event_id", eventId);

    if (error) return false;

    get().fetchEvents();
    return true;
  },

  lockEventTime: async (eventId: string, date: string, time?: string | null) => {
    const { error } = await supabase
      .from("events")
      .update({
        date_type: "specific",
        event_date: date,
        event_time: time || null,
        event_weekdays: null,
        time_of_day: null,
      })
      .eq("event_id", eventId);

    if (error) return false;

    get().fetchEvents();
    return true;
  },

}));

export const isMultiDay = (event: { event_date: string | null; end_date?: string | null }) =>
  !!event.end_date && !!event.event_date && event.end_date > event.event_date;

/** "10.–12. juni", or "26. juni – 3. juli". The year is left out when it is this year. */
export function formatDateRange(from: string, to: string, month: "long" | "short" = "long"): string {
  const a = new Date(from + "T00:00:00");
  const b = new Date(to + "T00:00:00");
  const day = (d: Date) => d.toLocaleDateString("da-DK", { day: "numeric", month });
  const year = b.getFullYear() !== new Date().getFullYear() ? ` ${b.getFullYear()}` : "";
  const sameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  return (sameMonth ? `${a.getDate()}.–${day(b)}` : `${day(a)} – ${day(b)}`) + year;
}

const WEEKDAY_NAMES_DA = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];
const TIME_OF_DAY_DA: Record<string, string> = {
  morgen: "Morgen",
  formiddag: "Formiddag",
  eftermiddag: "Eftermiddag",
  aften: "Aften",
};

export function formatEventDate(
  event: Pick<EventWithDetails, "date_type" | "event_date" | "event_time" | "event_weekdays" | "time_of_day"> &
    Partial<Pick<EventWithDetails, "end_date">>,
): string {
  if (event.event_date && isMultiDay(event)) return formatDateRange(event.event_date, event.end_date!);
  // An end date on a one-day event means no start time is published, so none is shown.
  if (event.end_date) event = { ...event, event_time: null };
  const parts: string[] = [];

  switch (event.date_type) {
    case "specific": {
      if (event.event_date) {
        const d = new Date(event.event_date + "T00:00:00");
        parts.push(
          d.toLocaleDateString("da-DK", {
            weekday: "long",
            day: "numeric",
            month: "long",
            ...(d.getFullYear() !== new Date().getFullYear() && { year: "numeric" }),
          }),
        );
      }
      break;
    }
    case "any":
      parts.push("Når som helst");
      break;
    case "weekday":
      parts.push("Hverdage");
      break;
    case "weekend":
      parts.push("Weekender");
      break;
    case "weekdays_custom": {
      if (event.event_weekdays?.length) {
        const names = event.event_weekdays
          .sort((a, b) => a - b)
          .map((d) => WEEKDAY_NAMES_DA[d - 1]);
        parts.push(names.join(", "));
      }
      break;
    }
  }

  if (event.event_time) {
    const [h, m] = event.event_time.split(":");
    parts.push(`kl. ${h}:${m}`);
  } else if (event.time_of_day?.length) {
    const labels = event.time_of_day
      .map((t) => TIME_OF_DAY_DA[t]?.toLowerCase())
      .filter(Boolean);
    if (labels.length) parts.push(labels.join(" / "));
  }

  return parts.join(", ");
}
