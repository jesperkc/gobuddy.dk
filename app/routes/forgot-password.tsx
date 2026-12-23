import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import photo from "@/assets/landing/hikers.webp";
import { SignupLayout } from "@/components/signup/SignupLayout";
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
    <SignupLayout
      photo={photo}
      actions={
        <>
          <Link to="/login" className="su-text-button inline-flex items-center">
            Tilbage til log ind
          </Link>
          {state !== "sent" && (
            <button type="submit" form="forgot-form" className="su-pill" disabled={state === "sending"}>
              {state === "sending" ? "Sender…" : "Send link"}
            </button>
          )}
        </>
      }
    >
      <h1 className="su-title">Glemt adgangskode?</h1>
      {state === "sent" ? (
        <p className="su-muted" role="status">
          Hvis der findes en konto med {email}, har vi sendt et link, hvor du kan vælge en ny adgangskode. Tjek også spam.
        </p>
      ) : (
        <>
          <p className="su-muted">Skriv din e-mail, så sender vi et link, hvor du kan vælge en ny.</p>
          {error && (
            <p className="su-error" role="alert">
              {error}
            </p>
          )}
          <form id="forgot-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="su-field">
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                className="su-input"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </form>
        </>
      )}
    </SignupLayout>
  );
}

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPassword,
});
