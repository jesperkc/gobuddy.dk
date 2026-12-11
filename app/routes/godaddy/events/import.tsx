import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchCandidates,
  fetchImported,
  hasMoved,
  type ImportCandidate,
  importCandidates,
  type ImportedEvent,
  updateTime,
} from "@/lib/importEvents";

const SOURCE = "superliga";

function formatStart({ starts_at, time_tbd }: ImportCandidate): string {
  const options = { timeZone: "Europe/Copenhagen" } as const;
  const start = new Date(starts_at);
  const date = start.toLocaleDateString("da-DK", { ...options, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  if (time_tbd) return `Omkring ${date}, tidspunkt ikke fastlagt`;
  return `${date}, kl. ${start.toLocaleTimeString("da-DK", { ...options, hour: "2-digit", minute: "2-digit" })}`;
}

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Der gik noget galt. Prøv igen.");

const ImportEvents = () => {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<ImportCandidate[] | null>(null);
  const [imported, setImported] = useState<Map<string, ImportedEvent>>(new Map());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setCandidates(null);
    try {
      const found = await fetchCandidates(SOURCE);
      setImported(await fetchImported(found));
      setCandidates(found);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const canSelect = (c: ImportCandidate) => !!c.venue && !imported.has(c.external_id);

  const setMany = (list: ImportCandidate[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const c of list) {
        if (on) next.add(c.external_id);
        else next.delete(c.external_id);
      }
      return next;
    });

  // Runs a write and then rereads what we have, also when it failed halfway
  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(done);
    } catch (err) {
      toast.error(errorMessage(err));
    }
    try {
      const now = await fetchImported(candidates ?? []);
      setImported(now);
      setSelected((prev) => new Set([...prev].filter((id) => !now.has(id))));
    } catch (err) {
      toast.error(errorMessage(err));
    }
    setBusy(false);
  };

  const addSelected = () => {
    if (!user || !candidates) return;
    const chosen = candidates.filter((c) => selected.has(c.external_id));
    run(() => importCandidates(chosen, user.id), chosen.length === 1 ? "Kampen er tilføjet" : `${chosen.length} kampe er tilføjet`);
  };

  const groups = [...new Set(candidates?.map((c) => c.group))].map((name) => ({
    name,
    items: candidates!.filter((c) => c.group === name),
  }));

  return (
    <AdminShell title="Hent Superliga-kampe" crumbs={[{ label: "Begivenheder", href: "/godaddy/events" }, { label: "Hent kampe" }]}>
      <div className="space-y-8 pb-24">
        <p className="max-w-xl text-gray-600">
          Vælg de kampe, brugerne skal kunne melde sig til. De bliver synlige med det samme, og du kan skjule eller rette dem bagefter.
        </p>

        {error && (
          <div className="space-y-3">
            <p className="text-red-700">{error}</p>
            <Button variant="outline" onClick={load}>
              Prøv igen
            </Button>
          </div>
        )}

        {!candidates && !error && (
          <div className="space-y-3" role="status">
            <p className="text-sm text-gray-500">Henter kampprogrammet. Det tager 10-20 sekunder.</p>
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        )}

        {candidates?.length === 0 && <p className="rounded-2xl bg-gray-50 p-6 text-gray-600">Der er ingen kommende kampe i programmet lige nu.</p>}

        {groups.map(({ name, items }) => {
          const open = items.filter(canSelect);
          const all = open.length > 0 && open.every((c) => selected.has(c.external_id));
          return (
            <section key={name}>
              <div className="mb-3 flex items-center justify-between gap-4">
                <h2 className="text-lg font-medium">{name}</h2>
                {open.length > 0 && (
                  <Button size="sm" variant="ghost" onClick={() => setMany(open, !all)}>
                    {all ? "Fravælg alle" : "Vælg alle"}
                  </Button>
                )}
              </div>
              <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white">
                {items.map((c) => {
                  const existing = imported.get(c.external_id);
                  const id = `match-${c.external_id}`;
                  return (
                    <li key={c.external_id} className="flex items-center gap-4 p-4">
                      <Checkbox
                        id={id}
                        checked={!!existing || selected.has(c.external_id)}
                        disabled={busy || !canSelect(c)}
                        onCheckedChange={(on) => setMany([c], on === true)}
                      />
                      <label htmlFor={id} className="min-w-0 flex-1">
                        <span className="block font-semibold text-gray-900">{c.title}</span>
                        <span className="block text-sm text-gray-500 first-letter:capitalize">{formatStart(c)}</span>
                        <span className="block text-sm text-gray-500">{c.venue_label}</span>
                        {!c.venue && !existing && (
                          <span className="block text-sm text-yellow-900">Vi kender ikke stadionets placering, så opret kampen manuelt.</span>
                        )}
                      </label>
                      {existing && hasMoved(c, existing) && (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => updateTime(c, existing), "Tidspunktet er opdateret")}>
                          Opdater tidspunkt
                        </Button>
                      )}
                      {existing && (
                        <Link
                          to="/godaddy/events/$eventId/edit"
                          params={{ eventId: existing.event_id }}
                          className="text-sm font-medium text-blue-700 hover:underline"
                        >
                          Tilføjet
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {selected.size > 0 && (
          <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-lg">
            <p className="text-sm text-gray-600">{selected.size} valgt</p>
            <Button variant="dark" disabled={busy} onClick={addSelected}>
              {busy ? "Tilføjer..." : "Tilføj valgte"}
            </Button>
          </div>
        )}
      </div>
    </AdminShell>
  );
};

export const Route = createFileRoute("/godaddy/events/import")({
  component: ImportEvents,
});
