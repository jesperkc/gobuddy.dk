import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { OfficialEventForm } from "@/components/OfficialEventForm";
import { Skeleton } from "@/components/ui/skeleton";
import { type EventWithDetails, isOfficial, useEventsStore } from "@/store/events";

const EditOfficialEvent = () => {
  const { eventId } = Route.useParams();
  const fetchEventById = useEventsStore((s) => s.fetchEventById);
  // undefined = loading, null = not found
  const [event, setEvent] = useState<EventWithDetails | null | undefined>();

  useEffect(() => {
    fetchEventById(eventId).then((e) => setEvent(e && isOfficial(e) ? e : null));
  }, [eventId, fetchEventById]);

  return (
    <AdminShell title="Rediger begivenhed" crumbs={[{ label: "Begivenheder", href: "/godaddy/events" }, { label: event?.title ?? "Rediger" }]}>
      {event === undefined && <Skeleton className="h-96 max-w-2xl rounded-2xl" />}
      {event === null && <p className="text-gray-500">Begivenheden blev ikke fundet.</p>}
      {event && <OfficialEventForm key={event.event_id} event={event} />}
    </AdminShell>
  );
};

export const Route = createFileRoute("/godaddy/events/$eventId/edit")({
  component: EditOfficialEvent,
});
