import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, LogIn } from "lucide-react";
import { SplitScreen } from "../../src/components/SplitScreen";
import { ErrorBanner } from "@/components/ErrorBanner";
import { supabase } from "../../src/lib/supabase";
import { Button } from "../../src/components/ui/button";
import { email, minLength, required, useForm } from "@modular-forms/react";
import { TextInput } from "../../src/components/form/TextInput";
import { translateAuthError } from "../../src/lib/auth-errors";
import { peekReturnTo, takeReturnTo } from "@/lib/returnTo";
import { useClientEffect } from "@/lib/ssr-utils";

type LoginForm = {
  email: string;
  password: string;
};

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

  const [, { Form, Field }] = useForm<LoginForm>();

  const handleSubmit = async (values: LoginForm) => {
    setError("");
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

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
    <SplitScreen>
      <div>
        <PageTitle className="text-3xl tracking-tight">Velkommen tilbage!</PageTitle>
        {hasEvent && <p className="mt-2 mb-4 text-ink-muted">Log ind eller opret en profil, så sender vi dig videre til begivenheden.</p>}
        <ErrorBanner message={error} />

        <Form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Field name="email" validate={[required("Indtast venligst din email."), email("Emailadressen er ikke gyldig.")]}>
              {(field, props) => (
                <TextInput
                  {...props}
                  value={field.value}
                  error={field.error}
                  type="email"
                  label="Email"
                  placeholder="eksempel@email.dk"
                  required
                />
              )}
            </Field>
            <Field
              name="password"
              validate={[required("Indtast venligst din adgangskode."), minLength(8, "Din adgangskode skal have mindst 8 tegn.")]}
            >
              {(field, props) => (
                <TextInput
                  {...props}
                  value={field.value}
                  error={field.error}
                  type="password"
                  label="Adgangskode"
                  placeholder="********"
                  required
                />
              )}
            </Field>
          </div>

          <div className="text-right">
            <Link to="/forgot-password" className="text-sm text-ink hover:text-ink">
              Glemt adgangskode?
            </Link>
          </div>

          <Button type="submit" variant={"glow"} size={"xl"} className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                Logger ind...
                <Loader2 size={20} className="animate-spin" />
              </>
            ) : (
              <>
                Log ind
                <LogIn size={20} />
              </>
            )}
          </Button>
        </Form>
        <p className="mt-6 text-center text-ink-muted">
          Har du ikke en konto?{" "}
          <Link to={hasEvent ? "/interests" : "/"} className="text-ink hover:text-ink font-medium">
            Opret en konto her
          </Link>
        </p>
      </div>
    </SplitScreen>
  );
}

export const Route = createFileRoute("/login")({
  component: Login,
});
