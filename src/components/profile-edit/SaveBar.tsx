import { Button } from "@/components/ui/button";

interface SaveBarProps {
  /** Names of the parts with unsaved changes, e.g. ["Om dig", "Interesser"]. Hidden when empty. */
  changed: string[];
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

/** The one save button of the profile editor (issue 37), fixed to the bottom while there are changes. */
export function SaveBar({ changed, saving, onSave, onDiscard }: SaveBarProps) {
  if (changed.length === 0) return null;
  return (
    <div
      role="region"
      aria-label="Ugemte ændringer"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white shadow-[0_-6px_20px_rgba(17,24,39,0.08)]"
    >
      <div className="max-w-6xl mx-auto flex items-center gap-3 px-4 sm:px-6 lg:px-8 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex-1 min-w-0 text-sm leading-snug" aria-live="polite">
          <strong className="block text-gray-900">Ugemte ændringer</strong>
          <span className="block truncate text-gray-600">{changed.join(", ")}</span>
        </div>
        <Button type="button" variant="ghost" onClick={onDiscard} disabled={saving}>
          Fortryd
        </Button>
        <Button type="button" size="lg" className="px-5" onClick={onSave} disabled={saving}>
          {saving ? "Gemmer..." : "Gem ændringer"}
        </Button>
      </div>
    </div>
  );
}
