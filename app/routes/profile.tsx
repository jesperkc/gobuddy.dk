import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DefaultLayout } from "../../src/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "../../src/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";
import type { StravaConnection } from "@/lib/strava";
import { useActivityPostsStore } from "@/store/activityPosts";
import { useUserProfileStore } from "@/store/userProfile";
import { toast } from "sonner";
import { favouriteCountriesOf, favouriteTeamsOf } from "@/lib/favouriteTeams";
import { ProfileView, ProfileHero, type ProfileViewData, ProfileHeroSkeleton } from "@/components/ProfileView";

function Profile({ user, profile }: AuthedProps) {
  const error = useUserProfileStore((s) => s.error);
  const [stravaConnection, setStravaConnection] = useState<StravaConnection | null>(null);
  const { posts: activityPosts, fetchPosts: fetchActivityPosts, deletePost } = useActivityPostsStore();

  useEffect(() => {
    if (!user?.id) return;
    const loadStrava = async () => {
      try {
        const { data } = await supabase.from("strava_connections").select("*").eq("profile_id", user.id).single();
        if (data) setStravaConnection(data as unknown as StravaConnection);
      } catch {
        // No connection — that's fine
      }
    };
    loadStrava();
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) fetchActivityPosts(user.id, 500);
  }, [user?.id, fetchActivityPosts]);

  const viewData = useMemo<ProfileViewData | null>(() => {
    if (!profile || !user) return null;
    const all = profile.user_interests || [];
    return {
      profile_id: user.id,
      first_name: profile.first_name || null,
      age: profile.age || null,
      city: profile.city || null,
      country: profile.country || null,
      avatar_url: profile.avatar_url || null,
      created_at: profile.created_at || null,
      bio: profile.bio || null,
      email: user.email || null,
      interests: all
        .filter((i) => !i.is_non_interest)
        .map((i) => ({
          interest_id: i.interest_id,
          interest_da: i.interests.interest_da,
          icon: i.interests.icon,
          description: i.description,
        })),
      nonInterests: all
        .filter((i) => i.is_non_interest)
        .map((i) => ({
          interest_id: i.interest_id,
          interest_da: i.interests.interest_da,
          icon: i.interests.icon,
        })),
      favouriteTeams: favouriteTeamsOf(profile.user_favourite_teams),
      favouriteCountries: favouriteCountriesOf(profile.user_favourite_countries),
    };
  }, [profile, user]);

  const handleDeletePost = async (id: string) => {
    if (!confirm("Slet dette indlæg?")) return;
    const ok = await deletePost(id);
    if (ok) toast.success("Indlæg slettet");
    else toast.error("Kunne ikke slette indlæg");
  };

  const heroHeader =
    !viewData ? <ProfileHeroSkeleton /> : <ProfileHero data={viewData} isOwn activityPosts={activityPosts} flat />;

  return (
    <DefaultLayout header={heroHeader}>
      {viewData && (
        <>
          <ProfileView
            data={viewData}
            isOwn
            hideHero
            stravaAthleteId={stravaConnection?.strava_athlete_id ?? null}
            activityPosts={activityPosts}
            onDeletePost={handleDeletePost}
            error={error}
          />
        </>
      )}
    </DefaultLayout>
  );
}

function ProtectedProfile() {
  return (
    <ProtectedRoute>
      {(props) => <Profile {...props} />}
    </ProtectedRoute>
  );
}

export const Route = createFileRoute("/profile")({
  component: ProtectedProfile,
});
