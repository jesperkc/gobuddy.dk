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

**Styling:** Tailwind CSS v4 with `@tailwindcss/postcss`. Config in `tailwind.config.js`, base styles in `src/index.css`. Uses shadcn/ui components (new-york style) with CSS variables for theming and Radix UI primitives. Body font: `Inter`. Heading font: `Baloo 2` (auto-applied to h1–h6 via `font-baloo`). Both fonts and the Leaflet CSS are self-hosted via npm (`@fontsource-variable/*`, imported in `src/vendor-styles.ts`) — do not add Google Fonts or CDN stylesheets, since third-party requests must be listed in the privacy policy.

**Color system:** Custom brand-derived color scales defined in `tailwind.config.js`. All standard Tailwind color names (blue, green, red, orange, yellow, violet, pink) are overridden with custom scales built around the brand colors. Blue-500 = brand-blue (`#2e7cc5`), Green-500 = brand-green (`#2ad489`). Always use these scales (e.g. `text-blue-700`, `bg-green-50`) — do not use arbitrary color values. Gray uses Tailwind defaults.

**UI components:** Always use shadcn/ui components (`Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch`, `Toggle`, `Button`, `Badge`, etc.) instead of native HTML form elements. For interest badges, use the shared `InterestBadge` component (`src/components/InterestBadge.tsx`) with variants: `default`, `shared`, `muted` and sizes: `sm`, `lg`.

**Design system:** Preview all colors, typography, and components at `/godaddy/design-system` (admin-only).

**Browser-only code:** The app has no SSR, so there is no hydration to mismatch. Existing code wraps browser APIs with helpers from `src/lib/ssr-utils.ts` (`isBrowser`, `useClientEffect`, `ClientOnly`, `safeWindow`, etc.).

**Signup flow:** Multi-step onboarding: landing → details → interests → location → signup → email confirmation → profile.

**Maps:** Leaflet/React-Leaflet for location display. OpenStreetMap Nominatim API for geocoding.

**Database types:** Auto-generated from Supabase schema into `database.types.ts`. Regenerate with `npm run types`.
