import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { PageTitle } from "@/components/PageTitle";
import { SplitScreen } from "@/components/SplitScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <SplitScreen>
      <PageTitle className="text-3xl tracking-tight">Ny adgangskode</PageTitle>
      {link === "checking" && (
        <p className="mt-4 text-ink-muted" role="status">
          Tjekker linket…
        </p>
      )}
      {link === "expired" && (
        <>
          <p className="mt-4 text-ink-muted">Linket er udløbet eller allerede brugt.</p>
          <Button asChild size="xl" className="mt-6 w-full">
            <Link to="/forgot-password">Send et nyt link</Link>
          </Button>
        </>
      )}
      {link === "ok" && (
        <>
          <ErrorBanner message={error} />
          <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="password">Vælg en ny adgangskode</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="text-sm text-ink-muted">Mindst 8 tegn</p>
            </div>
            <Button type="submit" variant="glow" size="xl" className="w-full" disabled={isSaving}>
              {isSaving ? "Gemmer…" : "Gem adgangskode"}
            </Button>
          </form>
        </>
      )}
    </SplitScreen>
  );
}

export const Route = createFileRoute("/reset-password")({
  component: ResetPassword,
});
