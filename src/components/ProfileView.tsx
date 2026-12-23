import { Link } from "@tanstack/react-router";
import { Check, ExternalLink, Hand, Mail, MessageCircle, Pencil, UserPlus } from "lucide-react";
import { Button } from "./ui/button";
import { ProfilePhotoDialog } from "./ProfilePhotoDialog";
import { ErrorBanner } from "./ErrorBanner";
import { InterestBadge } from "./InterestBadge";
import { ActivityPostCard } from "./ActivityPostCard";
import { ActivityBlock } from "./ActivityTile";
import type { ActivityPost } from "@/store/activityPosts";
import { FollowingCard } from "./FollowingCard";
import { CountryBadge, TeamBadge } from "./TeamCrest";
import { countryKey, type FavouriteCountry, type FavouriteTeam, useMyFavourites } from "@/lib/favouriteTeams";

export interface ProfileViewInterest {
  interest_id: string;
  interest_da: string;
  icon: string;
  description?: string | null;
}

export interface ProfileViewData {
  profile_id: string;
  first_name: string | null;
  age: number | null;
  city: string | null;
  country: string | null;
  avatar_url: string | null;
  created_at: string | null;
  bio?: string | null;
  email?: string | null;
  interests: ProfileViewInterest[];
  nonInterests: ProfileViewInterest[];
  /** Clubs they hold with (issue 23). */
  favouriteTeams?: FavouriteTeam[];
  favouriteCountries?: FavouriteCountry[];
}

export interface RelatedPair {
  myInterest: { interest_id: string; interest_da: string };
  buddyInterest: { interest_id: string; interest_da: string };
  score: number;
}

/* ————————————————————————————————————————————————— */
/* ProfileHero — the top section of a profile        */
/* ————————————————————————————————————————————————— */

interface ProfileHeroProps {
  data: ProfileViewData;
  isOwn: boolean;
  myInterestIds?: Set<string>;
  relatedPairs?: RelatedPair[];
  activityPosts?: ActivityPost[];
  onChat?: () => void;
  onWave?: () => void;
  waveSent?: boolean;
  sendingWave?: boolean;
  onFollow?: () => void;
  isFollowing?: boolean;
  followLoading?: boolean;
  /** Render without card wrapper (for use inside page header) */
  flat?: boolean;
}

export function ProfileHeroSkeleton() {
  return (
    <div className="grid animate-pulse gap-6 pt-8 sm:grid-cols-[2fr_3fr] sm:gap-8 sm:pt-10 lg:grid-cols-[28.75rem_minmax(0,1fr)] lg:gap-12">
      <div className="aspect-square w-full bg-fog" />
      <div className="space-y-4">
        <div className="h-20 w-72 max-w-full bg-fog" />
        <div className="h-5 w-56 bg-fog" />
        <div className="h-14 w-64 bg-fog" />
      </div>
    </div>
  );
}

export function ProfileHero({
  data,
  isOwn,
  myInterestIds,
  relatedPairs = [],
  activityPosts = [],
  onChat,
  onWave,
  waveSent = false,
  sendingWave = false,
  onFollow,
  isFollowing = false,
  followLoading = false,
  flat = false,
}: ProfileHeroProps) {
  const relatedBuddyInterestIds = new Set(relatedPairs.map((p) => p.buddyInterest.interest_id));
  const mine = useMyFavourites();
  const favouriteTeams = data.favouriteTeams ?? [];
  const favouriteCountries = data.favouriteCountries ?? [];

  const activityStats = (() => {
    const statsMap = new Map<string, { label: string; icon: string; count: number }>();
    for (const post of activityPosts) {
      if (!post.interest) continue;
      const key = post.interest.interest_id;
      const existing = statsMap.get(key) || { label: post.interest.interest_da, icon: post.interest.icon, count: 0 };
      existing.count++;
      statsMap.set(key, existing);
    }
    return Array.from(statsMap.values()).sort((a, b) => b.count - a.count);
  })();

  const memberSince = data.created_at ? new Date(data.created_at).toLocaleDateString("da-DK", { month: "long", year: "numeric" }) : null;

  const totalActivities = activityPosts.length;
  const topActivityKinds = activityStats.length;

  const meta = [
    data.city ? `${data.city}${data.country ? `, ${data.country}` : ""}` : null,
    memberSince ? `Medlem siden ${memberSince}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className={flat ? "pt-8 pb-6 sm:pt-10" : "card-reveal"}>
      <div>
        <div className="grid gap-6 sm:grid-cols-[2fr_3fr] sm:gap-8 lg:grid-cols-[28.75rem_minmax(0,1fr)] lg:gap-12">
          <div>
            <ProfilePhotoDialog avatarUrl={data.avatar_url} name={data.first_name} />
          </div>

          <div className="flex min-w-0 flex-col justify-between gap-8">
            <div>
              <h1 className="text-6xl leading-none tracking-[-0.015em] text-balance break-words sm:text-7xl lg:text-9xl">
                {data.first_name || (isOwn ? "Unavngivet" : "Anonym")}
                {data.age ? `, ${data.age}` : ""}
              </h1>
              {meta && <p className="mt-4 text-ink-muted sm:text-lg">{meta}</p>}
              {data.bio && <p className="mt-4 max-w-prose text-lg text-ink whitespace-pre-line">{data.bio}</p>}
            </div>

            {(totalActivities > 0 || data.interests.length > 0 || (!isOwn && relatedPairs.length > 0)) && (
              <div className="flex flex-wrap gap-x-12 gap-y-4 lg:gap-x-16">
                {data.interests.length > 0 && <Stat value={data.interests.length} label="interesser" />}
                {totalActivities > 0 && (
                  <Stat
                    value={totalActivities}
                    label={totalActivities === 1 ? "aktivitet" : "aktiviteter"}
                    hint={topActivityKinds > 1 ? `på tværs af ${topActivityKinds} typer` : undefined}
                  />
                )}
                {!isOwn && relatedPairs.length > 0 && (
                  <Stat value={relatedPairs.length} label={relatedPairs.length === 1 ? "fælles tråd" : "fælles tråde"} />
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              {isOwn ? (
                <Button asChild size="lg" className="no-underline">
                  <Link to="/profile-edit">
                    <Pencil />
                    Rediger profil
                  </Link>
                </Button>
              ) : (
                <>
                  {onChat && (
                    <Button onClick={onChat} size="lg" title={`Skriv til ${data.first_name || "denne buddy"}`}>
                      <MessageCircle />
                      Skriv
                    </Button>
                  )}
                  {onFollow && (
                    <Button
                      onClick={onFollow}
                      disabled={followLoading}
                      size="lg"
                      variant="outline"
                      title={isFollowing ? "Stop med at følge" : `Følg ${data.first_name || "denne buddy"}`}
                    >
                      {isFollowing ? <Check /> : <UserPlus />}
                      {isFollowing ? "Følger" : "Følg"}
                    </Button>
                  )}
                  {onWave && !waveSent && (
                    <Button onClick={onWave} disabled={sendingWave} size="lg" variant="outline" title="Send highfive">
                      <Hand className={sendingWave ? "animate-bounce" : ""} />
                      Highfive
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Highfive confirmation */}
        {!isOwn && waveSent && (
          <p role="status" className="mt-6 flex items-center gap-3 font-semibold text-ink">
            <Check className="size-5 shrink-0" aria-hidden="true" />
            Highfive sendt! De kan se din besked i chatten.
          </p>
        )}

        {/* Interest badges */}
        {data.interests.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2 border-t-[1.5px] border-ink pt-6">
            {[...data.interests]
              .sort((a, b) => {
                const aShared = !isOwn && myInterestIds?.has(a.interest_id) ? 2 : 0;
                const bShared = !isOwn && myInterestIds?.has(b.interest_id) ? 2 : 0;
                const aRelated = !isOwn && relatedBuddyInterestIds.has(a.interest_id) ? 1 : 0;
                const bRelated = !isOwn && relatedBuddyInterestIds.has(b.interest_id) ? 1 : 0;
                return bShared + bRelated - (aShared + aRelated);
              })
              .map((interest) => {
                const isShared = !isOwn && myInterestIds?.has(interest.interest_id);
                const isRelated = !isOwn && relatedBuddyInterestIds.has(interest.interest_id);
                return (
                  <InterestBadge
                    key={interest.interest_id}
                    name={interest.interest_da}
                    icon={interest.icon}
                    variant={isOwn ? "default" : isShared ? "shared" : isRelated ? "related" : "other"}
                    size="md"
                  />
                );
              })}
          </div>
        )}

        {/* Favourite teams */}
        {favouriteTeams.length + favouriteCountries.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-ink-muted">Holder med</span>
            {favouriteTeams.map((team) => (
              <TeamBadge key={team.id} team={team} shared={!isOwn && mine.teamIds.has(team.id)} />
            ))}
            {favouriteCountries.map((country) => (
              <CountryBadge
                key={countryKey(country)}
                country={country}
                shared={!isOwn && mine.countries.has(countryKey(country))}
              />
            ))}
          </div>
        )}

      </div>
    </section>
  );
}

/* ————————————————————————————————————————————————— */
/* ProfileView — full profile layout                 */
/* ————————————————————————————————————————————————— */

interface ProfileViewProps {
  data: ProfileViewData;
  isOwn: boolean;
  myInterestIds?: Set<string>;
  relatedPairs?: RelatedPair[];
  stravaAthleteId?: number | null;
  activityPosts?: ActivityPost[];
  onDeletePost?: (id: string) => void | Promise<void>;
  onChat?: () => void;
  onWave?: () => void;
  waveSent?: boolean;
  sendingWave?: boolean;
  onFollow?: () => void;
  isFollowing?: boolean;
  followLoading?: boolean;
  error?: string | null;
  hideHero?: boolean;
}

export function ProfileView({
  data,
  isOwn,
  myInterestIds,
  relatedPairs = [],
  stravaAthleteId,
  activityPosts = [],
  onDeletePost,
  onChat,
  onWave,
  waveSent = false,
  sendingWave = false,
  onFollow,
  isFollowing = false,
  followLoading = false,
  error = "",
  hideHero = false,
}: ProfileViewProps) {
  const interestsWithDescriptions = data.interests.filter((i) => i.description);

  const hasMainContent = interestsWithDescriptions.length > 0 || (!isOwn && relatedPairs.length > 0) || activityPosts.length > 0;

  const hasSidebar = data.nonInterests.length > 0 || stravaAthleteId != null || (isOwn && !!data.email) || isOwn;

  return (
    <div className="space-y-12">
      <ErrorBanner message={error} />

      {!hideHero && (
        <ProfileHero
          data={data}
          isOwn={isOwn}
          myInterestIds={myInterestIds}
          relatedPairs={relatedPairs}
          activityPosts={activityPosts}
          onChat={onChat}
          onWave={onWave}
          waveSent={waveSent}
          sendingWave={sendingWave}
          onFollow={onFollow}
          isFollowing={isFollowing}
          followLoading={followLoading}
        />
      )}

      {/* Main + sidebar */}
      <div className={`grid gap-12 ${hasMainContent && hasSidebar ? "lg:grid-cols-3" : ""}`}>
        {/* Main column */}
        {hasMainContent && (
          <div className={`min-w-0 space-y-12 ${hasSidebar ? "lg:col-span-2" : ""}`}>
            {/* Interest descriptions */}
            {interestsWithDescriptions.length > 0 && (
              <Card title="Om interesserne" delay={60}>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {interestsWithDescriptions.map((interest) => (
                    <ActivityBlock key={interest.interest_id} icon={interest.icon} className="flex min-h-72 flex-col justify-end p-6 pt-40">
                      <h3 className="text-3xl leading-tight">{interest.interest_da}</h3>
                      <p
                        className={`mt-1 text-pretty text-white ${
                          (interest.description?.length ?? 0) > 120 ? "text-base" : "font-serif text-2xl leading-tight"
                        }`}
                      >
                        {interest.description}
                      </p>
                    </ActivityBlock>
                  ))}
                </div>
              </Card>
            )}

            {/* Related interests */}
            {!isOwn && relatedPairs.length > 0 && (
              <Card title="Relaterede interesser" delay={120}>
                <div>
                  {relatedPairs.map((pair) => (
                    <div
                      key={`${pair.myInterest.interest_id}-${pair.buddyInterest.interest_id}`}
                      className="flex items-center gap-3 border-b border-rule py-3"
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
                        <span className="text-sm font-medium text-ink">Du: {pair.myInterest.interest_da}</span>
                        <span className="text-ink-muted">→</span>
                        <span className="text-sm font-medium text-ink">
                          {data.first_name || "De"}: {pair.buddyInterest.interest_da}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 w-28">
                        <div className="flex-1 h-1.5 rounded-full bg-fog overflow-hidden">
                          <div className="h-full rounded-full bg-ink" style={{ width: `${Math.round(pair.score * 100)}%` }} />
                        </div>
                        <span className="text-xs text-ink font-medium w-9 text-right tabular-nums">
                          {Math.round(pair.score * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Activity posts */}
            {activityPosts.length > 0 && (
              <Card
                title="Seneste aktiviteter"
                delay={180}
                action={
                  isOwn ? (
                    <Link to="/feed" className="text-xs text-ink hover:underline">
                      Se alle i feed →
                    </Link>
                  ) : null
                }
              >
                <div className="space-y-8">
                  {activityPosts.slice(0, isOwn ? 5 : 10).map((post, i) => (
                    <ActivityPostCard key={post.id} post={post} showAuthor={false} onDelete={isOwn ? onDeletePost : undefined} index={i} />
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Sidebar */}
        {hasSidebar && (
          <aside className="space-y-12">
            {/* Non-interests */}
            {data.nonInterests.length > 0 && (
              <Card title="Ikke noget for mig" delay={120}>
                <div className="flex flex-wrap gap-2">
                  {data.nonInterests.map((interest) => (
                    <InterestBadge
                      key={interest.interest_id}
                      name={interest.interest_da}
                      variant="muted"
                      size="sm"
                      className="line-through"
                    />
                  ))}
                </div>
              </Card>
            )}

            {/* Detaljer (Strava + email combined) */}
            {(stravaAthleteId != null || (isOwn && data.email)) && (
              <Card title="Detaljer" delay={180}>
                <div className="space-y-3">
                  {stravaAthleteId != null && (
                    <a
                      href={`https://www.strava.com/athletes/${stravaAthleteId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-none bg-[#FC4C02]/10 text-[#FC4C02] hover:bg-[#FC4C02]/20 active:scale-[0.96] transition-[background-color,transform] text-sm font-medium"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                        <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169" />
                      </svg>
                      Strava
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {isOwn && data.email && (
                    <div className="flex items-center gap-2 text-sm min-w-0">
                      <Mail className="w-4 h-4 text-ink-muted shrink-0" />
                      <span className="text-ink-muted shrink-0">Email:</span>
                      <span className="text-ink truncate">{data.email}</span>
                    </div>
                  )}
                </div>
              </Card>
            )}
            {isOwn && (
              <Card title="Følger" delay={240}>
                <FollowingCard userId={data.profile_id} />
              </Card>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

/* ————————————————————————————————————————————————— */

function Card({
  title,
  delay = 0,
  action,
  children,
}: {
  title: string;
  delay?: number;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="card-reveal" style={{ animationDelay: `${delay}ms` }}>
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-4xl leading-none text-ink text-balance">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Stat({ value, label, hint }: { value: number; label: string; hint?: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-serif text-6xl leading-none text-ink">{value}</span>
      <span className="mt-2 text-sm text-ink-muted">
        {label}
        {hint ? <span className="hidden sm:inline"> · {hint}</span> : null}
      </span>
    </div>
  );
}
