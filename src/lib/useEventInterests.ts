import { useEffect, useMemo, useState } from "react";
import { useInterestFamily, withFamily } from "@/lib/interestFamily";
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
  const family = useInterestFamily();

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
    const isMatch = (id: string) => {
      if (myInterestIds.has(id)) return true;
      // A "no thanks" to this very interest wins over a pick of its parent
      if (no.has(id)) return false;
      const parent = family?.parentOf.get(id);
      // I picked the broad interest: all of it
      if (parent && myInterestIds.has(parent)) return true;
      // A broad event (hand-made "Fodboldkampe") is for those who picked something in it too
      if (family?.childrenOf.get(id)?.some((c) => myInterestIds.has(c))) return true;
      // Close to mine, unless I said no to it or to its parent
      return !!relatedIds?.has(id) && !(parent && no.has(parent));
    };
    return {
      myInterestIds,
      /** My interests plus their parents and children: shared with a buddy who has them. */
      sharedInterestIds: withFamily(myInterestIds, family),
      /** False until we know which interests are close to mine. */
      ready: family !== null && (!interestKey || relatedIds !== null),
      matchesMyInterests: (event: Pick<EventWithDetails, "event_interests">) =>
        event.event_interests.some(({ interests: i }) => isMatch(i.interest_id)),
    };
  }, [myInterestIds, nonInterestKey, related, interestKey, family]);
}
