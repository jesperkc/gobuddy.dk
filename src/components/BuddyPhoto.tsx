import { useState } from "react";
import { cn } from "@/lib/utils";

/** Same order as AVATAR_COLOURS in ui/avatar.tsx, so a person has one colour everywhere. */
const COLOURS = ["bg-jungle text-heath", "bg-chestnut text-heath", "bg-bice text-heath", "bg-sienna text-indian", "bg-rifle text-russian"];

interface BuddyPhotoProps {
  name: string | null | undefined;
  avatarUrl?: string | null;
  /** Sets the size, e.g. "aspect-square w-full". */
  className?: string;
}

/**
 * A buddy's picture in a large square-cornered field. Without a picture: big initials on a
 * palette colour, always the same colour for the same name. Decorative, so show the name as text too.
 */
export function BuddyPhoto({ name, avatarUrl, className }: BuddyPhotoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (avatarUrl && avatarUrl !== failedUrl) {
    return <img src={avatarUrl} alt="" loading="lazy" onError={() => setFailedUrl(avatarUrl)} className={cn("block bg-fog object-cover", className)} />;
  }

  const initials = name?.slice(0, 2).toUpperCase() || "?";
  const colour = COLOURS[[...initials].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLOURS.length];
  return (
    <span aria-hidden="true" className={cn("@container flex items-center justify-center overflow-hidden", colour, className)}>
      <span className="font-serif text-[42cqw] leading-none">{initials}</span>
    </span>
  );
}
