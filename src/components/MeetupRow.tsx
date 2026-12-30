import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { ActivityTile } from "@/components/ActivityTile";
import { Faces } from "@/components/Faces";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistance } from "@/lib/geo";
import { acceptProposal, declineProposal } from "@/lib/proposals";
import { requireVerifiedEmail } from "@/store/emailVerification";
import { type EventWithDetails, formatEventDate, useEventsStore } from "@/store/events";
import { isWaitingForMe, useProposalsStore } from "@/store/proposals";

interface MeetupRowProps {
  event: EventWithDetails;
  distanceKm: number | null;
  index?: number;
  /** Title of the official event this activity is arranged around. */
  parentTitle?: string;
}

const datePart = (date: string, options: Intl.DateTimeFormatOptions) => new Date(date + "T00:00:00").toLocaleDateString("da-DK", options).replace(".", "");

/** "Du og Michael", "Du, Per og Jens" */
const joinNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} og ${names[names.length - 1]}` : names[0]);

/**
 * An activity made by a buddy, as a row: the date large enough to scan, who is coming, and the
 * answer right there. Follows its own width, so it also fits a narrow column.
 */
export function MeetupRow({ event, distanceKm, index = 0, parentTitle }: MeetupRowProps) {
  const { user } = useAuth();
  const { received, sent, answers, setAnswer, load } = useProposalsStore();
  const { joinEvent, leaveEvent, fetchEvents } = useEventsStore();
  const [busy, setBusy] = useState(false);

  const people = event.event_participants;
  const proposal = received[event.slug];
  const isCreator = event.creator_id === user?.id;
  const isIn = people.some((p) => p.profile_id === user?.id);
  const waiting = isWaitingForMe(event, user?.id, { received, answers });
  const spotsLeft = event.max_participants != null ? Math.max(0, event.max_participants - people.length) : null;
  // An activity for two is a proposal to one person. If that isn't me, it can be seen but not taken from the list.
  const canJoin = !isIn && !waiting && spotsLeft !== 0 && event.max_participants !== 2;

  const creatorName = event.creator?.first_name;
  const interest = event.event_interests[0]?.interests;
  // The title is written by the sender and has my own name in it ("Padel med Jesper")
  const title = proposal && interest && creatorName ? `${interest.interest_da} med ${creatorName}` : event.title;

  const isDated = event.date_type === "specific" && !!event.event_date;
  const time = event.event_time?.slice(0, 5).replace(":00", "").replace(/^0/, "").replace(":", ".");
  const facts = [
    time ? `Kl. ${time}` : event.time_of_day?.length ? event.time_of_day.join(" eller ") : null,
    event.place_name.split(",")[0].trim(),
    distanceKm != null ? `${formatDistance(distanceKm)} væk` : null,
  ].filter(Boolean).join(", ");
  const more = parentTitle ? `Til ${parentTitle}` : event.description?.trim();

  const names = [...(isIn ? ["Du"] : []), ...people.filter((p) => p.profile_id !== user?.id).map((p) => p.profiles?.first_name)];
  const isSent = isCreator && people.length === 1 && sent[event.slug];
  const who = waiting
    ? `${creatorName ?? "Din buddy"} venter på dit svar`
    : isSent
      ? { ja: "Venter på svar", nej: "Din buddy kan ikke", "andet-tidspunkt": "Nyt tidspunkt foreslået" }[answers[event.slug] ?? "ja"]
      : spotsLeft === 0 && !isIn
        ? "Fuldt booket"
        : !isIn && spotsLeft
          ? `${spotsLeft} ${spotsLeft === 1 ? "plads" : "pladser"} tilbage`
          : people.length === 1 && isIn
            ? "Kun dig indtil videre"
            : names.length > 0 && names.length <= 3 && names.every(Boolean)
              ? joinNames(names as string[])
              : `${people.length} deltager${people.length === 1 ? "" : "e"}`;

  const run = async (action: () => Promise<void>) => {
    if (!user || busy) return;
    setBusy(true);
    try {
      await action();
    } catch (err) {
      console.error("Error answering activity:", err);
      toast.error("Dit svar blev ikke sendt. Prøv igen.");
    } finally {
      setBusy(false);
    }
  };

  const input = { slug: event.slug, myId: user?.id ?? "", buddyId: proposal?.from ?? "", replaces: proposal?.replaces };

  const handleYes = () => {
    if (!requireVerifiedEmail()) return;
    run(async () => {
      if (proposal) {
        if ((await acceptProposal(input)) === "closed") toast.error("Turen er aflyst, eller pladsen er taget.");
        else {
          setAnswer(event.slug, "ja");
          toast.success("Du er med!");
        }
        await fetchEvents();
      } else if (await joinEvent(event.event_id, user!.id)) toast.success("Du er med!");
      else throw new Error("join failed");
    });
  };

  const handleNo = () => {
    if (!requireVerifiedEmail()) return;
    run(async () => {
      if (proposal) {
        await declineProposal(input);
        setAnswer(event.slug, "nej");
        await Promise.all([fetchEvents(), load(user!.id)]);
      } else if (!(await leaveEvent(event.event_id, user!.id))) throw new Error("leave failed");
      toast.success(isIn ? "Du har meldt afbud." : "Dit svar er sendt.");
    });
  };

  return (
    // The title link covers the whole row, so the buttons can sit on top of it
    <article className="card-reveal @container group relative border-b border-rule" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-6 @2xl:grid-cols-[5.5rem_7rem_minmax(0,1fr)] @2xl:items-center @4xl:grid-cols-[5.5rem_7rem_minmax(0,1fr)_11rem_16rem] @4xl:gap-x-7">
        {isDated ? (
          <p className="row-span-3 text-[15px] leading-tight text-ink-muted @2xl:row-span-1">
            <span className="block font-semibold text-ink first-letter:uppercase">{datePart(event.event_date!, { weekday: "long" })}</span>
            <span className="block font-serif text-6xl leading-none text-ink">{new Date(event.event_date + "T00:00:00").getDate()}</span>
            {datePart(event.event_date!, { month: "short" })}
          </p>
        ) : (
          <p className="row-span-3 break-words font-serif text-lg leading-none text-ink @2xl:row-span-1 @2xl:text-xl @2xl:leading-none">
            {formatEventDate({ ...event, event_time: null, time_of_day: null })}
          </p>
        )}

        <ActivityTile icon={interest?.icon} className="hidden size-28 @2xl:block" />

        <div className="min-w-0">
          <h3 className="text-2xl leading-tight text-ink underline-offset-4 group-hover:underline @2xl:text-3xl">
            <Link to="/activities/$slug" params={{ slug: event.slug }} className="text-ink no-underline after:absolute after:inset-0 hover:text-ink">
              {title}
            </Link>
          </h3>
          <p className="mt-1 text-ink-muted first-letter:uppercase">{facts}</p>
          {more && <p className="line-clamp-1 text-ink-muted">{more}</p>}
        </div>

        <div className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-2 @2xl:col-start-3 @4xl:col-start-4 @4xl:block">
          <Faces people={people.map((p) => ({ profile_id: p.profile_id, first_name: p.profiles?.first_name ?? null, avatar_url: p.profiles?.avatar_url }))} />
          <p className="text-[15px] text-ink-muted @4xl:mt-2">{who}</p>
        </div>

        {(waiting || isIn || canJoin) && (
          <div className="relative z-10 col-start-2 flex w-fit flex-wrap items-center gap-2 @2xl:col-start-3 @4xl:col-start-5 @4xl:justify-self-end">
            {waiting && (
              <>
                <Button size="lg" className="px-5" onClick={handleYes} disabled={busy}>
                  Jeg skal med
                </Button>
                <Button size="lg" variant="outline" className="px-5" onClick={handleNo} disabled={busy}>
                  Kan ikke
                </Button>
              </>
            )}
            {isIn && (
              <div className="flex items-center gap-x-5 @4xl:flex-col @4xl:items-end">
                <p className="flex items-center gap-2 font-semibold text-ink">
                  <Check className="size-4.5" aria-hidden="true" />
                  Du er med
                </p>
                {isCreator ? (
                  <Button asChild variant="link" className="px-0 underline">
                    <Link to="/activities/$slug/rediger" params={{ slug: event.slug }}>
                      Rediger
                    </Link>
                  </Button>
                ) : (
                  <Button variant="link" className="px-0 underline" onClick={handleNo} disabled={busy}>
                    Meld afbud
                  </Button>
                )}
              </div>
            )}
            {canJoin && (
              <Button size="lg" variant="outline" className="px-5" onClick={handleYes} disabled={busy}>
                Jeg skal med
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
