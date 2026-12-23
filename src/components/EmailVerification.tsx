import { useEffect, useState } from "react";
import { Lock, Mail } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { translateAuthError } from "@/lib/auth-errors";
import { track } from "@/lib/track";
import { useEmailVerificationStore } from "@/store/emailVerification";
import { Button } from "@/components/ui/button";
import cyclingImg from "@/assets/landing/interest-cycling.webp";
import { DefaultLayout } from "@/components/AppShell";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const RESEND_COOLDOWN_SECONDS = 30;

/** Loads verification status for the signed-in user and hosts the "send me a link" dialog. */
export function EmailVerificationDialog() {
  const { user } = useAuth();
  const { verified, dialogOpen, load, reset, closeDialog } = useEmailVerificationStore();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.id) load(user.id);
    else reset();
  }, [user?.id, load, reset]);

  useEffect(() => {
    if (!dialogOpen) {
      setSent(false);
      setError("");
    }
  }, [dialogOpen]);

  // The link usually opens in a new tab; pick up the result here without a reload.
  useEffect(() => {
    if (!sent || !user?.id) return;
    const id = window.setInterval(() => load(user.id), 3000);
    return () => window.clearInterval(id);
  }, [sent, user?.id, load]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  if (!user?.email || verified !== false) return null;
  const email = user.email;

  const sendLink = async () => {
    if (busy || cooldown > 0) return;
    setError("");
    setBusy(true);
    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/complete` },
      });
      if (otpError) throw otpError;
      setSent(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      track("verify_link_sent");
    } catch (err) {
      setError(err instanceof Error ? translateAuthError(err.message) : "Der opstod en fejl. Prøv igen.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={(open) => (open ? null : closeDialog())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bekræft din email</DialogTitle>
          <DialogDescription>
            Du skal bekræfte {email}, før du kan sende beskeder og highfives. Vi sender dig et link.
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="space-y-3">
            <p className="text-sm text-ink">
              Vi har sendt et link til <span className="font-medium">{email}</span>. Klik på det for at bekræfte — tjek også dit spamfilter.
            </p>
            <Button type="button" variant="outline" onClick={sendLink} disabled={busy || cooldown > 0} className="w-full rounded-full">
              {cooldown > 0 ? `Send igen om ${cooldown}s` : "Send linket igen"}
            </Button>
          </div>
        ) : (
          <Button variant="dark" onClick={sendLink} disabled={busy}>
            {busy ? "Sender..." : "Send mig et link"}
          </Button>
        )}
        {error && (
          <p role="alert" className="text-sm text-chestnut">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Notice between two rules, shown while the email is unverified. */
export function VerifyEmailBanner() {
  const verified = useEmailVerificationStore((s) => s.verified);
  const openDialog = useEmailVerificationStore((s) => s.openDialog);
  if (verified !== false) return null;

  return (
    <section className="flex flex-col gap-4 border-b border-b-rule border-t-[1.5px] border-t-ink py-6 sm:flex-row sm:items-center sm:gap-6">
      <Mail className="hidden size-10 shrink-0 text-ink sm:block" strokeWidth={1.5} aria-hidden="true" />
      <div className="flex-1">
        <h2 className="text-3xl leading-tight text-ink text-balance lg:text-[2.5rem]">Bekræft din email for at se buddies i nærheden og feedet</h2>
        <p className="mt-1 text-ink-muted">Indtil da kan du gøre din profil klar.</p>
      </div>
      <Button onClick={openDialog} size="lg" className="self-start sm:self-auto">
        Bekræft nu
      </Button>
    </section>
  );
}

/** Stands in for a section that is locked until the email is verified. No button: the banner carries the one CTA. */
export function LockedNote() {
  return (
    <div className="relative isolate flex min-h-52 flex-col justify-end gap-3 overflow-hidden bg-ink p-6 text-white">
      <img src={cyclingImg} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30 grayscale" />
      <Lock className="size-8" strokeWidth={1.5} aria-hidden="true" />
      <p className="text-lg font-semibold">Låses op, når du har bekræftet din email.</p>
    </div>
  );
}

/** Full-page replacement for content that unverified users may not see (other people's profiles). */
export function LockedUntilVerified({ title = "Bekræft din email for at se andre" }: { title?: string }) {
  const openDialog = useEmailVerificationStore((s) => s.openDialog);
  return (
    <section className="border-t-[1.5px] border-ink pt-8">
      <Lock className="mb-5 size-10 text-ink" strokeWidth={1.5} aria-hidden="true" />
      <h2 className="max-w-3xl text-5xl leading-none text-balance sm:text-6xl">{title}</h2>
      <p className="mt-4 mb-6 text-lg text-ink-muted">Det beskytter alle på GoBuddy mod falske profiler. Det tager kun et øjeblik.</p>
      <Button onClick={openDialog} size="lg">
        Bekræft min email
      </Button>
    </section>
  );
}

/** Renders children once the email is verified; the lock screen while it isn't. */
export function RequireVerifiedEmail({ children, title }: { children: React.ReactNode; title?: string }) {
  const verified = useEmailVerificationStore((s) => s.verified);
  if (verified === null) {
    return (
      <DefaultLayout>
        <div className="flex justify-center py-20" role="status" aria-label="Indlæser">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ink" />
        </div>
      </DefaultLayout>
    );
  }
  if (verified === false) {
    return (
      <DefaultLayout>
        <LockedUntilVerified title={title} />
      </DefaultLayout>
    );
  }
  return <>{children}</>;
}
