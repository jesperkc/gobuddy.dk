import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Check, MapPin, Users, AlertTriangle, Pencil, Ticket } from "lucide-react";
import { toast } from "sonner";
import { DefaultLayout } from "../../../../src/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "../../../../src/components/ProtectedRoute";
import { useEventsStore, formatEventDate, isOfficial, matchArtTeams, type EventWithDetails } from "../../../../src/store/events";
import { Button } from "../../../../src/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../../../../src/components/ui/avatar";
import { Map } from "../../../../src/components/Map";
import { Skeleton } from "../../../../src/components/ui/skeleton";
import { InterestBadge } from "../../../../src/components/InterestBadge";
import { ActivityTile } from "../../../../src/components/ActivityTile";
import { MatchHero } from "../../../../src/components/MatchHero";
import { OfficialEventDetail } from "../../../../src/components/OfficialEventDetail";
import { requireVerifiedEmail } from "../../../../src/store/emailVerification";

function EventDetailPage({ user, profile }: AuthedProps) {
  const { slug } = Route.useParams();
  const { fetchEvent, fetchEventById, joinEvent, leaveEvent, cancelEvent } = useEventsStore();
  const [event, setEvent] = useState<EventWithDetails | null>(null);
  const [parent, setParent] = useState<EventWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchEvent(slug).then((e) => {
      setEvent(e);
      setLoading(false);
    });
  }, [slug, fetchEvent]);

  const parentId = event?.parent_event_id;
  useEffect(() => {
    setParent(null);
    if (parentId) fetchEventById(parentId).then(setParent);
  }, [parentId, fetchEventById]);

  if (loading) {
    return (
      <DefaultLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-64 rounded-none" />
        </div>
      </DefaultLayout>
    );
  }

  if (!event) {
    return (
      <DefaultLayout>
        <div className="text-center text-ink-muted">
          <p className="text-lg font-medium">Aktivitet ikke fundet</p>
          <Link to="/activities" className="text-ink hover:underline mt-2 inline-block">
            ← Tilbage til aktiviteter
          </Link>
        </div>
      </DefaultLayout>
    );
  }

  const isCreator = user?.id === event.creator_id;
  const isParticipant = event.event_participants.some((p) => p.profile_id === user?.id);
  const isCancelled = !!event.cancelled_at;
  const isPast = event.date_type === "specific" && event.event_date && event.event_date < new Date().toISOString().split("T")[0];
  const isFull = event.max_participants != null && event.event_participants.length >= event.max_participants;
  // A two-person event with one seat left is a personal invitation (see sendProposal).
  const isInvitation = event.max_participants === 2 && !isCreator && !isParticipant && !isFull && event.date_type === "specific";
  const interests = event.event_interests.map((ei) => ei.interests);
  const isOpen = !isCancelled && !isPast;
  const teams = matchArtTeams(event);

  const handleJoin = async () => {
    if (!user) return;
    if (!requireVerifiedEmail()) return;
    setActionLoading(true);
    const ok = await joinEvent(event.event_id, user.id);
    if (ok) {
      toast.success("Du er nu tilmeldt!");
      const updated = await fetchEvent(slug);
      if (updated) setEvent(updated);
    } else {
      toast.error("Kunne ikke tilmelde dig");
    }
    setActionLoading(false);
  };

  const handleLeave = async () => {
    if (!user) return;
    setActionLoading(true);
    const ok = await leaveEvent(event.event_id, user.id);
    if (ok) {
      toast.success("Du er nu afmeldt");
      const updated = await fetchEvent(slug);
      if (updated) setEvent(updated);
    } else {
      toast.error("Kunne ikke afmelde dig");
    }
    setActionLoading(false);
  };

  const handleCancel = async () => {
    if (!confirm("Er du sikker på, at du vil aflyse denne aktivitet?")) return;
    setActionLoading(true);
    const ok = await cancelEvent(event.event_id);
    if (ok) {
      toast.success("Aktivitet aflyst");
      const updated = await fetchEvent(slug);
      if (updated) setEvent(updated);
    } else {
      toast.error("Kunne ikke aflyse aktiviteten");
    }
    setActionLoading(false);
  };

  const creatorPhoto = event.event_participants.find((p) => p.profile_id === event.creator_id)?.profiles?.avatar_url;

  const backLink = (
    <Link to="/activities" className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink mb-4">
      <ArrowLeft className="h-4 w-4" />
      Alle aktiviteter
    </Link>
  );

  return (
    <DefaultLayout
      hero={
        teams && (
          <MatchHero event={event} {...teams}>
            {isOpen &&
              (isParticipant ? (
                <p className="flex shrink-0 items-center gap-2 py-3 text-lg font-semibold text-ink">
                  <Check className="h-5 w-5" aria-hidden="true" />
                  Du skal med
                </p>
              ) : (
                <Button
                  variant="action"
                  size="lg"
                  className="shrink-0"
                  onClick={handleJoin}
                  disabled={actionLoading}
                >
                  Jeg skal med
                </Button>
              ))}
          </MatchHero>
        )
      }
      header={
        <div>
          {backLink}
          <div className="flex items-center gap-5 sm:gap-8">
            {!isOfficial(event) && <ActivityTile icon={interests[0]?.icon} className="h-24 w-28 sm:h-36 sm:w-48" />}
            <h1 className="min-w-0 text-4xl leading-none tracking-[-0.015em] text-ink text-balance break-words sm:text-7xl">{event.title}</h1>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {teams && backLink}

        {/* Status banners */}
        {isCancelled && (
          <div className="border border-ink p-4 mb-4 flex items-center gap-2 text-ink">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Denne aktivitet er aflyst
          </div>
        )}
        {isPast && !isCancelled && (
          <div className="border border-rule p-4 mb-4 text-ink-muted">
            Denne aktivitet er afsluttet
          </div>
        )}

        {isInvitation && (
          <div className="border border-ink p-4 mb-4 text-lg text-ink">
            {event.creator?.first_name ?? "Nogen"} har foreslået det her til dig. Sig ja, hvis tidspunktet passer.
          </div>
        )}

        {isOfficial(event) ? (
          <OfficialEventDetail
            event={event}
            profile={profile}
            isOpen={isOpen}
            hideJoin={!!teams}
            busy={actionLoading}
            onJoin={handleJoin}
            onLeave={handleLeave}
          />
        ) : (
        <>
        {parent && (
          <Link
            to="/activities/$slug"
            params={{ slug: parent.slug }}
            className="flex items-center gap-3 rounded-none border border-rule bg-white p-4 text-ink hover:border-ink"
          >
            <Ticket className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span>
              I forbindelse med <span className="font-medium text-ink">{parent.title}</span>
              <span className="block text-sm text-ink-muted">
                {formatEventDate(parent)} · {parent.venue_name}
              </span>
            </span>
          </Link>
        )}

        {/* Meta */}
        <div className="flex flex-col gap-2 text-ink mb-4">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            <span className="first-letter:capitalize">{formatEventDate(event)}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4" />
            {event.place_name}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            {event.event_participants.length} deltager{event.event_participants.length !== 1 ? "e" : ""}
            {event.max_participants && ` / ${event.max_participants}`}
          </span>
        </div>

        {/* Description */}
        {event.description && (
          <p className="text-ink mb-6 whitespace-pre-wrap">{event.description}</p>
        )}

        {/* Interests */}
        {interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-6">
            {interests.map((interest) => (
              <InterestBadge
                key={interest.interest_id}
                name={interest.interest_da}
                icon={interest.icon}
              />
            ))}
          </div>
        )}

        {/* Map */}
        <div className="isolate mb-6 h-64 overflow-hidden sm:h-80">
          <Map coords={{ lat: event.latitude, lng: event.longitude }} />
        </div>

        {/* Actions */}
        {!isCancelled && !isPast && (
          <div className="flex gap-3 mb-8">
            {!isParticipant && !isFull && (
              <Button variant="action" size="lg" onClick={handleJoin} disabled={actionLoading}>
                {actionLoading ? "..." : isInvitation ? "Ja, jeg kommer" : "Deltag"}
              </Button>
            )}
            {!isParticipant && isFull && (
              <Button disabled>Fuldt booket</Button>
            )}
            {isParticipant && !isCreator && (
              <Button variant="outline" onClick={handleLeave} disabled={actionLoading}>
                {actionLoading ? "..." : "Afmeld"}
              </Button>
            )}
            {isCreator && (
              <>
                <Button variant="outline" asChild>
                  <Link to="/activities/$slug/rediger" params={{ slug }}>
                    <Pencil className="h-4 w-4 mr-1.5" />
                    Rediger
                  </Link>
                </Button>
                <Button variant="destructive" onClick={handleCancel} disabled={actionLoading}>
                  Aflys
                </Button>
              </>
            )}
          </div>
        )}

        {/* Creator */}
        {event.creator && (
        <div className="mb-6">
          <h2 className="mb-3 text-3xl leading-none text-ink">Oprettet af</h2>
          <Link
            to="/buddy/$slug"
            params={{ slug: event.creator.slug }}
            className="inline-flex items-center gap-3 font-semibold text-ink hover:text-ink"
          >
            <Avatar className="h-12 w-12">
              {creatorPhoto && <AvatarImage src={creatorPhoto} alt="" />}
              <AvatarFallback className="text-sm">
                {event.creator.first_name?.slice(0, 2).toUpperCase() ?? "?"}
              </AvatarFallback>
            </Avatar>
            {event.creator.first_name ?? "Ukendt"}
          </Link>
        </div>
        )}

        {/* Participants */}
        {event.event_participants.length > 0 && (
          <div>
            <h2 className="mb-3 text-3xl leading-none text-ink">
              Deltagere ({event.event_participants.length})
            </h2>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {event.event_participants.flatMap(({ profiles: p }) => (p ? [p] : [])).map((p) => (
                <Link
                  key={p.profile_id}
                  to="/buddy/$slug"
                  params={{ slug: p.slug }}
                  className="inline-flex items-center gap-3 font-semibold text-ink hover:text-ink"
                >
                  <Avatar className="h-12 w-12">
                    {p.avatar_url && <AvatarImage src={p.avatar_url} alt="" />}
                    <AvatarFallback className="text-sm">
                      {p.first_name?.slice(0, 2).toUpperCase() ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  {p.first_name ?? "Ukendt"}
                </Link>
              ))}
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </DefaultLayout>
  );
}

function ProtectedEventDetailPage() {
  return (
    <ProtectedRoute redirectTo="/login">
      {(props) => <EventDetailPage {...props} />}
    </ProtectedRoute>
  );
}

export const Route = createFileRoute("/activities/$slug/")({
  component: ProtectedEventDetailPage,
});
