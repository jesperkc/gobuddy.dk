import { useEffect, useMemo } from "react";
import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { parseProposal, proposalAnswers, type ProposalAnswer } from "@/lib/proposals";
import type { EventWithDetails } from "@/store/events";

interface ReceivedProposal {
  /** Who suggested it. */
  from: string;
  /** My own proposal that this one is another time for. */
  replaces?: string;
}

interface ProposalsState {
  /** Whose proposals these are. Null until loaded. */
  userId: string | null;
  /** Proposals sent to me, by event slug. */
  received: Record<string, ReceivedProposal>;
  /** Event slugs of the proposals I have sent. */
  sent: Record<string, true>;
  answers: Record<string, ProposalAnswer>;
  load: (userId: string) => Promise<void>;
  setAnswer: (slug: string, answer: ProposalAnswer) => void;
}

/** Proposals from my chats, so the activity lists know which ones wait for an answer. */
export const useProposalsStore = create<ProposalsState>((set) => ({
  userId: null,
  received: {},
  sent: {},
  answers: {},

  load: async (userId) => {
    const { data, error } = await supabase
      .from("messages")
      .select("sender_id, receiver_id, content, unsent_at")
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .like("content", "%/activities/%")
      .order("created_at", { ascending: true });
    if (error) {
      console.error("Could not load proposals:", error);
      return;
    }
    const received: ProposalsState["received"] = {};
    const sent: ProposalsState["sent"] = {};
    for (const m of data) {
      const proposal = parseProposal(m.content);
      if (!proposal) continue;
      if (m.sender_id === userId) sent[proposal.slug] = true;
      else received[proposal.slug] = { from: m.sender_id, replaces: proposal.replaces };
    }
    set({ userId, received, sent, answers: proposalAnswers(data) });
  },

  setAnswer: (slug, answer) => set((s) => ({ answers: { ...s.answers, [slug]: answer } })),
}));

type EventFacts = Pick<EventWithDetails, "slug" | "creator_id" | "max_participants" | "event_participants">;

/** Sent to me, still open, and I haven't said yes, no or another time. */
export function isWaitingForMe(event: EventFacts, myId: string | undefined, { received, answers }: Pick<ProposalsState, "received" | "answers">): boolean {
  const people = event.event_participants;
  return (
    !!received[event.slug] &&
    !answers[event.slug] &&
    event.creator_id !== myId &&
    !people.some((p) => p.profile_id === myId) &&
    (event.max_participants == null || people.length < event.max_participants)
  );
}

/** I said no or suggested another time, so it doesn't belong in my lists. */
export const isTurnedDown = (event: EventFacts, myId: string | undefined, { received, answers }: Pick<ProposalsState, "received" | "answers">) =>
  !!received[event.slug] && !!answers[event.slug] && !event.event_participants.some((p) => p.profile_id === myId);

/** Loads my proposals and tells which activities wait for my answer, or were turned down. */
export function useMyProposals(myId: string | undefined) {
  const { received, answers, load } = useProposalsStore();
  useEffect(() => {
    if (myId) load(myId);
  }, [myId, load]);
  return useMemo(
    () => ({
      isWaiting: (e: EventFacts) => isWaitingForMe(e, myId, { received, answers }),
      isTurnedDown: (e: EventFacts) => isTurnedDown(e, myId, { received, answers }),
    }),
    [myId, received, answers],
  );
}
