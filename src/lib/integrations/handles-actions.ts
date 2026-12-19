"use server";
import { createClient } from "@/lib/supabase/server";
import { HANDLE_RE } from "./handles";

/** FormData fields: leetcode, codeforces, github. Empty string clears a handle. */
export async function saveHandles(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const data: Record<string, string | null> = {};
  for (const k of ["leetcode", "codeforces", "github"]) {
    const v = String(formData.get(k) ?? "").trim();
    if (v && !HANDLE_RE.test(v)) return { ok: false, error: `Invalid ${k} handle` };
    data[k] = v || null;
  }
  const { error } = await (await createClient()).auth.updateUser({ data });
  return error ? { ok: false, error: error.message } : { ok: true };
}
