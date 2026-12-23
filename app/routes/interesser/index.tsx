import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, ArrowRight, X } from "lucide-react";
import { DefaultLayout } from "../../../src/components/AppShell";
import { supabase } from "../../../src/lib/supabase";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InterestIcon } from "@/components/InterestIcon";
import { INTEREST_ICON_PATHS } from "@/components/interest-icons";
import { ActivityBlock } from "@/components/ActivityTile";
import { SectionHeader } from "@/components/SectionHeader";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface Interest {
  interest_id: string;
  slug: string;
  interest_da: string;
  interest_en: string;
  icon: string | null;
  onboarding: boolean;
  /** Only used to order the popular row; never shown (the user base is still small). */
  popularity: number;
}

const MAX_POPULAR = 8;

/** Lowercase and fold Danish letters so "lob" finds "Løb" and "aegt" finds "Fægtning". */
function fold(value: string) {
  return value
    .toLocaleLowerCase("da")
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Interest icon, or a quiet dot when no icon has been drawn for it yet. */
function InterestGlyph({ interest, size, className }: { interest: Interest; size: number; className?: string }) {
  if (interest.icon && INTEREST_ICON_PATHS[interest.icon]) {
    return <InterestIcon icon={interest.icon} size={size} className={className} />;
  }
  return (
    <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <span className="block h-1.5 w-1.5 rounded-full bg-current opacity-40" />
    </span>
  );
}

function PopularTile({ interest, index }: { interest: Interest; index: number }) {
  return (
    <Link
      to="/interesser/$slug"
      params={{ slug: interest.slug }}
      className="group card-reveal block no-underline transition-opacity hover:opacity-90"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <ActivityBlock
        icon={interest.icon}
        className="flex h-40 flex-col justify-end p-4 sm:h-56 sm:p-6"
        iconClassName="-right-5 -top-2 size-24 sm:-right-8 sm:size-40"
      >
        <h3 className="text-2xl leading-tight break-words sm:text-3xl">{interest.interest_da}</h3>
        <p className="text-sm font-medium text-white">Se buddies</p>
      </ActivityBlock>
    </Link>
  );
}

function IndexRow({ interest, letter }: { interest: Interest; letter: string | null }) {
  return (
    <li className="break-inside-avoid">
      {letter && (
        <span aria-hidden className="block pt-5 pb-1 font-serif text-3xl leading-none text-ink">
          {letter}
        </span>
      )}
      <Link
        to="/interesser/$slug"
        params={{ slug: interest.slug }}
        className="flex min-h-11 items-center gap-3 py-1.5 text-ink no-underline underline-offset-4 hover:text-ink hover:underline sm:text-lg"
      >
        <InterestGlyph interest={interest} size={28} />
        <span className="min-w-0 leading-snug break-words">{interest.interest_da}</span>
      </Link>
    </li>
  );
}

function InteresserPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [interests, setInterests] = useState<Interest[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");

  const fetchInterests = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const { data, error } = await supabase
        .from("interests")
        .select("interest_id, slug, interest_da, interest_en, icon, onboarding, user_interests (count)")
        .eq("custom", false)
        // Don't count people who marked this as something they don't want.
        .eq("user_interests.is_non_interest", false);

      if (error) throw error;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mapped: Interest[] = (data || []).map((row: any) => ({
        interest_id: row.interest_id,
        slug: row.slug,
        interest_da: row.interest_da,
        interest_en: row.interest_en,
        icon: row.icon,
        onboarding: !!row.onboarding,
        popularity: row.user_interests?.[0]?.count || 0,
      }));
      mapped.sort((a, b) => a.interest_da.localeCompare(b.interest_da, "da"));
      setInterests(mapped);
    } catch (err) {
      console.error("Error fetching interests:", err);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInterests();
  }, [fetchInterests]);

  // The same curated set as the landing-page picker, most picked first.
  const popular = useMemo(
    () =>
      interests
        .filter((i) => i.onboarding)
        .sort((a, b) => b.popularity - a.popularity || a.interest_da.localeCompare(b.interest_da, "da"))
        .slice(0, MAX_POPULAR),
    [interests],
  );

  const query = fold(search.trim());
  const filtered = query ? interests.filter((i) => fold(i.interest_da).includes(query) || fold(i.interest_en).includes(query)) : interests;

  const clearSearch = () => setSearch("");

  // Enter opens the first match, so a typed search is one keystroke from the interest page.
  const openFirstMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query && filtered[0]) navigate({ to: "/interesser/$slug", params: { slug: filtered[0].slug } });
  };

  return (
    <DefaultLayout>
      <div className="space-y-12 sm:space-y-14">
        {/* Hero: what this is, and the fastest way to your interest */}
        <header className="grid gap-6 pt-4 sm:pt-10 lg:grid-cols-[1fr_24rem] lg:items-end lg:gap-12">
          <div>
            <h1 className="text-5xl text-ink text-balance sm:text-6xl leading-none">Find din næste hobby-buddy</h1>
            <p className="mt-3 max-w-xl text-lg text-ink-muted text-pretty">
              Udforsk {interests.length > 0 ? `${interests.length} ` : ""}interesser og find mennesker i nærheden, der deler din passion.
            </p>
          </div>
          <form role="search" onSubmit={openFirstMatch} className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
            <Input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              aria-label="Søg i interesser"
              placeholder="Søg, fx løb eller padel"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && clearSearch()}
              className="h-12 pl-11 pr-12 text-base md:text-base"
            />
            {search && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={clearSearch}
                aria-label="Ryd søgning"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-ink-muted"
              >
                <X />
              </Button>
            )}
          </form>
        </header>

        {loading && (
          <div aria-busy="true" aria-label="Henter interesser" className="space-y-12 sm:space-y-14">
            <div>
              <div className="mb-4 h-7 w-28 rounded-full bg-fog/70 animate-pulse" />
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {Array.from({ length: MAX_POPULAR }).map((_, i) => (
                  <div key={i} className="h-40 bg-fog animate-pulse sm:h-56" />
                ))}
              </div>
            </div>
            <div className="h-96 bg-fog animate-pulse" />
          </div>
        )}

        {!loading && failed && (
          <div className="rounded-none border border-rule bg-white p-6 text-center sm:p-8">
            <h2 className="text-2xl text-ink leading-tight">Interesserne kunne ikke hentes</h2>
            <p className="mt-1 text-ink-muted">Tjek din forbindelse, og prøv igen.</p>
            <Button variant="outline" onClick={fetchInterests} className="mt-4">
              Prøv igen
            </Button>
          </div>
        )}

        {!loading && !failed && (
          <>
            {!query && popular.length > 0 && (
              <section aria-labelledby="popular-heading">
                <SectionHeader id="popular-heading" title="Populære" />
                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                  {popular.map((interest, i) => (
                    <PopularTile key={interest.interest_id} interest={interest} index={i} />
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="all-heading">
              <div className="flex items-baseline justify-between gap-4 border-t-[1.5px] border-ink pt-4">
                <h2 id="all-heading" className="text-4xl leading-none">
                  {query ? "Søgeresultater" : "Alle interesser"}
                </h2>
                <p aria-live="polite" className="text-sm tabular-nums text-ink-muted">
                  {query ? `${filtered.length} af ${interests.length}` : `${interests.length} i alt`}
                </p>
              </div>

              <div>
                {filtered.length > 0 ? (
                  <ul className="columns-2 gap-x-4 md:columns-3 lg:columns-4 lg:gap-x-8">
                    {filtered.map((interest, i) => {
                      const letter = interest.interest_da.charAt(0).toLocaleUpperCase("da");
                      const prevLetter = i > 0 ? filtered[i - 1].interest_da.charAt(0).toLocaleUpperCase("da") : null;
                      return <IndexRow key={interest.interest_id} interest={interest} letter={letter !== prevLetter ? letter : null} />;
                    })}
                  </ul>
                ) : (
                  <div className="px-4 py-10 text-center">
                    <p className="text-ink">Ingen interesser matcher “{search.trim()}”.</p>
                    <Button variant="ghost" onClick={clearSearch} className="mt-2 text-ink-muted">
                      Ryd søgning
                    </Button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {!isAuthenticated && (
          <section className="flex flex-col gap-5 border-t-[1.5px] border-ink pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-3xl text-ink leading-tight">Klar til at finde din buddy?</h2>
              <p className="mt-1 text-ink-muted">Vælg dine interesser, så viser vi dig folk i nærheden.</p>
            </div>
            <Button asChild variant="action" size="lg" className="shrink-0 no-underline">
              <Link to="/interests">
                Opret gratis profil
                <ArrowRight />
              </Link>
            </Button>
          </section>
        )}
      </div>
    </DefaultLayout>
  );
}

export const Route = createFileRoute("/interesser/")({
  component: InteresserPage,
});
