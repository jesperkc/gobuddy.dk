import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useActivityPostsStore, type ActivityPost } from "@/store/activityPosts";

function timeAgo(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const min = Math.round(diffMs / 60000);
  if (min < 1) return "lige nu";
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} t`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} d`;
  return new Date(dateStr).toLocaleDateString("da-DK", { day: "numeric", month: "short" });
}

interface Props {
  post: ActivityPost;
}

export function ActivityPostInteractions({ post }: Props) {
  const { user } = useAuth();
  const { toggleLike, addComment, deleteComment } = useActivityPostsStore();
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const liked = !!user && post.likes.some((l) => l.profile_id === user.id);
  const likeCount = post.likes.length;
  const canDeleteComment = (commentProfileId: string) => !!user && (commentProfileId === user.id || post.profile_id === user.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || submitting) return;
    setSubmitting(true);
    await addComment(post.id, draft);
    setDraft("");
    setSubmitting(false);
  };

  return (
    <div className="mt-4">
      {/* Action bar */}
      <div className="flex items-center gap-5 border-y border-rule py-2.5">
        <Button
          type="button"
          variant={liked ? "default" : "outline"}
          onClick={() => toggleLike(post.id)}
          disabled={!user}
          aria-pressed={liked}
          aria-label={`${liked ? "Fjern highfive" : "Giv highfive"}, ${likeCount} indtil nu`}
        >
          Highfive{likeCount > 0 && ` · ${likeCount}`}
          {liked && <Check aria-hidden="true" />}
        </Button>

        <span className="text-[15px] font-semibold text-ink">
          {post.comments.length} {post.comments.length === 1 ? "kommentar" : "kommentarer"}
        </span>
      </div>

      {/* Comments list */}
      {post.comments.length > 0 && (
        <ul className="mt-5 space-y-4">
          {post.comments.map((c) => (
            <li key={c.id} className="flex items-start gap-3 group">
              {c.profile && (
                <Link to="/buddy/$slug" params={{ slug: c.profile.slug }} className="no-underline shrink-0">
                  <Avatar className="h-9 w-9 text-xs">
                    {c.profile.avatar_url && <AvatarImage src={c.profile.avatar_url} alt={c.profile.first_name || ""} />}
                    <AvatarFallback className="">
                      {c.profile.first_name?.slice(0, 2).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                </Link>
              )}

              <div className="flex-1 min-w-0">
                <div>
                  {c.profile && (
                    <Link
                      to="/buddy/$slug"
                      params={{ slug: c.profile.slug }}
                      className="text-[15px] font-semibold text-ink hover:text-ink no-underline"
                    >
                      {c.profile.first_name || "Ukendt"}
                    </Link>
                  )}
                  <p className="text-[15px] text-ink whitespace-pre-wrap break-words">{c.body}</p>
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-xs text-ink-muted">{timeAgo(c.created_at)}</span>
                  {canDeleteComment(c.profile_id) && (
                    <button
                      type="button"
                      onClick={() => deleteComment(post.id, c.id)}
                      className="text-xs text-ink-muted hover:text-chestnut inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity"
                      aria-label="Slet kommentar"
                    >
                      <Trash2 className="h-3 w-3" />
                      Slet
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Composer */}
      {user && (
        <form onSubmit={handleSubmit} className="mt-5 flex items-center gap-3">
          <Input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Skriv en kommentar"
            aria-label="Skriv en kommentar"
            maxLength={2000}
            className="h-11 flex-1"
          />
          <Button type="submit" disabled={!draft.trim() || submitting}>
            Send
          </Button>
        </form>
      )}
    </div>
  );
}
