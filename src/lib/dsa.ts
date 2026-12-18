import type { SupabaseClient } from "@supabase/supabase-js";

// distinct problem ids the user has solved with an accepted submission
export async function solvedIds(sb: SupabaseClient, userId: string): Promise<Set<number>> {
  const { data } = await sb.from("submissions").select("problem_id").eq("user_id", userId).eq("status", "accepted");
  return new Set((data ?? []).map((r) => r.problem_id as number));
}
