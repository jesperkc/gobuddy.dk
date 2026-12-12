import { useEffect, useMemo, useState } from "react";
import type { Tables } from "database.types";
import { supabase } from "@/lib/supabase";
import { buildFamily, type InterestFamily } from "@/lib/interestFamily";
import { CLUB_INTEREST_SLUG } from "@/lib/favouriteTeams";

type Interest = Tables<"interests">;

export interface InterestGroups {
  /** Everything you do yourself (category "sports", and anything not placed elsewhere). */
  sport: Interest[];
  /** Fodboldkampe and the specific leagues and national teams under it. */
  kampe: Interest[];
  /** The other experiences (category "oplevelser"): concerts today. */
  koncerter: Interest[];
  all: Interest[];
  family: InterestFamily;
}

/**
 * All interests, split the way the profile editor shows them (issue 37):
 * Sport, Kampe & hold and Koncerter. Kampe is found as the family Superligaen belongs to.
 */
export function useAllInterests(): InterestGroups | null {
  const [all, setAll] = useState<Interest[] | null>(null);

  useEffect(() => {
    let stale = false;
    supabase
      .from("interests")
      .select("*")
      .order("interest_da")
      .then(({ data, error }) => {
        if (stale) return;
        if (error) console.error("Error loading interests:", error);
        setAll(data ?? []);
      });
    return () => {
      stale = true;
    };
  }, []);

  return useMemo(() => {
    if (!all) return null;
    const footballId = all.find((i) => i.slug === CLUB_INTEREST_SLUG)?.parent_interest_id ?? null;
    const isFootball = (i: Interest) =>
      footballId !== null && (i.interest_id === footballId || i.parent_interest_id === footballId);
    const kampe = all.filter(isFootball);
    const koncerter = all.filter((i) => i.category === "oplevelser" && !isFootball(i));
    const sport = all.filter((i) => i.category !== "oplevelser" && !isFootball(i));
    return { sport, kampe, koncerter, all, family: buildFamily(all) };
  }, [all]);
}
