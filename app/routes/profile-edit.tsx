import { useEffect, useMemo, useState } from "react";
import { PageTitle } from "@/components/PageTitle";
import { createFileRoute, useBlocker, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Ban } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProtectedRoute, type AuthedProps } from "@/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/track";
import { IAddress, LocationPicker } from "@/components/LocationPicker";
import { DefaultLayout } from "@/components/AppShell";
import { ErrorBanner } from "@/components/ErrorBanner";
import { NonInterestsPicker } from "@/components/NonInterestsPicker";
import { FavouriteTeamsPicker } from "@/components/FavouriteTeamsPicker";
import { fetchProfileWithInterests } from "../../src/lib/fetchProfileWithInterests";
import {
  CLUB_INTEREST_SLUG,
  countryInterestSlug,
  countryKey,
  FAVOURITE_INTEREST_SLUGS,
  type FavouriteCountry,
  type FavouriteTeam,
  type TeamGender,
} from "@/lib/favouriteTeams";
import { useUserProfileStore } from "@/store/userProfile";
import { ProfileTabBar, AvatarEditor, DeleteAccountSection } from "@/components/profile-edit";
import { AboutSection, validateAbout, type AboutValues } from "@/components/profile-edit/AboutSection";
import { InterestChipSection } from "@/components/profile-edit/InterestChipSection";
import { SaveBar } from "@/components/profile-edit/SaveBar";
import { StravaSection } from "@/components/profile-edit/StravaSection";
import { useAllInterests } from "@/components/profile-edit/useAllInterests";
import { cn } from "@/lib/utils";

type TabType = "details" | "interests" | "location" | "account";
type InterestTab = "sport" | "kampe" | "koncerter" | "ikke";

const TABS: { id: TabType; label: string }[] = [
  { id: "details", label: "Om dig" },
  { id: "interests", label: "Interesser" },
  { id: "location", label: "Placering" },
  { id: "account", label: "Konto" },
];

const INTEREST_TABS: { id: InterestTab; label: string }[] = [
  { id: "sport", label: "Sport" },
  { id: "kampe", label: "Kampe" },
  { id: "koncerter", label: "Koncerter" },
  { id: "ikke", label: "Ikke" },
];

interface ProfileEditSearch {
  tab?: TabType;
  strava_error?: string;
  strava_connected?: string;
}

/** Everything the one save button saves (issue 37). The avatar and Strava act at once. */
interface FormState {
  about: AboutValues;
  /** interest id → description */
  interests: Record<string, string>;
  nonInterests: string[];
  teamIds: number[];
  /** By countryKey */
  countries: string[];
  address: IAddress;
  coordinates: { lat: number; lng: number } | undefined;
}

type Section = "details" | "interests" | "location";

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const sortedKeys = (r: Record<string, string>) =>
  Object.keys(r)
    .sort()
    .map((k) => [k, r[k]]);

/** Which parts differ from what is saved. */
function changedSections(form: FormState, saved: FormState): Set<Section> {
  const changed = new Set<Section>();
  if (!sameJson(form.about, saved.about)) changed.add("details");
  if (
    !sameJson(sortedKeys(form.interests), sortedKeys(saved.interests)) ||
    !sameJson([...form.nonInterests].sort(), [...saved.nonInterests].sort()) ||
    !sameJson([...form.teamIds].sort(), [...saved.teamIds].sort()) ||
    !sameJson([...form.countries].sort(), [...saved.countries].sort())
  )
    changed.add("interests");
  if (
    form.address.city !== saved.address.city ||
    form.address.postcode !== saved.address.postcode ||
    !sameJson(form.coordinates, saved.coordinates)
  )
    changed.add("location");
  return changed;
}

const SECTION_LABEL: Record<Section, string> = {
  details: "Om dig",
  interests: "Interesser",
  location: "Placering",
};

export function ProfileEdit({ user }: Pick<AuthedProps, "user">) {
  const { profileData } = Route.useLoaderData();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const activeTab: TabType = search.tab ?? "details";
  const [interestTab, setInterestTab] = useState<InterestTab>("sport");

  const groups = useAllInterests();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profileData.profile.avatar_url || null);
  // The interests a team belongs to, by slug: Superligaen and the two national teams
  const [teamInterests, setTeamInterests] = useState<Map<string, { interest_id: string; parent_interest_id: string | null }>>(
    new Map(),
  );

  const initial = useMemo<FormState>(() => {
    const { profile, interests } = profileData;
    return {
      about: {
        firstName: profile.first_name ?? "",
        age: profile.age != null ? String(profile.age) : "",
        bio: profile.bio ?? "",
      },
      interests: Object.fromEntries(interests.filter((i) => !i.is_non_interest).map((i) => [i.interest_id, i.description || ""])),
      nonInterests: interests.filter((i) => i.is_non_interest).map((i) => i.interest_id),
      teamIds: [],
      countries: [],
      address: {
        postcode: profile.postcode ?? "",
        city: profile.city ?? "",
        country: profile.country ?? "",
        country_code: profile.country_code ?? "",
      },
      coordinates: { lat: profile.latitude || 0, lng: profile.longitude || 0 },
    };
  }, [profileData]);

  const [saved, setSaved] = useState<FormState>(initial);
  const [form, setForm] = useState<FormState>(initial);
  const changed = useMemo(() => changedSections(form, saved), [form, saved]);
  const aboutErrors = validateAbout(form.about);

  // Favourite teams load separately; they count as saved state.
  useEffect(() => {
    let stale = false;
    Promise.all([
      supabase.from("user_favourite_teams").select("team_id").eq("profile_id", user.id),
      supabase.from("user_favourite_countries").select("country_code, gender").eq("profile_id", user.id),
      supabase.from("interests").select("slug, interest_id, parent_interest_id").in("slug", FAVOURITE_INTEREST_SLUGS),
    ]).then(([teams, countries, interests]) => {
      if (stale) return;
      if (teams.error) console.error("Error loading favourite teams:", teams.error);
      if (countries.error) console.error("Error loading favourite countries:", countries.error);
      const teamIds = (teams.data ?? []).map((r) => r.team_id);
      const countryKeys = ((countries.data ?? []) as FavouriteCountry[]).map(countryKey);
      setSaved((s) => ({ ...s, teamIds, countries: countryKeys }));
      setForm((f) => ({ ...f, teamIds, countries: countryKeys }));
      setTeamInterests(new Map((interests.data ?? []).map(({ slug, ...i }) => [slug, i])));
    });
    return () => {
      stale = true;
    };
  }, [user.id]);

  // Show Strava toast messages from redirect
  useEffect(() => {
    if (search.strava_connected === "true") {
      toast.success("Strava er nu tilsluttet!");
    }
    if (search.strava_error) {
      const errorMessages: Record<string, string> = {
        no_code: "Ingen autorisationskode modtaget fra Strava",
        invalid_user: "Ugyldig bruger",
        storage_failed: "Kunne ikke gemme Strava-forbindelsen",
        exchange_failed: "Kunne ikke forbinde til Strava — prøv igen",
        access_denied: "Adgang nægtet af Strava",
      };
      toast.error(errorMessages[search.strava_error] || `Strava-fejl: ${search.strava_error}`);
    }
  }, [search.strava_connected, search.strava_error]);

  // Ask before leaving the page (not when only switching tabs) with unsaved changes.
  const dirty = changed.size > 0;
  useBlocker({
    shouldBlockFn: ({ current, next }) => {
      if (!dirty || current.pathname === next.pathname) return false;
      return !window.confirm("Du har ugemte ændringer. Vil du forlade siden uden at gemme?");
    },
    enableBeforeUnload: () => dirty,
  });

  const setTab = (tab: TabType) => navigate({ to: "/profile-edit", search: { tab }, replace: true });

  // ---- Interests. State updates are functional: the picker may call these twice in one tap
  // (pick Superligaen, drop Fodboldkampe).
  const toggleInterest = (interestId: string) =>
    setForm((f) => {
      const interests = { ...f.interests };
      if (interestId in interests) delete interests[interestId];
      else interests[interestId] = "";
      return {
        ...f,
        interests,
        nonInterests: f.nonInterests.filter((id) => id !== interestId),
      };
    });

  const removeInterest = (interestId: string) =>
    setForm((f) => {
      if (!(interestId in f.interests)) return f;
      const interests = { ...f.interests };
      delete interests[interestId];
      return { ...f, interests };
    });

  const updateDescription = (interestId: string, description: string) =>
    setForm((f) => ({
      ...f,
      interests: { ...f.interests, [interestId]: description },
    }));

  const toggleNonInterest = (interestId: string) =>
    setForm((f) => {
      const interests = { ...f.interests };
      delete interests[interestId];
      const nonInterests = f.nonInterests.includes(interestId)
        ? f.nonInterests.filter((id) => id !== interestId)
        : [...f.nonInterests, interestId];
      return { ...f, interests, nonInterests };
    });

  // Picking a favourite adds its interest (Superligaen, Herre/Kvinde fodboldlandsholdet),
  // unless I already have it or all of Fodboldkampe. Other countries than Danmark have none.
  const addFavouriteInterest = (slug: string | null) => {
    const interest = slug ? teamInterests.get(slug) : undefined;
    if (!interest) return;
    const { interest_id, parent_interest_id } = interest;
    setForm((f) => {
      if (interest_id in f.interests) return f;
      if (parent_interest_id && parent_interest_id in f.interests) return f;
      return {
        ...f,
        interests: { ...f.interests, [interest_id]: "" },
        nonInterests: f.nonInterests.filter((id) => id !== interest_id),
      };
    });
  };

  const toggleFavouriteTeam = (team: FavouriteTeam) => {
    const adding = !form.teamIds.includes(team.id);
    setForm((f) => ({
      ...f,
      teamIds: f.teamIds.includes(team.id) ? f.teamIds.filter((id) => id !== team.id) : [...f.teamIds, team.id],
    }));
    if (adding) addFavouriteInterest(CLUB_INTEREST_SLUG);
  };

  const toggleFavouriteCountry = (country: FavouriteCountry) => {
    const key = countryKey(country);
    const adding = !form.countries.includes(key);
    setForm((f) => ({
      ...f,
      countries: f.countries.includes(key) ? f.countries.filter((k) => k !== key) : [...f.countries, key],
    }));
    if (adding) addFavouriteInterest(countryInterestSlug(country));
  };

  // Imported from Strava: already in the database, so saved as well as shown.
  const onStravaInterestsImported = (ids: string[]) => {
    const add = (s: FormState) => {
      const interests = { ...s.interests };
      for (const id of ids) interests[id] ??= "";
      return {
        ...s,
        interests,
        nonInterests: s.nonInterests.filter((id) => !ids.includes(id)),
      };
    };
    setSaved(add);
    setForm(add);
  };

  // ---- Save: only the parts that changed.
  const saveDetails = async () => {
    const { firstName, age, bio } = form.about;
    const { error } = await supabase
      .from("profiles")
      .update({
        first_name: firstName.trim(),
        age: Number(age),
        bio: bio.trim() || null,
      })
      .eq("profile_id", user.id);
    if (error) throw error;
    if (bio.trim() !== saved.about.bio.trim()) track("bio_saved", { ai_suggestion: false, ai_unedited: false });
  };

  const saveInterests = async () => {
    const { error: deleteError } = await supabase.from("user_interests").delete().eq("profile_id", user.id);
    if (deleteError) throw deleteError;
    const rows = [
      ...Object.entries(form.interests).map(([interest_id, description]) => ({
        profile_id: user.id,
        interest_id,
        description: description.trim(),
        is_non_interest: false,
      })),
      ...form.nonInterests.map((interest_id) => ({
        profile_id: user.id,
        interest_id,
        description: "",
        is_non_interest: true,
      })),
    ];
    if (rows.length > 0) {
      const { error } = await supabase.from("user_interests").insert(rows);
      if (error) throw error;
    }

    const { error: teamsDeleteError } = await supabase.from("user_favourite_teams").delete().eq("profile_id", user.id);
    if (teamsDeleteError) throw teamsDeleteError;
    if (form.teamIds.length > 0) {
      const { error } = await supabase
        .from("user_favourite_teams")
        .insert(form.teamIds.map((team_id) => ({ profile_id: user.id, team_id })));
      if (error) throw error;
    }
    const { error: countriesDeleteError } = await supabase.from("user_favourite_countries").delete().eq("profile_id", user.id);
    if (countriesDeleteError) throw countriesDeleteError;
    if (form.countries.length > 0) {
      const { error } = await supabase.from("user_favourite_countries").insert(
        form.countries.map((key) => {
          const [country_code, gender] = key.split(":");
          return {
            profile_id: user.id,
            country_code,
            gender: gender as TeamGender,
          };
        }),
      );
      if (error) throw error;
    }
  };

  const saveLocation = async () => {
    const { address, coordinates } = form;
    const { error } = await supabase
      .from("profiles")
      .update({
        city: address.city,
        coordinates: coordinates ? `POINT(${coordinates.lat} ${coordinates.lng})` : null,
        postcode: address.postcode || null,
        country: address.country || null,
        country_code: address.country_code || null,
      })
      .eq("profile_id", user.id);
    if (error) throw error;
  };

  const save = async () => {
    if (changed.has("details") && Object.keys(aboutErrors).length > 0) {
      setShowErrors(true);
      setTab("details");
      toast.error("Ret de markerede felter under Om dig");
      return;
    }
    if (changed.has("location") && !form.address.city) {
      setTab("location");
      toast.error("Vælg en by under Placering");
      return;
    }

    setSaving(true);
    setError("");
    const steps: [Section, () => Promise<void>][] = [
      ["details", saveDetails],
      ["interests", saveInterests],
      ["location", saveLocation],
    ];
    let next = saved;
    try {
      for (const [section, run] of steps) {
        if (!changed.has(section)) continue;
        await run();
        // Keep what got saved, even if a later part fails.
        next =
          section === "details"
            ? { ...next, about: form.about }
            : section === "interests"
              ? {
                  ...next,
                  interests: form.interests,
                  nonInterests: form.nonInterests,
                  teamIds: form.teamIds,
                  countries: form.countries,
                }
              : {
                  ...next,
                  address: form.address,
                  coordinates: form.coordinates,
                };
      }
      setShowErrors(false);
      toast.success("Dine ændringer er gemt");
    } catch (err) {
      console.error("Error saving profile:", err);
      setError(err instanceof Error ? err.message : "Kunne ikke gemme");
      toast.error("Kunne ikke gemme alle ændringer. Prøv igen.");
    } finally {
      setSaved(next);
      setSaving(false);
      // The rest of the app reads the profile, interests and teams from the store
      await useUserProfileStore.getState().loadProfile(user);
    }
  };

  const discard = () => {
    setForm(saved);
    setShowErrors(false);
  };

  const tabs = TABS.map((t) => ({
    ...t,
    changed: changed.has(t.id as Section),
  }));
  const hiddenFromInterests = new Set(form.nonInterests);

  return (
    <DefaultLayout
      header={
        <div className="flex items-center justify-between">
          <PageTitle>Rediger profil</PageTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/profile" })}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Tilbage
          </Button>
        </div>
      }
    >
      <div className={cn("max-w-3xl space-y-6", dirty && "pb-28")}>
        <ErrorBanner message={error} />

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-4 pt-2 sm:px-6">
            <ProfileTabBar fill tabs={tabs} activeTab={activeTab} onTabChange={(id) => setTab(id as TabType)} />
          </div>

          <div role="tabpanel" id={`tabpanel-${activeTab}`} aria-labelledby={`tab-${activeTab}`} className="p-4 sm:p-6">
            {activeTab === "details" && (
              <AboutSection
                values={form.about}
                onChange={(about) => setForm((f) => ({ ...f, about }))}
                errors={showErrors ? aboutErrors : {}}
                avatar={
                  <AvatarEditor
                    profileId={user.id}
                    avatarUrl={avatarUrl}
                    onAvatarChange={setAvatarUrl}
                    profileName={form.about.firstName || undefined}
                  />
                }
              />
            )}

            {activeTab === "interests" && (
              <div className="space-y-6">
                <div role="tablist" aria-label="Slags interesser" className="grid grid-cols-4 gap-1 rounded-xl bg-gray-100 p-1">
                  {INTEREST_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={interestTab === t.id}
                      onClick={() => setInterestTab(t.id)}
                      className={cn(
                        "min-h-10 rounded-lg text-sm",
                        interestTab === t.id
                          ? "bg-white font-semibold text-gray-900 shadow-sm"
                          : "font-medium text-gray-600 hover:text-gray-900",
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {!groups ? (
                  <p className="text-sm text-gray-500">Indlæser interesser...</p>
                ) : interestTab === "sport" ? (
                  <section className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold">Sport</h2>
                      <p className="text-gray-600">Det du selv dyrker. Tryk på en sport for at skrive om den.</p>
                    </div>
                    <InterestChipSection
                      interests={groups.sport}
                      family={groups.family}
                      selected={form.interests}
                      toggleInterest={toggleInterest}
                      removeInterest={removeInterest}
                      updateDescription={updateDescription}
                      hiddenIds={hiddenFromInterests}
                      addLabel="Tilføj sport"
                      emptyText="Vælg de sportsgrene, du dyrker."
                    />
                  </section>
                ) : interestTab === "kampe" ? (
                  <div className="space-y-10">
                    <section className="space-y-4">
                      <div>
                        <h2 className="text-2xl font-bold">Kampe</h2>
                        <p className="text-gray-600">Kampe du gerne vil se sammen med andre.</p>
                      </div>
                      <InterestChipSection
                        interests={groups.kampe}
                        family={groups.family}
                        selected={form.interests}
                        toggleInterest={toggleInterest}
                        removeInterest={removeInterest}
                        updateDescription={updateDescription}
                        hiddenIds={hiddenFromInterests}
                        addLabel="Tilføj kampe"
                        emptyText="Vælg de kampe, du vil se."
                      />
                    </section>
                    <section className="space-y-4">
                      <div>
                        <h2 className="text-2xl font-bold">Mine hold</h2>
                        <p className="text-gray-600">
                          Hvilke hold holder du med? Deres kampe bliver vist først og markeret med "Dit hold", og holdene vises på
                          din profil.
                        </p>
                      </div>
                      <FavouriteTeamsPicker
                        selectedTeams={new Set(form.teamIds)}
                        onToggleTeam={toggleFavouriteTeam}
                        selectedCountries={new Set(form.countries)}
                        onToggleCountry={toggleFavouriteCountry}
                      />
                    </section>
                  </div>
                ) : interestTab === "koncerter" ? (
                  <section className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold">Koncerter</h2>
                      <p className="text-gray-600">Find nogen at tage til koncert med.</p>
                    </div>
                    <InterestChipSection
                      interests={groups.koncerter}
                      family={groups.family}
                      selected={form.interests}
                      toggleInterest={toggleInterest}
                      removeInterest={removeInterest}
                      updateDescription={updateDescription}
                      hiddenIds={hiddenFromInterests}
                      addLabel="Tilføj"
                      emptyText="Vælg, hvis du gerne går til koncerter."
                    />
                  </section>
                ) : (
                  <section className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold flex items-center gap-2">
                        <Ban className="w-6 h-6 text-red-500" aria-hidden="true" />
                        Ikke-interesser
                      </h2>
                      <p className="text-gray-600">
                        Vælg de ting du <strong>ikke</strong> er interesseret i. Det hjælper med at finde bedre matches.
                      </p>
                    </div>
                    <NonInterestsPicker
                      selectedNonInterests={new Set(form.nonInterests)}
                      toggleNonInterest={toggleNonInterest}
                      disabledInterestIds={new Set(Object.keys(form.interests))}
                    />
                  </section>
                )}
              </div>
            )}

            {activeTab === "location" && (
              <section className="space-y-4">
                <h2 className="text-2xl font-bold">Placering</h2>
                <p className="text-gray-600">{form.address.city ? `Nu: ${form.address.city}` : "Vælg hvor du bor."}</p>
                <LocationPicker
                  coordinates={form.coordinates}
                  setAddress={(address) => setForm((f) => ({ ...f, address }))}
                  setCoordinates={(coordinates) => setForm((f) => ({ ...f, coordinates }))}
                />
              </section>
            )}

            {activeTab === "account" && (
              <div className="space-y-10">
                <section>
                  <h2 className="text-2xl font-bold mb-2">Tilslutninger</h2>
                  <p className="text-gray-600 mb-6">Forbind dine konti for at vise mere om dig selv</p>
                  <StravaSection
                    userId={user.id}
                    justConnected={search.strava_connected}
                    onInterestsImported={onStravaInterestsImported}
                  />
                </section>
                <DeleteAccountSection />
              </div>
            )}
          </div>
        </div>
      </div>

      <SaveBar changed={[...changed].map((s) => SECTION_LABEL[s])} saving={saving} onSave={save} onDiscard={discard} />
    </DefaultLayout>
  );
}

function ProtectedProfile() {
  return <ProtectedRoute>{(props) => <ProfileEdit {...props} />}</ProtectedRoute>;
}

export const Route = createFileRoute("/profile-edit")({
  component: ProtectedProfile,
  validateSearch: (search: Record<string, unknown>): ProfileEditSearch => {
    // "connections" was the Strava tab's name before issue 37
    const tab = search.tab === "connections" ? "account" : (search.tab as string | undefined);
    return {
      tab: TABS.some((t) => t.id === tab) ? (tab as TabType) : undefined,
      strava_error: search.strava_error as string | undefined,
      strava_connected: search.strava_connected as string | undefined,
    };
  },
  loader: async () => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) throw new Error("Unauthorized");
    const profileData = await fetchProfileWithInterests(user.id);
    return { user, profileData };
  },
});
