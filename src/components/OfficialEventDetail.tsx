import L from "leaflet";
import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Calendar, Check, ExternalLink, MapPin, MessageCircle, Plus, Trophy, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LockedNote } from "@/components/EmailVerification";
import { EventCard } from "@/components/EventCard";
import { InterestBadge } from "@/components/InterestBadge";
import { Map } from "@/components/Map";
import { ExternalEventLink, OfficialBadge } from "@/components/OfficialEventCard";
import { MyTeamBadge } from "@/components/TeamCrest";
import { isFavouriteMatch, useMyFavourites } from "@/lib/favouriteTeams";
import { type EventWithDetails, formatEventDate, hasPosition, isHidden, useEventsStore } from "@/store/events";
import { useChatPopupStore } from "@/store/chatPopup";
import { requireVerifiedEmail, useEmailVerificationStore } from "@/store/emailVerification";
import type { UserProfile } from "@/store/userProfile";

/** Official events are national, so the map shows the whole country with the event marked in it. */
const DENMARK = { center: { lat: 56.1, lng: 11.3 }, zoom: 5 };
// Smaller than the default marker, which would cover much of the country at this zoom.
const PIN = L.icon({ iconUrl: "/location-icon.svg", iconSize: [48, 48], iconAnchor: [24, 24] });

interface OfficialEventDetailProps {
  event: EventWithDetails;
  profile: UserProfile;
  /** Upcoming and not cancelled, so joining makes sense. */
  isOpen: boolean;
  busy: boolean;
  /** The page already shows a join button, so only show how to undo it. */
  hideJoin?: boolean;
  onJoin: () => void;
  onLeave: () => void;
}

/** Event page body for a concert, match, etc. The point is finding someone to go with, not selling tickets. */
export function OfficialEventDetail({ event, profile, isOpen, busy, hideJoin = false, onJoin, onLeave }: OfficialEventDetailProps) {
  const { isAdmin } = useAuth();
  const { fetchAttachedMeetups } = useEventsStore();
  const openChat = useChatPopupStore((s) => s.openChat);
  const verified = useEmailVerificationStore((s) => s.verified);
  const [meetups, setMeetups] = useState<EventWithDetails[]>([]);

  useEffect(() => {
    let stale = false;
    fetchAttachedMeetups(event.event_id).then((m) => {
      if (!stale) setMeetups(m);
    });
    return () => {
      stale = true;
    };
  }, [event.event_id, fetchAttachedMeetups]);

  const isGoing = event.event_participants.some((p) => p.profile_id === profile.profile_id);
  const going = event.event_participants.length;
  const myTeam = isFavouriteMatch(event, useMyFavourites());

  // Everyone else who is going, most in common first
  const others = useMemo(() => {
    const mine = new globalThis.Map(
      profile.user_interests.filter((i) => !i.is_non_interest && i.interests).map((i) => [i.interest_id, i.interests]),
    );
    return event.event_participants
      .flatMap(({ profiles: p }) => (p && p.profile_id !== profile.profile_id ? [p] : []))
      .map((person) => ({
        person,
        shared: (person.user_interests ?? []).flatMap((i) => {
          const interest = !i.is_non_interest && mine.get(i.interest_id);
          return interest ? [interest] : [];
        }),
      }))
      .sort((a, b) => b.shared.length - a.shared.length);
  }, [event.event_participants, profile]);

  const suggestGoing = (person: { profile_id: string; first_name: string | null }) => {
    if (!requireVerifiedEmail()) return;
    const hello = person.first_name ? `Hej ${person.first_name}!` : "Hej!";
    const me = isGoing ? `Jeg skal også til ${event.title}.` : `Jeg overvejer at tage til ${event.title}.`;
    openChat(person.profile_id, person.first_name, `${hello} ${me} Skal vi følges?`);
  };

  // The picked place often repeats the venue ("Royal Arena"); only add it when it says more.
  const address = event.place_name.trim() !== event.venue_name?.trim() ? event.place_name : null;

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-8 lg:col-span-2">
        {isHidden(event) && (
          <p className="border border-ink p-4 text-sm text-ink">Skjult: kun administratorer kan se denne side.</p>
        )}

        {event.image_url && <img src={event.image_url} alt="" className="aspect-video w-full rounded-none object-cover" />}

        {(event.description || event.event_url) && (
          <section aria-labelledby="about-title">
            <h2 id="about-title" className="text-4xl mb-2 leading-none">
              Om begivenheden
            </h2>
            {event.description && <p className="text-ink whitespace-pre-wrap">{event.description}</p>}
            {event.event_url && <ExternalEventLink href={event.event_url}>Se begivenhedens side</ExternalEventLink>}
          </section>
        )}

        {event.event_interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {event.event_interests.map(({ interests: i }) => (
              <InterestBadge key={i.interest_id} name={i.interest_da} icon={i.icon} />
            ))}
          </div>
        )}

        {/* Who else is going */}
        <section aria-labelledby="going-title">
          <h2 id="going-title" className="text-4xl mb-2 leading-none">
            Find en at følges med
          </h2>
          {verified === false ? (
            <LockedNote />
          ) : others.length === 0 ? (
            <p className="text-sm text-ink-muted">
              {isGoing ? "Du er den første. Vi viser de andre her, når de melder sig til." : "Ingen andre har meldt sig til endnu."}
            </p>
          ) : (
            <>
              <p className="text-sm text-ink-muted mb-4">
                {others.length === 1 ? "1 anden fra GoBuddy skal med." : `${others.length} andre fra GoBuddy skal med.`}
              </p>
              <ul className="border-t-[1.5px] border-ink">
                {others.map(({ person, shared }) => (
                  <li key={person.profile_id} className="flex flex-col gap-3 border-b border-rule py-5 sm:flex-row sm:items-center sm:gap-5">
                    <Link
                      to="/buddy/$slug"
                      params={{ slug: person.slug }}
                      className="flex shrink-0 items-center gap-4 text-lg font-semibold text-ink no-underline hover:text-ink hover:underline sm:w-48"
                    >
                      <Avatar className="h-16 w-16 text-lg">
                        {person.avatar_url && <AvatarImage src={person.avatar_url} alt="" />}
                        <AvatarFallback className="">
                          {person.first_name?.slice(0, 2).toUpperCase() ?? "?"}
                        </AvatarFallback>
                      </Avatar>
                      {person.first_name ?? "Anonym"}
                    </Link>
                    {shared.length > 0 && (
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-ink-muted mb-1.5">
                          {shared.length} fælles interesse{shared.length !== 1 ? "r" : ""}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {shared.slice(0, 4).map((i) => (
                            <InterestBadge key={i.interest_id} name={i.interest_da} icon={i.icon} variant="shared" />
                          ))}
                          {shared.length > 4 && <span className="text-xs text-ink-muted self-center">+{shared.length - 4}</span>}
                        </div>
                      </div>
                    )}
                    {isOpen && (
                      <Button variant="outline" className="self-start sm:ml-auto sm:self-auto" onClick={() => suggestGoing(person)}>
                        <MessageCircle />
                        Skal vi følges?
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Meetups around the event */}
        {(meetups.length > 0 || (isOpen && !isHidden(event))) && (
          <section aria-labelledby="meetups-title">
            <h2 id="meetups-title" className="text-4xl mb-2 leading-none">
              Mødes I før eller efter?
            </h2>
            <p className="text-sm text-ink-muted mb-4">Fx en øl inden, fælles transport eller mad bagefter.</p>
            {meetups.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 mb-4">
                {meetups.map((m, i) => (
                  <EventCard key={m.event_id} event={m} distanceKm={null} index={i} />
                ))}
              </div>
            )}
            {isOpen && !isHidden(event) && (
              <Button variant="outline" asChild>
                <Link to="/activities/opret" search={{ event: event.slug }}>
                  <Plus />
                  Opret en aktivitet
                </Link>
              </Button>
            )}
          </section>
        )}
      </div>

      {/* Facts and actions. First on mobile: when, where, am I going. */}
      <aside className="order-first lg:order-none">
        <div className="border border-ink bg-white p-5 sm:p-6 lg:sticky lg:top-24">
          <div className="mb-4 flex flex-wrap gap-2">
            <OfficialBadge />
            {myTeam && <MyTeamBadge />}
          </div>
          <dl className="divide-y divide-rule border-b border-rule font-semibold text-ink">
            {event.competition && (
              <div className="flex gap-3.5 py-3.5">
                <dt>
                  <Trophy className="h-6 w-6 text-ink" strokeWidth={1.5} aria-hidden="true" />
                  <span className="sr-only">Turnering</span>
                </dt>
                <dd>{event.competition}</dd>
              </div>
            )}
            <div className="flex gap-3.5 py-3.5">
              <dt>
                <Calendar className="h-6 w-6 text-ink" strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only">Hvornår</span>
              </dt>
              <dd className="first-letter:capitalize">{formatEventDate(event)}</dd>
            </div>
            <div className="flex gap-3.5 py-3.5">
              <dt>
                <MapPin className="h-6 w-6 text-ink" strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only">Hvor</span>
              </dt>
              <dd>
                {event.venue_name}
                {address && <span className="block text-sm font-normal text-ink-muted">{address}</span>}
              </dd>
            </div>
            <div className="flex gap-3.5 py-3.5">
              <dt>
                <Users className="h-6 w-6 text-ink" strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only">Deltagere</span>
              </dt>
              <dd>{going === 0 ? "Ingen fra GoBuddy endnu" : `${going} fra GoBuddy skal med`}</dd>
            </div>
          </dl>

          {isOpen && (
            <div className="mt-5 space-y-2">
              {isGoing ? (
                <div className="flex items-center justify-between gap-3 border-b border-b-rule border-t-[1.5px] border-t-ink py-2 text-ink">
                  <span className="flex items-center gap-2 font-semibold">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Du skal med
                  </span>
                  <Button variant="ghost" size="sm" onClick={onLeave} disabled={busy}>
                    Afmeld
                  </Button>
                </div>
              ) : (
                !hideJoin && (
                  <Button variant="action" size="lg" className="w-full" onClick={onJoin} disabled={busy}>
                    Jeg skal med
                  </Button>
                )
              )}
              {event.external_url && (
                <>
                  <Button variant="outline" size="lg" className="w-full" asChild>
                    <a href={event.external_url} target="_blank" rel="noopener noreferrer">
                      Køb billet
                      <ExternalLink />
                    </a>
                  </Button>
                  <p className="text-xs text-ink-muted">Du køber selv billet hos arrangøren. At melde sig til her reserverer ikke en plads.</p>
                </>
              )}
            </div>
          )}

          {hasPosition(event) && (
            <div className="isolate mt-5 h-52 overflow-hidden">
              <Map coords={{ lat: event.latitude, lng: event.longitude }} view={DENMARK} icon={PIN} />
            </div>
          )}

          {isAdmin && (
            <Link
              to="/godaddy/events/$eventId/edit"
              params={{ eventId: event.event_id }}
              className="mt-4 inline-block text-sm text-ink-muted hover:text-ink"
            >
              Rediger i admin
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}
