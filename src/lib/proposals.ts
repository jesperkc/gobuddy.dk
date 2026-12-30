import { supabase } from "./supabase";
import { INTEREST_PHRASES } from "./interestPhrases";
import { track, trackOnce } from "./track";
import { joinPlace } from "./places";
import type { Message } from "./chat-types";

export { joinPlace };

/**
 * A proposal is a concrete-date event sent to one buddy as a chat message.
 * The message ends with the event's path so the chat can render it as a card
 * and older clients still show a usable link.
 */

const PROPOSAL_PATH = /^\/activities\/([a-z0-9-]+)$/;
/** An answer is a normal chat message that ends with the proposal's path and one of these. */
const ANSWER_PATH = /^\/activities\/([a-z0-9-]+)#(ja|nej)$/;
/** The line before the path, when the proposal is another time for an earlier one. */
const REPLACES_PATH = /^\/activities\/([a-z0-9-]+)#andet-tidspunkt$/;

/** What the receiver has done with a proposal: said yes, said no, or suggested another time. */
export type ProposalAnswer = "ja" | "nej" | "andet-tidspunkt";

export interface ProposalInput {
  buddyId: string;
  interestId: string;
  /** Lowercase Danish interest name, used for the sentence. */
  interestName: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM or null */
  time: string | null;
  /** Short place name from the picker, e.g. "Søerne". */
  placeName: string;
  /** Optional detail, e.g. "ved Dronning Louises Bro". */
  meetingPoint?: string;
  latitude: number;
  longitude: number;
  /** Slug of the proposal this one is another time for. */
  replaces?: string;
}

/**
 * "Skal vi løbe en tur lørdag 15. november kl. 10:00?\n📍 Søerne – ved broen"
 * The place goes on its own line: no single preposition fits a lake, a park and a street address.
 */
export function buildProposalSentence(interestName: string, date: string, time: string | null, place: string): string {
  const verb = INTEREST_PHRASES[interestName]?.invite.replace(/ en (dag|aften)$/, "") ?? `mødes til ${interestName}`;
  const day = new Date(date + "T00:00:00").toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" });
  const when = time ? `${day} kl. ${time.slice(0, 5)}` : day;
  return `Skal vi ${verb} ${when}?\n📍 ${place}`;
}

/** Short title for the event itself, e.g. "Løb med Mette". */
function buildProposalTitle(interestDa: string, buddyName: string | null): string {
  return buddyName ? `${interestDa} med ${buddyName}` : interestDa;
}

/** Split a message into its text and the proposal slug, if the last line is an event path. */
export function parseProposal(content: string): { text: string; slug: string; replaces?: string } | null {
  const lines = content.trimEnd().split("\n");
  const slug = lines.pop()?.match(PROPOSAL_PATH)?.[1];
  if (!slug) return null;
  const replaces = lines[lines.length - 1]?.match(REPLACES_PATH)?.[1];
  if (replaces) lines.pop();
  return { text: lines.join("\n").trim(), slug, replaces };
}

/** Split a yes or no to a proposal into its text, the proposal and the answer. */
export function parseAnswer(content: string): { text: string; slug: string; answer: "ja" | "nej" } | null {
  const lines = content.trimEnd().split("\n");
  const match = lines.pop()?.match(ANSWER_PATH);
  if (!match) return null;
  return { text: lines.join("\n").trim(), slug: match[1], answer: match[2] as "ja" | "nej" };
}

/** What a person should read: the message without the paths at the end. */
export const messageText = (content: string) => (parseProposal(content) ?? parseAnswer(content))?.text ?? content;

/** The latest answer to each proposal, by slug. Messages must be oldest first. Only the receiver of a proposal can answer it. */
export function proposalAnswers(messages: Pick<Message, "sender_id" | "content" | "unsent_at">[]): Record<string, ProposalAnswer> {
  const proposedBy: Record<string, string> = {};
  const answers: Record<string, ProposalAnswer> = {};
  for (const { sender_id, content, unsent_at } of messages) {
    if (unsent_at) continue;
    const proposal = parseProposal(content);
    if (proposal) {
      proposedBy[proposal.slug] ??= sender_id;
      const old = proposal.replaces;
      if (old && proposedBy[old] && proposedBy[old] !== sender_id) answers[old] = "andet-tidspunkt";
      continue;
    }
    const answer = parseAnswer(content);
    if (answer && proposedBy[answer.slug] && proposedBy[answer.slug] !== sender_id) answers[answer.slug] = answer.answer;
  }
  return answers;
}

/**
 * Create the event, join the sender, and send the invitation. The event is the
 * source of truth; a failed message is reported but leaves the event in place.
 * Returns the event slug.
 */
export async function sendProposal(senderId: string, buddyName: string | null, interestDa: string, input: ProposalInput): Promise<string> {
  const { data: event, error } = await supabase
    .from("events")
    .insert({
      creator_id: senderId,
      title: buildProposalTitle(interestDa, buddyName),
      place_name: joinPlace(input.placeName, input.meetingPoint),
      latitude: input.latitude,
      longitude: input.longitude,
      date_type: "specific",
      event_date: input.date,
      event_time: input.time,
      max_participants: 2,
    })
    .select("event_id, slug")
    .single();
  if (error) throw error;

  const [intRes, joinRes] = await Promise.all([
    supabase.from("event_interests").insert({ event_id: event.event_id, interest_id: input.interestId }),
    supabase.from("event_participants").insert({ event_id: event.event_id, profile_id: senderId }),
  ]);
  if (intRes.error) console.error("Proposal interest error:", intRes.error);
  if (joinRes.error) console.error("Proposal join error:", joinRes.error);

  const sentence = buildProposalSentence(input.interestName, input.date, input.time, joinPlace(input.placeName, input.meetingPoint));
  const { error: msgError } = await supabase.from("messages").insert({
    sender_id: senderId,
    receiver_id: input.buddyId,
    content: [sentence, input.replaces && `/activities/${input.replaces}#andet-tidspunkt`, `/activities/${event.slug}`].filter(Boolean).join("\n"),
  });
  if (msgError) throw msgError;

  track("proposal_sent", { has_time: !!input.time, has_meeting_point: !!input.meetingPoint?.trim(), other_time: !!input.replaces });
  trackOnce("first_proposal_sent");
  return event.slug;
}

interface AnswerInput {
  slug: string;
  myId: string;
  /** Who suggested it. */
  buddyId: string;
  /** Slug of my own proposal that this one is another time for. */
  replaces?: string;
}

/** Tell the other person in the chat. The sign-up is what counts, so a failed message is only an error for a no. */
async function sendAnswer(answer: "ja" | "nej", eventDate: string | null, { slug, myId, buddyId }: AnswerInput) {
  const day = eventDate ? ` ${new Date(eventDate + "T00:00:00").toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" })}` : "";
  const text = answer === "ja" ? `Jeg skal med${day}.` : `Jeg kan desværre ikke${day}.`;
  const { error } = await supabase
    .from("messages")
    .insert({ sender_id: myId, receiver_id: buddyId, content: `${text}\n/activities/${slug}#${answer}` });
  return error;
}

const ANSWER_SELECT = "event_id, creator_id, event_date, cancelled_at, max_participants, event_participants (profile_id)";

/** Say yes: sign up and tell the buddy. "closed" when it was cancelled or someone else took the place. Throws on errors. */
export async function acceptProposal(input: AnswerInput): Promise<"ok" | "closed"> {
  const { slug, myId, replaces } = input;
  const { data: event, error } = await supabase.from("events").select(ANSWER_SELECT).eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!event || event.cancelled_at) return "closed";

  if (!event.event_participants.some((p) => p.profile_id === myId)) {
    if (event.max_participants != null && event.event_participants.length >= event.max_participants) return "closed";
    const { error: joinError } = await supabase.from("event_participants").insert({ event_id: event.event_id, profile_id: myId });
    if (joinError) throw joinError;
  }
  const messageError = await sendAnswer("ja", event.event_date, input);
  if (messageError) console.error("Could not send the answer:", messageError);

  // The time I suggested first is off now, unless someone else has joined it
  if (replaces) {
    const { data: old } = await supabase.from("events").select(ANSWER_SELECT).eq("slug", replaces).maybeSingle();
    if (old?.creator_id === myId && !old.cancelled_at && old.event_participants.every((p) => p.profile_id === myId)) {
      const { error: cancelError } = await supabase.from("events").update({ cancelled_at: new Date().toISOString() }).eq("event_id", old.event_id);
      if (cancelError) console.error("Could not cancel the replaced proposal:", cancelError);
    }
  }
  track("proposal_answered", { answer: "ja" });
  return "ok";
}

/** Say no, or back out after a yes: leave if signed up, and tell the buddy. Throws on errors. */
export async function declineProposal(input: AnswerInput): Promise<void> {
  const { data: event, error } = await supabase.from("events").select(ANSWER_SELECT).eq("slug", input.slug).maybeSingle();
  if (error) throw error;
  if (event?.event_participants.some((p) => p.profile_id === input.myId)) {
    const { error: leaveError } = await supabase.from("event_participants").delete().eq("event_id", event.event_id).eq("profile_id", input.myId);
    if (leaveError) throw leaveError;
  }
  const messageError = await sendAnswer("nej", event?.event_date ?? null, input);
  if (messageError) throw messageError;
  track("proposal_answered", { answer: "nej" });
}
