import { useState } from "react";
import type { Tables } from "database.types";
import { ChevronUp, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { InterestFamilyGroup } from "@/components/InterestFamilyGroup";
import { familyToggle, type InterestFamily } from "@/lib/interestFamily";

type Interest = Tables<"interests">;

export const INTEREST_DESCRIPTION_MAX = 500;

interface InterestChipSectionProps {
  /** The interests this section offers. */
  interests: Interest[];
  family: InterestFamily;
  selected: Record<string, string>;
  toggleInterest: (id: string) => void;
  removeInterest: (id: string) => void;
  updateDescription: (id: string, description: string) => void;
  /** Hidden from the list, e.g. picked as non-interests. */
  hiddenIds?: Set<string>;
  addLabel: string;
  emptyText: string;
}

/**
 * The picked interests as chips (issue 37). Tapping a chip opens a sheet from the bottom
 * to write about it or remove it. "Tilføj" opens the full list of this section's interests.
 */
export function InterestChipSection({
  interests,
  family,
  selected,
  toggleInterest,
  removeInterest,
  updateDescription,
  hiddenIds,
  addLabel,
  emptyText,
}: InterestChipSectionProps) {
  const picked = interests.filter((i) => i.interest_id in selected);
  const [showAll, setShowAll] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = interests.find((i) => i.interest_id === editingId);

  const isSelected = (id: string) => id in selected;
  // Broad and specific interests (issue 34): picking a parent means all of it,
  // picking a child while its parent is picked narrows it to that child.
  const pick = (id: string) => {
    const { remove } = familyToggle(id, isSelected, family);
    toggleInterest(id);
    for (const other of remove) if (other !== id) removeInterest(other);
  };

  const listOpen = showAll || picked.length === 0;
  const visible = interests.filter((i) => !hiddenIds?.has(i.interest_id));

  return (
    <div className="space-y-4">
      {picked.length === 0 ? (
        <p className="text-sm text-gray-600">{emptyText}</p>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label="Valgt">
          {picked.map((interest) => {
            const description = selected[interest.interest_id];
            return (
              <li key={interest.interest_id}>
                <button
                  type="button"
                  onClick={() => setEditingId(interest.interest_id)}
                  className="inline-flex items-center gap-1.5 min-h-10 rounded-full bg-green-100 px-3.5 py-2 text-sm font-semibold text-green-900 hover:bg-green-200 focus-visible:outline-2 focus-visible:outline-blue-500"
                  aria-label={`${interest.interest_da}: ${description ? "ret beskrivelse" : "tilføj beskrivelse"}`}
                >
                  {interest.interest_da}
                  {description ? (
                    <Pencil className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                  ) : (
                    <span className="text-xs font-medium text-blue-700" aria-hidden="true">
                      + tekst
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {picked.length > 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowAll((s) => !s)}
          aria-expanded={listOpen}
          className="border-dashed"
        >
          {showAll ? <ChevronUp aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {showAll ? "Skjul listen" : addLabel}
        </Button>
      )}

      {listOpen && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <InterestFamilyGroup
            interests={visible}
            isSelected={isSelected}
            renderToggle={(interest, child) => (
              <Toggle
                key={interest.interest_id}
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
      )}

      <Sheet open={!!editing} onOpenChange={(open) => !open && setEditingId(null)}>
        <SheetContent side="bottom" className="rounded-t-2xl sm:max-w-lg sm:mx-auto pb-8">
          {editing && (
            <div className="space-y-4">
              <SheetHeader className="text-left">
                <SheetTitle className="text-2xl">{editing.interest_da}</SheetTitle>
                <SheetDescription>Andre kan se teksten på din profil.</SheetDescription>
              </SheetHeader>
              <div>
                <Label htmlFor="interest-description" className="block text-sm font-medium text-gray-700 mb-2">
                  Hvor, hvordan og hvor ofte?
                </Label>
                <Textarea
                  id="interest-description"
                  value={selected[editing.interest_id] ?? ""}
                  onChange={(e) => updateDescription(editing.interest_id, e.target.value)}
                  rows={4}
                  maxLength={INTEREST_DESCRIPTION_MAX}
                  className="resize-none text-base"
                />
                <div className="mt-1 text-right text-xs text-gray-500 tabular-nums">
                  {(selected[editing.interest_id] ?? "").length}/{INTEREST_DESCRIPTION_MAX}
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="flex-1 px-4 text-red-700 border-red-200 hover:bg-red-50 hover:text-red-800"
                  onClick={() => {
                    removeInterest(editing.interest_id);
                    setEditingId(null);
                  }}
                >
                  Fjern
                </Button>
                <Button type="button" size="lg" className="flex-1 px-4" onClick={() => setEditingId(null)}>
                  Færdig
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
