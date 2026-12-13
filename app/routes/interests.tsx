import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SplitScreen } from "../../src/components/SplitScreen";
import { useOnboardingStore } from "../../src/store/onboarding";
import { Button } from "../../src/components/ui/button";
import { Toggle } from "../../src/components/ui/toggle";
import { UnauthedRoute } from "@/components/UnauthedRoute";
import { useEffect, useMemo, useState } from "react";
import { InterestFamilyGroup } from "@/components/InterestFamilyGroup";
import { buildFamily, familyToggle } from "@/lib/interestFamily";
import { supabase } from "@/lib/supabase";
import { Tables } from "database.types";
import { OnboardingStepper } from "@/components/OnboardingStepper";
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
    <SplitScreen illustration="cyclist" tagline="Det er nemmere at finde din buddy, når vi ved hvad du dyrker.">
      <div>
        <OnboardingStepper step={1} />
        <PageTitle className="text-3xl tracking-tight">Hvad er dine interesser?</PageTitle>
        <p className="text-gray-600 mb-6">Vælg de ting du godt kan lide at lave</p>
        <div className="flex flex-wrap gap-2 mb-6">
          <InterestFamilyGroup
            interests={shownInterests}
            isSelected={isSelected}
            layout="wrap"
            renderToggle={(interest) => (
              <Toggle
                variant="outline"
                pressed={isSelected(interest.interest_id)}
                onPressedChange={() => toggleInterest(interest.interest_id)}
                className="rounded-full px-4 py-2 h-auto text-sm font-medium data-[state=on]:bg-gray-900 data-[state=on]:text-white data-[state=on]:border-gray-900"
              >
                {interest.interest_da}
              </Toggle>
            )}
          />
        </div>

        <div className="mb-8 rounded-2xl border border-dashed border-gray-300 p-4 flex flex-col items-start gap-3">
          <div>
            <p className="text-sm font-medium text-gray-900">Kan du ikke finde din interesse?</p>
            <p className="text-sm text-gray-500">Der er mange flere at vælge imellem, når du har oprettet din konto.</p>
          </div>
          <Button type="button" variant="outline" onClick={pickLater} className="rounded-full">
            Vælg senere
          </Button>
        </div>

        <div className="flex items-center justify-between">
          <Button type="button" variant="ghost" onClick={() => navigate({ to: "/" })}>
            Tilbage
          </Button>
          <Button
            disabled={interests.length === 0}
            onClick={goOn}
            className="rounded-full bg-gray-900 hover:bg-gray-800 px-6"
          >
            Videre
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </SplitScreen>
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
