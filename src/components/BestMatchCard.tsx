import { CalendarPlus, Hand, MessageCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { BuddyPhoto } from "@/components/BuddyPhoto";
import { Button } from "@/components/ui/button";
import { InterestBadge } from "@/components/InterestBadge";
import { formatDistance } from "@/lib/geo";
import type { BuddyProfile } from "@/components/BuddyCard";

interface BestMatchCardProps {
  buddy: BuddyProfile;
  sharedInterestIds: Set<string>;
  distanceKm: number | null;
  hi5Sent: boolean;
  sending: boolean;
  onHi5: () => void;
  onChat: () => void;
  onPropose: () => void;
}

/** The single most relevant person for a new user: a large picture and name, with a one-tap first action. */
export function BestMatchCard({ buddy, sharedInterestIds, distanceKm, hi5Sent, sending, onHi5, onChat, onPropose }: BestMatchCardProps) {
  const shared = buddy.interests.filter((i) => sharedInterestIds.has(i.interest_id));
  const name = buddy.first_name || "Anonym";
  const firstShared = shared[0]?.interest_da.toLowerCase();

  return (
    <section aria-labelledby="best-match-title" className="card-reveal grid gap-6 sm:grid-cols-[2fr_3fr] sm:gap-8 lg:grid-cols-[25rem_minmax(0,1fr)] lg:gap-12">
      <Link to="/buddy/$slug" params={{ slug: buddy.slug }} tabIndex={-1} aria-hidden="true" className="block transition-opacity hover:opacity-90">
        <BuddyPhoto name={buddy.first_name} avatarUrl={buddy.avatar_url} className="aspect-square w-full" />
      </Link>

      <div className="flex min-w-0 flex-col justify-between gap-6">
        <div>
          <h3 className="font-serif text-6xl font-normal leading-none tracking-[-0.015em] lg:text-8xl">
            <Link to="/buddy/$slug" params={{ slug: buddy.slug }} className="text-ink no-underline hover:text-ink">
              {name}
              {buddy.age ? `, ${buddy.age}` : ""}
            </Link>
          </h3>
          <p className="mt-3 text-lg text-ink-muted">
            {[buddy.city, distanceKm !== null ? `${formatDistance(distanceKm)} fra dig` : null].filter(Boolean).join(", ")}
          </p>
        </div>

        {shared.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {shared.slice(0, 4).map((interest) => (
              <InterestBadge key={interest.interest_id} name={interest.interest_da} icon={interest.icon} variant="shared" size="md" />
            ))}
          </div>
        )}

        <div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button onClick={onPropose} size="lg">
              <CalendarPlus />
              Foreslå en tur
            </Button>
            {hi5Sent ? (
              <Button onClick={onChat} variant="outline" size="lg">
                <MessageCircle />
                Åbn chat med {name}
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={onHi5} disabled={sending} size="lg">
                  <Hand className="-rotate-12" />
                  {sending ? "Sender..." : `Send highfive til ${name}`}
                </Button>
                <Button onClick={onChat} variant="ghost" size="lg">
                  Skriv besked
                </Button>
              </>
            )}
          </div>
          {!hi5Sent && firstShared && (
            <p className="mt-4 text-sm text-ink-muted">Et highfive er nok. Du kan også foreslå {firstShared} en bestemt dag med det samme.</p>
          )}
        </div>
      </div>
    </section>
  );
}
