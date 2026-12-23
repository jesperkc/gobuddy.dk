import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { SignupLayout } from "@/components/signup/SignupLayout";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import { InterestsPicker } from "@/components/InterestsPicker";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/track";
import { useClientEffect } from "@/lib/ssr-utils";
import { useFirstPostsStore } from "@/store/firstPosts";
import { useUserProfileStore } from "@/store/userProfile";

const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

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
    // A new account is also asked where it heard about us (issue 48), once.
    const isNew = Date.now() - new Date(user.created_at).getTime() < NEW_ACCOUNT_MS;
    navigate({ to: isNew && !user.user_metadata.heard_from ? "/hvor-hoerte-du-om-os" : "/home" });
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
    <SignupLayout
      actions={
        <>
          <button type="button" className="su-text-button" onClick={skip} disabled={saving}>
            Spring over
          </button>
          <button type="button" className="su-pill" onClick={changed ? save : skip} disabled={saving}>
            {saving ? "Gemmer…" : changed ? `Gem ${count} interesse${count === 1 ? "" : "r"}` : "Videre"}
          </button>
        </>
      }
    >
      <h1 className="su-title mt-3 leading-none">{startCount === 0 ? "Hvad dyrker du?" : "Andre interesser?"}</h1>
      <InterestsPicker
        selectedInterestsWithDescriptions={selected}
        toggleInterest={toggleInterest}
        removeInterest={removeInterest}
        updateInterestDescription={updateDescription}
        disabledInterestIds={nonInterests}
        signup
      />
    </SignupLayout>
  );
}

export const Route = createFileRoute("/flere-interesser")({
  component: () => <ProtectedRoute redirectTo="/login">{(props) => <MoreInterests {...props} />}</ProtectedRoute>,
});
