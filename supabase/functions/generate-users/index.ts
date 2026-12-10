// Generates fake test profiles for the admin page /godaddy/users/generate.
// Replaces the previous browser-side call, which shipped the Claude API key
// in the frontend bundle (VITE_CLAUDE_KEY + dangerouslyAllowBrowser).
//
// POST { gender: "mand" | "kvinde", city: string, userCount: 1-10 }
//   → 200 { users: GeneratedUser[] } | 4xx/5xx { error }
//
// Only returns the generated profiles; the page creates the accounts itself
// via admin-create-user once the admin has reviewed them.
//
// Auth: the caller's JWT must belong to a user with role 'admin'.
// Requires the CLAUDE_KEY secret (shared with suggest-bio).
// Deploy: supabase functions deploy generate-users

import { corsHeaders, env, json, requireAdmin } from "../_shared/admin-auth.ts";
import { femaleFirstnames, maleFirstnames } from "../_shared/firstnames.ts";

const MODEL = "claude-opus-5-5";
const MAX_USERS = 10;
const MAX_CITY_LENGTH = 60;

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

Deno.serve(async (req) => {
  try {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    if (req.method !== "POST") return json(405, { error: "POST required" });

    const auth = await requireAdmin(req);
    if (!auth.ok) return auth.res;
    const { admin } = auth;

    const body = await req.json().catch(() => null);
    const gender = body?.gender;
    const city = typeof body?.city === "string" ? body.city.replace(/[\r\n]+/g, " ").trim().slice(0, MAX_CITY_LENGTH) : "";
    const userCount = Number(body?.userCount);
    if ((gender !== "mand" && gender !== "kvinde") || !city || !Number.isInteger(userCount) || userCount < 1 || userCount > MAX_USERS) {
      return json(400, { error: "Ugyldige parametre" });
    }

    const { data: interestsData, error: interestsError } = await admin.from("interests").select("interest_id, interest_da");
    if (interestsError) return json(500, { error: "Kunne ikke hente interesser: " + interestsError.message });
    const interests = (interestsData ?? []).map((i) => `${i.interest_da} (${i.interest_id})`);

    const names = gender === "kvinde" ? femaleFirstnames : maleFirstnames;
    const lowAge = Math.floor(Math.random() * 10) + 20;
    const highAge = Math.floor(Math.random() * 10) + 50;
    const people: string[] = [];
    for (let i = 0; i < userCount; i++) {
      const age = Math.floor(Math.random() * (highAge - lowAge + 1)) + lowAge;
      people.push(`${pick(names)} ${age} årig ${gender}`);
    }

    const prompt = `Skab ${userCount} person(er): ${people.join(", ")} som bor i ${city}. Find en tilfældig rigtig adresse i ${city} med tilhørende lat/lng koordinater.
Hver person har en til to fritidsinteresser i forbindelse med deres alder og placering i byen.
Beskriv enkeltvis og i 1. person hvor og hvordan personen dyrker sine interesser. Har ingen eller få venner i byen og vil gerne møde nye mennesker igennem dette website.
Mulige interesser er: ${interests.join(", ")}. Svar på en afslappet måde, på dansk.

Returner KUN et JSON-objekt med dette præcise format:
{"users": [{"first_name": "Navn", "age": 25, "bio": "Kort bio...", "location": {"road": "Gadenavn", "house_number": "12", "postcode": "2100", "city": "København", "country": "Danmark", "country_code": "DK", "latitude": 55.6761, "longitude": 12.5683}, "interests": [{"interest_id": "uuid-fra-listen", "interest_da": "Interessenavn", "description": "Personlig beskrivelse i 1. person"}]}]}

VIGTIGT:
- Brug de præcise UUID'er fra interesse-listen ovenfor
- latitude og longitude skal være tal (ikke strenge)
- Returner KUN valid JSON, ingen anden tekst`;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": env("CLAUDE_KEY"),
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        // Opus 5.5 always thinks; low effort keeps it quick. The headroom leaves room
        // for thinking plus up to 10 profiles of JSON.
        max_tokens: 16000,
        output_config: { effort: "low" },
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(140_000),
    });

    if (!res.ok) {
      // Log only the status and Anthropic's error type, never the request.
      const upstream = await res.json().catch(() => null);
      const type = upstream?.error?.type ?? "unknown";
      console.error("generate-users upstream error:", res.status, type);
      return json(502, { error: `Claude API fejl (${res.status} ${type})` });
    }

    const message = await res.json();
    if (message.stop_reason === "refusal") return json(502, { error: "Claude afviste forespørgslen." });
    if (message.stop_reason === "max_tokens") return json(502, { error: "Svaret fra Claude blev afkortet. Prøv med færre brugere." });

    let text = (message.content ?? [])
      // deno-lint-ignore no-explicit-any
      .filter((b: any) => b.type === "text")
      // deno-lint-ignore no-explicit-any
      .map((b: any) => b.text)
      .join("")
      .trim();
    if (!text) return json(502, { error: "Ingen tekst modtaget fra Claude." });

    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) text = fenced[1].trim();

    let users: unknown;
    try {
      users = JSON.parse(text)?.users;
    } catch {
      return json(502, { error: "Claude returnerede ugyldig JSON." });
    }
    if (!Array.isArray(users) || users.length === 0) return json(502, { error: "Ingen brugere blev genereret." });

    return json(200, { users });
  } catch (e) {
    console.error("generate-users fatal:", e);
    return json(500, { error: "Intern fejl" });
  }
});
