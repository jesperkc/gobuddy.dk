import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import type { GeneratedUser } from "../godaddy/users/generate";

// Thin client wrapper around the `generate-users` Supabase Edge Function.
// The Claude API key stays on the server (Supabase secret CLAUDE_KEY).
//
// Raw fetch (rather than supabase.functions.invoke) so the server's error
// message in a non-2xx response reaches the admin page, as in generate-relations.
export async function generateUsersServerSide(
  gender: "mand" | "kvinde",
  city: string,
  userCount: number
): Promise<{ users?: GeneratedUser[]; error?: string }> {
  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
    const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
    if (!supabaseUrl || !publishableKey) {
      return { error: "Supabase env vars mangler i klienten." };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      return { error: "Du er ikke logget ind." };
    }

    const res = await fetch(`${supabaseUrl}/functions/v1/generate-users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ gender, city, userCount }),
    });

    const text = await res.text();
    let payload: { users?: GeneratedUser[]; error?: string } = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      return { error: `HTTP ${res.status}: ${text.slice(0, 300) || "tomt svar"}` };
    }

    if (!res.ok) return { error: payload.error ?? `HTTP ${res.status}` };
    if (!payload.users?.length) return { error: "Ingen brugere blev genereret." };
    return { users: payload.users };
  } catch (error: unknown) {
    console.error("Error generating users:", error);
    return { error: error instanceof Error ? error.message : "Der opstod en fejl ved generering af brugere" };
  }
}

// Placeholder route component
const APIRoute = () => null;

export const Route = createFileRoute("/api/generate-users")({
  component: APIRoute,
});
