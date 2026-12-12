import type React from "react";
import { Link } from "@tanstack/react-router";
import { Calendar, ExternalLink, MapPin, Ticket, Trophy, Users } from "lucide-react";
import { type EventWithDetails, formatEventDate, hasPosition, matchArtTeams, VENUE_TBD } from "@/store/events";
import { formatDistance } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { InterestBadge } from "@/components/InterestBadge";
import { MatchArt } from "@/components/MatchHero";
import { MyTeamBadge } from "@/components/TeamCrest";
import { isFavouriteMatch, useMyFavouriteTeamIds } from "@/lib/favouriteTeams";

/** Marks a concert, match or other big event, as opposed to something a buddy arranged. */
export function OfficialBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-gray-900 px-2.5 py-1 text-xs font-medium text-white", className)}>
      <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
      Officiel begivenhed
    </span>
  );
}

/** Opens the organiser's page or ticket page in a new tab. */
export function ExternalEventLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="relative z-10 inline-flex items-center gap-1 py-1.5 text-sm font-medium text-blue-700 hover:underline"
    >
      {children}
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

interface OfficialEventCardProps {
  event: EventWithDetails;
  distanceKm: number | null;
  index?: number;
}

export function OfficialEventCard({ event, distanceKm, index = 0 }: OfficialEventCardProps) {
  const going = event.event_participants.length;
  const teams = matchArtTeams(event);
  const myTeam = isFavouriteMatch(event, useMyFavouriteTeamIds());

  return (
    // The title link covers the whole card, so the external links can sit on top of it
    <article
      className="card-reveal relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {(event.image_url || teams) && (
        <div className="relative">
          {teams ? (
            <MatchArt {...teams} className="aspect-video w-full" crestsClassName="pt-4" crestClassName="size-20 lg:size-24" />
          ) : (
            <img src={event.image_url!} alt="" className="aspect-video w-full object-cover" loading="lazy" />
          )}
          <OfficialBadge className="absolute left-3 top-3" />
          {myTeam && <MyTeamBadge className="absolute right-3 top-3" />}
        </div>
      )}

      <div className="p-5">
        {!event.image_url && !teams && (
          <div className="mb-3 flex flex-wrap gap-2">
            <OfficialBadge />
            {myTeam && <MyTeamBadge />}
          </div>
        )}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          <Link to="/activities/$slug" params={{ slug: event.slug }} className="no-underline text-inherit after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>

        <div className="flex flex-col gap-1.5 text-sm text-gray-500 mb-3">
          {event.competition && (
            <span className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 shrink-0" />
              {event.competition}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 shrink-0" />
            <span className="first-letter:capitalize">{formatEventDate(event)}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 shrink-0" />
            {event.venue_name === VENUE_TBD ? event.place_name : event.venue_name}
            {hasPosition(event) && distanceKm != null && <span className="text-gray-400">· {formatDistance(distanceKm)}</span>}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="h-4 w-4 shrink-0" />
            {going === 0 ? "Vær den første, der skal med" : `${going} fra GoBuddy skal med`}
          </span>
        </div>

        {event.description && <p className="text-sm text-gray-700 line-clamp-3 mb-3">{event.description}</p>}

        {event.event_interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {event.event_interests.map(({ interests: i }) => (
              <InterestBadge key={i.interest_id} name={i.interest_da} icon={i.icon} />
            ))}
          </div>
        )}

        {(event.event_url || event.external_url) && (
          <div className="mt-2 flex flex-wrap gap-x-4">
            {event.event_url && <ExternalEventLink href={event.event_url}>Om begivenheden</ExternalEventLink>}
            {event.external_url && <ExternalEventLink href={event.external_url}>Køb billet</ExternalEventLink>}
          </div>
        )}
      </div>
    </article>
  );
}
