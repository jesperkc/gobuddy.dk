import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { DefaultLayout } from "@/components/AppShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { notificationText } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { useNotificationsStore } from "@/store/notifications";

const formatReceived = (iso: string) =>
  new Date(iso).toLocaleString("da-DK", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function NotificationsPage() {
  const { items, unread, status, markRead } = useNotificationsStore();

  return (
    // Laid out as in the component library: white page, ink rule, hairline rows
    <div className="min-h-screen bg-white text-ink">
      <DefaultLayout>
        <h1 className="pt-6 font-instrument text-6xl font-normal leading-none tracking-tight sm:text-7xl">Notifikationer</h1>
        <p className="mt-3 text-[17px] text-ink-muted">Ændringer i det, du er tilmeldt</p>

        <div className="mt-10 border-t-[1.5px] border-ink">
          {unread > 0 && (
            <div className="flex justify-end pt-4">
              <Button
                variant="outline"
                className="h-11 border-[1.5px] border-ink bg-transparent px-[18px] text-[15px] font-semibold text-ink shadow-none hover:bg-transparent hover:text-ink hover:opacity-85"
                onClick={() => markRead()}
              >
                Marker alle som læst
              </Button>
            </div>
          )}
          {status === "loading" && <Skeleton className="mt-6 h-24 rounded-none" />}
          {status === "unavailable" && <p className="py-8 text-sm text-red-600">Vi kunne ikke hente dine notifikationer.</p>}
          {status === "ready" && items.length === 0 && (
            <p className="py-8 text-ink-muted">
              Du har ingen notifikationer. Vi siger til, hvis noget, du er tilmeldt, bliver ændret eller aflyst.
            </p>
          )}
          {items.length > 0 && (
            <ul className="mt-4">
              {items.map((n) => {
                const { title, details } = notificationText(n);
                return (
                  <li key={n.id} className="border-b border-rule">
                    <Link
                      to="/activities/$slug"
                      params={{ slug: n.data.slug }}
                      onClick={() => markRead([n.id])}
                      className="grid grid-cols-[minmax(0,1fr)_auto_20px] items-center gap-x-5 py-6 text-ink no-underline hover:opacity-85"
                    >
                      <span>
                        <span className="block font-instrument text-[26px] leading-none text-ink-muted">
                          {formatReceived(n.created_at)}
                        </span>
                        <span className={cn("mt-1 block font-oswald text-2xl font-medium leading-tight", n.read_at && "text-ink-muted")}>
                          {title}
                        </span>
                        {details.map((d) => (
                          <span key={d} className="mt-1 block text-[15px] text-ink-muted">
                            {d}
                          </span>
                        ))}
                      </span>
                      <span className="text-sm font-semibold">{!n.read_at && "Ny"}</span>
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DefaultLayout>
    </div>
  );
}

function ProtectedNotificationsPage() {
  return <ProtectedRoute redirectTo="/login">{() => <NotificationsPage />}</ProtectedRoute>;
}

export const Route = createFileRoute("/notifikationer")({
  component: ProtectedNotificationsPage,
});
