import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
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

/** A club's crest, unaltered, on a white tile so it reads on any cloth. */
function Crest({ team, className }: { team: MatchTeam; className: string }) {
  if (team.kind !== "club" || !team.crest_path || team.crest_hidden) return <span />;
  return (
    <span className={cn("flex items-center justify-center border border-rule bg-white p-[2.5%]", className)}>
      <img
        src={supabase.storage.from("event-images").getPublicUrl(team.crest_path).data.publicUrl}
        alt=""
        className="h-full w-full object-contain"
      />
    </span>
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
    <div ref={ref} aria-hidden="true" className={cn("relative overflow-hidden bg-sand", className)}>
      {!!size?.width && !!size.height && <WavingCloths home={home} away={away} {...size} />}
      <div className={cn("absolute inset-0 flex items-center justify-between px-[12%]", crestsClassName)}>
        <Crest team={home} className={crestClassName} />
        <Crest team={away} className={crestClassName} />
      </div>
    </div>
  );
}

/** Top of a match's event page: the picture, then the title in a white box. `children` is the action, e.g. the join button. */
export function MatchHero({ event, home, away, children }: MatchTeams & { event: EventWithDetails; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="border border-ink">
        <MatchArt
          home={home}
          away={away}
          className="h-56 w-full border-b border-ink sm:h-[21rem]"
          crestsClassName="px-[14%]"
          crestClassName="size-24 p-3 sm:size-36 sm:p-5"
        />
        <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-8">
          <div className="min-w-0">
            {event.competition && (
              <p className="mb-3 inline-block border border-ink px-2.5 py-1 text-xs font-semibold text-ink">{event.competition}</p>
            )}
            <h1 className="text-5xl leading-none tracking-[-0.015em] text-ink text-balance sm:text-7xl">
              {/* Keeps the dash off the start of a line */}
              {event.title.replace(" –", "\u00a0–")}
            </h1>
            <p className="mt-3 text-ink-muted first-letter:uppercase sm:text-lg">
              {formatEventDate(event)} · {event.venue_name === VENUE_TBD ? event.place_name : event.venue_name}
            </p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
