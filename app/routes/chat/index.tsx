import { createFileRoute, Link } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { useEffect, useState } from "react";
import { MessageCircle, ArrowRight } from "lucide-react";
import { DefaultLayout } from "../../../src/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "../../../src/components/ProtectedRoute";
import { supabase } from "../../../src/lib/supabase";
import { Avatar, AvatarFallback, AvatarImage } from "../../../src/components/ui/avatar";
import type { Message, ChatThread } from "../../../src/lib/chat-types";
import { isHighfiveContent, unsentText } from "@/lib/messages";
import { parseProposal } from "@/lib/proposals";

function InboxPage({ user }: AuthedProps) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    async function fetchThreads() {
      setLoading(true);
      try {
        // Fetch all messages involving the current user, newest first
        const { data: messages, error } = await supabase
          .from("messages")
          .select("*")
          .or(`sender_id.eq.${user!.id},receiver_id.eq.${user!.id}`)
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (!messages?.length) {
          setThreads([]);
          setLoading(false);
          return;
        }

        // Group by the other user, keeping only the most recent message per buddy
        const threadMap = new Map<string, Message>();
        for (const msg of messages) {
          const buddyId = msg.sender_id === user!.id ? msg.receiver_id : msg.sender_id;
          if (!threadMap.has(buddyId)) {
            threadMap.set(buddyId, msg);
          }
        }

        // Fetch buddy names
        const buddyIds = Array.from(threadMap.keys());
        const { data: profiles } = await supabase.from("profiles").select("profile_id, first_name, avatar_url").in("profile_id", buddyIds);

        const profileMap = new Map<string, { first_name: string | null; avatar_url: string | null }>();
        for (const p of profiles || []) {
          profileMap.set(p.profile_id, p);
        }

        const result: ChatThread[] = buddyIds.map((buddyId) => ({
          buddy_id: buddyId,
          buddy_name: profileMap.get(buddyId)?.first_name || null,
          buddy_avatar: profileMap.get(buddyId)?.avatar_url || null,
          last_message: threadMap.get(buddyId)!,
        }));

        setThreads(result);
      } catch (err) {
        console.error("Error fetching threads:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchThreads();
  }, [user]);

  function formatTime(dateStr: string) {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours < 1) return "Lige nu";
    if (diffHours < 24) return `${Math.floor(diffHours)}t siden`;
    if (diffHours < 48) return "I går";
    return date.toLocaleDateString("da-DK", { day: "numeric", month: "short" });
  }

  return (
    <DefaultLayout
      header={
        <div>
          <PageTitle>Beskeder</PageTitle>
          <p className="text-ink-muted mt-1">Dine samtaler med buddies</p>
        </div>
      }
    >
      <div className="space-y-6">

        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-none border p-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-fog" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-fog rounded w-1/3" />
                    <div className="h-3 bg-fog rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && threads.length === 0 && (
          <div className="rounded-none border border-dashed border-ink p-8 text-center">
            <MessageCircle className="w-10 h-10 text-ink-muted mx-auto mb-3" />
            <h2 className="text-2xl mb-1 leading-tight">Ingen beskeder endnu</h2>
            <p className="text-ink-muted text-sm max-w-sm mx-auto">Find en buddy og foreslå et meetup for at starte en samtale!</p>
            <Link to="/buddies" className="inline-flex items-center gap-1 text-ink hover:text-ink mt-4 text-sm font-medium">
              Find buddies
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {!loading && threads.length > 0 && (
          <div className="border-t-[1.5px] border-ink">
            {threads.map((thread) => {
              const initials = thread.buddy_name ? thread.buddy_name.slice(0, 2).toUpperCase() : "?";
              const { last_message: last } = thread;
              const unread = last.sender_id !== user?.id && !last.read_at && !last.unsent_at;

              return (
                <Link
                  key={thread.buddy_id}
                  to="/chat/$buddyId"
                  params={{ buddyId: thread.buddy_id }}
                  className="flex items-center gap-4 border-b border-rule py-4 transition-opacity hover:opacity-70 no-underline text-inherit"
                >
                  <Avatar className="h-15 w-15 text-lg">
                    {thread.buddy_avatar && <AvatarImage src={thread.buddy_avatar} alt="" />}
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{thread.buddy_name || "Anonym"}</span>
                      <span className="text-sm text-ink-muted">{formatTime(thread.last_message.created_at)}</span>
                    </div>
                    <p className={`truncate mt-0.5 ${unread ? "font-bold text-ink" : "text-ink-muted"}`}>
                      {thread.last_message.unsent_at
                        ? unsentText(
                            isHighfiveContent(thread.last_message.content) ? "highfive" : "message",
                            thread.last_message.sender_id === user?.id,
                            thread.buddy_name,
                          )
                        : `${thread.last_message.sender_id === user?.id ? "Dig: " : ""}${parseProposal(thread.last_message.content)?.text ?? thread.last_message.content}`}
                    </p>
                  </div>
                  {unread && (
                    <span className="size-2.5 shrink-0 rounded-full bg-notify">
                      <span className="sr-only">Ulæst</span>
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </DefaultLayout>
  );
}

function ProtectedInboxPage() {
  return (
    <ProtectedRoute redirectTo="/">
      {(props) => <InboxPage {...props} />}
    </ProtectedRoute>
  );
}

export const Route = createFileRoute("/chat/")({
  component: ProtectedInboxPage,
});
