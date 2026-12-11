import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Calendar, MapPin, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { type EventWithDetails, formatEventDate, type MatchTeam, type MatchTeams, VENUE_TBD } from "@/store/events";

/** undefined while loading, null when there is no flag to show. */
function useFlag(team: MatchTeam): string | null | undefined {
  const code = team.kind === "national" ? team.country_code : null;
  const [flag, setFlag] = useState<{ code: string; url: string | null }>();
  useEffect(() => {
    if (!code) return;
    let stale = false;
    import("@/lib/flags")
      .then(({ flagUrl }) => flagUrl(code))
      .catch(() => null)
      .then((url) => {
        if (!stale) setFlag({ code, url });
      });
    return () => {
      stale = true;
    };
  }, [code]);
  if (!code) return null;
  return flag?.code === code ? flag.url : undefined;
}

/** Width / height of the flag files. */
const FLAG_RATIO = 4 / 3;

interface ClothProps {
  team: MatchTeam;
  width: number;
  height: number;
  /** The part of the width that is visible, so a flag is centred there. */
  from: number;
  to: number;
  gradientId: string;
}

/** One team's cloth: its flag, its colour, or GoBuddy's colours when we know neither. */
function Cloth({ team, width, height, from, to, gradientId }: ClothProps) {
  const flag = useFlag(team);
  if (flag) {
    // Cover the visible part. Safari ignores preserveAspectRatio="slice" for SVG images, so work out the size here.
    const flagWidth = Math.max((to - from) * width, height * FLAG_RATIO);
    const flagHeight = flagWidth / FLAG_RATIO;
    return (
      <image
        href={flag}
        x={((from + to) * width - flagWidth) / 2}
        y={(height - flagHeight) / 2}
        width={flagWidth}
        height={flagHeight}
      />
    );
  }
  if (flag === undefined) return null;
  return <rect width={width} height={height} fill={team.color ?? `url(#${gradientId})`} />;
}

/** Light and dark bands across the cloth, which read as folds. */
function foldStops(width: number) {
  return Array.from({ length: 61 }, (_, i) => {
    const x = i / 60;
    const light = Math.sin(x * Math.PI * 2 * (width / 420) + 1.3) * 0.55 + Math.sin(x * Math.PI * 2 * (width / 170) + 0.4) * 0.25;
    // Weaker light than shadow, so the light folds don't wash out the team's colour
    return <stop key={i} offset={x} stopColor={light > 0 ? "#fff" : "#000"} stopOpacity={light > 0 ? light * 0.28 : -light * 0.42} />;
  });
}

/** Two waving cloths that blend into each other through a soft diagonal seam. */
function WavingCloths({ home, away, width, height }: MatchTeams & { width: number; height: number }) {
  const id = useId();
  const national = home.kind === "national";
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="absolute inset-0">
      <defs>
        <filter id={`${id}wave`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={`${2.4 / width} ${0.9 / height}`} numOctaves={2} seed={national ? 3 : 7} />
          <feDisplacementMap in="SourceGraphic" scale={width * 0.07} xChannelSelector="R" yChannelSelector="G" />
          {/* The displacement leaves jagged edges */}
          <feGaussianBlur stdDeviation={0.6} />
        </filter>
        <linearGradient id={`${id}folds`} x1="0" x2="1" y1="0" y2="0.18">
          {foldStops(width)}
        </linearGradient>
        <linearGradient id={`${id}seam`} x1="0" x2="1" y1="0" y2="0.25">
          <stop offset="0.38" stopColor="#fff" />
          <stop offset="0.62" stopColor="#000" />
        </linearGradient>
        <mask id={`${id}home`}>
          <rect width={width} height={height} fill={`url(#${id}seam)`} />
        </mask>
        <linearGradient id={`${id}gobuddy`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" className="[stop-color:var(--brand-blue)]" />
          <stop offset="1" className="[stop-color:var(--brand-green)]" />
        </linearGradient>
      </defs>
      <g filter={`url(#${id}wave)`}>
        {/* Larger than the frame, so the waves never pull an edge into view */}
        <g transform={`translate(${-width * 0.06} ${-height * 0.08}) scale(1.12 1.16)`}>
          <Cloth team={away} width={width} height={height} from={0.15} to={1} gradientId={`${id}gobuddy`} />
          <g mask={`url(#${id}home)`}>
            <Cloth team={home} width={width} height={height} from={0} to={0.75} gradientId={`${id}gobuddy`} />
          </g>
          <rect width={width} height={height} fill={`url(#${id}folds)`} />
        </g>
      </g>
    </svg>
  );
}

/** A club's crest, unaltered. The white outline keeps dark crests visible on dark cloth. */
function Crest({ team, className }: { team: MatchTeam; className: string }) {
  if (team.kind !== "club" || !team.crest_path || team.crest_hidden) return <span />;
  return (
    <img
      src={supabase.storage.from("event-images").getPublicUrl(team.crest_path).data.publicUrl}
      alt=""
      className={cn(
        "object-contain [filter:drop-shadow(0_0_1px_white)_drop-shadow(0_0_1px_white)_drop-shadow(0_0_1px_white)_drop-shadow(0_0_4px_white)_drop-shadow(0_8px_12px_rgb(0_0_0/0.45))]",
        className,
      )}
    />
  );
}

interface MatchArtProps extends MatchTeams {
  /** Sets the size. */
  className?: string;
  /** Where the crests sit. Default: centred. */
  crestsClassName?: string;
  /** Size of the crests. The files are 143 px wide, so they get softer above that. */
  crestClassName?: string;
}

/**
 * Picture of a match: two waving flags, or two cloths in the clubs' colours with
 * the crests on top. Purely decorative, so always show the match's title as well.
 */
export function MatchArt({ home, away, className, crestsClassName, crestClassName = "size-20" }: MatchArtProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();

  // Drawn at its real size, so waves and flags keep their proportions on every screen
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = el;
      setSize((s) => (s?.width === width && s.height === height ? s : { width, height }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className={cn("relative overflow-hidden bg-gray-300", className)}>
      {!!size?.width && !!size.height && <WavingCloths home={home} away={away} {...size} />}
      <div className={cn("absolute inset-0 flex items-center justify-between px-[12%]", crestsClassName)}>
        <Crest team={home} className={crestClassName} />
        <Crest team={away} className={crestClassName} />
      </div>
    </div>
  );
}

/** Top of a match's event page. `children` is the action, e.g. the join button. */
export function MatchHero({ event, home, away, children }: MatchTeams & { event: EventWithDetails; children?: ReactNode }) {
  return (
    <div className="relative isolate">
      <MatchArt
        home={home}
        away={away}
        className="h-[26rem] w-full sm:h-[30rem]"
        crestsClassName="mx-auto max-w-5xl items-start px-[12%] pt-10"
        crestClassName="size-20 sm:size-36 lg:size-52"
      />
      <div className="absolute inset-0 bg-linear-to-b from-transparent from-25% via-black/65 via-55% to-black/90 sm:from-35% sm:via-65% lg:from-50% lg:via-72%" />
      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-6 text-white sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:pb-9 lg:px-8">
          <div className="min-w-0">
            {event.competition && (
              <Badge className="gap-1.5 rounded-full bg-white px-3 py-1 text-blue-800 hover:bg-white">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                {event.competition}
              </Badge>
            )}
            <h1 className="mt-2 text-balance text-3xl font-extrabold leading-tight [text-shadow:0_2px_16px_rgb(0_0_0/0.5)] sm:text-5xl">
              {/* Keeps the dash off the start of a line */}
              {event.title.replace(" –", "\u00a0–")}
            </h1>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 sm:text-lg">
              <span className="flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="first-letter:capitalize">{formatEventDate(event)}</span>
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                {event.venue_name === VENUE_TBD ? event.place_name : event.venue_name}
              </span>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
