import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DefaultLayout } from "../../../../src/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "../../../../src/components/ProtectedRoute";
import {
  EventForm,
  type EventFormData,
  type EventFormInitialData,
  type InterestOption,
} from "../../../../src/components/EventForm";
import { isOfficial, useEventsStore, type EventWithDetails } from "../../../../src/store/events";
import { supabase } from "../../../../src/lib/supabase";
import { Skeleton } from "../../../../src/components/ui/skeleton";

function eventToInitialData(event: EventWithDetails): EventFormInitialData {
  const hasSpecificTime = !!event.event_time;
  const hasTimeOfDay = event.time_of_day && event.time_of_day.length > 0;

  return {
    title: event.title,
    description: event.description ?? "",
    placeName: event.place_name,
    latitude: event.latitude,
    longitude: event.longitude,
    dateType: event.date_type as EventFormInitialData["dateType"],
    eventDate: event.event_date ?? "",
    eventWeekdays: event.event_weekdays ?? [],
    timeMode: hasSpecificTime ? "specific" : hasTimeOfDay ? "timeofday" : "none",
    eventTime: event.event_time ?? "",
    timeOfDay: (event.time_of_day ?? []) as EventFormInitialData["timeOfDay"],
    interestIds: event.event_interests.map((ei) => ei.interests.interest_id),
    maxParticipants: event.max_participants != null ? String(event.max_participants) : "",
  };
}

function EditEventPage({ user }: AuthedProps) {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const { fetchEvent } = useEventsStore();

  const [event, setEvent] = useState<EventWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [myInterests, setMyInterests] = useState<InterestOption[]>([]);

  useEffect(() => {
    fetchEvent(slug).then((e) => {
      setEvent(e);
      setLoading(false);
    });
  }, [slug, fetchEvent]);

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

  // Also include event interests that might not be in user's current interests
  const allInterests = event
    ? [
        ...myInterests,
        ...event.event_interests
          .map((ei) => ei.interests)
          .filter((i) => !myInterests.some((mi) => mi.interest_id === i.interest_id)),
      ]
    : myInterests;

  if (loading) {
    return (
      <DefaultLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-64 rounded-none" />
        </div>
      </DefaultLayout>
    );
  }

  if (!event) {
    return (
      <DefaultLayout>
        <div className="text-center text-ink-muted">
          <p className="text-lg font-medium">Aktivitet ikke fundet</p>
        </div>
      </DefaultLayout>
    );
  }

  // Official events are edited in /godaddy/events, also by the admin who created them.
  if (user?.id !== event.creator_id || isOfficial(event)) {
    return (
      <DefaultLayout>
        <div className="text-center text-ink-muted">
          <p className="text-lg font-medium">Du kan kun redigere dine egne aktiviteter</p>
        </div>
      </DefaultLayout>
    );
  }

  const handleSubmit = async (data: EventFormData) => {
    setSubmitting(true);

    try {
      // 1. Update event
      const { error } = await supabase
        .from("events")
        .update({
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
        })
        .eq("event_id", event.event_id);

      if (error) throw error;

      // 2. Replace interests: delete old, insert new
      const { error: delError } = await supabase
        .from("event_interests")
        .delete()
        .eq("event_id", event.event_id);

      if (delError) throw delError;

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

      toast.success("Aktivitet opdateret!");
      navigate({ to: "/activities/$slug", params: { slug } });
    } catch (err: any) {
      toast.error("Kunne ikke opdatere aktivitet: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DefaultLayout
      header={<PageTitle>Rediger aktivitet</PageTitle>}
    >
      <div className="space-y-6">
        <EventForm
          onSubmit={handleSubmit}
          submitting={submitting}
          myInterests={allInterests}
          initialData={eventToInitialData(event)}
          submitLabel="Gem ændringer"
          submittingLabel="Gemmer..."
        />
      </div>
    </DefaultLayout>
  );
}

function ProtectedEditEventPage() {
  return (
    <ProtectedRoute redirectTo="/login">
      {(props) => <EditEventPage {...props} />}
    </ProtectedRoute>
  );
}

export const Route = createFileRoute("/activities/$slug/rediger")({
  component: ProtectedEditEventPage,
});
