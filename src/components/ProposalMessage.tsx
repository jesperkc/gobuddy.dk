import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ActivityBlock } from "@/components/ActivityTile";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { StaticPinMap } from "./ProposalMapPreview";

interface ProposalMessageProps {
  text: string;
  slug: string;
  isMe: boolean;
  time: string;
  /** Called when the link is followed, e.g. to close a popup. */
  onNavigate?: () => void;
}

interface ProposedEvent {
  title: string;
  place_name: string;
  event_date: string | null;
  event_time: string | null;
  latitude: number | null;
  longitude: number | null;
  icon: string | null;
}

/** "Lør 19. dec kl. 10" */
function shortWhen(date: string, time: string | null): string {
  const day = new Date(date + "T00:00:00")
    .toLocaleDateString("da-DK", { weekday: "short", day: "numeric", month: "short" })
    .replace(/\.? (den )?/, " ")
    .replace(/\.$/, "");
  return time ? `${day} kl. ${time.slice(0, 5).replace(":00", "").replace(":", ".")}` : day;
}

/**
 * A suggested activity in the chat: the activity's colour, the time in large serif, the meeting
 * point on a map and a link to the event. Shows the plain sentence until the event is loaded.
 */
export function ProposalMessage({ text, slug, isMe, time, onNavigate }: ProposalMessageProps) {
  const [event, setEvent] = useState<ProposedEvent | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("events")
      .select("title, place_name, event_date, event_time, latitude, longitude, event_interests (interests (icon))")
      .eq("slug", slug)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        const interest = data.event_interests?.[0]?.interests;
        setEvent({ ...data, icon: (Array.isArray(interest) ? interest[0] : interest)?.icon ?? null });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <div className="message-fade-in @container w-[37.5rem] max-w-full overflow-hidden border border-ink bg-white text-ink">
      <div className="@md:grid @md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ActivityBlock icon={event?.icon} className="h-24 @md:h-full @md:min-h-48" iconClassName="size-32 @md:size-52" />
        <div className="p-4 @md:p-6">
          {event?.event_date ? (
            <>
              <h3 className="text-xl leading-tight">{event.title}</h3>
              <p className="mt-1 font-serif text-4xl leading-none first-letter:uppercase">{shortWhen(event.event_date, event.event_time)}</p>
              <p className="mt-2 text-sm text-ink-muted">{event.place_name}</p>
            </>
          ) : (
            <p className="whitespace-pre-wrap break-words">{text}</p>
          )}
          <Button asChild variant={isMe ? "outline" : "default"} className="mt-4 w-full no-underline">
            <Link to="/activities/$slug" params={{ slug }} onClick={onNavigate}>
              {isMe ? "Se forslaget" : "Se forslaget og svar"}
            </Link>
          </Button>
          <p className="mt-2 text-xs text-ink-muted">{time}</p>
        </div>
      </div>
      {event?.latitude != null && event.longitude != null && <StaticPinMap lat={event.latitude} lng={event.longitude} />}
    </div>
  );
}
