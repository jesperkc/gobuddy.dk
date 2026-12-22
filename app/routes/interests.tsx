import { createFileRoute } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { SignupLayout } from "@/components/signup/SignupLayout";
import photo from "@/assets/landing/hero-cyclists.webp";
import { useOnboardingStore } from "../../src/store/onboarding";
import { UnauthedRoute } from "@/components/UnauthedRoute";
import { useEffect, useMemo, useState } from "react";
import { InterestFamilyGroup } from "@/components/InterestFamilyGroup";
import { buildFamily, familyToggle } from "@/lib/interestFamily";
import { supabase } from "@/lib/supabase";
import { Tables } from "database.types";
import { useClientEffect } from "@/lib/ssr-utils";
import { track } from "@/lib/track";

function Interests() {
  const navigate = useNavigate();
  const { interests, setInterests, setInterestsLater } = useOnboardingStore();
  const [availableInterests, setAvailableInterests] = useState<Tables<"interests">[]>([]);

  useClientEffect(() => {
    track("interests_viewed");
  }, []);

  useEffect(() => {
    const fetchInterests = async () => {
      const { data, error } = await supabase
        .from("interests")
        .select("*")
        .eq("onboarding", true)
        .order("interest_da");

      if (error) {
        console.error("Error fetching interests:", error);
        return;
      }
      setAvailableInterests(data || []);
    };
    fetchInterests();
  }, []);

  // Interests seeded from outside the flow (e.g. an /interesser/$slug page) may
  // not be onboarding interests. Fetch those so they show up as selected.
  const [extraInterests, setExtraInterests] = useState<Tables<"interests">[]>([]);
  const missingIds = interests.filter(
    (id) => !availableInterests.some((i) => i.interest_id === id) && !extraInterests.some((i) => i.interest_id === id),
  );
  const missingKey = availableInterests.length ? missingIds.join(",") : "";

  useEffect(() => {
    if (!missingKey) return;
    let cancelled = false;
    supabase
      .from("interests")
      .select("*")
      .in("interest_id", missingKey.split(","))
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("Error fetching selected interests:", error);
          return;
        }
        setExtraInterests((prev) => [...prev, ...(data || [])]);
      });
    return () => {
      cancelled = true;
    };
  }, [missingKey]);

  // Show seeded non-onboarding interests first so the preselection is visible.
  const shownInterests = useMemo(() => [...extraInterests, ...availableInterests], [extraInterests, availableInterests]);

  // Broad and specific interests (issue 34): a parent means all of it, a child
  // picked while its parent is picked replaces the parent.
  const family = useMemo(() => buildFamily(shownInterests), [shownInterests]);
  const isSelected = (id: string) => interests.includes(id);
  const toggleInterest = (interestId: string) => {
    const { add, remove } = familyToggle(interestId, isSelected, family);
    setInterests([...interests.filter((i) => !remove.includes(i)), ...add]);
  };

  const goOn = () => {
    setInterestsLater(false);
    navigate({ to: "/location" });
  };

  // Issue 12: nothing here fits. Go on now and pick from the whole catalogue right after
  // signup (issue 11), keeping anything already picked.
  const pickLater = () => {
    setInterestsLater(true);
    track("interests_later", { picked: interests.length });
    navigate({ to: "/location" });
  };

  return (
    <SignupLayout
      step={1}
      photo={photo}
      band={{ alt: "Tre mænd på cykeltur" }}
      actions={
        <>
          <button type="button" className="su-text-button" onClick={() => navigate({ to: "/" })}>
            Til forsiden
          </button>
          <button type="button" className="su-pill" disabled={interests.length === 0} onClick={goOn}>
            Videre
          </button>
        </>
      }
    >
      <h1 className="su-title leading-none">Hvad dyrker du?</h1>
      <p className="su-muted">Vælg det, du gerne vil have nogen med til.</p>
      <div className="su-chips">
        <InterestFamilyGroup
          interests={shownInterests}
          isSelected={isSelected}
          layout="wrap"
          tone="ink"
          renderToggle={(interest) => (
            <button
              type="button"
              className="su-chip"
              aria-pressed={isSelected(interest.interest_id)}
              onClick={() => toggleInterest(interest.interest_id)}
            >
              {interest.interest_da}
            </button>
          )}
        />
      </div>

      <div className="su-section flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="su-muted text-[15px]">Mangler din interesse?</span>
        <button type="button" className="su-text-button su-underline" onClick={pickLater}>
          Vælg senere
        </button>
      </div>
    </SignupLayout>
  );
}

function UnauthedPage() {
  return (
    <UnauthedRoute>
      <Interests />
    </UnauthedRoute>
  );
}

export const Route = createFileRoute("/interests")({
  component: UnauthedPage,
});
