import { useMemo } from "react";
import { Toggle } from "./ui/toggle";
import { InterestIcon } from "./InterestIcon";
import { InterestFamilyGroup } from "./InterestFamilyGroup";
import { buildFamily, familyToggle } from "@/lib/interestFamily";

interface InterestOption {
  interest_id: string;
  interest_da: string;
  icon: string;
  /** Set for a specific interest under a broad one (issue 34); it is then shown under its parent. */
  parent_interest_id?: string | null;
}

interface ActivityInterestsPickerProps {
  interests: InterestOption[];
  selectedIds: Record<string, boolean>;
  /** Flips one interest. May be called twice in one tap, so update state functionally. */
  toggle: (interestId: string) => void;
}

export function ActivityInterestsPicker({ interests, selectedIds, toggle }: ActivityInterestsPickerProps) {
  const family = useMemo(() => buildFamily(interests ?? []), [interests]);

  if (!interests || interests.length === 0) {
    return <p className="text-sm text-ink-muted">Du har ingen interesser endnu. Tilføj interesser på din profil først.</p>;
  }

  const isSelected = (id: string) => !!selectedIds[id];
  // A broad interest means all of it; a specific one picked while its parent is picked replaces the parent
  const pick = (id: string) => {
    const { remove } = familyToggle(id, isSelected, family);
    toggle(id);
    for (const other of remove) if (other !== id) toggle(other);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <InterestFamilyGroup
        interests={interests}
        isSelected={isSelected}
        layout="wrap"
        renderToggle={(interest) => (
          <Toggle
            variant="blue"
            pressed={isSelected(interest.interest_id)}
            onPressedChange={() => pick(interest.interest_id)}
            className="rounded-full px-3 py-1.5 h-auto"
          >
            <span>{interest.icon && <InterestIcon icon={interest.icon} size={16} />}</span>
            {interest.interest_da}
          </Toggle>
        )}
      />
    </div>
  );
}
