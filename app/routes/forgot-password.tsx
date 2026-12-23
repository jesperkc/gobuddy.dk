import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { PageTitle } from "@/components/PageTitle";
import { SplitScreen } from "@/components/SplitScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { translateAuthError } from "@/lib/auth-errors";
import { supabase } from "@/lib/supabase";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setState("sending");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      setError(translateAuthError(error.message));
      setState("idle");
    } else {
      setState("sent");
    }
  };

  return (
    <SplitScreen>
      <PageTitle className="text-3xl tracking-tight">Glemt adgangskode?</PageTitle>
      {state === "sent" ? (
        <p className="mt-4 text-ink-muted" role="status">
          Hvis der findes en konto med {email}, har vi sendt et link, hvor du kan vælge en ny adgangskode. Tjek også spam.
        </p>
      ) : (
        <>
          <p className="mt-2 mb-4 text-ink-muted">Skriv din email, så sender vi et link, hvor du kan vælge en ny.</p>
          <ErrorBanner message={error} />
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Button type="submit" variant="glow" size="xl" className="w-full" disabled={state === "sending"}>
              {state === "sending" ? "Sender…" : "Send link"}
            </Button>
          </form>
        </>
      )}
      <p className="mt-6 text-center">
        <Link to="/login" className="font-medium text-ink hover:text-ink">
          Tilbage til log ind
        </Link>
      </p>
    </SplitScreen>
  );
}

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPassword,
});
