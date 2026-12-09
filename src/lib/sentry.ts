import * as Sentry from "@sentry/react";
import type { AnyRouter } from "@tanstack/react-router";

/**
 * Error monitoring with Sentry (EU region).
 *
 * The DSN is public by design (it only lets a client send events), so it is a
 * VITE_ variable. Without it, Sentry stays off, e.g. in local dev and tests.
 */
export function initSentry(router: AnyRouter) {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;

  const isProd = import.meta.env.PROD;

  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
    // The release is injected at build time by the Sentry bundler plugin
    // (see vite.config.ts), so production errors link to the deploy.
    integrations: [
      Sentry.tanstackRouterBrowserTracingIntegration(router),
      // Text, inputs and media are masked by default.
      Sentry.replayIntegration(),
    ],
    // Sample every trace locally, 10% in production.
    tracesSampleRate: isProd ? 0.1 : 1.0,
    // Only same-origin requests get trace headers; Supabase and other
    // third-party APIs would reject them in CORS preflight.
    tracePropagationTargets: [/^\//],
    // Record a replay only for sessions that hit an error.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1.0,
  });
}

export { Sentry };
