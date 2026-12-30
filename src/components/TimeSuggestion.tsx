import { useState } from "react";
import { Check, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { dateLocal } from "@/lib/localDate";

/**
 * UI for suggesting another time on an event and answering the suggestion.
 * Presentational only. The dialog is used in the chat (ProposalMessage); the card is only in Storybook.
 */

export interface TimeSuggestion {
  date: string;
  time: string | null;
  note: string;
  status: "pending" | "approved" | "declined" | "withdrawn";
  /** First name of whoever suggested it. */
  suggestedBy: string;
}

export function formatSuggestionTime(date: string, time: string | null): string {
  const day = new Date(date + "T00:00:00").toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" });
  return time ? `${day} kl. ${time.slice(0, 5)}` : day;
}

interface SuggestTimeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatorName: string;
  onSubmit: (input: { date: string; time: string | null; note: string }) => void;
  /** In the chat the note is just the next message, so it is left out there. */
  withNote?: boolean;
}

/** Invitee picks a date, optional time and an optional note to the creator. */
export function SuggestTimeDialog({ open, onOpenChange, creatorName, onSubmit, withNote = true }: SuggestTimeDialogProps) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    onSubmit({ date, time: time || null, note: note.trim() });
    setDate("");
    setTime("");
    setNote("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Foreslå et andet tidspunkt</DialogTitle>
          <DialogDescription>{creatorName} får dit forslag og kan sige ja eller nej. Tidspunktet ændres først, når {creatorName} har godkendt.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="suggest-date">Dato</Label>
              <Input id="suggest-date" type="date" min={dateLocal()} value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" required />
            </div>
            <div>
              <Label htmlFor="suggest-time">Tid (valgfri)</Label>
              <Input id="suggest-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-1" />
            </div>
          </div>
          {withNote && <div>
            <Label htmlFor="suggest-note">Besked (valgfri)</Label>
            <Textarea id="suggest-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Fx: Jeg skal arbejde lørdag" maxLength={200} className="mt-1" />
          </div>}
          <Button type="submit" disabled={!date} className="w-full" size="lg">
            Send forslag
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface TimeSuggestionCardProps {
  suggestion: TimeSuggestion;
  /** Who is looking: the event's creator answers, the suggester can withdraw. */
  viewer: "creator" | "suggester";
  onApprove?: () => void;
  onDecline?: () => void;
  onWithdraw?: () => void;
}

/** The suggestion as shown on the event page, with the actions that fit the viewer and status. */
export function TimeSuggestionCard({ suggestion, viewer, onApprove, onDecline, onWithdraw }: TimeSuggestionCardProps) {
  const { status, suggestedBy, note } = suggestion;
  const when = formatSuggestionTime(suggestion.date, suggestion.time);
  const closed = status === "declined" || status === "withdrawn";

  const heading = {
    pending: viewer === "creator" ? `${suggestedBy} foreslår et andet tidspunkt` : "Du har foreslået et andet tidspunkt",
    approved: "Nyt tidspunkt godkendt",
    declined: viewer === "creator" ? "Du afviste forslaget" : "Forslaget blev afvist",
    withdrawn: "Forslaget er trukket tilbage",
  }[status];

  return (
    <div className={`border p-5 sm:p-7 ${closed ? "border-rule text-ink-muted" : "border-ink text-ink"}`} role="region" aria-label="Forslag til nyt tidspunkt">
      <h3 className="flex items-center gap-2 text-xl leading-tight">
        {status === "approved" && <Check className="h-5 w-5" aria-hidden="true" />}
        {heading}
      </h3>
      <p className={`mt-2 font-serif text-4xl leading-none first-letter:uppercase sm:text-5xl ${closed ? "line-through" : ""}`}>{when}</p>
      {note && <p className="mt-3">“{note}”</p>}

      {status === "pending" && viewer === "creator" && (
        <div className="mt-5 flex gap-3">
          <Button onClick={onApprove}>
            <Check className="h-4 w-4" />
            Godkend
          </Button>
          <Button variant="outline" onClick={onDecline}>
            <X className="h-4 w-4" />
            Afvis
          </Button>
        </div>
      )}
      {status === "pending" && viewer === "suggester" && (
        <div className="mt-5 flex items-center gap-4">
          <span className="text-sm">Venter på svar</span>
          <Button variant="outline" onClick={onWithdraw}>
            Træk tilbage
          </Button>
        </div>
      )}
    </div>
  );
}
