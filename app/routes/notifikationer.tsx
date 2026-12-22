import { createFileRoute, Link } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { DefaultLayout } from "@/components/AppShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { notificationText } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { useNotificationsStore } from "@/store/notifications";

const formatReceived = (iso: string) =>
  new Date(iso).toLocaleString("da-DK", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

function NotificationsPage() {
  const { items, unread, status, markRead } = useNotificationsStore();

  return (
    <DefaultLayout
      header={
        <div className="flex items-center justify-between gap-4">
          <div>
            <PageTitle>Notifikationer</PageTitle>
            <p className="text-gray-500 mt-1">Ændringer i det, du er tilmeldt</p>
          </div>
          {unread > 0 && (
            <Button variant="outline" onClick={() => markRead()}>
              Marker alle som læst
            </Button>
          )}
        </div>
      }
    >
      {status === "loading" && <Skeleton className="h-24 rounded-2xl" />}
      {status === "unavailable" && <p className="text-red-600 text-sm">Vi kunne ikke hente dine notifikationer.</p>}
      {status === "ready" && items.length === 0 && (
        <p className="py-8 text-center text-gray-500">
          Du har ingen notifikationer. Vi siger til, hvis noget, du er tilmeldt, bliver ændret eller aflyst.
        </p>
      )}
      {items.length > 0 && (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white">
          {items.map((n) => {
            const { title, details } = notificationText(n);
            return (
              <li key={n.id}>
                <Link
                  to="/activities/$slug"
                  params={{ slug: n.data.slug }}
                  onClick={() => markRead([n.id])}
                  className={cn("block p-4 text-inherit no-underline hover:bg-gray-50", !n.read_at && "bg-blue-50")}
                >
                  <span className={cn("block text-gray-900", !n.read_at && "font-semibold")}>
                    {!n.read_at && <span className="sr-only">Ulæst: </span>}
                    {title}
                  </span>
                  {details.map((d) => (
                    <span key={d} className="block text-sm text-gray-600">
                      {d}
                    </span>
                  ))}
                  <span className="mt-1 block text-xs text-gray-500">{formatReceived(n.created_at)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DefaultLayout>
  );
}

function ProtectedNotificationsPage() {
  return <ProtectedRoute redirectTo="/login">{() => <NotificationsPage />}</ProtectedRoute>;
}

export const Route = createFileRoute("/notifikationer")({
  component: ProtectedNotificationsPage,
});
