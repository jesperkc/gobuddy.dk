import { Link } from "@tanstack/react-router";
import { ExternalLink, Trash2, Lock } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { ActivityPost } from "@/store/activityPosts";
import { ActivityBlock } from "@/components/ActivityTile";
import { InterestIcon } from "@/components/InterestIcon";
import { ActivityPostInteractions } from "@/components/ActivityPostInteractions";
import { cn } from "@/lib/utils";

interface ActivityPostCardProps {
  post: ActivityPost;
  showAuthor?: boolean;
  onDelete?: (postId: string) => void;
  index?: number;
}

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  // Compare calendar dates, not raw millisecond difference
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "I dag";
  if (diffDays === 1) return "I går";
  if (diffDays < 7) return `${diffDays} dage siden`;
  return date.toLocaleDateString("da-DK", {
    day: "numeric",
    month: "short",
    year: diffDays > 365 ? "numeric" : undefined,
  });
}

/** The post's numbers, split so the value can be set large with its unit below. */
function statsOf(post: ActivityPost): { value: string; unit: string }[] {
  const stats: { value: string; unit: string }[] = [];
  if (post.distance_m) {
    stats.push(
      post.distance_m >= 1000
        ? { value: (post.distance_m / 1000).toFixed(1).replace(".", ","), unit: "km" }
        : { value: `${Math.round(post.distance_m)}`, unit: "meter" },
    );
  }
  if (post.duration_s) {
    const minutes = Math.max(1, Math.round(post.duration_s / 60));
    stats.push(
      minutes >= 60
        ? { value: `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`, unit: "timer" }
        : { value: `${minutes}`, unit: minutes === 1 ? "minut" : "minutter" },
    );
  }
  if (post.elevation_m) stats.push({ value: `${Math.round(post.elevation_m)}`, unit: "højdemeter" });
  return stats;
}

/**
 * One post. With photos: the numbers large in serif, then the photos.
 * Without photos the activity's colour carries the post.
 */
export function ActivityPostCard({ post, showAuthor = true, onDelete, index = 0 }: ActivityPostCardProps) {
  const stats = statsOf(post);
  const hasMedia = post.media?.length > 0;
  const onColour = !hasMedia && !!post.interest;
  const quiet = onColour ? "text-white" : "text-ink-muted";
  const author = showAuthor ? post.profile : null;

  const content = (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {author && (
            <Link to="/buddy/$slug" params={{ slug: author.slug }} tabIndex={-1} aria-hidden="true" className="shrink-0">
              <Avatar className="h-12 w-12 text-sm">
                {author.avatar_url && <AvatarImage src={author.avatar_url} alt="" />}
                <AvatarFallback>{author.first_name?.slice(0, 2).toUpperCase() || "?"}</AvatarFallback>
              </Avatar>
            </Link>
          )}
          <div className="min-w-0">
            {author && (
              <Link
                to="/buddy/$slug"
                params={{ slug: author.slug }}
                className={cn("block truncate font-semibold no-underline hover:underline", onColour ? "text-white hover:text-white" : "text-ink hover:text-ink")}
              >
                {author.first_name || "Ukendt"}
              </Link>
            )}
            {post.activity_date && <p className={cn("text-sm", quiet)}>{formatRelativeDate(post.activity_date)}</p>}
          </div>
        </div>
        {!onColour && post.interest && <InterestIcon icon={post.interest.icon} size={40} title={post.interest.interest_da} className="text-ink" />}
      </div>

      <div className={cn(onColour ? "mt-auto pt-14 pr-24 sm:pr-40" : "mt-4")}>
        <h3 className="text-3xl leading-tight break-words">
          {post.title}
          {post.private && (
            <span title="Privat aktivitet, kun synlig for dig" className="ml-2 inline-flex align-middle">
              <Lock className="h-4 w-4" aria-label="Privat aktivitet" />
            </span>
          )}
        </h3>
        {post.description && <p className={cn("mt-2 whitespace-pre-line break-words", onColour ? "text-white" : "text-ink")}>{post.description}</p>}
      </div>

      {stats.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-x-7 gap-y-3" aria-label="Aktivitetsdata">
          {stats.map(({ value, unit }) => (
            <li key={unit} className={cn("flex flex-col", !onColour && "border-l border-rule pl-4")}>
              <span className="font-serif text-6xl leading-none">{value}</span>
              <span className={cn("mt-1 text-sm", quiet)}>{unit}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  return (
    <article className={cn("card-reveal pb-2", !onColour && "border-t-[1.5px] border-ink pt-6 text-ink")} style={{ animationDelay: `${index * 60}ms` }}>
      {onColour ? (
        <ActivityBlock icon={post.interest!.icon} className="flex min-h-72 flex-col p-5 sm:p-7" iconClassName="size-44 sm:size-60">
          <span className="sr-only">{post.interest!.interest_da}</span>
          {content}
        </ActivityBlock>
      ) : (
        content
      )}

      {hasMedia && (
        <div className={cn("mt-5 grid gap-1", post.media.length > 1 && "grid-cols-2")}>
          {post.media.map((m, i) => (
            <img
              key={m.id}
              src={m.url}
              alt=""
              className={cn(
                "w-full object-cover",
                post.media.length === 1 ? "max-h-[32rem]" : "aspect-square",
                // An odd last picture fills the row
                post.media.length > 1 && post.media.length % 2 === 1 && i === post.media.length - 1 && "col-span-2 aspect-video",
              )}
              loading="lazy"
            />
          ))}
        </div>
      )}

      {(post.source_url || onDelete) && (
        <div className="mt-3 flex items-center justify-between gap-4 text-sm">
          {post.source_url ? (
            <a
              href={post.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-ink-muted hover:text-ink"
            >
              Se på {post.source === "strava" ? "Strava" : "siden"}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span />
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(post.id)}
              className="inline-flex items-center gap-1.5 text-ink-muted transition-colors hover:text-chestnut"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Slet indlæg
            </button>
          )}
        </div>
      )}

      <ActivityPostInteractions post={post} />
    </article>
  );
}
