import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import type { Notification } from "@/lib/notifications";

/** How many the list page shows. */
const LIMIT = 50;

interface NotificationsState {
  items: Notification[];
  unread: number;
  /** Chat messages to me that I haven't read. */
  unreadMessages: number;
  /** "unavailable": could not be read (e.g. the migration isn't applied yet), so no bell. */
  status: "loading" | "ready" | "unavailable";
  load: (userId: string) => Promise<void>;
  loadUnreadMessages: (userId: string) => Promise<void>;
  /** Without ids: all of them. */
  markRead: (ids?: number[]) => Promise<void>;
  clear: () => void;
}

const EMPTY = { items: [], unread: 0, unreadMessages: 0, status: "loading" as const };

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  ...EMPTY,

  load: async (userId) => {
    const [list, count] = await Promise.all([
      supabase
        .from("notifications")
        .select("id, type, event_id, data, created_at, read_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(LIMIT),
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
    ]);
    if (list.error) {
      set({ status: "unavailable" });
      return;
    }
    set({ items: list.data as unknown as Notification[], unread: count.count ?? 0, status: "ready" });
  },

  loadUnreadMessages: async (userId) => {
    const { count, error } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("receiver_id", userId)
      .is("read_at", null)
      .is("unsent_at", null);
    if (!error) set({ unreadMessages: count ?? 0 });
  },

  markRead: async (ids) => {
    const now = new Date().toISOString();
    const hit = (n: Notification) => !n.read_at && (!ids || ids.includes(n.id));
    const { items, unread } = get();
    set({
      items: items.map((n) => (hit(n) ? { ...n, read_at: now } : n)),
      unread: ids ? Math.max(0, unread - items.filter(hit).length) : 0,
    });
    const { error } = await supabase.rpc("mark_notifications_read", { p_ids: ids });
    if (error) console.error("Could not mark notifications as read:", error);
  },

  clear: () => set(EMPTY),
}));
