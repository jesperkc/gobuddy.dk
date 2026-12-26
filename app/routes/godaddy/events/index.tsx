import type { Tables } from "database.types";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Download, Eye, EyeOff, Plus } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { MatchArt } from "@/components/MatchHero";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { dateLocal } from "@/lib/localDate";
import { supabase } from "@/lib/supabase";
import { type EventWithDetails, formatEventDate, isEventExpired, matchArtTeams, TEAMS_SELECT } from "@/store/events";

type Row = EventWithDetails & { event_participants: { profile_id: string }[] };

function status(event: Row): { label: string; className: string } {
  if (event.cancelled_at) return { label: "Aflyst", className: "bg-red-50 text-red-700" };
  if (event.hidden_at) return { label: "Skjult", className: "bg-yellow-100 text-yellow-900" };
  if (isEventExpired(event, dateLocal())) return { label: "Afholdt", className: "bg-gray-100 text-gray-700" };
  return { label: "Synlig", className: "bg-green-100 text-green-800" };
}

function EventRow({ event, onChange }: { event: Row; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const { label, className } = status(event);
  const going = event.event_participants.length;
  const teams = matchArtTeams(event);

  const update = async (fields: { hidden_at?: string | null; cancelled_at?: string | null }, done: string) => {
    setBusy(true);
    // .select() so a write that RLS silently filtered out shows up as an error
    const { error } = await supabase.from("events").update(fields).eq("event_id", event.event_id).select("event_id").single();
    setBusy(false);
    if (error) {
      toast.error("Kunne ikke opdatere begivenheden");
      return;
    }
    toast.success(done);
    onChange();
  };

  const cancel = () => {
    const who = going ? ` ${going} fra GoBuddy er tilmeldt og får ikke automatisk besked.` : "";
    if (!confirm(`Vil du aflyse "${event.title}"?${who}`)) return;
    update({ cancelled_at: new Date().toISOString() }, "Begivenheden er aflyst");
  };

  return (
    <li className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
      {event.image_url ? (
        <img src={event.image_url} alt="" className="aspect-video w-full rounded-xl object-cover sm:w-32" loading="lazy" />
      ) : teams ? (
        <MatchArt {...teams} className="aspect-video w-full rounded-xl sm:w-32" crestClassName="size-20 sm:size-9" />
      ) : (
        <div className="hidden aspect-video w-32 items-center justify-center rounded-xl bg-gray-100 text-gray-400 sm:flex">
          <CalendarDays className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/activities/$slug" params={{ slug: event.slug }} className="font-semibold text-gray-900 hover:text-blue-800">
            {event.title}
          </Link>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}>{label}</span>
        </div>
        <p className="text-sm text-gray-500 first-letter:capitalize">
          {formatEventDate(event)} · {event.venue_name}
          {event.competition && ` · ${event.competition}`}
        </p>
        <p className="text-sm text-gray-500">{going} tilmeldt</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() =>
            event.hidden_at
              ? update({ hidden_at: null }, "Begivenheden er synlig igen")
              : update({ hidden_at: new Date().toISOString() }, "Begivenheden er skjult for brugerne")
          }
        >
          {event.hidden_at ? <Eye /> : <EyeOff />}
          {event.hidden_at ? "Vis" : "Skjul"}
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link to="/godaddy/events/$eventId/edit" params={{ eventId: event.event_id }}>
            Rediger
          </Link>
        </Button>
        {event.cancelled_at ? (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => update({ cancelled_at: null }, "Aflysningen er fortrudt")}>
            Fortryd aflysning
          </Button>
        ) : (
          <Button size="sm" variant="ghost" className="text-red-700" disabled={busy} onClick={cancel}>
            Aflys
          </Button>
        )}
      </div>
    </li>
  );
}

/** The sources in supabase/functions/_shared/event-sources.ts, each with its own nightly job. */
const IMPORTS = [
  { source: "football", label: "Fodbold", what: "Kampe i Superligaen og A-Ligaen og landskampe for herrer og kvinder" },
  { source: "hockey", label: "Ishockey", what: "Ishockeykampe i Metal Ligaen og herrelandsholdets kampe" },
  { source: "handball", label: "Håndbold", what: "Kampe i Herreligaen og Kvindeligaen og landskampe for herrer og kvinder" },
];

const OfficialEvents = () => {
  const [events, setEvents] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [lastImports, setLastImports] = useState<Tables<"event_imports">[]>([]);
  const [importing, setImporting] = useState(false);

  const load = useCallback(async () => {
    const [{ data, error }, { data: lastRuns }] = await Promise.all([
      supabase
        .from("events")
        .select(`*, ${TEAMS_SELECT}, event_participants (profile_id)`)
        .eq("kind", "official")
        .order("starts_at", { ascending: true }),
      supabase.from("event_imports").select("*").in("source", IMPORTS.map((i) => i.source)),
    ]);
    setFailed(!!error);
    setEvents((data as unknown as Row[]) ?? []);
    setLastImports(lastRuns ?? []);
  }, []);

  const importNow = async () => {
    setImporting(true);
    // One at a time, as the nightly jobs run
    for (const { source, label } of IMPORTS) {
      const { data, error } = await supabase.functions.invoke<{ added: number; moved: number }>("import-events", {
        body: { source },
      });
      // What went wrong is saved with the run, so load() shows it
      if (error || !data) toast.error(`Kunne ikke hente ${label.toLowerCase()}`);
      else toast.success(`${label}: ${data.added} nye kampe, ${data.moved} flyttet`);
    }
    await load();
    setImporting(false);
  };

  useEffect(() => {
    load();
  }, [load]);

  const today = dateLocal();
  const upcoming = events?.filter((e) => !isEventExpired(e, today)) ?? [];
  const past = events?.filter((e) => isEventExpired(e, today)).reverse() ?? [];

  return (
    <AdminShell title="Begivenheder">
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-gray-600">Koncerter, kampe og andre officielle begivenheder, som brugerne kan melde sig til og finde en at følges med.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={importing} onClick={importNow}>
              <Download />
              {importing ? "Henter kampe..." : "Hent kampe nu"}
            </Button>
            <Button variant="dark" asChild>
              <Link to="/godaddy/events/create">
                <Plus />
                Opret begivenhed
              </Link>
            </Button>
          </div>
        </div>

        <div className="space-y-2 text-sm text-gray-500">
          {IMPORTS.map(({ source, what }) => {
            const lastImport = lastImports.find((i) => i.source === source);
            return (
              <div key={source}>
                <p>
                  {what} hentes automatisk hver morgen.{" "}
                  {lastImport
                    ? `Senest ${new Date(lastImport.ran_at).toLocaleString("da-DK", { dateStyle: "long", timeStyle: "short" })}: ${lastImport.added} nye, ${lastImport.moved} flyttet.`
                    : "De er ikke hentet endnu."}
                </p>
                {lastImport?.problem && <p className="text-red-700">{lastImport.problem}</p>}
              </div>
            );
          })}
        </div>

        {events === null && <Skeleton className="h-64 rounded-2xl" />}
        {failed && <p className="text-red-700">Kunne ikke hente begivenhederne.</p>}

        {events && !failed && (
          <section>
            <h2 className="mb-3 text-lg font-medium">Kommende ({upcoming.length})</h2>
            {upcoming.length === 0 ? (
              <p className="rounded-2xl bg-gray-50 p-6 text-gray-600">Ingen kommende begivenheder endnu.</p>
            ) : (
              <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white">
                {upcoming.map((e) => (
                  <EventRow key={e.event_id} event={e} onChange={load} />
                ))}
              </ul>
            )}
          </section>
        )}

        {past.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-medium">Tidligere ({past.length})</h2>
            <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white">
              {past.map((e) => (
                <EventRow key={e.event_id} event={e} onChange={load} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </AdminShell>
  );
};

export const Route = createFileRoute("/godaddy/events/")({
  component: OfficialEvents,
});
