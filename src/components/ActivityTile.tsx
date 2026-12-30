import { InterestIcon } from "@/components/InterestIcon";
import { cn } from "@/lib/utils";

/**
 * Component library: the colour carries the activity, the same colour for the same activity everywhere.
 * The text colour is for the icon and the title; longer text on top is white.
 */
const ACTIVITY_COLOURS: Record<string, string> = {
  biking: "bg-sienna text-indian",
  cycling: "bg-sienna text-indian",
  "gravel-cycling": "bg-sienna text-indian",
  "mountain-biking": "bg-sienna text-indian",
  "padel-tennis": "bg-chestnut text-heath",
  padel: "bg-chestnut text-heath",
  running: "bg-rifle text-russian",
  hiking: "bg-bice text-heath",
  hike: "bg-bice text-heath",
  concert: "bg-notify text-heath",
};

/** Activities without a colour of their own share the dark green. */
export const activityColour = (icon?: string | null) => ACTIVITY_COLOURS[icon ?? ""] ?? "bg-jungle text-heath";

/** Small tile with the icon running off the right edge. */
export function ActivityTile({ icon, className }: { icon?: string | null; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("relative block h-20 w-28 shrink-0 overflow-hidden", activityColour(icon), className)}>
      <InterestIcon icon={icon} className="absolute -right-[8%] top-1/2 h-[95%] w-auto -translate-y-1/2" />
    </span>
  );
}

interface ActivityBlockProps {
  icon?: string | null;
  className?: string;
  /** Size and place of the icon, when the default in the top right corner doesn't fit. */
  iconClassName?: string;
  children?: React.ReactNode;
}

/** A large field in the activity's colour, with the icon running off the edge behind the content. */
export function ActivityBlock({ icon, className, iconClassName, children }: ActivityBlockProps) {
  return (
    <div className={cn("on-dark relative isolate overflow-hidden", activityColour(icon), className)}>
      <InterestIcon icon={icon} className={cn("absolute -right-8 -top-3 -z-10 size-44", iconClassName)} />
      {children}
    </div>
  );
}
