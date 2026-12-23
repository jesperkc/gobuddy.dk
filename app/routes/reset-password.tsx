import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import photo from "@/assets/landing/hikers.webp";
import { SignupLayout } from "@/components/signup/SignupLayout";
import { translateAuthError } from "@/lib/auth-errors";
import { useClientEffect } from "@/lib/ssr-utils";
import { supabase } from "@/lib/supabase";

/** Where the link in the "forgot password" email lands. Supabase signs the user in from the URL. */
function ResetPassword() {
  const navigate = useNavigate();
  const [link, setLink] = useState<"checking" | "ok" | "expired">("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useClientEffect(() => {
    // A used or expired link arrives with an error in the address instead of a session
    if (window.location.hash.includes("error=")) {
      setLink("expired");
      return;
    }
    // getSession() waits for Supabase to read the token in the URL
    supabase.auth.getSession().then(({ data }) => setLink(data.session ? "ok" : "expired"));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsSaving(false);
    if (error) {
      setError(
        error.message.includes("different from the old")
          ? "Vælg en anden adgangskode end den, du havde."
          : translateAuthError(error.message),
      );
      return;
    }
    toast.success("Din adgangskode er ændret");
    navigate({ to: "/home" });
  };

  return (
    <SignupLayout
      photo={photo}
      actions={
        <>
          <Link to="/login" className="su-text-button inline-flex items-center">
            Tilbage til log ind
          </Link>
          {link === "expired" && (
            <Link to="/forgot-password" className="su-pill">
              Send et nyt link
            </Link>
          )}
          {link === "ok" && (
            <button type="submit" form="reset-form" className="su-pill" disabled={isSaving}>
              {isSaving ? "Gemmer…" : "Gem adgangskode"}
            </button>
          )}
        </>
      }
    >
      <h1 className="su-title">Ny adgangskode</h1>
      {link === "checking" && (
        <p className="su-muted" role="status">
          Tjekker linket…
        </p>
      )}
      {link === "expired" && <p className="su-muted">Linket er udløbet eller allerede brugt.</p>}
      {link === "ok" && (
        <>
          {error && (
            <p className="su-error" role="alert">
              {error}
            </p>
          )}
          <form id="reset-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="su-field">
              <label htmlFor="password">Vælg en ny adgangskode</label>
              <input
                id="password"
                type="password"
                className="su-input"
                autoComplete="new-password"
                aria-describedby="password-hint"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <span id="password-hint" className="su-muted su-small">
                Mindst 8 tegn
              </span>
            </div>
          </form>
        </>
      )}
    </SignupLayout>
  );
}

export const Route = createFileRoute("/reset-password")({
  component: ResetPassword,
});
