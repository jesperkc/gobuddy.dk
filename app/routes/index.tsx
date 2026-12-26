import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { UnauthedRoute } from "@/components/UnauthedRoute";
import { supabase } from "@/lib/supabase";
import { dateLocal } from "@/lib/localDate";
import { formatDateRange, isMultiDay, VENUE_TBD } from "@/store/events";
import { getOnboardingResume, useOnboardingStore } from "@/store/onboarding";
import { BuddyIllustration, MeetIllustration, ProfileIllustration } from "@/components/landing/StepIllustrations";
import "@/components/landing/landing.css";
import heroImg from "@/assets/landing/hero-cyclists.webp";
import cyclingImg from "@/assets/landing/interest-cycling.webp";
import tennisImg from "@/assets/landing/interest-tennis.webp";
import fitnessImg from "@/assets/landing/interest-fitness.webp";
import runningImg from "@/assets/landing/interest-running.webp";
import padelImg from "@/assets/landing/interest-padel.webp";
import hikersImg from "@/assets/landing/hikers.webp";
import concertBlueImg from "@/assets/landing/concert-blue.webp";
import concertHandsImg from "@/assets/landing/concert-hands.webp";
import concertLasersImg from "@/assets/landing/concert-lasers.webp";

const FEATURED_INTERESTS = [
  { slug: "cykling", name: "Cykling", img: cyclingImg, bw: false },
  { slug: "tennis", name: "Tennis", img: tennisImg, bw: false },
  { slug: "fitness", name: "Fitness", img: fitnessImg, bw: true },
  { slug: "loeb", name: "Løb", img: runningImg, bw: false },
  { slug: "padel-tennis", name: "Padel", img: padelImg, bw: false },
];

/** Used for big events that have no picture of their own. */
const EVENT_FALLBACK_IMAGES = [concertBlueImg, concertHandsImg, concertLasersImg];

const MAX_MATCHES = 5;
const MAX_OTHER_EVENTS = 3;

type PublicEvent = {
  event_id: string;
  slug: string;
  title: string;
  event_date: string;
  end_date: string | null;
  venue_name: string | null;
  place_name: string;
  competition: string | null;
  home_team_id: number | null;
  image_url: string | null;
  source: string | null;
};

/** Upcoming official events (matches, concerts). Spectator events only; never meetups. */
function useUpcomingOfficialEvents() {
  const [matches, setMatches] = useState<PublicEvent[]>([]);
  const [others, setOthers] = useState<PublicEvent[]>([]);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("events")
      .select("event_id, slug, title, event_date, end_date, venue_name, place_name, competition, home_team_id, image_url, source")
      .eq("kind", "official")
      .eq("date_type", "specific")
      .is("cancelled_at", null)
      .is("hidden_at", null)
      // A festival stays on the list until its last day
      .or(`event_date.gte.${dateLocal()},end_date.gte.${dateLocal()}`)
      .order("event_date", { ascending: true })
      .order("event_time", { ascending: true })
      .limit(60)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const rows = data as PublicEvent[];
        setMatches(rows.filter((e) => e.home_team_id !== null).slice(0, MAX_MATCHES));
        setOthers(rows.filter((e) => e.home_team_id === null).slice(0, MAX_OTHER_EVENTS));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { matches, others };
}

/** How many interests there are besides the featured ones. */
function useMoreInterestsCount() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    supabase
      .from("interests")
      .select("interest_id", { count: "exact", head: true })
      .or("custom.is.null,custom.eq.false")
      .then(({ count }) => {
        if (count) setCount(Math.max(count - FEATURED_INTERESTS.length, 0));
      });
  }, []);
  return count;
}

const dateOf = (iso: string) => new Date(`${iso}T00:00:00`);
const monthShort = (iso: string) => dateOf(iso).toLocaleDateString("da-DK", { month: "short" }).replace(".", "");
const dayLabel = (iso: string) => {
  const s = dateOf(iso).toLocaleDateString("da-DK", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** The sport of an imported match. Hand-made events have none. */
const matchSport = (e: PublicEvent) =>
  e.source === "highlightly-hockey" ? "Ishockey"
  : e.source === "highlightly-handball" ? "Håndbold"
  : e.source === "highlightly" ? "Fodbold"
  : null;

/** "Superliga · Parken, København". Leaves out the venue until it's announced. */
function matchWhere(e: PublicEvent) {
  const place = e.venue_name === VENUE_TBD ? null : e.place_name;
  return [e.competition, place].filter(Boolean).join(" · ");
}

function Hero() {
  return (
    <header className="lp-hero">
      <img className="lp-hero-img" src={heroImg} alt="To venner griner på cykeltur" fetchPriority="high" />
      <div className="lp-hero-shade" />
      <nav className="lp-nav lp-wrap" aria-label="Hovedmenu">
        <Link to="/" className="lp-disp lp-logo">
          gobuddy
        </Link>
        <div className="flex-auto" />
        <a href="#sadan" className="lp-nav-opt">
          Sådan virker det
        </a>
        <a href="#interesser" className="lp-nav-opt">
          Interesser
        </a>
        <Link to="/artikler" className="lp-nav-opt">
          Artikler
        </Link>
        <Link to="/login">Log ind</Link>
      </nav>
      <div className="lp-hero-body lp-wrap">
        <ResumeBanner />
        <h1 className="lp-serif lp-xl">Mød dine nye bedste venner</h1>
        <p className="lp-hero-lead">Find nogen tæt på dig at løbe, spille padel eller gå til kamp og koncert med.</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/interests" className="lp-btn lp-btn-light">
            Opret gratis profil
          </Link>
          <a href="#sadan" className="lp-btn lp-btn-outline">
            Sådan virker det
          </a>
        </div>
      </div>
    </header>
  );
}

function ResumeBanner() {
  const { name, age, interests, interestsLater, coordinates } = useOnboardingStore();
  const resume = getOnboardingResume({ name, age, interests, interestsLater, coordinates });
  if (!resume) return null;

  return (
    <Link
      to={resume.to}
      className="group flex w-fit max-w-full items-center gap-3 rounded-full bg-white py-2 pl-4 pr-2 text-sm !text-gray-900 shadow-sm"
    >
      <span className="truncate">
        {name ? `Velkommen tilbage, ${name}.` : "Velkommen tilbage."}{" "}
        <span className="hidden sm:inline text-gray-600">Din profil er på trin {resume.step} af 3.</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gray-900 px-3 py-1 font-medium text-white">
        Fortsæt
        <ArrowRight className="h-3.5 w-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function Interests() {
  const more = useMoreInterestsCount();
  return (
    <section id="interesser" className="lp-section">
      <div className="lp-wrap" style={{ paddingBottom: 32 }}>
        <h2 className="lp-serif lp-l">Find din interesse</h2>
      </div>
      <ul className="lp-wrap lp-int-grid list-none m-0">
        {FEATURED_INTERESTS.map((i) => (
          <li key={i.slug}>
            <Link to="/interesser/$slug" params={{ slug: i.slug }} className="lp-int">
              <img src={i.img} alt="" loading="lazy" className={i.bw ? "lp-bw" : undefined} />
              <span className="lp-disp">{i.name}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/interesser" className="lp-int">
            <span className="lp-int-more">
              <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <path d="M22 6v32M6 22h32" />
              </svg>
              {more ? <span>{more} flere</span> : null}
            </span>
            <span className="lp-disp">Se alle interesser</span>
          </Link>
        </li>
      </ul>
    </section>
  );
}

function Matches({ matches }: { matches: PublicEvent[] }) {
  if (matches.length === 0) return null;
  return (
    <section className="lp-dark">
      <div className="lp-wrap lp-section lp-split">
        <div className="lp-split-intro">
          <h2 className="lp-serif lp-l">Tag med til kampen</h2>
          <p>Find nogen at følges med til fodbold, håndbold eller ishockey.</p>
          <Link to="/activities/official" className="lp-link self-start">
            Se alle kampe →
          </Link>
        </div>
        <ul className="lp-ev-list">
          {matches.map((e) => (
            <li key={e.event_id}>
              <Link to="/activities/$slug" params={{ slug: e.slug }} className="lp-ev">
                <div className="lp-ev-date">
                  <span className="lp-disp">{dateOf(e.event_date).getDate()}</span>
                  <br />
                  <span className="lp-label">{monthShort(e.event_date)}</span>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
                    <span className="lp-disp lp-ev-title">{e.title}</span>
                    {matchSport(e) && <span className="lp-label lp-ev-tag">{matchSport(e)}</span>}
                  </div>
                  <div className="lp-ev-sub">{matchWhere(e)}</div>
                </div>
                <span className="lp-ev-go">Find følgeskab →</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function BigEvents({ events }: { events: PublicEvent[] }) {
  if (events.length === 0) return null;
  return (
    <section className="lp-wrap lp-section">
      <div className="lp-head">
        <h2 className="lp-serif lp-l">Ingen grund til at gå alene</h2>
        <Link to="/activities/official" className="lp-link" style={{ padding: "10px 0" }}>
          Se alle koncerter →
        </Link>
      </div>
      <ul className="lp-cards list-none m-0 p-0">
        {events.map((e, i) => (
          <li key={e.event_id}>
            <Link to="/activities/$slug" params={{ slug: e.slug }} className="lp-card">
              <div className="lp-card-media">
                <img src={e.image_url ?? EVENT_FALLBACK_IMAGES[i % EVENT_FALLBACK_IMAGES.length]} alt="" loading="lazy" />
                <span className="lp-label lp-card-date">
                  {isMultiDay(e) ? formatDateRange(e.event_date, e.end_date!, "short").replace(/ \d{4}$/, "").replace(/(\p{L})\./gu, "$1") : dayLabel(e.event_date)}
                </span>
              </div>
              <div>
                <div className="lp-disp lp-card-title">{e.title}</div>
                <div className="lp-card-sub">{e.place_name}</div>
              </div>
              <span className="lp-card-go">Find nogen at mødes&nbsp;med →</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Sharing() {
  return (
    <section className="lp-forest">
      <img src={hikersImg} alt="To venner på vandretur op ad en sti" loading="lazy" />
      <div className="lp-forest-body">
        <div className="lp-label lp-forest-kicker">Det handler om at dele</div>
        <h2 className="lp-serif lp-l">Det meste er sjovere sammen.</h2>
        <p>En cykeltur, en kamp, en koncert eller en kop kaffe. GoBuddy handler om at finde nogen at dele oplevelserne med.</p>
        <a href="#sadan" className="lp-forest-btn">
          Se hvordan det virker
          <svg width="28" height="12" viewBox="0 0 28 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M0 6h26M21 1l5 5-5 5" />
          </svg>
        </a>
      </div>
    </section>
  );
}

const STEPS = [
  { title: "Opret din profil", text: "Fortæl hvad du dyrker, hvad du gerne vil se, og hvor du holder til.", Illustration: ProfileIllustration },
  {
    title: "Find din buddy",
    text: "Vi viser dig folk i nærheden med de samme interesser. Du bestemmer, hvem du skriver til.",
    Illustration: BuddyIllustration,
  },
  { title: "Aftal og kom afsted", text: "Find et tidspunkt og et mødested. Til træningen, kampen eller koncerten.", Illustration: MeetIllustration },
];

function Steps() {
  return (
    <section id="sadan" className="lp-wrap lp-section scroll-mt-4">
      <div className="lp-head">
        <h2 className="lp-serif lp-l">Sådan kommer du i gang</h2>
      </div>
      <ol className="lp-steps">
        {STEPS.map(({ title, text, Illustration }, i) => (
          <li key={title} className="lp-step">
            <div className="lp-step-head">
              <span className="lp-disp" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="lp-disp">{title}</h3>
            </div>
            <Illustration />
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const FAQ = [
  { q: "Hvad koster det?", a: "Det er gratis at oprette en profil og komme i gang med GoBuddy." },
  { q: "Hvem bestemmer?", a: "Du vælger selv, hvem du kontakter, og hvilke aktiviteter du har lyst til at dele." },
  { q: "Hvad kan vi lave?", a: "Alt fra sport og friluftsliv til koncerter, kultur og en kop kaffe." },
  {
    q: "Er der buddies overalt?",
    a: "Udvalget afhænger af, hvem der har oprettet en profil. Du kan selv være med til at starte nye forbindelser.",
  },
];

function Faq() {
  return (
    <>
      <div className="lp-wrap">
        <hr className="lp-rule" />
      </div>
      <section className="lp-wrap lp-section lp-split" style={{ gap: "56px 80px" }}>
        <h2 className="lp-serif lp-l" style={{ flex: "1 1 320px" }}>
          Godt at vide.
        </h2>
        <div className="lp-faq">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <h3 className="lp-disp">{q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Closing() {
  return (
    <section className="lp-close">
      <div className="lp-wrap lp-close-inner">
        <h2 className="lp-serif lp-xl">
          Hvem tager
          <br />
          du med?
        </h2>
        <div className="lp-close-cta">
          <p>Det er gratis at oprette en profil.</p>
          <Link to="/interests" className="lp-btn lp-btn-light self-start">
            Opret gratis profil
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="lp-foot">
      <div className="lp-wrap lp-foot-inner">
        <span className="lp-disp" style={{ fontSize: 22 }}>
          gobuddy
        </span>
        <nav aria-label="Sidefod">
          <Link to="/artikler">Artikler</Link>
          <Link to="/privatlivspolitik">Privatlivspolitik</Link>
          <Link to="/login">Log ind</Link>
        </nav>
      </div>
    </footer>
  );
}

function Index() {
  const { matches, others } = useUpcomingOfficialEvents();

  // A link to /#sadan arrives before the page is rendered, so scroll here. Events and pictures
  // load afterwards and move the section, so keep it in place until the visitor takes over.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const section = id ? document.getElementById(id) : null;
    if (!section) return;

    const observer = new ResizeObserver(() => section.scrollIntoView());
    observer.observe(document.body);
    const takeover = ["wheel", "touchstart", "keydown", "mousedown"] as const;
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
      takeover.forEach((type) => window.removeEventListener(type, stop));
    };
    const timer = setTimeout(stop, 4000);
    takeover.forEach((type) => window.addEventListener(type, stop, { passive: true }));
    return stop;
  }, []);

  return (
    <div className="lp min-h-screen">
      <Hero />
      <main>
        <Interests />
        <Matches matches={matches} />
        <BigEvents events={others} />
        <Sharing />
        <Steps />
        <Faq />
        <Closing />
      </main>
      <Footer />
    </div>
  );
}

function UnauthedIndex() {
  return (
    <UnauthedRoute>
      <Index />
    </UnauthedRoute>
  );
}

export const Route = createFileRoute("/")({
  component: UnauthedIndex,
});
