import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS } from "@/lib/safety";
import { supabase } from "@/lib/supabase";

type Person = { profile_id: string; first_name: string | null; email: string | null };
type Report = {
  id: number;
  reason: string;
  details: string | null;
  created_at: string;
  handled_at: string | null;
  reporter: Person | null;
  reported: Person | null;
};

const PERSON = "profile_id, first_name, email";

function Reports() {
  const [reports, setReports] = useState<Report[] | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("reports")
      .select(`id, reason, details, created_at, handled_at, reporter:profiles!reporter_id (${PERSON}), reported:profiles!reported_id (${PERSON})`)
      .order("handled_at", { ascending: true, nullsFirst: true })
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) toast.error("Kunne ikke hente anmeldelserne");
    setReports((data as unknown as Report[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handle = async (id: number) => {
    const { error } = await supabase.from("reports").update({ handled_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error("Kunne ikke gemme");
    else load();
  };

  const person = (p: Person | null) =>
    p ? (
      <Link to="/godaddy/users/$userId/edit" params={{ userId: p.profile_id }} className="underline underline-offset-4">
        {p.first_name ?? p.email ?? "Ukendt"}
      </Link>
    ) : (
      "Ukendt"
    );

  return (
    <AdminShell title="Anmeldelser" crumbs={[{ label: "Anmeldelser" }]}>
      {reports === null && <p className="text-ink-muted">Henter…</p>}
      {reports?.length === 0 && <p className="text-ink-muted">Ingen anmeldelser.</p>}
      <ul className="divide-y divide-rule border-t-[1.5px] border-ink">
        {reports?.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
            <div className="min-w-0">
              <p className="font-semibold">{REPORT_REASONS.find((x) => x.value === r.reason)?.label ?? r.reason}</p>
              <p className="text-sm text-ink-muted">
                {person(r.reported)} anmeldt af {person(r.reporter)} · {new Date(r.created_at).toLocaleString("da-DK")}
              </p>
              {r.details && <p className="mt-2 whitespace-pre-wrap break-words">{r.details}</p>}
            </div>
            {r.handled_at ? (
              <span className="text-sm text-ink-muted">Behandlet</span>
            ) : (
              <Button type="button" variant="outline" onClick={() => handle(r.id)}>
                Marker som behandlet
              </Button>
            )}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}

export const Route = createFileRoute("/godaddy/reports")({
  component: Reports,
});
