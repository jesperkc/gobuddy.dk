import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import { DefaultLayout } from "../../../src/components/AppShell";
import { ProtectedRoute, type AuthedProps } from "../../../src/components/ProtectedRoute";
import { supabase } from "../../../src/lib/supabase";
import { Button } from "../../../src/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../../../src/components/ui/avatar";
import { Input } from "@/components/ui/input";
import type { Message } from "../../../src/lib/chat-types";
import { messageText, parseProposal, proposalAnswers } from "@/lib/proposals";
import { ProposalMessage } from "@/components/ProposalMessage";
import { ProposalDialog } from "@/components/ProposalDialog";
import { requireVerifiedEmail } from "@/store/emailVerification";
import { canUnsend, emojiOnlyCount, isHighfiveContent, markChatRead, unsendMessage } from "@/lib/messages";
import { EmojiMessage } from "@/components/EmojiMessage";
import { UnsendMenu, UnsentMessage } from "@/components/UnsendMenu";
import { SafetyMenu } from "@/components/SafetyMenu";

function ChatPage({ user }: AuthedProps) {
  const { buddyId } = Route.useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [buddyName, setBuddyName] = useState<string | null>(null);
  const [buddySlug, setBuddySlug] = useState<string | null>(null);
  const [buddyCity, setBuddyCity] = useState<string | null>(null);
  const [buddyAvatar, setBuddyAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [proposalOpen, setProposalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const answers = useMemo(() => proposalAnswers(messages), [messages]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Load buddy profile name
  useEffect(() => {
    if (!buddyId) return;

    async function loadBuddy() {
      const { data } = await supabase.from("profiles").select("first_name, slug, city, avatar_url").eq("profile_id", buddyId).single();

      if (data) {
        setBuddyName(data.first_name);
        setBuddySlug(data.slug);
        setBuddyCity(data.city);
        setBuddyAvatar(data.avatar_url);
      }
    }

    loadBuddy();
  }, [buddyId]);

  // Load existing messages between me and buddy
  useEffect(() => {
    if (!user || !buddyId) return;

    async function loadMessages() {
      setLoading(true);
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`and(sender_id.eq.${user!.id},receiver_id.eq.${buddyId}),and(sender_id.eq.${buddyId},receiver_id.eq.${user!.id})`)
        .order("created_at", { ascending: true });

      if (!error && data) {
        setMessages(data);
      }
      setLoading(false);
    }

    loadMessages();
  }, [user, buddyId]);

  // Subscribe to new messages via Realtime
  useEffect(() => {
    if (!user || !buddyId) return;

    const channel = supabase
      .channel(`chat:${buddyId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const msg = payload.new as Message;
          // Only add if it's part of this conversation
          const isThisChat =
            (msg.sender_id === user!.id && msg.receiver_id === buddyId) || (msg.sender_id === buddyId && msg.receiver_id === user!.id);
          if (!isThisChat) return;

          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev, msg];
          });
        },
      )
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, (payload) => {
        // e.g. a highfive that was unsent
        const msg = payload.new as Message;
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, buddyId]);

  // What the buddy sent counts as read while this page is open
  useEffect(() => {
    if (!user || !buddyId) return;
    if (!messages.some((m) => m.sender_id === buddyId && !m.read_at)) return;
    markChatRead(buddyId);
    const now = new Date().toISOString();
    setMessages((prev) => prev.map((m) => (m.sender_id === buddyId && !m.read_at ? { ...m, read_at: now } : m)));
  }, [messages, user, buddyId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = newMessage.trim();
    if (!content || !user || sending) return;

    setSending(true);
    setNewMessage("");

    try {
      const { error } = await supabase.from("messages").insert({
        sender_id: user.id,
        receiver_id: buddyId,
        content,
      });

      if (error) throw error;
    } catch (err) {
      console.error("Error sending message:", err);
      setNewMessage(content);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleUnsend = async (msg: Message) => {
    const updated = await unsendMessage(msg);
    setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  function formatTime(dateStr: string) {
    return new Date(dateStr).toLocaleTimeString("da-DK", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatDateSeparator(dateStr: string) {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return "I dag";
    if (date.toDateString() === yesterday.toDateString()) return "I går";
    return date.toLocaleDateString("da-DK", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }

  function shouldShowDateSeparator(index: number): boolean {
    if (index === 0) return true;
    const current = new Date(messages[index].created_at).toDateString();
    const previous = new Date(messages[index - 1].created_at).toDateString();
    return current !== previous;
  }

  const buddyInitials = buddyName ? buddyName.slice(0, 2).toUpperCase() : "?";

  return (
    <DefaultLayout
      header={
        <div className="flex items-center gap-4 border-b border-rule pb-4">
          <Link to="/chat" aria-label="Tilbage til beskeder" className="text-ink-muted hover:text-ink">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Link to="/buddy/$slug" params={{ slug: buddySlug || buddyId }} className="flex min-w-0 flex-1 items-center gap-4 no-underline text-inherit">
            <Avatar className="h-14 w-14 text-lg sm:h-18 sm:w-18">
              {buddyAvatar && <AvatarImage src={buddyAvatar} alt="" />}
              <AvatarFallback>{buddyInitials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h1 className="truncate font-item text-2xl font-medium leading-tight">{buddyName || "Anonym"}</h1>
              {buddyCity && <p className="truncate text-sm text-ink-muted">{buddyCity}</p>}
            </div>
          </Link>
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            aria-label="Foreslå en tur"
            onClick={() => {
              if (requireVerifiedEmail()) setProposalOpen(true);
            }}
          >
            <CalendarPlus />
            <span className="hidden sm:inline">Foreslå en tur</span>
          </Button>
          {user && (
            <SafetyMenu myId={user.id} userId={buddyId} name={buddyName ?? "brugeren"} onBlocked={() => navigate({ to: "/chat" })} />
          )}
        </div>
      }
    >
      <div className="flex flex-col" style={{ height: "calc(100vh - 14rem)" }}>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto py-4 space-y-1">
          {loading && (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : ""}`}>
                  <div className={`h-10 rounded-none ${i % 2 === 0 ? "bg-fog w-40" : "bg-fog w-48"}`} />
                </div>
              ))}
            </div>
          )}

          {!loading && messages.length === 0 && (
            <div className="text-center text-ink-muted text-sm py-12">Skriv den første besked for at starte samtalen! 👋</div>
          )}

          {messages.map((msg, index) => {
            const isMe = msg.sender_id === user?.id;
            const isHighfive = isHighfiveContent(msg.content);
            const proposal = parseProposal(msg.content);
            const time = formatTime(msg.created_at);
            const unsendable = canUnsend(msg, user?.id);
            const emojiCount = emojiOnlyCount(msg.content);

            const bubble = msg.unsent_at ? (
              <UnsentMessage kind={isHighfive ? "highfive" : "message"} isMe={isMe} buddyName={buddyName} size="lg" />
            ) : proposal ? (
              <ProposalMessage
                {...proposal}
                isMe={isMe}
                time={time}
                buddy={{ id: buddyId, name: buddyName }}
                answer={answers[proposal.slug]}
                onLoaded={scrollToBottom}
              />
            ) : emojiCount > 0 ? (
              <EmojiMessage content={msg.content} count={emojiCount} isMe={isMe} time={time} size="lg" />
            ) : (
              <div
                className={`min-w-0 px-4 py-2.5 text-base ${unsendable ? "" : "max-w-[75%]"} ${
                  isMe ? "bg-ink text-white" : "border border-[#B9BBB9] text-ink"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{messageText(msg.content)}</p>
                <p className={`text-xs mt-1 ${isMe ? "text-white/80" : "text-ink-muted"}`}>{time}</p>
              </div>
            );

            return (
              <div key={msg.id}>
                {shouldShowDateSeparator(index) && (
                  <div className="text-center text-xs text-ink-muted py-3">{formatDateSeparator(msg.created_at)}</div>
                )}
                <div className={`flex ${isMe ? "justify-end" : "justify-start"} mb-1`}>
                  {unsendable ? (
                    <UnsendMenu
                      kind={isHighfive ? "highfive" : "message"}
                      buddyName={buddyName}
                      onUnsend={() => handleUnsend(msg)}
                      className="max-w-[80%]"
                    >
                      {bubble}
                    </UnsendMenu>
                  ) : (
                    bubble
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="flex items-center gap-3 border-t border-rule pt-4">
          <Input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Skriv en besked..."
            className="h-12 flex-1"
            aria-label="Besked"
            autoFocus
          />
          <Button type="submit" disabled={!newMessage.trim() || sending} size="lg" className="shrink-0">
            Send
          </Button>
        </form>
      </div>

      <ProposalDialog open={proposalOpen} onOpenChange={setProposalOpen} buddyId={buddyId} buddyName={buddyName} onSent={() => inputRef.current?.focus()} />
    </DefaultLayout>
  );
}

function ProtectedChatPage() {
  return (
    <ProtectedRoute redirectTo="/">
      {(props) => <ChatPage {...props} />}
    </ProtectedRoute>
  );
}

export const Route = createFileRoute("/chat/$buddyId")({
  component: ProtectedChatPage,
});
