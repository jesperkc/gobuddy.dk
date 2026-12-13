import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { DefaultLayout } from "@/components/AppShell";
import { PageTitle } from "@/components/PageTitle";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import { InterestsPicker } from "@/components/InterestsPicker";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/track";
import { useClientEffect } from "@/lib/ssr-utils";
import { useFirstPostsStore } from "@/store/firstPosts";
import { useUserProfileStore } from "@/store/userProfile";

/**
 * Issue 11: right after signup, ask for more interests from the whole catalogue.
 * Also where "Vælg senere" on /interests (issue 12) leads, so it must work with none picked yet.
 */
function MoreInterests({ user, profile }: AuthedProps) {
  const navigate = useNavigate();
  const loadProfile = useUserProfileStore((s) => s.loadProfile);
  const finish = useFirstPostsStore((s) => s.finishMoreInterests);

  // What the account has now (from signup), with descriptions kept as they are.
  const initial = useMemo(
    () => Object.fromEntries(profile.user_interests.filter((ui) => !ui.is_non_interest).map((ui) => [ui.interest_id, ui.description ?? ""])),
    [profile.user_interests],
  );
  const nonInterests = useMemo(
    () => new Set(profile.user_interests.filter((ui) => ui.is_non_interest).map((ui) => ui.interest_id)),
    [profile.user_interests],
  );
  const startCount = Object.keys(initial).length;

  const [selected, setSelected] = useState<Record<string, string>>(initial);
  const [saving, setSaving] = useState(false);

  useClientEffect(() => {
    track("more_interests_viewed", { start_count: startCount });
  }, []);

  // Functional updates: the picker may call these twice in one tap (pick a child, drop its parent).
  const toggleInterest = (id: string) =>
    setSelected((s) => {
      const next = { ...s };
      if (id in next) delete next[id];
      else next[id] = initial[id] ?? "";
      return next;
    });
  const removeInterest = (id: string) =>
    setSelected((s) => {
      if (!(id in s)) return s;
      const next = { ...s };
      delete next[id];
      return next;
    });
  const updateDescription = (id: string, description: string) => setSelected((s) => ({ ...s, [id]: description }));

  const done = () => {
    finish(user.id);
    navigate({ to: "/home" });
  };

  const skip = () => {
    track("more_interests_skipped", { start_count: startCount });
    done();
  };

  const save = async () => {
    setSaving(true);
    try {
      const removed = Object.keys(initial).filter((id) => !(id in selected));
      if (removed.length > 0) {
        const { error } = await supabase
          .from("user_interests")
          .delete()
          .eq("profile_id", user.id)
          .eq("is_non_interest", false)
          .in("interest_id", removed);
        if (error) throw error;
      }
      const added = Object.keys(selected).filter((id) => !(id in initial));
      if (added.length > 0) {
        const rows = added.map((interest_id) => ({ profile_id: user.id, interest_id, description: "", is_non_interest: false }));
        const { error } = await supabase.from("user_interests").upsert(rows, { onConflict: "profile_id,interest_id" });
        if (error) throw error;
      }
      track("more_interests_saved", { start_count: startCount, added: added.length, removed: removed.length });
      await loadProfile(user);
      done();
    } catch (err) {
      console.error("Saving interests failed:", err);
      toast.error("Vi kunne ikke gemme dine interesser. Prøv igen.");
    } finally {
      setSaving(false);
    }
  };

  const count = Object.keys(selected).length;
  const changed = count !== startCount || Object.keys(selected).some((id) => !(id in initial));

  return (
    <DefaultLayout
      header={
        <div className="max-w-3xl">
          <PageTitle>{startCount === 0 ? "Hvad kan du lide at lave?" : "Har du andre interesser?"}</PageTitle>
          <p className="text-gray-600 mt-2 text-pretty">
            {startCount === 0
              ? "Her er alle vores interesser. Vælg dem du dyrker, så finder vi folk i nærheden, der gør det samme."
              : "Du har valgt de første. Her er resten af listen. Jo flere du vælger, jo bedre bliver dine matches."}
          </p>
        </div>
      }
    >
      <div className="max-w-3xl pb-28">
        <InterestsPicker
          selectedInterestsWithDescriptions={selected}
          toggleInterest={toggleInterest}
          removeInterest={removeInterest}
          updateInterestDescription={updateDescription}
          disabledInterestIds={nonInterests}
          initialShowAll
          showDescriptions={false}
        />
        <p className="text-sm text-gray-500">Du kan altid ændre dine interesser og skrive lidt om hver af dem under Rediger profil.</p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={skip} disabled={saving}>
            Spring over
          </Button>
          <Button
            type="button"
            onClick={changed ? save : skip}
            disabled={saving}
            className="rounded-full bg-gray-900 hover:bg-gray-800 px-6"
          >
            {saving ? "Gemmer…" : changed ? `Gem ${count} interesse${count === 1 ? "" : "r"}` : "Videre"}
            {!saving && <ArrowRight className="ml-2 h-4 w-4" />}
          </Button>
        </div>
      </div>
    </DefaultLayout>
  );
}

export const Route = createFileRoute("/flere-interesser")({
  component: () => <ProtectedRoute redirectTo="/login">{(props) => <MoreInterests {...props} />}</ProtectedRoute>,
});
