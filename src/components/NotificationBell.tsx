import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountBadge } from "@/components/CountBadge";
import { useNotificationsStore } from "@/store/notifications";

export function NotificationBell() {
  const { unread, status } = useNotificationsStore();
  if (status === "unavailable") return null;

  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link to="/notifikationer">
        <Bell />
        <CountBadge count={unread} className="absolute -right-0.5 -top-0.5" />
        <span className="sr-only">Notifikationer{unread > 0 && `, ${unread} ulæste`}</span>
      </Link>
    </Button>
  );
}
