import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Small round count, e.g. of unread things. Nothing for zero. */
export function CountBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <Badge aria-hidden="true" className={cn("h-5 min-w-5 justify-center rounded-full px-1 text-xs", className)}>
      {count > 99 ? "99+" : count}
    </Badge>
  );
}
