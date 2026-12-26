// Imports big events from an external source. Called every night by the
// `import-football`, `import-hockey` and
// `import-handball` cron jobs, and by "Hent kampe nu" on /godaddy/events.
//
// POST { source: "football" | "hockey" | "handball", dryRun?: true }
//   → 200 { added, moved, skipped } | 4xx/5xx { error }
// With dryRun nothing is saved: → 200 { candidates, requests }, to check a source
// before using it. `requests` sums up what each call to the source returned.
//
// The outcome is also saved in `event_imports`, so admins can see that a
// nightly run failed.
//
// Auth: an admin's JWT, or the cron job's secret in x-import-secret. The secret
// lives in Vault and is created by the migration, so there is nothing to set up.
// Requires the HIGHLIGHTLY_KEY secret (see _shared/event-sources.ts).
// Deploy: supabase functions deploy import-events --no-verify-jwt
// (the cron job has no JWT; this function checks every caller itself)

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { corsHeaders, env, json, requireAdmin } from "../_shared/admin-auth.ts";
import { SourceError, SOURCES } from "../_shared/event-sources.ts";
import { syncEvents } from "../_shared/sync-events.ts";

type Auth = { ok: true; admin: SupabaseClient } | { ok: false; res: Response };

async function authorize(req: Request): Promise<Auth> {
  const secret = req.headers.get("x-import-secret");
  if (!secret) return requireAdmin(req);
  const admin = createClient(env("SUPABASE_URL"), env("SB_SECRET_KEY"));
  const { data, error } = await admin.rpc("is_import_secret", { candidate: secret });
  if (error) throw error;
  return data === true ? { ok: true, admin } : { ok: false, res: json(401, { error: "Invalid secret" }) };
}

/** How many things a list from the source holds, their names and the dates they span. */
function summary(body: unknown) {
  const data = (body as { data?: { id?: number; name?: string; date?: string }[] } | null)?.data;
  if (!Array.isArray(data)) return {};
  const dates = data.flatMap((d) => (d.date ? [d.date] : [])).sort();
  const names = data.flatMap((d) => (d.name ? [`${d.id} ${d.name}`] : []));
  return { count: data.length, first: dates[0], last: dates.at(-1), ...(names.length ? { names } : {}) };
}

Deno.serve(async (req) => {
  try {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    if (req.method !== "POST") return json(405, { error: "POST required" });

    const auth = await authorize(req);
    if (!auth.ok) return auth.res;
    const { admin } = auth;

    const body = await req.json().catch(() => null);
    const source = typeof body?.source === "string" ? body.source : "";
    if (!Object.hasOwn(SOURCES, source)) return json(400, { error: "Ukendt kilde" });

    const context = { fetch, now: new Date(), secret: (name: string) => Deno.env.get(name) };

    if (body.dryRun === true) {
      const requests: unknown[] = [];
      const recording: typeof fetch = async (input, init) => {
        const res = await fetch(input, init);
        requests.push({ url: String(input), status: res.status, ...summary(await res.clone().json().catch(() => null)) });
        return res;
      };
      try {
        return json(200, { candidates: await SOURCES[source].fetch({ ...context, fetch: recording }), requests });
      } catch (err) {
        console.error("import-events dry run failed:", err);
        const error = err instanceof SourceError ? err.message : "Kunne ikke hente kampene.";
        return json(502, { error, requests });
      }
    }

    const report = async (fields: { added: number; moved: number; problem: string | null }) => {
      const { error } = await admin.from("event_imports").upsert({ source, ran_at: new Date().toISOString(), ...fields });
      if (error) console.error("Could not save import status:", error);
    };

    try {
      const result = await syncEvents(admin, SOURCES[source], context);
      const problem = result.skipped.length ? `Vi kender ikke stadionets placering, så opret selv: ${result.skipped.join(", ")}` : null;
      await report({ added: result.added, moved: result.moved, problem });
      return json(200, result);
    } catch (err) {
      console.error("import-events failed:", err);
      const problem = err instanceof SourceError ? err.message : "Kunne ikke hente kampene.";
      await report({ added: 0, moved: 0, problem });
      return json(502, { error: problem });
    }
  } catch (err) {
    console.error("import-events failed:", err);
    return json(500, { error: "Kunne ikke hente kampene." });
  }
});
