/** Block and report. The database hides blocked people from each other; see the block_and_report migration. */
import { supabase } from "@/lib/supabase";

export const REPORT_REASONS = [
  { value: "harassment", label: "Chikane eller trusler" },
  { value: "inappropriate", label: "Upassende indhold eller beskeder" },
  { value: "fake", label: "Falsk profil" },
  { value: "spam", label: "Reklame eller svindel" },
  { value: "other", label: "Noget andet" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export async function blockUser(myId: string, userId: string) {
  const { error } = await supabase.from("blocks").insert({ blocker_id: myId, blocked_id: userId });
  // 23505: already blocked
  if (error && error.code !== "23505") throw error;
}

export async function unblockUser(myId: string, userId: string) {
  const { error } = await supabase.from("blocks").delete().eq("blocker_id", myId).eq("blocked_id", userId);
  if (error) throw error;
}

export async function reportUser(myId: string, userId: string, reason: ReportReason, details: string) {
  const { error } = await supabase
    .from("reports")
    .insert({ reporter_id: myId, reported_id: userId, reason, details: details.trim() || null });
  if (error) throw error;
}
