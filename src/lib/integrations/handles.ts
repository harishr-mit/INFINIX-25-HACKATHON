import { createClient, createAdmin } from "@/lib/supabase/server";
import type { Handles } from "./types";

const KEYS = ["leetcode", "codeforces", "github"] as const;
export const HANDLE_RE = /^[A-Za-z0-9_.-]{1,40}$/;

export const pickHandles = (meta: Record<string, unknown> | undefined): Handles =>
  Object.fromEntries(KEYS.flatMap((k) => (typeof meta?.[k] === "string" && HANDLE_RE.test(meta[k] as string) ? [[k, meta[k]]] : []))) as Handles;

/** No userId = current signed-in user; with userId = any user (admin client, server only: use for public profiles). */
export async function getHandles(userId?: string): Promise<Handles> {
  if (userId) {
    const { data } = await createAdmin().auth.admin.getUserById(userId);
    return pickHandles(data.user?.user_metadata);
  }
  const { data } = await (await createClient()).auth.getUser();
  return pickHandles(data.user?.user_metadata);
}
