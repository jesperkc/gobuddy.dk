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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#CFCFCB] bg-[#F1F1EF] shadow-[0_0_15px_rgb(0_0_0/0.1),0_0_6px_rgb(0_0_0/0.1)]"
    >
      <div className="max-w-6xl mx-auto flex items-center gap-3 px-4 sm:px-6 lg:px-8 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex-1 min-w-0 text-sm leading-snug" aria-live="polite">
          <strong className="block text-ink">Ugemte ændringer</strong>
          <span className="block truncate text-ink-muted">{changed.join(", ")}</span>
        </div>
        <Button type="button" variant="outline" size="lg" className="px-4 sm:px-6" onClick={onDiscard} disabled={saving}>
          Fortryd
        </Button>
        <Button type="button" variant="action" size="lg" className="px-4 sm:px-6" onClick={onSave} disabled={saving}>
          {saving ? "Gemmer..." : "Gem ændringer"}
        </Button>
      </div>
    </div>
  );
}
