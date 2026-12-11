// Looks up big events at an external source for /godaddy/events/import.
//
// POST { source: "superliga" }
//   → 200 { candidates: ImportCandidate[] } | 4xx/5xx { error }
//
// Only returns the candidates. The admin picks which ones to add, and the page
// saves them itself (RLS lets admins write official events).
//
// Auth: the caller's JWT must belong to a user with role 'admin'.
// Optional secret: THESPORTSDB_KEY (see _shared/event-sources.ts).
// Deploy: supabase functions deploy import-events

import { corsHeaders, json, requireAdmin } from "../_shared/admin-auth.ts";
import { type ImportCandidate, SourceError, SOURCES } from "../_shared/event-sources.ts";

// Sources are slow on purpose (rate limits), so keep answers while the instance lives.
const CACHE_MS = 30 * 60 * 1000;
const cache = new Map<string, { at: number; candidates: ImportCandidate[] }>();

Deno.serve(async (req) => {
  try {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    if (req.method !== "POST") return json(405, { error: "POST required" });

    const auth = await requireAdmin(req);
    if (!auth.ok) return auth.res;

    const body = await req.json().catch(() => null);
    const source = typeof body?.source === "string" ? body.source : "";
    if (!Object.hasOwn(SOURCES, source)) return json(400, { error: "Ukendt kilde" });

    const hit = cache.get(source);
    if (hit && Date.now() - hit.at < CACHE_MS) return json(200, { candidates: hit.candidates });

    const candidates = await SOURCES[source]({
      fetch,
      sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      now: new Date(),
      secret: (name) => Deno.env.get(name),
    });
    cache.set(source, { at: Date.now(), candidates });
    return json(200, { candidates });
  } catch (err) {
    if (err instanceof SourceError) return json(502, { error: err.message });
    console.error("import-events failed:", err);
    return json(500, { error: "Kunne ikke hente begivenheder" });
  }
});
