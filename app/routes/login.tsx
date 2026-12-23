import { createFileRoute } from "@tanstack/react-router";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "../../src/lib/supabase";
import { translateAuthError } from "../../src/lib/auth-errors";
import { peekReturnTo, takeReturnTo } from "@/lib/returnTo";
import { useClientEffect } from "@/lib/ssr-utils";
import { SignupLayout } from "@/components/signup/SignupLayout";
import photo from "@/assets/landing/interest-cycling.webp";

function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasEvent, setHasEvent] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const { isAuthenticated } = useAuth();

  // Wait until the app knows about the session, or a protected page would send us straight back here
  useEffect(() => {
    if (signedIn && isAuthenticated) navigate({ to: takeReturnTo() ?? "/" });
  }, [signedIn, isAuthenticated, navigate]);

  useClientEffect(() => {
    setHasEvent(peekReturnTo() !== null);
  }, []);

  const [emailValue, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({ email: emailValue, password });

      if (error) {
        setError(translateAuthError(error.message));
      } else {
        setSignedIn(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SignupLayout
      photo={photo}
      actions={
        <>
          <Link to="/" className="su-text-button inline-flex items-center">
            Til forsiden
          </Link>
          <button type="submit" form="login-form" className="su-pill" disabled={isLoading}>
            {isLoading ? "Logger ind…" : "Log ind"}
          </button>
        </>
      }
    >
      <h1 className="su-title">Velkommen tilbage</h1>
      {hasEvent && <p className="su-muted">Log ind eller opret en profil, så sender vi dig videre til begivenheden.</p>}
      {error && (
        <p className="su-error" role="alert">
          {error}
        </p>
      )}
      <form id="login-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="su-field">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            className="su-input"
            autoComplete="email"
            required
            value={emailValue}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="su-field">
          <label htmlFor="password">Adgangskode</label>
          <div className="su-password">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              className="su-input"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Skjul adgangskode" : "Vis adgangskode"}
              aria-pressed={showPassword}
            >
              {showPassword ? "Skjul" : "Vis"}
            </button>
          </div>
        </div>
      </form>
      <div className="flex flex-col items-start">
        <Link to="/forgot-password" className="su-underline inline-flex items-center text-[15px] font-semibold">
          Glemt adgangskode?
        </Link>
        <Link to={hasEvent ? "/interests" : "/"} className="su-underline inline-flex items-center text-[15px] font-semibold">
          Opret en konto
        </Link>
      </div>
    </SignupLayout>
  );
}

export const Route = createFileRoute("/login")({
  component: Login,
});
