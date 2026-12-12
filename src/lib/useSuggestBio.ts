import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { track } from "@/lib/track";
import { suggestBio } from "@/lib/suggestBio";

/**
 * Ask the server for an AI-written bio. Used by the home page's BioPrompt and the profile
 * editor's bio field (issue 39), so both share one request, toast and tracking path.
 */
export function useSuggestBio() {
  const [loading, setLoading] = useState(false);
  const inFlight = useRef(false);

  /**
   * Resolves with the suggested text, or null when there is none. A user-started request
   * (`force`) shows a toast on failure; an automatic one fails silently. `regenerated` is for
   * tracking and defaults to `force`, as on the home page.
   */
  const generate = useCallback(async (force: boolean, regenerated = force): Promise<string | null> => {
    if (inFlight.current) return null;
    inFlight.current = true;
    setLoading(true);
    const result = await suggestBio();
    inFlight.current = false;
    setLoading(false);

    if ("bio" in result) {
      track("bio_suggestion_shown", { regenerated });
      return result.bio;
    }
    if (force) {
      toast.error(
        result.error === "rate_limited" ? "Du har brugt dagens forslag. Skriv selv, eller prøv i morgen." : "Kunne ikke lave et forslag lige nu.",
      );
    }
    return null;
  }, []);

  return { loading, generate };
}
