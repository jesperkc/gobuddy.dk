import { useState } from "react";
import { Ban, Flag, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { blockUser, REPORT_REASONS, reportUser, type ReportReason } from "@/lib/safety";

interface SafetyMenuProps {
  myId: string;
  userId: string;
  name: string;
  /** The person is hidden from now on, so the page showing them should leave. */
  onBlocked: () => void;
}

/** The "⋯" menu on another person: report or block them. */
export function SafetyMenu({ myId, userId, name, onBlocked }: SafetyMenuProps) {
  const [open, setOpen] = useState<"report" | "block" | null>(null);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [busy, setBusy] = useState(false);

  const block = async () => {
    await blockUser(myId, userId);
    toast.success(`Du har blokeret ${name}`);
    setOpen(null);
    onBlocked();
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      console.error("Block/report failed:", err);
      toast.error("Det lykkedes ikke. Prøv igen.");
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(async () => {
      if (!reason) return;
      await reportUser(myId, userId, reason, details);
      toast.success("Tak. Vi har modtaget din anmeldelse.");
      setReason("");
      setDetails("");
      if (alsoBlock) await block();
      else setOpen(null);
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="icon" className="shrink-0" aria-label={`Anmeld eller bloker ${name}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setOpen("report")}>
            <Flag className="h-4 w-4" /> Anmeld
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpen("block")}>
            <Ban className="h-4 w-4" /> Bloker
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "block"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bloker {name}?</DialogTitle>
            <DialogDescription>
              I kan ikke længere se eller skrive til hinanden på GoBuddy. {name} får ikke besked. Du kan fortryde under Rediger profil → Konto.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(null)}>
              Annuller
            </Button>
            <Button type="button" disabled={busy} onClick={() => run(block)}>
              Bloker
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "report"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Anmeld {name}</DialogTitle>
            <DialogDescription>Kun GoBuddy kan se anmeldelsen. {name} får ikke besked.</DialogDescription>
          </DialogHeader>
          <RadioGroup value={reason} onValueChange={(v) => setReason(v as ReportReason)} aria-label="Hvad handler det om?">
            {REPORT_REASONS.map((r) => (
              <div key={r.value} className="flex items-center gap-3">
                <RadioGroupItem id={`reason-${r.value}`} value={r.value} />
                <Label htmlFor={`reason-${r.value}`}>{r.label}</Label>
              </div>
            ))}
          </RadioGroup>
          <div className="space-y-2">
            <Label htmlFor="report-details">Fortæl hvad der er sket (valgfrit)</Label>
            <Textarea id="report-details" maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <Checkbox id="also-block" checked={alsoBlock} onCheckedChange={(c) => setAlsoBlock(c === true)} />
            <Label htmlFor="also-block">Bloker også {name}</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(null)}>
              Annuller
            </Button>
            <Button type="button" disabled={!reason || busy} onClick={send}>
              Send anmeldelse
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
