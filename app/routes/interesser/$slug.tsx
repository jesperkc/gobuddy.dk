import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, MapPin } from "lucide-react";
import { DefaultLayout } from "../../../src/components/AppShell";
import { supabase } from "../../../src/lib/supabase";
import { Avatar, AvatarFallback } from "../../../src/components/ui/avatar";
import { InterestIcon } from "@/components/InterestIcon";
import { ActivityBlock } from "@/components/ActivityTile";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { seedOnboardingInterests } from "@/store/onboarding";
import cyclingImg from "@/assets/landing/interest-cycling.webp";
import runningImg from "@/assets/landing/interest-running.webp";
import padelImg from "@/assets/landing/interest-padel.webp";
import tennisImg from "@/assets/landing/interest-tennis.webp";
import fitnessImg from "@/assets/landing/interest-fitness.webp";
import hikersImg from "@/assets/landing/hikers.webp";
import concertImg from "@/assets/landing/concert-lasers.webp";

interface InterestDetail {
  interest_id: string;
  interest_da: string;
  icon: string;
}

interface BuddyPreview {
  profile_id: string;
  first_name: string | null;
  city: string | null;
  description: string | null;
}

interface RelatedInterest {
  slug: string;
  interest_da: string;
  icon: string | null;
  score: number;
}

/** Photos we have, by interest icon. */
const PHOTOS: Record<string, string> = {
  biking: cyclingImg,
  running: runningImg,
  "padel-tennis": padelImg,
  tennis: tennisImg,
  workout: fitnessImg,
  hiking: hikersImg,
  concert: concertImg,
};

const MAX_RELATED = 6;
const MIN_RELATED_SCORE = 0.5;

async function fetchBuddies(interestId: string): Promise<BuddyPreview[]> {
  // Every user with this interest, paging past PostgREST's per-request row cap.
  const PAGE_SIZE = 1000;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: any[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data: page, error } = await supabase
      .from("user_interests")
      .select("description, profiles (profile_id, first_name, city)")
      .eq("interest_id", interestId)
      .eq("is_non_interest", false)
      .order("profile_id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(page || []));
    if (!page || page.length < PAGE_SIZE) break;
  }
  return (
    rows
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .filter((ui: any) => ui.profiles)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((ui: any) => ({
        profile_id: ui.profiles.profile_id,
        first_name: ui.profiles.first_name,
        city: ui.profiles.city,
        description: ui.description?.trim() || null,
      }))
      // People who wrote something about the interest first: they make the better introduction.
      .sort((a, b) => Number(!!b.description) - Number(!!a.description))
  );
}

async function fetchRelated(interestId: string): Promise<RelatedInterest[]> {
  const fields = "slug, interest_da, icon, custom";
  const { data, error } = await supabase
    .from("interest_relations")
    .select(
      `score, interest_id_a, a:interests!interest_relations_interest_id_a_fkey(${fields}), b:interests!interest_relations_interest_id_b_fkey(${fields})`,
    )
    .or(`interest_id_a.eq.${interestId},interest_id_b.eq.${interestId}`)
    .gte("score", MIN_RELATED_SCORE)
    .order("score", { ascending: false })
    .limit(MAX_RELATED * 2);
  if (error) throw error;
  return (
    (data || [])
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((row: any) => ({ other: row.interest_id_a === interestId ? row.b : row.a, score: row.score }))
      .filter(({ other }) => other && !other.custom && other.slug)
      .slice(0, MAX_RELATED)
      .map(({ other, score }) => ({ slug: other.slug, interest_da: other.interest_da, icon: other.icon, score }))
  );
}

function BuddyPreviewCard({ buddy, index }: { buddy: BuddyPreview; index: number }) {
  const initials = buddy.first_name ? buddy.first_name.slice(0, 2).toUpperCase() : "?";
  return (
    <li className="card-reveal border-t border-ink pt-4" style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}>
      <div className="flex items-center gap-3">
        <Avatar className="h-14 w-14">
          <AvatarFallback className="text-base">{initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-ink">{buddy.first_name || "Anonym"}</p>
          {buddy.city && (
            <p className="flex items-center gap-1 text-sm text-ink-muted">
              <MapPin aria-hidden className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{buddy.city}</span>
            </p>
          )}
        </div>
      </div>
      {buddy.description && <p className="mt-3 line-clamp-3 text-ink text-pretty">{buddy.description}</p>}
    </li>
  );
}

function InterestPage() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [interest, setInterest] = useState<InterestDetail | null>(null);
  const [buddies, setBuddies] = useState<BuddyPreview[]>([]);
  const [related, setRelated] = useState<RelatedInterest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setInterest(null);
      setBuddies([]);
      setRelated([]);
      try {
        const { data: interestData, error } = await supabase
          .from("interests")
          .select("interest_id, interest_da, icon")
          .eq("slug", slug)
          .maybeSingle();
        if (error) throw error;
        if (!interestData || cancelled) return;
        setInterest(interestData);

        const [buddyList, relatedList] = await Promise.all([
          // Members are only listed for members, so visitors never see who is here.
          isAuthenticated ? fetchBuddies(interestData.interest_id) : [],
          // Related interests are a nice-to-have; never let them break the page.
          fetchRelated(interestData.interest_id).catch((err) => {
            console.error("Error fetching related interests:", err);
            return [];
          }),
        ]);
        if (cancelled) return;
        setBuddies(buddyList);
        setRelated(relatedList);
      } catch (err) {
        console.error("Error fetching interest:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug, isAuthenticated]);

  // Carry this interest into signup so the interests step opens with it selected.
  const startSignup = () => {
    if (interest) seedOnboardingInterests([interest.interest_id]);
    navigate({ to: "/interests" });
  };

  const name = interest?.interest_da ?? "";
  const nameLower = name.toLocaleLowerCase("da");
  const photo = PHOTOS[interest?.icon ?? ""];

  return (
    <DefaultLayout>
      <div className="space-y-12 sm:space-y-14">
        <div className="pt-4 sm:pt-10">
          <Link to="/interesser" className="inline-flex items-center gap-1.5 text-sm text-ink-muted no-underline hover:text-ink">
            <ArrowLeft aria-hidden className="h-4 w-4" />
            Alle interesser
          </Link>

          {loading && (
            <div aria-busy="true" aria-label="Henter interesse" className="mt-6 h-80 animate-pulse bg-fog lg:h-[26rem]" />
          )}

          {!loading && interest && (
            <header className={photo ? "mt-6 grid lg:grid-cols-2" : "mt-6"}>
              <ActivityBlock
                icon={interest.icon}
                className="flex min-h-80 flex-col items-start justify-end p-6 pt-44 sm:p-10 sm:pt-44 lg:min-h-[26rem]"
                iconClassName="-right-8 top-0 size-52 sm:size-64"
              >
                <h1 className="max-w-full text-6xl leading-none tracking-[-0.015em] text-balance break-words sm:text-8xl">{name}</h1>
                <p className="mt-3 text-lg text-white text-pretty">Find folk i nærheden, der også dyrker {nameLower}.</p>
                {!isAuthenticated && (
                  <>
                    <Button onClick={startSignup} variant="action" size="lg" className="mt-6 h-auto min-h-12 whitespace-normal py-2.5">
                      Find buddies til {nameLower}
                    </Button>
                    <p className="mt-3 text-sm text-white">Gratis. {name} er allerede valgt for dig.</p>
                  </>
                )}
              </ActivityBlock>
              {photo && <img src={photo} alt="" className="h-64 w-full object-cover sm:h-80 lg:h-full" />}
            </header>
          )}
        </div>

        {!loading && interest && (
          <>
            {!isAuthenticated ? (
              <section className="border-t-[1.5px] border-ink pt-6">
                <h2 className="text-4xl leading-none text-ink text-balance sm:text-5xl">Hvem dyrker {nameLower}?</h2>
                <p className="mt-3 max-w-lg text-ink-muted text-pretty">
                  Opret en profil, så kan du se, hvem der også dyrker {nameLower}, og de kan finde dig.
                </p>
              </section>
            ) : buddies.length > 0 ? (
              <section aria-labelledby="buddies-heading">
                <SectionHeader id="buddies-heading" title="Buddies med denne interesse" />
                <ul className="grid gap-x-7 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {buddies.map((buddy, i) => (
                    <BuddyPreviewCard key={buddy.profile_id} buddy={buddy} index={i} />
                  ))}
                </ul>
              </section>
            ) : (
              <section className="border-t-[1.5px] border-ink pt-6">
                <h2 className="text-4xl leading-none text-ink text-balance sm:text-5xl">Ingen buddies med {nameLower} endnu</h2>
                <p className="mt-3 max-w-lg text-ink-muted text-pretty">
                  Tilføj {nameLower} på din profil, så er du den første, andre finder her.
                </p>
                <Button asChild variant="outline" className="mt-5 no-underline">
                  <Link to="/profile-edit">Redigér dine interesser</Link>
                </Button>
              </section>
            )}

            {related.length > 0 && (
              <section aria-labelledby="related-heading">
                <SectionHeader id="related-heading" title="Relaterede interesser" />
                <ul className="flex flex-wrap gap-2">
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link
                        to="/interesser/$slug"
                        params={{ slug: r.slug }}
                        className="inline-flex h-10 items-center gap-2 border border-[#B9BBB9] pl-3 pr-4 text-sm font-semibold text-ink no-underline transition-colors hover:border-ink hover:text-ink"
                      >
                        <InterestIcon icon={r.icon} size={18} />
                        {r.interest_da}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {!loading && !interest && (
          <section className="rounded-none border border-rule bg-white px-6 py-12 text-center">
            <h1 className="text-5xl text-ink leading-none">Interessen blev ikke fundet</h1>
            <p className="mx-auto mt-2 max-w-sm text-ink-muted">Den er måske omdøbt eller fjernet. Find den i oversigten over alle interesser.</p>
            <Button asChild variant="dark" className="mt-5 no-underline">
              <Link to="/interesser">Se alle interesser</Link>
            </Button>
          </section>
        )}
      </div>
    </DefaultLayout>
  );
}

export const Route = createFileRoute("/interesser/$slug")({
  component: InterestPage,
});
