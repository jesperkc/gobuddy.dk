import { createFileRoute, Link } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { SignupLayout } from "@/components/signup/SignupLayout";
import photo from "@/assets/landing/interest-padel.webp";
import { useOnboardingStore } from "../../src/store/onboarding";
import { useMemo, useState } from "react";
import { supabase } from "../../src/lib/supabase";
import { isBrowser, safeWindow } from "../../src/lib/ssr-utils";
import { translateAuthError } from "../../src/lib/auth-errors";
import { MAX_AGE, MIN_AGE } from "@/lib/age";
import { track } from "@/lib/track";
import { getReferral } from "@/lib/referral";
import { useClientEffect } from "../../src/lib/ssr-utils";

export interface SignupRequestData {
  email: string;
  password: string;
  options: {
    data: SignupProfileData;
    emailRedirectTo: string;
  };
}

export interface SignupProfileData {
  first_name: string;
  age: number;
  bio?: string;
  coordinates: string | null;
  postcode: string;
  city: string;
  country: string;
  country_code: string;
  longitude?: number;
  latitude?: number;
  interests: string[];
  newsletter: boolean;
  /** The partner link they came from (issue 48). */
  ref?: string;
}

function Signup() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { age, name, coordinates, interests, address, email, password, newsletter, setName, setAge, setEmail, setPassword, setNewsletter, reset } =
    useOnboardingStore();

  useClientEffect(() => {
    track("signup_viewed");
  }, []);

  const signupObject = useMemo<SignupRequestData>(() => {
    const obj = {
      email,
      password,
      options: {
        data: {
          first_name: name,
          age,
          coordinates: coordinates ? `POINT(${coordinates.lat} ${coordinates.lng})` : null,
          postcode: address.postcode,
          city: address.city,
          country: address.country,
          country_code: address.country_code,
          longitude: coordinates?.lng,
          latitude: coordinates?.lat,
          interests: interests.map((id) => ({ interest_id: id, description: "" })),
          newsletter,
          ref: getReferral(),
        },
        emailRedirectTo:
          isBrowser && safeWindow?.location ? `${safeWindow.location.protocol}//${safeWindow.location.host}/complete` : "/complete", // fallback for SSR
      },
    };

    // Expose signupObject for testing purposes (dev/test builds only — never ship
    // the plaintext password to window in production).
    if (import.meta.env.DEV && isBrowser && safeWindow) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (safeWindow as any).__TEST_SIGNUP_OBJECT__ = obj;
    }

    return obj;
  }, [email, password, name, age, coordinates, address, interests, newsletter]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Adgangskoden skal være mindst 8 tegn");
      return;
    }

    if (!age || age < MIN_AGE) {
      setError(`Du skal være mindst ${MIN_AGE} år for at bruge GoBuddy`);
      return;
    }

    if (age > MAX_AGE) {
      setError("Indtast en gyldig alder");
      return;
    }

    setIsLoading(true);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp(signupObject);

      if (signUpError) throw signUpError;

      if (data.user) {
        const ref = getReferral();
        track("signup_submitted", ref ? { ref } : undefined);
        reset();
        // With "Confirm email" off in Supabase a session is issued right away and
        // the user lands in the app (verification is requested later). With it on,
        // there is no session yet, so fall back to the confirm-your-email page.
        if (data.session) {
          // Issue 11: ask for more interests (or the first ones, after "Vælg senere") straight away.
          navigate({ to: "/flere-interesser" });
        } else {
          navigate({ to: "/confirmemail", search: { email } });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? translateAuthError(err.message) : "Der opstod en fejl. Prøv igen.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SignupLayout
      step={3}
      photo={photo}
      actions={
        <>
          <button type="button" className="su-text-button" onClick={() => navigate({ to: "/location" })}>
            Tilbage
          </button>
          <button type="submit" form="signup-form" className="su-pill" disabled={isLoading}>
            {isLoading ? "Opretter profil…" : "Opret profil"}
          </button>
        </>
      }
    >
      <h1 className="su-title">Opret din profil</h1>
      {error && (
        <p className="su-error" role="alert">
          {error}
        </p>
      )}
      <form id="signup-form" onSubmit={handleSignup} className="flex flex-col gap-5">
        <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
          <div className="su-field">
            <label htmlFor="name">Fornavn</label>
            <input
              id="name"
              type="text"
              className="su-input"
              autoComplete="given-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="su-field">
            <label htmlFor="age">Alder</label>
            <input
              id="age"
              type="number"
              className="su-input"
              inputMode="numeric"
              min={MIN_AGE}
              max={MAX_AGE}
              value={age || ""}
              onChange={(e) => setAge(e.target.value === "" ? 0 : Number(e.target.value))}
              required
            />
          </div>
        </div>
        <div className="su-field">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            className="su-input"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="su-field">
          <label htmlFor="password">Adgangskode</label>
          <div className="su-password">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              className="su-input"
              autoComplete="new-password"
              aria-describedby="password-hint"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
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
          <span id="password-hint" className="su-muted su-small">
            Mindst 8 tegn
          </span>
        </div>
        <label className="su-check">
          <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
          Send mig nyhedsbrevet
        </label>
        <p className="su-muted su-small">
          Sådan behandler vi dine oplysninger:{" "}
          <Link to="/privatlivspolitik" target="_blank" className="underline underline-offset-4">
            privatlivspolitik
          </Link>
        </p>
      </form>
    </SignupLayout>
  );
}

export const Route = createFileRoute("/signup")({
  component: Signup,
});
