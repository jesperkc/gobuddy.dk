import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DefaultLayout } from "../../../src/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "../../../src/components/ProtectedRoute";
import { EventForm, type EventFormData, type InterestOption } from "../../../src/components/EventForm";
import { useEventsStore, hasPosition, isOfficial, type EventWithDetails } from "../../../src/store/events";
import { Skeleton } from "../../../src/components/ui/skeleton";
import { supabase } from "../../../src/lib/supabase";
import { requireVerifiedEmail } from "../../../src/store/emailVerification";

function CreateEventPage({ user }: AuthedProps) {
  const navigate = useNavigate();
  const { event: parentSlug } = Route.useSearch();
  const fetchEvent = useEventsStore((s) => s.fetchEvent);
  // The official event this activity is arranged around. undefined = still loading.
  const [parent, setParent] = useState<EventWithDetails | null | undefined>(parentSlug ? undefined : null);
  const [submitting, setSubmitting] = useState(false);
  const [myInterests, setMyInterests] = useState<InterestOption[]>([]);

  useEffect(() => {
    if (!parentSlug) return;
    fetchEvent(parentSlug).then((e) => setParent(e && isOfficial(e) ? e : null));
  }, [parentSlug, fetchEvent]);

  // The official event's interests can be picked even if they aren't on my profile
  const parentInterests = parent?.event_interests.map((ei) => ei.interests) ?? [];
  const interestOptions = [
    ...parentInterests,
    ...myInterests.filter((i) => !parentInterests.some((p) => p.interest_id === i.interest_id)),
  ];

  useEffect(() => {
    if (!user) return;
    supabase
      .from("user_interests")
      .select("interest_id, is_non_interest, interests (interest_id, interest_da, icon)")
      .eq("profile_id", user.id)
      .eq("is_non_interest", false)
      .then(({ data }) => {
        if (data) {
          setMyInterests(
            data
              .filter((ui: any) => ui.interests)
              .map((ui: any) => ui.interests),
          );
        }
      });
  }, [user]);

  const handleSubmit = async (data: EventFormData) => {
    if (!user) return;
    if (!requireVerifiedEmail()) return;
    setSubmitting(true);

    try {
      // 1. Create event
      const { data: event, error } = await supabase
        .from("events")
        .insert({
          creator_id: user.id,
          title: data.title,
          description: data.description || null,
          place_name: data.placeName,
          latitude: data.latitude,
          longitude: data.longitude,
          date_type: data.dateType,
          event_date: data.eventDate,
          event_weekdays: data.eventWeekdays.length > 0 ? data.eventWeekdays : null,
          event_time: data.eventTime,
          time_of_day: data.timeOfDay.length > 0 ? data.timeOfDay : null,
          max_participants: data.maxParticipants,
          ...(parent && { parent_event_id: parent.event_id }),
        })
        .select("event_id, slug")
        .single();

      if (error) throw error;

      // 2. Add interests
      if (data.interestIds.length > 0) {
        const { error: intError } = await supabase
          .from("event_interests")
          .insert(
            data.interestIds.map((interest_id) => ({
              event_id: event.event_id,
              interest_id,
            })),
          );
        if (intError) throw intError;
      }

      // 3. Auto-join creator as participant
      await supabase
        .from("event_participants")
        .insert({ event_id: event.event_id, profile_id: user.id });

      toast.success("Aktivitet oprettet!");
      navigate({ to: "/activities/$slug", params: { slug: event.slug } });
    } catch (err: any) {
      toast.error("Kunne ikke oprette aktivitet: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DefaultLayout
      header={<PageTitle>Opret aktivitet</PageTitle>}
    >
      <div className="space-y-6">
        {parent && (
          <div className="rounded-2xl bg-gray-50 p-5">
            <p className="text-gray-700">
              I forbindelse med <span className="font-medium text-gray-900">{parent.title}</span>
            </p>
            <p className="text-sm text-gray-500">{hasPosition(parent) ? "Vi har udfyldt dag og sted. Ret dem, hvis I mødes et andet sted." : "Vi har udfyldt dagen. Vælg, hvor I mødes."}</p>
          </div>
        )}
        {parent === undefined ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : (
          <EventForm
            onSubmit={handleSubmit}
            submitting={submitting}
            myInterests={interestOptions}
            initialData={
              parent
                ? {
                    title: "",
                    description: "",
                    // A match abroad has no position, so the place must be picked
                    ...(hasPosition(parent)
                      ? {
                          placeName: parent.venue_name ?? parent.place_name,
                          latitude: parent.latitude,
                          longitude: parent.longitude,
                        }
                      : { placeName: "" }),
                    dateType: "specific",
                    eventDate: parent.event_date ?? "",
                    eventWeekdays: [],
                    timeMode: "specific",
                    eventTime: "",
                    timeOfDay: [],
                    interestIds: parentInterests.map((i) => i.interest_id),
                    maxParticipants: "",
                  }
                : undefined
            }
          />
        )}
      </div>
    </DefaultLayout>
  );
}

function ProtectedCreateEventPage() {
  return (
    <ProtectedRoute redirectTo="/login">
      {(props) => <CreateEventPage {...props} />}
    </ProtectedRoute>
  );
}

export const Route = createFileRoute("/activities/opret")({
  // ?event=<slug>: arrange something around an official event
  validateSearch: (search: Record<string, unknown>): { event?: string } => ({
    event: typeof search.event === "string" ? search.event : undefined,
  }),
  component: ProtectedCreateEventPage,
});
