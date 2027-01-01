# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GoBuddy is a Danish social platform for finding friends with shared hobbies/interests. Users create profiles, select interests, share location, and connect with nearby like-minded people. The UI is in Danish.

## Commands

```bash
npm run dev          # Start dev server on port 3002
npm run build        # Production build (vite build)
npm run lint         # ESLint
npm test             # Playwright tests (headless)
npm run test:ui      # Playwright tests with UI debugger
npm run types        # Regenerate Supabase TypeScript types into database.types.ts
```

## Setup of a fresh checkout / worktree

```bash
npm ci                      # install dependencies
cp <main-checkout>/.env .   # copy env files (.env, .env.test) from the main checkout; they are gitignored
npx vite dev --port <port> --strictPort   # dev server on a given port (plain `npm run dev` is fixed to 3002)
```

Validation, matching `factory/checks.sh`: `npm run build` plus `npx eslint <changed files>`. Full `npm run lint` and `tsc` have pre-existing errors on `main`, so don't treat them as a baseline. Playwright (`npm test`) needs live Supabase credentials and port 3002; don't run it in a factory job.

## Architecture

**Framework:** Client-rendered single-page app: Vite + React 18 + TypeScript with TanStack Router. Configured in `vite.config.ts`; entry is `index.html` → `src/main.tsx`.

**Routing:** TanStack Router with file-based routes in `app/routes/`. The route tree is auto-generated in `app/routeTree.gen.ts` — do not edit manually. Root route (`app/routes/__root.tsx`) wraps everything in `AuthProvider`.

**Path aliases:**
- `@/` → `./src/`
- `~/` → `./app/`

**Key directories:**
- `app/routes/` — Pages and API routes (TanStack file-based routing)
- `app/routes/godaddy/` — Admin panel (role-protected)
- `app/routes/api/` — Client-side route modules (there is no server runtime); server-side code lives in Edge Functions under `supabase/functions/`
- `src/components/` — React components (UI primitives in `ui/`, form helpers in `form/`)
- `src/contexts/` — React contexts (AuthContext with Supabase auth)
- `src/store/` — Zustand stores (user profile state)
- `src/lib/` — Utilities, Supabase client, SSR helpers

**State management:** Zustand for global state (`src/store/userProfile.ts`), React Context for auth (`src/contexts/AuthContext.tsx`).

**Backend:** Supabase for auth, database, and Edge Functions. Client initialized in `src/lib/supabase.ts`. Client env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Server-only secrets (set via `supabase secrets set`): `SB_SECRET_KEY`, `STRAVA_CLIENT_SECRET`. Admin-only operations (create/delete user, admin avatar edit) and the Strava OAuth code exchange run as Edge Functions in `supabase/functions/`.

**Strava integration:** OAuth 2.0 connection stored in `strava_connections` table. Environment variables: `VITE_STRAVA_CLIENT_ID` (public), `VITE_APP_URL` (base URL for OAuth redirect). The client secret is the server-only `STRAVA_CLIENT_SECRET` (see Backend), because `VITE_` variables are bundled into the browser build. Create a Strava API app at https://www.strava.com/settings/api. Set the callback domain to your `VITE_APP_URL`.

**Styling:** Tailwind CSS v4 with `@tailwindcss/postcss`. Config in `tailwind.config.js`, base styles in `src/index.css`. Uses shadcn/ui components (new-york style) with CSS variables for theming and Radix UI primitives. Body font: `Inter`. h1 and h2 use Instrument Serif, h3–h6 use Oswald (applied automatically in `src/index.css`); New Amsterdam is for the wordmark. The fonts and the Leaflet CSS are self-hosted via npm (`@fontsource-variable/*`, imported in `src/vendor-styles.ts`) — do not add Google Fonts or CDN stylesheets, since third-party requests must be listed in the privacy policy.

**Color system:** Ink, rule and the named palette in `tailwind.config.js` (see `DESIGN.md`). Page backgrounds are white. The older Tailwind brand scales (`blue`, `green`, `violet`, ...) are still defined but are not for new work. Do not use arbitrary color values. Gray uses Tailwind defaults.

**UI components:** Always use shadcn/ui components (`Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch`, `Toggle`, `Button`, `Badge`, etc.) instead of native HTML form elements. For interest badges, use the shared `InterestBadge` component (`src/components/InterestBadge.tsx`) with variants: `default`, `shared`, `muted` and sizes: `sm`, `lg`.

**Design system:** `DESIGN.md` is the guide for all pages; it follows the component library. The front page and signup still use an earlier version of it (noted at the top of that file). `/godaddy/design-system` (admin-only) previews components.

**Browser-only code:** The app has no SSR, so there is no hydration to mismatch. Existing code wraps browser APIs with helpers from `src/lib/ssr-utils.ts` (`isBrowser`, `useClientEffect`, `ClientOnly`, `safeWindow`, etc.).

**Signup flow:** Multi-step onboarding: landing → details → interests → location → signup → email confirmation → profile.

**Maps:** Leaflet/React-Leaflet for location display. Geoapify for geocoding (`src/lib/geoapify.ts`, key `VITE_GEOAPIFY_API_KEY`; show `GeoapifyCredit` next to results).

**Dev database:** `npm run dev` and Netlify previews use the Supabase project `gobuddy-dev` (`gziifhlecgatnpqwsdiz`, set in `.env.development` and `netlify.toml`); only production uses the live one. Apply each new migration to dev when you write it, and to live at merge time. `supabase/dev/` holds the schema and bot-profile seed it was built from.

**Database types:** Auto-generated from Supabase schema into `database.types.ts`. Regenerate with `npm run types`.

<!-- claude-reflect: learned rules (saved from the band; edit freely) -->
## Learned rules
- When running the dev:host script, print both network URLs so the user can quickly open them from a phone.
<!-- end claude-reflect -->

## Software factory

`/factory run` builds every open GitHub issue labeled `factory` through
intake → spec → build → gate → review → approve, one PR per issue. State is in
`factory/jobs/` (gitignored); `factory/bin/job` is its only writer. Checks:
`factory/checks.sh`. Dashboard: `cd factory && python3 -m http.server`, then
open http://localhost:8000/dashboard.html.

Each job works in its own git worktree, a full checkout of the repo at
`.worktrees/<job-id>` (gitignored). A tool run from the repo root that doesn't
read `.gitignore` sees those copies too; exclude `.worktrees/` in its config.
