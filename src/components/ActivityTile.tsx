import { InterestIcon } from "@/components/InterestIcon";
import { cn } from "@/lib/utils";

/** Component library: the colour carries the activity, the same colour for the same activity everywhere. */
const ACTIVITY_COLOURS: Record<string, string> = {
  biking: "bg-sienna text-indian",
  "gravel-cycling": "bg-sienna text-indian",
  "mountain-biking": "bg-sienna text-indian",
  "padel-tennis": "bg-chestnut text-white",
  running: "bg-rifle text-russian",
  hiking: "bg-bice text-white",
};

export function ActivityTile({ icon, className }: { icon?: string | null; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex h-20 w-28 shrink-0 items-center justify-center", ACTIVITY_COLOURS[icon ?? ""] ?? "bg-jungle text-shelduck", className)}>
      <InterestIcon icon={icon} size={36} />
    </span>
  );
}
