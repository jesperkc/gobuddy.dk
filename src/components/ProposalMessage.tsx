import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ActivityBlock } from "@/components/ActivityTile";
import { Faces, type Face } from "@/components/Faces";
import { SuggestTimeDialog } from "@/components/TimeSuggestion";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistance, haversineDistance } from "@/lib/geo";
import { dateLocal } from "@/lib/localDate";
import { acceptProposal, declineProposal, type ProposalAnswer, sendProposal } from "@/lib/proposals";
import { supabase } from "@/lib/supabase";
import { requireVerifiedEmail } from "@/store/emailVerification";
import type { EventWithDetails } from "@/store/events";
import { useUserProfileStore } from "@/store/userProfile";

interface ProposalMessageProps {
  text: string;
  slug: string;
  /** Slug of the earlier proposal this one is another time for. */
  replaces?: string;
  isMe: boolean;
  time: string;
  /** The other person in the chat. */
  buddy: { id: string; name: string | null };
  /** What the receiver has answered in this chat, if anything. */
  answer?: ProposalAnswer;
  /** Called when a link is followed, e.g. to close a popup. */
  onNavigate?: () => void;
  /** Called once, when the card has grown to its full height. */
  onLoaded?: () => void;
}

const PROPOSAL_SELECT = `event_id, creator_id, title, place_name, event_date, event_time, latitude, longitude, cancelled_at, max_participants,
  event_interests (interests (interest_id, interest_da, icon)),
  event_participants (profile_id, profiles (profile_id, first_name, avatar_url))`;

type ProposedEvent = Pick<
  EventWithDetails,
  | "event_id"
  | "creator_id"
  | "title"
  | "place_name"
  | "event_date"
  | "event_time"
  | "latitude"
  | "longitude"
  | "cancelled_at"
  | "max_participants"
  | "event_interests"
  | "event_participants"
>;

async function loadEvent(slug: string): Promise<ProposedEvent | null> {
  const { data } = await supabase.from("events").select(PROPOSAL_SELECT).eq("slug", slug).maybeSingle();
  return data as unknown as ProposedEvent | null;
}

/** "Lør 19. dec kl. 10" */
function shortWhen(date: string, time: string | null): string {
  const day = new Date(date + "T00:00:00")
    .toLocaleDateString("da-DK", { weekday: "short", day: "numeric", month: "short" })
    .replace(/\.? (den )?/, " ")
    .replace(/\.$/, "");
  return time ? `${day} kl. ${time.slice(0, 5).replace(":00", "").replace(":", ".")}` : day;
}

/** "Aftalt. I ses på lørdag." The weekday alone is only clear for the coming week. */
function agreedText(date: string): string {
  if (date < dateLocal()) return "I havde en aftale.";
  if (date === dateLocal()) return "Aftalt. I ses i dag.";
  if (date === dateLocal(-1)) return "Aftalt. I ses i morgen.";
  const day = new Date(date + "T00:00:00");
  if (date < dateLocal(-7)) return `Aftalt. I ses på ${day.toLocaleDateString("da-DK", { weekday: "long" })}.`;
  return `Aftalt. I ses ${day.toLocaleDateString("da-DK", { day: "numeric", month: "long" })}.`;
}

/**
 * A suggested activity in the chat: the activity's colour, the time in large serif, and the answer.
 * The receiver says yes, no or another time right here, and the card then shows what was agreed.
 * Shows the plain sentence and a link until the event is loaded.
 */
export function ProposalMessage({ text, slug, replaces, isMe, time, buddy, answer: chatAnswer, onNavigate, onLoaded }: ProposalMessageProps) {
  const { user } = useAuth();
  const profile = useUserProfileStore((s) => s.profile);
  const [event, setEvent] = useState<ProposedEvent | null>(null);
  const [oldTime, setOldTime] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  // Until my answer comes back as a message
  const [ownAnswer, setOwnAnswer] = useState<ProposalAnswer>();
  const answer = chatAnswer ?? ownAnswer;

  const reload = useCallback(() => loadEvent(slug).then((e) => e && setEvent(e)), [slug]);

  // Again when an answer comes in, so both see the same card
  useEffect(() => {
    let cancelled = false;
    loadEvent(slug).then((e) => {
      if (!cancelled && e) setEvent(e);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, chatAnswer]);

  const loaded = !!event;
  useEffect(() => {
    if (loaded) onLoaded?.();
  }, [loaded, onLoaded]);

  useEffect(() => {
    if (!replaces) return;
    let cancelled = false;
    supabase
      .from("events")
      .select("event_date, event_time")
      .eq("slug", replaces)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data?.event_date) setOldTime(shortWhen(data.event_date, data.event_time));
      });
    return () => {
      cancelled = true;
    };
  }, [replaces]);

  const eventLink = (label: string, to: "/activities/$slug" | "/activities/$slug/rediger" = "/activities/$slug") => (
    <Link to={to} params={{ slug }} onClick={onNavigate} className="mt-4 inline-block text-[15px] font-semibold text-ink underline underline-offset-4 hover:text-ink">
      {label}
    </Link>
  );

  if (!event?.event_date) {
    return (
      <div className="message-fade-in w-[25rem] max-w-full border border-ink bg-white p-4 text-ink">
        <p className="whitespace-pre-wrap break-words">{text}</p>
        {eventLink(isMe ? "Se forslaget" : "Se forslaget og svar")}
        <p className="mt-2 text-xs text-ink-muted">{time}</p>
      </div>
    );
  }

  const eventDate = event.event_date;
  const interest = event.event_interests[0]?.interests;
  const people: Face[] = event.event_participants.map((p) => ({ profile_id: p.profile_id, first_name: p.profiles?.first_name ?? null, avatar_url: p.profiles?.avatar_url }));
  const has = (id?: string) => people.some((p) => p.profile_id === id);
  const buddyName = buddy.name || "din buddy";
  const distance =
    profile?.latitude != null && profile.longitude != null
      ? `${formatDistance(haversineDistance(profile.latitude, profile.longitude, event.latitude, event.longitude))} fra dig`
      : null;

  const agreed = has(user?.id) && has(buddy.id);
  const isFull = event.max_participants != null && people.length >= event.max_participants;

  /** One line about where it stands. Null = it is my turn to answer. */
  const status = event.cancelled_at
    ? answer === "andet-tidspunkt"
      ? "Flyttet til et andet tidspunkt."
      : "Turen er aflyst."
    : agreed
      ? agreedText(eventDate)
      : answer === "andet-tidspunkt"
        ? isMe
          ? `${buddyName} har foreslået et andet tidspunkt.`
          : "Du har foreslået et andet tidspunkt."
        : answer === "nej"
          ? isMe
            ? `${buddyName} kan ikke.`
            : "Du kan ikke."
          : eventDate < dateLocal()
            ? "Datoen er passeret."
            : isMe
              ? `Venter på svar fra ${buddyName}`
              : isFull
                ? "Pladsen er taget."
                : null;

  const input = { slug, myId: user?.id ?? "", buddyId: buddy.id, replaces };

  const run = async (action: () => Promise<unknown>) => {
    if (!user || busy || !requireVerifiedEmail()) return;
    setBusy(true);
    try {
      await action();
    } catch (err) {
      console.error("Error answering proposal:", err);
      toast.error("Dit svar blev ikke sendt. Prøv igen.");
    } finally {
      setBusy(false);
    }
  };

  const handleYes = () =>
    run(async () => {
      if ((await acceptProposal(input)) === "closed") toast.error("Turen er aflyst, eller pladsen er taget.");
      await reload();
    });

  const handleNo = () =>
    run(async () => {
      await declineProposal(input);
      setOwnAnswer("nej");
    });

  const handleOtherTime = (when: { date: string; time: string | null }) =>
    run(async () => {
      if (!interest) throw new Error("The proposal has no interest");
      await sendProposal(user!.id, buddy.name, interest.interest_da, {
        buddyId: buddy.id,
        interestId: interest.interest_id,
        interestName: interest.interest_da.toLowerCase(),
        ...when,
        placeName: event.place_name,
        latitude: event.latitude,
        longitude: event.longitude,
        replaces: slug,
      });
      setOwnAnswer("andet-tidspunkt");
    });

  return (
    <div className="message-fade-in w-[25rem] max-w-full border border-ink bg-white text-ink">
      <ActivityBlock icon={interest?.icon} className="flex h-28 items-end p-4 pr-28 sm:h-32 sm:px-6" iconClassName="-right-4 -top-2 size-36 sm:size-40">
        <h3 className="text-2xl leading-tight">{interest ? `${interest.interest_da} med ${buddyName}` : event.title}</h3>
      </ActivityBlock>
      <div className="p-4 sm:p-6">
        {oldTime && (
          <p className="mb-1 text-ink-muted line-through">
            <span className="sr-only">Før: </span>
            <span className="inline-block first-letter:uppercase">{oldTime}</span>
          </p>
        )}
        <p className="font-serif text-4xl leading-none first-letter:uppercase sm:text-5xl">{shortWhen(eventDate, event.event_time)}</p>
        <p className="mt-2 text-ink-muted">{[event.place_name, distance].filter(Boolean).join(", ")}</p>

        {status === null ? (
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Button size="lg" className="col-span-2" onClick={handleYes} disabled={busy}>
              Jeg skal med
            </Button>
            <Button size="lg" variant="outline" className="px-2" onClick={() => requireVerifiedEmail() && setSuggesting(true)} disabled={busy}>
              Andet tidspunkt
            </Button>
            <Button size="lg" variant="outline" className="px-2" onClick={handleNo} disabled={busy}>
              Kan ikke
            </Button>
          </div>
        ) : (
          <div className="mt-5 border-t border-ink pt-3" role="status">
            <div className="flex items-center gap-3">
              {agreed && !event.cancelled_at && <Faces people={people} max={2} />}
              <p className="font-semibold">{status}</p>
            </div>
            {isMe && !agreed && !answer && !event.cancelled_at && eventDate >= dateLocal()
              ? eventLink("Ret tidspunktet", "/activities/$slug/rediger")
              : eventLink("Se aktiviteten")}
          </div>
        )}
        <p className="mt-3 text-xs text-ink-muted">{time}</p>
      </div>
      <SuggestTimeDialog open={suggesting} onOpenChange={setSuggesting} creatorName={buddyName} onSubmit={handleOtherTime} withNote={false} />
    </div>
  );
}
