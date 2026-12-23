import { useState } from "react";
import { BuddyPhoto } from "@/components/BuddyPhoto";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface ProfilePhotoDialogProps {
  avatarUrl: string | null | undefined;
  name: string | null | undefined;
  /** Sets the size of the picture. */
  className?: string;
}

/** A person's picture, large and square. Opens in full size when pressed. */
export function ProfilePhotoDialog({ avatarUrl, name, className = "aspect-square w-full" }: ProfilePhotoDialogProps) {
  const [open, setOpen] = useState(false);

  if (!avatarUrl) return <BuddyPhoto name={name} className={className} />;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={name ? `Vis billede af ${name}` : "Vis profilbillede"}
        className="block w-full cursor-pointer transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <BuddyPhoto name={name} avatarUrl={avatarUrl} className={className} />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg p-2 bg-transparent border-none [&>button]:text-white [&>button]:hover:text-white/80">
          <VisuallyHidden>
            <DialogTitle>{name || "Profilbillede"}</DialogTitle>
          </VisuallyHidden>
          <img src={avatarUrl} alt={name || "Profilbillede"} className="w-full h-auto object-cover" />
        </DialogContent>
      </Dialog>
    </>
  );
}
