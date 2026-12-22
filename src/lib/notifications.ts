import { formatEventDate, type EventWithDetails } from "@/store/events";

type EventTime = Pick<EventWithDetails, "date_type" | "event_date" | "event_time" | "event_weekdays" | "time_of_day">;

export interface Notification {
  id: number;
  type: "event_changed" | "event_cancelled" | "event_postponed";
  event_id: string;
  created_at: string;
  read_at: string | null;
  /** Written by the database trigger notify_event_participants. */
  data: {
    title: string;
    slug: string;
    time?: { from: EventTime; to: EventTime };
    place?: { from: string; to: string };
    tbd?: boolean;
    restored?: boolean;
  };
}

const when = (t: EventTime) => formatEventDate(t).replace(/^./, (c) => c.toLowerCase()) || "uden fast tidspunkt";

/** What happened, in Danish: a headline and, for changes, old → new. */
export function notificationText({ type, data }: Notification): { title: string; details: string[] } {
  if (type === "event_cancelled") return { title: `${data.title} er aflyst`, details: [] };
  if (type === "event_postponed") {
    return {
      title: data.tbd ? `${data.title} har ikke et endeligt tidspunkt endnu` : `${data.title} er udsat`,
      details: [],
    };
  }

  const details: string[] = [];
  if (data.time) details.push(`Tidspunkt: ${when(data.time.from)} → ${when(data.time.to)}`);
  if (data.place) details.push(`Sted: ${data.place.from} → ${data.place.to}`);

  const what = data.time && data.place ? "Tidspunkt og sted" : data.time ? "Tidspunktet" : "Stedet";
  const title = data.restored
    ? `${data.title} bliver til noget alligevel`
    : `${what} er ændret for ${data.title}`;
  return { title, details };
}
