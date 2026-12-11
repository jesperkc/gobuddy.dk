import { useEffect, useMemo, useState } from "react";
import { SCORE_MEDIUM } from "@/lib/interestRelations";
import { supabase } from "@/lib/supabase";
import type { EventWithDetails } from "@/store/events";

type ProfileInterests = { interest_id: string; is_non_interest: boolean }[] | undefined;

const ids = (key: string) => new Set(key ? key.split(",") : []);

/** My interests, and whether a big event matches them. */
export function useEventInterests(userInterests: ProfileInterests) {
  const keyOf = (isNo: boolean) =>
    (userInterests ?? [])
      .filter((i) => i.is_non_interest === isNo)
      .map((i) => i.interest_id)
      .sort()
      .join(",");
  const interestKey = keyOf(false);
  const nonInterestKey = keyOf(true);
  const myInterestIds = useMemo(() => ids(interestKey), [interestKey]);

  // Interests close to mine: someone who plays football probably wants to know about
  // a match too. Ones I have said no to are left out.
  const [related, setRelated] = useState<{ key: string; ids: Set<string> }>({ key: "", ids: new Set() });

  useEffect(() => {
    if (!interestKey) return;
    let stale = false;
    supabase.rpc("get_related_interests", { my_ids: interestKey.split(","), min_score: SCORE_MEDIUM }).then(({ data }) => {
      if (stale) return;
      setRelated({ key: interestKey, ids: new Set(((data ?? []) as { related_id: string }[]).map((r) => r.related_id)) });
    });
    return () => {
      stale = true;
    };
  }, [interestKey]);

  return useMemo(() => {
    const no = ids(nonInterestKey);
    const relatedIds = related.key === interestKey ? related.ids : null;
    const isMatch = (id: string) => myInterestIds.has(id) || (!!relatedIds?.has(id) && !no.has(id));
    return {
      myInterestIds,
      /** False until we know which interests are close to mine. */
      ready: !interestKey || relatedIds !== null,
      matchesMyInterests: (event: Pick<EventWithDetails, "event_interests">) =>
        event.event_interests.some(({ interests: i }) => isMatch(i.interest_id)),
    };
  }, [myInterestIds, nonInterestKey, related, interestKey]);
}
