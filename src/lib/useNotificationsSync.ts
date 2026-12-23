import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useNotificationsStore } from "@/store/notifications";

/** Loads my unread counts and keeps them current over Realtime. Used by the navbar. */
export function useNotificationsSync(userId: string | undefined) {
  useEffect(() => {
    const { load, loadUnreadMessages, clear } = useNotificationsStore.getState();
    if (!userId) {
      clear();
      return;
    }
    load(userId);
    loadUnreadMessages(userId);

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () =>
        load(userId),
      )
      // New, read and unsent messages all change the count
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `receiver_id=eq.${userId}` }, () =>
        loadUnreadMessages(userId),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);
}
