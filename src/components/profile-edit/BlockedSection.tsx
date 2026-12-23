import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { unblockUser } from "@/lib/safety";
import { supabase } from "@/lib/supabase";

type Blocked = { profile_id: string; first_name: string | null; city: string | null };

/** The people I have blocked, with a way back. Renders nothing when there are none. */
export function BlockedSection({ userId }: { userId: string }) {
  const [blocked, setBlocked] = useState<Blocked[]>([]);

  useEffect(() => {
    supabase.rpc("my_blocked_profiles").then(({ data, error }) => {
      if (error) console.error("Error fetching blocked users:", error);
      else setBlocked(data ?? []);
    });
  }, [userId]);

  if (blocked.length === 0) return null;

  const unblock = async (person: Blocked) => {
    try {
      await unblockUser(userId, person.profile_id);
      setBlocked((list) => list.filter((p) => p.profile_id !== person.profile_id));
    } catch (err) {
      console.error("Unblock failed:", err);
      toast.error("Det lykkedes ikke. Prøv igen.");
    }
  };

  return (
    <section>
      <h2 className="text-3xl mb-2 leading-tight">Blokerede</h2>
      <ul className="divide-y divide-rule border-y border-rule">
        {blocked.map((person) => (
          <li key={person.profile_id} className="flex items-center justify-between gap-4 py-3">
            <span>
              {person.first_name ?? "Ukendt"}
              {person.city && <span className="text-ink-muted"> · {person.city}</span>}
            </span>
            <Button type="button" variant="outline" onClick={() => unblock(person)}>
              Fjern blokering
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
