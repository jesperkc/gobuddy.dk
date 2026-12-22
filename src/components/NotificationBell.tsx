import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNotificationsStore } from "@/store/notifications";

export function NotificationBell() {
  const { unread, status } = useNotificationsStore();
  if (status === "unavailable") return null;

  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link to="/notifikationer">
        <Bell />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-notify px-1 text-xs font-semibold text-white ring-[3px] ring-white"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
        <span className="sr-only">Notifikationer{unread > 0 && `, ${unread} ulæste`}</span>
      </Link>
    </Button>
  );
}
