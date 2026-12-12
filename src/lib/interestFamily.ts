// Two levels of interests (issue 34): a broad interest (Fodboldkampe) may have
// specific interests under it (Superligaen, the national teams). Only one level deep.
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type WithParent = { interest_id: string; parent_interest_id?: string | null };

export interface InterestFamily {
  /** child id → parent id */
  parentOf: Map<string, string>;
  /** parent id → child ids */
  childrenOf: Map<string, string[]>;
}

export function buildFamily(interests: WithParent[]): InterestFamily {
  const parentOf = new Map<string, string>();
  const childrenOf = new Map<string, string[]>();
  for (const i of interests) {
    if (!i.parent_interest_id) continue;
    parentOf.set(i.interest_id, i.parent_interest_id);
    childrenOf.set(i.parent_interest_id, [...(childrenOf.get(i.parent_interest_id) ?? []), i.interest_id]);
  }
  return { parentOf, childrenOf };
}

const EMPTY: InterestFamily = { parentOf: new Map(), childrenOf: new Map() };
let familyPromise: Promise<InterestFamily> | null = null;

/** Which interests are parents and children. Loaded once per page load; the list is tiny. */
export function loadInterestFamily(): Promise<InterestFamily> {
  familyPromise ??= Promise.resolve(
    supabase
      .from("interests")
      .select("interest_id, parent_interest_id")
      .not("parent_interest_id", "is", null)
      .then(({ data, error }) => {
        if (error) {
          familyPromise = null;
          return EMPTY;
        }
        return buildFamily(data ?? []);
      }),
  );
  return familyPromise;
}

/** The interest family, or null until it is loaded. */
export function useInterestFamily(): InterestFamily | null {
  const [family, setFamily] = useState<InterestFamily | null>(null);
  useEffect(() => {
    let stale = false;
    loadInterestFamily().then((f) => {
      if (!stale) setFamily(f);
    });
    return () => {
      stale = true;
    };
  }, []);
  return family;
}

/**
 * My interests plus their parents and children: what a buddy has in common with me.
 * Fodboldkampe and Superligaen count as shared; Superligaen and A-Ligaen (siblings) do not.
 */
export function withFamily(ids: Set<string>, family: InterestFamily | null): Set<string> {
  if (!family || ids.size === 0) return ids;
  const out = new Set(ids);
  for (const id of ids) {
    const parent = family.parentOf.get(id);
    if (parent) out.add(parent);
    for (const child of family.childrenOf.get(id) ?? []) out.add(child);
  }
  return out;
}

/**
 * The selection after tapping `id` in a picker:
 * - tapping a selected interest deselects it;
 * - picking a parent means everything in it, so its children are deselected;
 * - picking a child while its parent is selected replaces the parent ("only this").
 * Picking every child does not turn into the parent, so children added later are not picked for you.
 * Returns the ids to add and to remove.
 */
export function familyToggle(id: string, isSelected: (id: string) => boolean, family: InterestFamily): { add: string[]; remove: string[] } {
  if (isSelected(id)) return { add: [], remove: [id] };
  const parent = family.parentOf.get(id);
  const remove = parent
    ? isSelected(parent)
      ? [parent]
      : []
    : (family.childrenOf.get(id) ?? []).filter(isSelected);
  return { add: [id], remove };
}
