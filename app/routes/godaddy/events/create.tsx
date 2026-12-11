import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/AdminShell";
import { OfficialEventForm } from "@/components/OfficialEventForm";

const CreateOfficialEvent = () => (
  <AdminShell title="Opret begivenhed" crumbs={[{ label: "Begivenheder", href: "/godaddy/events" }, { label: "Opret" }]}>
    <OfficialEventForm />
  </AdminShell>
);

export const Route = createFileRoute("/godaddy/events/create")({
  component: CreateOfficialEvent,
});
