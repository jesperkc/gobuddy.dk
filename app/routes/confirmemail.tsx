import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { SignupLayout } from "@/components/signup/SignupLayout";
import { supabase } from "../../src/lib/supabase";
import { useClientEffect } from "../../src/lib/ssr-utils";
import { translateAuthError } from "../../src/lib/auth-errors";

const RESEND_COOLDOWN_SECONDS = 30;

function ConfirmEmail() {
  const navigate = useNavigate();
  const { email } = useSearch({ from: "/confirmemail" });

  const [cooldown, setCooldown] = useState(0);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [showFallback, setShowFallback] = useState(false);

  useClientEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user?.email_confirmed_at) {
        navigate({ to: "/home" });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [navigate]);

  // If confirmation hasn't happened after a while (e.g. user opened the link on
  // another device, so this tab's auth listener never fires), offer a way out.
  useClientEffect(() => {
    const timer = window.setTimeout(() => setShowFallback(true), 15000);
    return () => window.clearTimeout(timer);
  }, []);

  // Tick down the resend cooldown.
  useClientEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (!email || cooldown > 0 || resendState === "sending") return;
    setError("");
    setResendState("sending");
    try {
      const { error: resendError } = await supabase.auth.resend({ type: "signup", email });
      if (resendError) throw resendError;
      setResendState("sent");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setResendState("idle");
      setError(err instanceof Error ? translateAuthError(err.message) : "Der opstod en fejl. Prøv igen.");
    }
  };

  return (
    <SignupLayout
      panel={
        <main className="su-forest">
          <div>
            <h1 className="su-title su-title-xl leading-none">Tjek din indbakke.</h1>
            <p className="text-[19px]">
              Tryk på linket i mailen, så er din profil klar. Kan du ikke finde den, så kig i spam.
            </p>
            {email && <p className="break-words">Vi har sendt den til {email}.</p>}
            {error && <p role="alert">{error}</p>}
            {resendState === "sent" && <p role="status">Vi har sendt en ny bekræftelsesmail.</p>}
            <button
              type="button"
              className="su-forest-button"
              onClick={handleResend}
              disabled={!email || cooldown > 0 || resendState === "sending"}
            >
              {resendState === "sending" ? "Sender…" : cooldown > 0 ? `Send igen om ${cooldown}s` : "Send mailen igen"}
            </button>
            {showFallback && (
              <p className="text-[15px]">
                Har du allerede bekræftet på en anden enhed?{" "}
                <Link to="/login" className="underline underline-offset-4">
                  Log ind her
                </Link>
              </p>
            )}
          </div>
        </main>
      }
    />
  );
}

export const Route = createFileRoute("/confirmemail")({
  component: ConfirmEmail,
  validateSearch: (search: Record<string, unknown>) => ({
    email: (search.email as string) || "",
  }),
});
