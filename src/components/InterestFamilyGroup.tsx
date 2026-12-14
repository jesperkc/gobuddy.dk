import { Fragment, type ReactNode, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WithParent } from "@/lib/interestFamily";

type Item = WithParent & { interest_da: string };

interface InterestFamilyGroupProps<T extends Item> {
  /** The interests on show, parents and children mixed. */
  interests: T[];
  isSelected: (id: string) => boolean;
  /** Draws one toggle. `child` is true for a specific interest under its parent. */
  renderToggle: (interest: T, child: boolean) => ReactNode;
  /** "grid": a cell per interest (the pickers on the profile); "wrap": chips in a row. */
  layout?: "grid" | "wrap";
  /** "ink": the signup flow, where picking a parent also opens its children. */
  tone?: "blue" | "red" | "ink";
}

/**
 * Interests with a parent are shown under it (issue 34): the parent at the top level
 * with a "Vælg specifikke" expander, its children as toggles when that is opened.
 * Children whose parent is not on show are shown at the top level.
 * Put this straight inside the grid or flex container; it renders no wrapper of its own.
 */
export function InterestFamilyGroup<T extends Item>({
  interests,
  isSelected,
  renderToggle,
  layout = "grid",
  tone = "blue",
}: InterestFamilyGroupProps<T>) {
  const [openState, setOpenState] = useState<Record<string, boolean>>({});

  const { topLevel, childrenOf } = useMemo(() => {
    const shown = new Set(interests.map((i) => i.interest_id));
    const childrenOf = new Map<string, T[]>();
    const topLevel: T[] = [];
    for (const i of interests) {
      if (i.parent_interest_id && shown.has(i.parent_interest_id)) {
        childrenOf.set(i.parent_interest_id, [...(childrenOf.get(i.parent_interest_id) ?? []), i]);
      } else {
        topLevel.push(i);
      }
    }
    return { topLevel, childrenOf };
  }, [interests]);

  const linkTone = { blue: "text-blue-700 hover:text-blue-900", red: "text-red-500 hover:text-red-700", ink: "su-expander" }[tone];
  const childBorder = { blue: "border-blue-200", red: "border-red-200", ink: "su-children" }[tone];

  return (
    <>
      {topLevel.map((interest) => {
        const children = childrenOf.get(interest.interest_id);
        if (!children) return <Fragment key={interest.interest_id}>{renderToggle(interest, false)}</Fragment>;

        const picked = children.filter((c) => isSelected(c.interest_id));
        const open = openState[interest.interest_id] ?? (picked.length > 0 || (tone === "ink" && isSelected(interest.interest_id)));
        const toggleOpen = () => setOpenState((s) => ({ ...s, [interest.interest_id]: !open }));

        const expander = (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={toggleOpen}
            aria-expanded={open}
            className={cn("h-auto px-1 py-0.5 gap-1 font-medium", linkTone)}
          >
            Vælg specifikke
            {open ? <ChevronUp /> : <ChevronDown />}
          </Button>
        );
        const hint =
          !open && picked.length > 0 ? (
            <span className="text-xs text-gray-500 truncate max-w-full px-1">{picked.map((c) => c.interest_da).join(", ")}</span>
          ) : null;

        return (
          <Fragment key={interest.interest_id}>
            {layout === "grid" ? (
              <div className="flex flex-col items-stretch gap-0.5 min-w-0">
                {renderToggle(interest, false)}
                <div className="flex flex-col items-start min-w-0">
                  {expander}
                  {hint}
                </div>
              </div>
            ) : (
              <div className="inline-flex flex-wrap items-center gap-x-1 max-w-full">
                {renderToggle(interest, false)}
                {expander}
                {hint}
              </div>
            )}
            {open && (
              <div
                className={cn(
                  "flex flex-wrap gap-2 border-l-2 pl-3 py-1",
                  childBorder,
                  layout === "grid" ? "col-span-full" : "basis-full",
                )}
              >
                {children.map((c) => (
                  <Fragment key={c.interest_id}>{renderToggle(c, true)}</Fragment>
                ))}
              </div>
            )}
          </Fragment>
        );
      })}
    </>
  );
}
