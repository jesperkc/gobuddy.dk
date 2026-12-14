import { Tables } from "database.types";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "./ui/button";
import { Toggle } from "./ui/toggle";
import { Textarea } from "./ui/textarea";
import { supabase } from "../lib/supabase";
import { buildFamily, familyToggle } from "../lib/interestFamily";
import { InterestFamilyGroup } from "./InterestFamilyGroup";

export interface InterestsPickerProps {
  selectedInterestsWithDescriptions: Record<string, string>;
  toggleInterest: (interestId: string) => void;
  removeInterest: (interestId: string) => void;
  updateInterestDescription: (interestId: string, description: string) => void;
  disabledInterestIds?: Set<string>;
  onboardingOnly?: boolean;
  /** Open the "more interests" list from the start. */
  initialShowAll?: boolean;
  /** The description boxes under the picked interests. Off for a quick pick (issue 11). */
  showDescriptions?: boolean;
  /** The signup look: every interest as a chip, grouped once, nothing else. */
  signup?: boolean;
}

export const InterestsPicker = ({
  selectedInterestsWithDescriptions,
  toggleInterest,
  removeInterest,
  updateInterestDescription,
  disabledInterestIds = new Set(),
  onboardingOnly = false,
  initialShowAll = false,
  showDescriptions = true,
  signup = false,
}: InterestsPickerProps) => {
  const [availableInterests, setAvailableInterests] = useState<Tables<"interests">[]>([]);
  const [showAll, setShowAll] = useState(initialShowAll);

  useEffect(() => {
    const fetchInterests = async () => {
      let query = supabase.from("interests").select("*");

      if (onboardingOnly) {
        query = query.eq("onboarding", true);
      }

      const { data: interestsData, error: interestsError } = await query.order("interest_da");

      if (interestsError) throw interestsError;
      setAvailableInterests(interestsData || []);
    };
    fetchInterests();
  }, [onboardingOnly]);

  const popularInterests = useMemo(() => availableInterests.filter((i) => i.onboarding), [availableInterests]);
  const otherInterests = useMemo(() => availableInterests.filter((i) => !i.onboarding), [availableInterests]);

  const groupByCategory = (interests: Tables<"interests">[]) => {
    const map = new Map<string, Tables<"interests">[]>();
    for (const interest of interests) {
      const cat = interest.category || "Andet";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(interest);
    }
    return map;
  };

  const popularGrouped = useMemo(() => groupByCategory(popularInterests), [popularInterests]);
  const otherGrouped = useMemo(() => groupByCategory(otherInterests), [otherInterests]);

  const selectedCount = Object.keys(selectedInterestsWithDescriptions).length;

  // Broad and specific interests (issue 34): picking a parent means all of it,
  // picking a child while its parent is picked narrows it to that child.
  const family = useMemo(() => buildFamily(availableInterests), [availableInterests]);
  const isSelected = (id: string) => id in selectedInterestsWithDescriptions;
  const pick = (id: string) => {
    const { remove } = familyToggle(id, isSelected, family);
    toggleInterest(id);
    for (const other of remove) if (other !== id) removeInterest(other);
  };

  const renderGrid = (grouped: Map<string, Tables<"interests">[]>) =>
    Array.from(grouped.entries()).map(([category, interests]) => {
      const visible = interests.filter((i) => !disabledInterestIds.has(i.interest_id));
      if (visible.length === 0) return null;
      return (
        <div key={category}>
          <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">{category}</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <InterestFamilyGroup
              interests={visible}
              isSelected={isSelected}
              renderToggle={(interest, child) => (
                <Toggle
                  variant="blue"
                  size={child ? "default" : "lg"}
                  pressed={isSelected(interest.interest_id)}
                  onPressedChange={() => pick(interest.interest_id)}
                  className="text-left justify-start"
                >
                  <span className="truncate">{interest.interest_da}</span>
                </Toggle>
              )}
            />
          </div>
        </div>
      );
    });

  if (signup) {
    return (
      <div className="su-groups">
        {Array.from(groupByCategory(availableInterests.filter((i) => !disabledInterestIds.has(i.interest_id))).entries()).map(
          ([category, interests]) => (
            <section key={category} className="su-group">
              <h2 className="su-group-title">{category}</h2>
              <div className="su-chips">
                <InterestFamilyGroup
                  interests={interests}
                  isSelected={isSelected}
                  layout="wrap"
                  tone="ink"
                  renderToggle={(interest) => (
                    <button
                      type="button"
                      className="su-chip"
                      aria-pressed={isSelected(interest.interest_id)}
                      onClick={() => pick(interest.interest_id)}
                    >
                      {interest.interest_da}
                    </button>
                  )}
                />
              </div>
            </section>
          ),
        )}
      </div>
    );
  }

  return (
    <>
      {/* Selection counter */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-gray-500">
          {selectedCount === 0 ? "Vælg dine interesser nedenfor" : `${selectedCount} interesse${selectedCount !== 1 ? "r" : ""} valgt`}
        </span>
        {selectedCount > 0 && (
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white text-sm font-semibold">
            {selectedCount}
          </span>
        )}
      </div>

      {/* Popular interests (always visible) */}
      <div className="space-y-6 mb-6">{renderGrid(popularGrouped)}</div>

      {/* Other interests (collapsible) — only when not in onboardingOnly mode */}
      {!onboardingOnly && otherInterests.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900 mb-6 cursor-pointer"
          >
            {showAll ? (
              <>
                Skjul flere interesser <ChevronUp className="w-4 h-4" />
              </>
            ) : (
              <>
                Vis {otherInterests.length} flere interesser <ChevronDown className="w-4 h-4" />
              </>
            )}
          </button>
          {showAll && <div className="space-y-6 mb-8">{renderGrid(otherGrouped)}</div>}
        </>
      )}

      {/* Selected Interests with Descriptions */}
      {showDescriptions && selectedCount > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">Valgte interesser</h3>
          <p className="text-gray-600 mb-4">Tilføj beskrivelser til dine interesser for at fortælle andre mere om dig</p>

          <div className="space-y-4">
            {Object.keys(selectedInterestsWithDescriptions).map((interestId) => {
              const interest = availableInterests.find((i) => i.interest_id === interestId);
              if (!interest) return null;

              return (
                <div key={interestId} className="bg-white p-4 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{interest.interest_da}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeInterest(interestId)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Fjern
                    </Button>
                  </div>

                  <div>
                    <label className="block font-medium text-gray-700 mb-2">
                      Beskriv hvor, hvordan og hvor ofte du udøver denne interesse...
                    </label>
                    <Textarea
                      value={selectedInterestsWithDescriptions[interestId]}
                      onChange={(e) => updateInterestDescription(interestId, e.target.value)}
                      className="resize-none"
                      rows={3}
                      maxLength={500}
                    />
                    <div className="text-xs text-gray-500 mt-1">{selectedInterestsWithDescriptions[interestId].length}/500 tegn</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
