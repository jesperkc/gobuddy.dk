import { useEffect, useState } from "react";
import { Check, ExternalLink, Link2, Link2Off, Loader2, Lock, RefreshCw, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { useActivityPostsStore } from "@/store/activityPosts";
import {
  buildStravaAuthUrl,
  mapActivitiesToInterests,
  fetchRecentActivities,
  fetchAthleteStats,
  STRAVA_SPORT_MAP,
  type StravaConnection,
  type StravaActivity,
  type StravaStats,
  type StravaAthlete,
} from "@/lib/strava";

interface StravaSectionProps {
  userId: string;
  /** Set after the OAuth round trip, to load the new connection. */
  justConnected?: string;
  /** Interests imported from Strava; they are already saved. */
  onInterestsImported: (interestIds: string[]) => void;
}

/** Connect Strava, see its stats and import from it. Acts at once: not part of the page's save. */
export function StravaSection({ userId, justConnected, onInterestsImported }: StravaSectionProps) {
  const [saving, setSaving] = useState(false);
  const [stravaConnection, setStravaConnection] = useState<StravaConnection | null>(null);
  const [stravaLoading, setStravaLoading] = useState(false);
  const [stravaActivities, setStravaActivities] = useState<StravaActivity[]>([]);
  const [, setStravaStats] = useState<StravaStats | null>(null);
  const [stravaImportableSports, setStravaImportableSports] = useState<{ interest_id: string; interest_da: string }[]>([]);
  const [importingInterests, setImportingInterests] = useState(false);
  const [reimporting, setReimporting] = useState(false);

  // Activity posts (for stats from all sources)
  const { posts: activityPosts, fetchPosts: fetchActivityPosts } = useActivityPostsStore();

  // Load activity posts for stats
  useEffect(() => {
    if (userId) {
      fetchActivityPosts(userId, 500);
    }
  }, [userId, fetchActivityPosts]);

  // Load Strava connection data
  useEffect(() => {
    if (!userId) return;

    const loadStravaConnection = async () => {
      setStravaLoading(true);
      try {
        const { data, error } = await supabase.from("strava_connections").select("*").eq("profile_id", userId).single();

        if (data && !error) {
          setStravaConnection(data as unknown as StravaConnection);

          // Load activities and stats from Strava API
          try {
            const athleteData = data.athlete_data as Record<string, unknown>;
            const athleteId = athleteData?.id as number;

            const [activities, stats] = await Promise.all([
              fetchRecentActivities(data.access_token, 200),
              fetchAthleteStats(data.access_token, athleteId),
            ]);

            setStravaActivities(activities);
            setStravaStats(stats);

            // Find importable sports
            const sportNames = mapActivitiesToInterests(activities);
            if (sportNames.length > 0) {
              const { data: matchingInterests } = await supabase
                .from("interests")
                .select("interest_id, interest_da")
                .in("interest_da", sportNames);

              // Filter out interests the user already has (check DB, not local state)
              const { data: existingUserInterests } = await supabase
                .from("user_interests")
                .select("interest_id")
                .eq("profile_id", userId)
                .eq("is_non_interest", false);

              const existingIds = new Set((existingUserInterests || []).map((ui) => ui.interest_id));
              const importable = (matchingInterests || []).filter((i) => !existingIds.has(i.interest_id));
              setStravaImportableSports(importable);
            }
          } catch (apiErr) {
            console.warn("Could not load Strava activities:", apiErr);
          }
        }
      } catch {
        // No connection found — that's fine
      } finally {
        setStravaLoading(false);
      }
    };

    loadStravaConnection();
  }, [userId, justConnected]);

  // Strava connect handler
  const connectStrava = () => {
    if (!userId) return;
    window.location.href = buildStravaAuthUrl(userId);
  };

  // Strava disconnect handler
  const disconnectStrava = async () => {
    if (!userId || !stravaConnection) return;

    try {
      setSaving(true);

      // Delete from database (RLS ensures user can only delete their own)
      const { error } = await supabase.from("strava_connections").delete().eq("profile_id", userId);

      if (error) throw error;

      setStravaConnection(null);
      setStravaActivities([]);
      setStravaStats(null);
      setStravaImportableSports([]);
      toast.success("Strava er afbrudt");
    } catch (err) {
      console.error("Error disconnecting Strava:", err);
      toast.error("Kunne ikke afbryde Strava");
    } finally {
      setSaving(false);
    }
  };

  // Import Strava sports as interests
  const importStravaInterests = async () => {
    if (!userId || stravaImportableSports.length === 0) return;

    try {
      setImportingInterests(true);

      const rows = stravaImportableSports.map((interest) => ({
        profile_id: userId,
        interest_id: interest.interest_id,
        description: "",
        is_non_interest: false,
      }));

      const { error } = await supabase.from("user_interests").upsert(rows, { onConflict: "profile_id,interest_id" });
      if (error) throw error;

      onInterestsImported(stravaImportableSports.map((i) => i.interest_id));
      setStravaImportableSports([]);

      toast.success(`${rows.length} interesse${rows.length > 1 ? "r" : ""} importeret fra Strava!`);
    } catch (err) {
      console.error("Error importing Strava interests:", err);
      toast.error("Kunne ikke importere interesser");
    } finally {
      setImportingInterests(false);
    }
  };

  // Reimport Strava activities as activity posts
  const reimportStravaActivities = async () => {
    if (!userId || !stravaConnection) return;

    setReimporting(true);
    try {
      const activities = await fetchRecentActivities(stravaConnection.access_token, 200);

      // Resolve interest IDs for sport types
      const { data: allInterests } = await supabase.from("interests").select("interest_id, interest_da");

      const interestMap = new Map<string, string>();
      if (allInterests) {
        for (const row of allInterests) {
          interestMap.set(row.interest_da.toLowerCase(), row.interest_id);
        }
      }

      let imported = 0;
      for (const activity of activities) {
        const danishName = STRAVA_SPORT_MAP[activity.sport_type];
        const interestId = danishName ? (interestMap.get(danishName.toLowerCase()) ?? null) : null;

        const descParts: string[] = [];
        if (activity.distance > 0) {
          descParts.push(
            activity.distance >= 1000 ? `${(activity.distance / 1000).toFixed(1)} km` : `${Math.round(activity.distance)} m`,
          );
        }
        if (activity.moving_time > 0) {
          const h = Math.floor(activity.moving_time / 3600);
          const m = Math.floor((activity.moving_time % 3600) / 60);
          descParts.push(h > 0 ? `${h}t ${m}m` : `${m} min`);
        }
        if (activity.total_elevation_gain > 0) {
          descParts.push(`↑ ${Math.round(activity.total_elevation_gain)} m`);
        }

        const { error } = await supabase.from("activity_posts").upsert(
          {
            profile_id: userId,
            interest_id: interestId,
            title: activity.name,
            description: descParts.join(" · "),
            source: "strava",
            source_id: String(activity.id),
            source_url: `https://www.strava.com/activities/${activity.id}`,
            source_data: activity as unknown as Record<string, unknown>,
            activity_date: activity.start_date,
            private: activity.visibility !== "everyone",
          },
          { onConflict: "source,source_id" },
        );

        if (!error) imported++;
      }

      toast.success(`${imported} aktivitet${imported !== 1 ? "er" : ""} importeret fra Strava!`);
      // Refresh activity posts so stats update
      fetchActivityPosts(userId, 500);
    } catch (err) {
      console.error("Error reimporting Strava activities:", err);
      toast.error("Kunne ikke importere aktiviteter");
    } finally {
      setReimporting(false);
    }
  };

  return (
    <div className="border rounded-none p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-none bg-[#FC4C02] flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-white fill-current">
            <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169" />
          </svg>
        </div>
        <div>
          <h3 className="text-lg font-semibold">Strava</h3>
          <p className="text-sm text-ink-muted">Forbind din Strava-konto for at vise aktiviteter og sportsinteresser</p>
        </div>
      </div>

      {stravaLoading ? (
        <div className="flex items-center gap-2 text-ink-muted">
          <Loader2 className="w-4 h-4 animate-spin" />
          Indlæser...
        </div>
      ) : stravaConnection ? (
        <div className="space-y-6">
          {/* Connected status */}
          <div className="flex items-center justify-between bg-shelduck border border-shelduck rounded-none p-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-shelduck flex items-center justify-center">
                <Check className="w-4 h-4 text-rifle" />
              </div>
              <div>
                <p className="font-medium text-rifle">
                  Forbundet som {(stravaConnection.athlete_data as unknown as StravaAthlete)?.firstname || "ukendt"}{" "}
                  {(stravaConnection.athlete_data as unknown as StravaAthlete)?.lastname || ""}
                </p>
                <p className="text-sm text-rifle">
                  Tilsluttet {new Date(stravaConnection.created_at).toLocaleDateString("da-DK")}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={disconnectStrava}
              disabled={saving}
              className="text-chestnut border-chestnut/40 hover:bg-heath"
            >
              <Link2Off className="w-3.5 h-3.5 mr-1.5" />
              Afbryd
            </Button>
          </div>

          {/* Reimport activities button */}
          <Button variant="outline" size="sm" onClick={reimportStravaActivities} disabled={reimporting} className="w-full">
            {reimporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Importerer aktiviteter...
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Importér aktiviteter til feed
              </>
            )}
          </Button>

          {/* Stats summary — computed from all activity posts */}
          {activityPosts.length > 0 &&
            (() => {
              const statsMap = new Map<string, { label: string; icon: string; count: number }>();
              for (const post of activityPosts) {
                if (!post.interest) continue;
                const key = post.interest.interest_id;
                const existing = statsMap.get(key) || {
                  label: post.interest.interest_da,
                  icon: post.interest.icon,
                  count: 0,
                };
                existing.count++;
                statsMap.set(key, existing);
              }
              const stats = Array.from(statsMap.values()).sort((a, b) => b.count - a.count);
              return stats.length > 0 ? (
                <div>
                  <h4 className="text-sm font-medium text-ink-muted uppercase tracking-wide mb-3">
                    Aktivitetsstatistik ({activityPosts.length} aktiviteter)
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {stats.map((s) => (
                      <StatCard key={s.label} label={s.label} value={s.count} unit="aktiviteter" />
                    ))}
                  </div>
                </div>
              ) : null;
            })()}

          {/* Recent activities */}
          {stravaActivities.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-ink-muted uppercase tracking-wide mb-3">Seneste aktiviteter</h4>
              <div className="space-y-2">
                {stravaActivities.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="flex items-center justify-between py-2 px-3 bg-rice rounded-none">
                    <div>
                      <p className="font-medium text-sm flex items-center gap-1.5">
                        {activity.name}
                        {activity.visibility && activity.visibility !== "everyone" && (
                          <span title="Privat aktivitet — kun synlig for dig" className="inline-flex">
                            <Lock className="h-3 w-3 text-ink-muted" aria-label="Privat aktivitet" />
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {activity.sport_type} · {new Date(activity.start_date_local).toLocaleDateString("da-DK")}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-medium">{(activity.distance / 1000).toFixed(1)} km</p>
                      <p className="text-xs text-ink-muted">{Math.floor(activity.moving_time / 60)} min</p>
                    </div>
                  </div>
                ))}
              </div>
              <a
                href={`https://www.strava.com/athletes/${stravaConnection.strava_athlete_id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-3 text-sm text-[#FC4C02] hover:underline"
              >
                Se alle på Strava
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Import interests from Strava */}
          {stravaImportableSports.length > 0 && (
            <div className="border-t pt-6">
              <h4 className="text-sm font-medium text-ink-muted uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Zap className="w-4 h-4" />
                Importér interesser fra Strava
              </h4>
              <p className="text-sm text-ink-muted mb-3">Vi fandt disse sportsgrene fra dine Strava-aktiviteter:</p>
              <div className="flex flex-wrap gap-2 mb-4">
                {stravaImportableSports.map((sport) => (
                  <span
                    key={sport.interest_id}
                    className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-orange-50 text-orange-700 border border-orange-200"
                  >
                    {sport.interest_da}
                  </span>
                ))}
              </div>
              <Button onClick={importStravaInterests} disabled={importingInterests} size="sm">
                {importingInterests ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Importerer...
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 mr-1.5" />
                    Importér {stravaImportableSports.length} interesse{stravaImportableSports.length > 1 ? "r" : ""}
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <Button onClick={connectStrava} className="bg-[#FC4C02] hover:bg-[#e04402] text-white">
          <Link2 className="w-4 h-4 mr-2" />
          Tilslut Strava
        </Button>
      )}
    </div>
  );
}

function StatCard({ label, value, unit, detail }: { label: string; value: number; unit: string; detail?: string }) {
  return (
    <div className="bg-rice rounded-none p-3">
      <p className="text-xs text-ink-muted uppercase tracking-wide">{label}</p>
      <p className="text-xl font-bold mt-1">
        {value} <span className="text-sm font-normal text-ink-muted">{unit}</span>
      </p>
      {detail && <p className="text-sm text-ink-muted">{detail}</p>}
    </div>
  );
}
